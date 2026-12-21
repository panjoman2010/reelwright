const { send, guardCode } = require('./_lib');

const UA = 'Reelwright/1.1 (video studio; image search for narration)';
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const OK_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

// Searches Wikimedia Commons, which only hosts freely licensed or public domain images.
module.exports = async (req, res) => {
  if (!guardCode(req, res)) return;
  const q = String((req.query && req.query.q) || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!q) return send(res, 400, { error: 'Type something to search for.' });

  const u = new URL('https://commons.wikimedia.org/w/api.php');
  Object.entries({
    action: 'query', format: 'json', generator: 'search', gsrnamespace: '6', gsrlimit: '20',
    gsrsearch: q + ' filetype:bitmap', prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata',
    iiurlwidth: '1280', iiextmetadatafilter: 'LicenseShortName|Artist'
  }).forEach(([k, v]) => u.searchParams.set(k, v));

  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
    if (!r.ok) return send(res, 502, { error: 'The image search returned ' + r.status + '.' });
    const j = await r.json();
    const pages = Object.values((j.query && j.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0));
    const results = [];
    for (const p of pages) {
      const ii = p.imageinfo && p.imageinfo[0];
      if (!ii || !OK_MIME.has(ii.mime) || (ii.width || 0) < 600 || !ii.thumburl) continue;
      const md = ii.extmetadata || {};
      const full = ii.thumburl;
      results.push({
        title: String(p.title || '').replace(/^File:/, '').replace(/\.[a-z0-9]+$/i, '').replace(/_/g, ' ').slice(0, 120),
        full,
        thumb: full.replace(/\/\d+px-/, '/320px-'),
        w: ii.thumbwidth || ii.width, h: ii.thumbheight || ii.height,
        author: strip(md.Artist && md.Artist.value).slice(0, 80),
        license: strip(md.LicenseShortName && md.LicenseShortName.value).slice(0, 40),
        page: ii.descriptionurl || ''
      });
    }
    return send(res, 200, { results });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the image search.' });
  }
};
