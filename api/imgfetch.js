const { Readable } = require('stream');
const { send, guardCode } = require('./_lib');

const UA = 'Reelwright/1.1 (video studio; image search for narration)';
const MAX_BYTES = 4400000; // stay under the 4.5 MB serverless response limit

// Fetches one Wikimedia image for the browser, so the canvas can use it without CORS trouble.
module.exports = async (req, res) => {
  if (!guardCode(req, res)) return;
  let u;
  try { u = new URL(String((req.query && req.query.u) || '')); } catch (e) { return send(res, 400, { error: 'Bad image address.' }); }
  if (u.protocol !== 'https:' || u.hostname !== 'upload.wikimedia.org' || !u.pathname.startsWith('/wikipedia/commons/')) {
    return send(res, 400, { error: 'Only Wikimedia Commons images can be fetched.' });
  }
  try {
    const r = await fetch(u, { headers: { 'User-Agent': UA } });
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
