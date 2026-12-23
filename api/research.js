const { BASE, send, guardCode, upstreamHeaders } = require('./_lib');

const UA = 'Reelwright/1.2 (video studio; topic research)';
const WIKI = 'https://en.wikipedia.org/w/api.php';
const SKIP = /^(see also|references?|external links?|notes?|further reading|bibliography|sources?|citations?|footnotes?|gallery|explanatory notes|general references|works cited|awards?|filmography|discography|publications?|selected works)$/i;

async function wiki(params) {
  const u = new URL(WIKI);
  Object.entries({ format: 'json', formatversion: '2', redirects: '1', ...params }).forEach(([k, v]) => u.searchParams.set(k, v));
  const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
  if (!r.ok) throw new Error('wikipedia ' + r.status);
  return r.json();
}

const clean = s => String(s || '')
  .replace(/\[[^\]]{1,12}\]/g, '')            // [1], [citation needed]
  .replace(/\s*\([^()]{0,160}\)/g, '')       // (pronunciations, dates in brackets)
  .replace(/\s+([,.;:])/g, '$1')
  .replace(/\s+/g, ' ').trim();

const sentences = t => clean(t).split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/).map(s => s.trim()).filter(s => s.length >= 40 && s.length <= 260 && !/^\W*$/.test(s));

function splitSections(title, text) {
  const out = [], parts = String(text).split(/\n{2,}={2,}\s*(.+?)\s*={2,}\s*\n/);
  const intro = clean(parts[0]); if (intro) out.push({ heading: title, body: intro, intro: true });
  for (let i = 1; i < parts.length; i += 2) {
    const heading = clean(parts[i]), body = parts[i + 1] || '';
    if (SKIP.test(heading)) continue;
    // sub-headings (=== x ===) stay inside the body; drop their markers
    const b = clean(body.replace(/={2,}[^=\n]+={2,}/g, ' '));
    if (b.length >= 120) out.push({ heading, body: b, intro: false });
  }
  return out;
}

function pickScenes(title, sections, n) {
  const usable = sections.filter(s => sentences(s.body).length >= 2);
  if (!usable.length) return [];
  const want = Math.min(n, usable.length), picks = [usable[0]];
  const rest = usable.slice(1), need = want - 1;
  for (let i = 0; i < need && rest.length; i++) picks.push(rest[Math.floor((i + .5) * rest.length / need)]);
  return picks.filter((s, i, a) => a.indexOf(s) === i).map(s => {
    const ss = sentences(s.body); let text = ss[0];
    if (ss[1] && (text + ' ' + ss[1]).split(' ').length <= 46) text += ' ' + ss[1];
    const generic = s.intro ? '' : s.heading;
    return { heading: s.heading, text, q: (title + ' ' + generic).trim() };
  });
}

async function polish(topic, scenes) {
  if (!process.env.OPENROUTER_API_KEY) return null;
  const model = process.env.TEXT_MODEL || 'openrouter/free';
  const facts = scenes.map((s, i) => `${i + 1}. ${s.text}`).join('\n');
  const prompt = `You write narration for a short documentary video about "${topic}".\nRewrite each numbered fact below as one lively spoken sentence or two, at most 30 words each. Use only information in the fact itself. Do not add numbers, names or claims that are not there.\nReply with only a JSON array of ${scenes.length} strings, in the same order.\n\n${facts}`;
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 18000);
  try {
    const r = await fetch(BASE + '/chat/completions', { method: 'POST', headers: upstreamHeaders(), signal: ctl.signal, body: JSON.stringify({ model, messages: [{ role: 'user', content: prompt }], max_tokens: 1200, temperature: 0.4 }) });
    if (!r.ok) return null;
    const j = await r.json();
    let t = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
    t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const a = t.indexOf('['), b = t.lastIndexOf(']'); if (a < 0 || b < a) return null;
    const arr = JSON.parse(t.slice(a, b + 1));
    if (!Array.isArray(arr) || arr.length !== scenes.length) return null;
    const ok = arr.every(x => typeof x === 'string' && x.trim().length >= 15 && x.length <= 320);
    return ok ? arr.map(x => x.replace(/\s+/g, ' ').trim()) : null;
  } catch (e) { return null; } finally { clearTimeout(timer); }
}

// Finds the best Wikipedia article for a topic and turns it into scenes with narration and image searches.
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'Use POST.' }); }
  if (!guardCode(req, res)) return;

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const topic = String(b.topic || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const forced = String(b.title || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const n = Math.min(10, Math.max(3, Math.round(Number(b.scenes) || 6)));
  if (!topic && !forced) return send(res, 400, { error: 'Type a topic to research.' });

  try {
    let hits = [];
    if (!forced) {
      const s = await wiki({ action: 'query', list: 'search', srsearch: topic, srlimit: '6', srprop: '' });
      hits = ((s.query && s.query.search) || []).map(h => h.title);
      if (!hits.length) return send(res, 404, { error: `Nothing found for "${topic}". Try a simpler or more common name.` });
    }
    const candidates = forced ? [forced] : hits.slice(0, 3);
    let page = null;
    for (const t of candidates) {
      const d = await wiki({ action: 'query', prop: 'extracts|info', inprop: 'url', explaintext: '1', exsectionformat: 'wiki', titles: t });
      const p = d.query && d.query.pages && d.query.pages[0];
      if (!p || p.missing || !p.extract) continue;
      if (/may (also )?refer to|disambiguation/i.test(p.extract.slice(0, 400))) continue;
      page = p; break;
    }
    if (!page) return send(res, 404, { error: `No usable article for "${forced || topic}". Try a more specific name.` });

    const scenes = pickScenes(page.title, splitSections(page.title, page.extract), n);
    if (scenes.length < 2) return send(res, 422, { error: `The article "${page.title}" is too short to build a video from. Try another topic.` });

    let polished = false;
    if (b.polish !== false) {
      const better = await polish(page.title, scenes);
      if (better) { better.forEach((t, i) => { scenes[i].text = t; }); polished = true; }
    }
    return send(res, 200, {
      title: page.title,
      url: page.fullurl || ('https://en.wikipedia.org/wiki/' + encodeURIComponent(page.title.replace(/ /g, '_'))),
      scenes, polished,
      alternatives: hits.filter(t => t !== page.title).slice(0, 4),
      license: 'CC BY-SA 4.0'
    });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach Wikipedia. Try again in a moment.' });
  }
};
