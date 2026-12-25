const { send, guardCode } = require('./_lib');

const UA = 'Reelwright/1.1 (video studio; image search for narration)';
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const OK_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);


const T = () => AbortSignal.timeout(6000);
const jget = async url => { const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: T() }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
const okUrl = (u, host, prefix) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === host && x.pathname.startsWith(prefix || '/'); } catch (e) { return false; } };

// NASA Image and Video Library: NASA images are generally not under copyright.
async function nasa(q) {
  const j = await jget('https://images-api.nasa.gov/search?media_type=image&q=' + encodeURIComponent(q));
  const out = [];
  for (const it of ((j.collection && j.collection.items) || []).slice(0, 12)) {
    const d = it.data && it.data[0], l = it.links && it.links.find(x => x.render === 'image') || (it.links && it.links[0]);
    if (!d || !l || !okUrl(l.href, 'images-assets.nasa.gov', '/image/')) continue;
    out.push({ title: String(d.title || 'NASA image').slice(0, 120), full: l.href, thumb: l.href, w: 0, h: 0, author: String(d.photographer || d.secondary_creator || d.center || 'NASA').slice(0, 80), license: 'NASA, public domain', page: 'https://images.nasa.gov/details/' + encodeURIComponent(d.nasa_id || ''), src: 'nasa' });
  }
  return out;
}
// Art Institute of Chicago: only works flagged public domain (CC0).
async function artic(q) {
  const u = new URL('https://api.artic.edu/api/v1/artworks/search');
  u.searchParams.set('q', q); u.searchParams.set('limit', '10'); u.searchParams.set('fields', 'id,title,artist_title,image_id,is_public_domain'); u.searchParams.set('query[term][is_public_domain]', 'true');
  const j = await jget(u);
  return (j.data || []).filter(a => a.image_id && a.is_public_domain && /^[0-9a-f-]{36}$/i.test(a.image_id)).map(a => {
    const full = 'https://www.artic.edu/iiif/2/' + a.image_id + '/full/843,/0/default.jpg';
    return { title: String(a.title || 'Artwork').slice(0, 120), full, thumb: full, w: 0, h: 0, author: String(a.artist_title || '').slice(0, 80), license: 'CC0, Art Institute of Chicago', page: 'https://www.artic.edu/artworks/' + a.id, src: 'artic' };
  });
}
// Cleveland Museum of Art open access (CC0).
async function cleveland(q) {
  const u = new URL('https://openaccess-api.clevelandart.org/api/artworks/');
  u.searchParams.set('q', q); u.searchParams.set('has_image', '1'); u.searchParams.set('cc0', '1'); u.searchParams.set('limit', '10');
  const j = await jget(u);
  return (j.data || []).map(a => {
    const w = a.images && a.images.web; if (!w || !okUrl(w.url, 'openaccess-cdn.clevelandart.org')) return null;
    return { title: String(a.title || 'Artwork').slice(0, 120), full: w.url, thumb: w.url, w: Number(w.width) || 0, h: Number(w.height) || 0, author: String((a.creators && a.creators[0] && a.creators[0].description) || '').slice(0, 80), license: 'CC0, Cleveland Museum of Art', page: a.url || '', src: 'cleveland' };
  }).filter(Boolean);
}
// The Metropolitan Museum of Art open access: public domain objects with an image.
async function met(q) {
  const u = new URL('https://collectionapi.metmuseum.org/public/collection/v1/search');
  u.searchParams.set('q', q); u.searchParams.set('hasImages', 'true'); u.searchParams.set('isPublicDomain', 'true');
  const ids = ((await jget(u)).objectIDs || []).slice(0, 5);
  const objs = await Promise.allSettled(ids.map(id => jget('https://collectionapi.metmuseum.org/public/collection/v1/objects/' + Number(id))));
  return objs.filter(x => x.status === 'fulfilled').map(x => x.value).filter(o => o.isPublicDomain && okUrl(o.primaryImage, 'images.metmuseum.org')).map(o => ({
    title: String(o.title || 'Artwork').slice(0, 120), full: o.primaryImage, thumb: o.primaryImageSmall || o.primaryImage, w: 0, h: 0, author: String(o.artistDisplayName || '').slice(0, 80), license: 'Public domain, The Met', page: o.objectURL || '', src: 'met'
  }));
}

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
    if (results.length < 12) {
      // Openverse adds openly licensed photos from many sources. Its thumbnails are served from one fixed address.
      try {
        const o = new URL('https://api.openverse.org/v1/images/');
        o.searchParams.set('q', q); o.searchParams.set('page_size', '16'); o.searchParams.set('mature', 'false'); o.searchParams.set('extension', 'jpg,png,webp');
        const rr = await fetch(o, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
        if (rr.ok) {
          const oj = await rr.json();
          for (const it of oj.results || []) {
            if (!it.id || !/^[0-9a-f-]{36}$/i.test(it.id) || (it.width || 0) < 600) continue;
            const thumb = 'https://api.openverse.org/v1/images/' + it.id + '/thumb/';
            results.push({
              title: String(it.title || 'Openverse image').replace(/\s+/g, ' ').slice(0, 120), full: thumb, thumb, w: it.width, h: it.height,
              author: strip(it.creator).slice(0, 80), license: ('CC ' + String(it.license || '').toUpperCase() + ' ' + (it.license_version || '')).trim().slice(0, 40), page: it.foreign_landing_url || '', src: 'openverse'
            });
          }
        }
      } catch (e) { /* Commons results are still returned */ }
    }
    // Free museum and space archives, no keys needed. Each one fails quietly.
    const extra = await Promise.allSettled([nasa(q), artic(q), cleveland(q), met(q)]);
    extra.forEach(x => { if (x.status === 'fulfilled') results.push(...x.value); });
    return send(res, 200, { results });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the image search.' });
  }
};
