const dns = require('dns').promises;
const net = require('net');
const { send, guardCode } = require('./_lib');

const UA = 'Reelwright/1.2 (video studio; reads a public web page the person pasted)';
const MAX_HTML = 1500000;

const privateIp = ip => {
  if (net.isIPv6(ip)) return /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip);
  const p = ip.split('.').map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
};
// Public https pages only, with the address checked before every redirect hop.
async function safeFetch(start) {
  let u = start;
  for (let hop = 0; hop < 4; hop++) {
    if (u.protocol !== 'https:' || u.port || u.username || u.password) throw new Error('bad');
    const host = u.hostname; if (net.isIP(host) ? privateIp(host) : false) throw new Error('bad');
    if (!net.isIP(host)) { const addrs = await dns.lookup(host, { all: true }); if (!addrs.length || addrs.some(a => privateIp(a.address))) throw new Error('bad'); }
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml' }, redirect: 'manual', signal: AbortSignal.timeout(9000) });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u); continue; }
    return { r, u };
  }
  throw new Error('bad');
}
async function readCapped(r) {
  const reader = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; parts.push(value); if (n > MAX_HTML) { try { await reader.cancel(); } catch (e) { } break; } }
  return Buffer.concat(parts.map(x => Buffer.from(x))).toString('utf8');
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };
const dec = s => String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => { if (e[0] === '#') { const c = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return c > 0 && c < 0x10ffff ? String.fromCodePoint(c) : ' '; } return ENT[e.toLowerCase()] || ' '; });
const clean = s => dec(String(s || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const meta = (html, key) => {
  const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + key + '["\'][^>]*>', 'i'), m = html.match(re); if (!m) return '';
  const c = m[0].match(/content=["']([^"']*)["']/i); return c ? dec(c[1]).trim() : '';
};

function parse(html, base) {
  const title = meta(html, 'og:title') || clean((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]) || base.hostname;
  const description = meta(html, 'og:description') || meta(html, 'description');
  const site = meta(html, 'og:site_name') || base.hostname;
  let body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|form|nav|footer|header|aside|iframe|template)[\s\S]*?<\/\1>/gi, ' ');
  const area = (body.match(/<article[\s\S]*?<\/article>/i) || body.match(/<main[\s\S]*?<\/main>/i) || [body])[0];
  const paragraphs = []; const re = /<(p|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi; let m;
  while ((m = re.exec(area)) && paragraphs.length < 60) { const t = clean(m[2]); if (t.length >= 40 && !/^(cookie|accept|sign up|subscribe|share|follow us|all rights)/i.test(t) && !paragraphs.includes(t)) paragraphs.push(t.slice(0, 600)); }
  const imgs = [], seen = new Set();
  const add = (src, alt) => {
    if (!src) return; let u; try { u = new URL(dec(src), base); } catch (e) { return; }
    if (u.protocol !== 'https:' || u.port || seen.has(u.href)) return;
    if (/\.(svg|gif|ico)(\?|$)/i.test(u.pathname) || /(sprite|logo|icon|avatar|pixel|tracking|badge|banner-ad)/i.test(u.pathname)) return;
    seen.add(u.href); imgs.push({ url: u.href, alt: clean(alt).slice(0, 100) });
  };
  add(meta(html, 'og:image'), title); add(meta(html, 'twitter:image'), title);
  const ire = /<img\b[^>]*>/gi; let im;
  while ((im = ire.exec(area)) && imgs.length < 14) {
    const tag = im[0], src = (tag.match(/\bsrc=["']([^"']+)["']/i) || tag.match(/\bdata-src=["']([^"']+)["']/i) || [])[1];
    const w = Number((tag.match(/\bwidth=["']?(\d+)/i) || [])[1] || 0); if (w && w < 300) continue;
    add(src, (tag.match(/\balt=["']([^"']*)["']/i) || [])[1]);
  }
  return { title: title.slice(0, 160), description: description.slice(0, 400), site: site.slice(0, 80), paragraphs, text: paragraphs.join(' ').slice(0, 6000), images: imgs.slice(0, 12) };
}

// Reads one public web page the person pasted, so its text and pictures can start a video.
module.exports = async (req, res) => {
  if (!guardCode(req, res)) return;
  let u; try { u = new URL(String((req.query && req.query.u) || '').trim()); } catch (e) { return send(res, 400, { error: 'Paste a full link that starts with https://' }); }
  if (u.protocol !== 'https:') return send(res, 400, { error: 'Only https links can be read.' });
  try {
    let got; try { got = await safeFetch(u); } catch (e) { return send(res, 400, { error: 'That link cannot be read. Use a public https page.' }); }
    const { r, u: finalUrl } = got;
    if (!r.ok || !r.body) return send(res, 502, { error: 'The page answered with ' + r.status + '.' });
    if (!/text\/html|application\/xhtml/i.test(r.headers.get('content-type') || '')) return send(res, 415, { error: 'That link is not a web page.' });
    const out = parse(await readCapped(r), finalUrl); out.url = finalUrl.href;
    if (!out.text && !out.description) return send(res, 422, { error: 'No readable text was found on that page.' });
    return send(res, 200, out);
  } catch (e) { return send(res, 502, { error: 'Could not read that page.' }); }
};
module.exports._parse = parse;
