const { Readable } = require('stream');
const dns = require('dns').promises;
const net = require('net');
const { send, guardCode } = require('./_lib');

const UA = 'Reelwright/1.1 (video studio; image search for narration)';
const MAX_BYTES = 4400000; // stay under the 4.5 MB serverless response limit

const privateIp = ip => {
  if (net.isIPv6(ip)) return /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i.test(ip);
  const p = ip.split('.').map(Number);
  return p[0] === 10 || p[0] === 127 || p[0] === 0 || (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127) || p[0] >= 224;
};
// For "any link" downloads: only public https addresses, checked before every hop.
async function safeFetch(start) {
  let u = start;
  for (let hop = 0; hop < 4; hop++) {
    if (u.protocol !== 'https:' || u.port) throw new Error('bad');
    const host = u.hostname; if (net.isIP(host) ? privateIp(host) : false) throw new Error('bad');
    if (!net.isIP(host)) { const addrs = await dns.lookup(host, { all: true }); if (!addrs.length || addrs.some(a => privateIp(a.address))) throw new Error('bad'); }
    const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'image/*' }, redirect: 'manual' });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u); continue; }
    return r;
  }
  throw new Error('bad');
}

// Fetches one image for the browser, so the canvas can use it without CORS trouble.
// Wikimedia Commons and Openverse thumbnails are always allowed. Any other public https image link works with any=1.
module.exports = async (req, res) => {
  if (!guardCode(req, res)) return;
  let u;
  try { u = new URL(String((req.query && req.query.u) || '')); } catch (e) { return send(res, 400, { error: 'Bad image address.' }); }
  const commons = u.protocol === 'https:' && u.hostname === 'upload.wikimedia.org' && u.pathname.startsWith('/wikipedia/commons/');
  const openverse = u.protocol === 'https:' && u.hostname === 'api.openverse.org' && /^\/v1\/images\/[0-9a-f-]{36}\/thumb\/?$/i.test(u.pathname);
  const museum = u.protocol === 'https:' && !u.port && ((u.hostname === 'images-assets.nasa.gov' && u.pathname.startsWith('/image/')) || (u.hostname === 'www.artic.edu' && u.pathname.startsWith('/iiif/2/')) || u.hostname === 'images.metmuseum.org' || u.hostname === 'openaccess-cdn.clevelandart.org');
  const anyLink = !!(req.query && req.query.any === '1');
  if (!commons && !openverse && !museum && !anyLink) return send(res, 400, { error: 'That image address is not allowed.' });
  try {
    let r;
    try { r = (commons || openverse || museum) ? await fetch(u, { headers: { 'User-Agent': UA } }) : await safeFetch(u); }
    catch (e) { return send(res, 400, { error: 'That link cannot be downloaded. Use a public https image link.' }); }
    if (!r.ok || !r.body) return send(res, 502, { error: 'The image could not be downloaded (' + r.status + ').' });
    const type = r.headers.get('content-type') || '';
    if (!/^image\/(jpeg|png|webp)/.test(type)) return send(res, 502, { error: 'That file is not a usable image.' });
    const len = Number(r.headers.get('content-length') || 0);
    if (len > MAX_BYTES) return send(res, 413, { error: 'That image is too large. Pick another.' });
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    if (len) res.setHeader('Content-Length', len);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    const stream = Readable.fromWeb(r.body);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (e) {
    if (!res.headersSent) return send(res, 502, { error: 'Could not download the image.' });
    res.destroy();
  }
};
