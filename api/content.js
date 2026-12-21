const { Readable } = require('stream');
const { BASE, send, guard, upstreamHeaders, upstreamError, ID_RE } = require('./_lib');

// Streams the finished video through this server so the browser never sees the API key.
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const id = String((req.query && req.query.id) || '');
  if (!ID_RE.test(id)) return send(res, 400, { error: 'Bad job id.' });

  try {
    const r = await fetch(BASE + '/videos/' + id + '/content?index=0', { headers: upstreamHeaders() });
    if (!r.ok || !r.body) return send(res, r.status === 401 ? 502 : (r.ok ? 502 : r.status), { error: r.ok ? 'The clip has no content yet.' : await upstreamError(r) });
    res.statusCode = 200;
    res.setHeader('Content-Type', r.headers.get('content-type') || 'video/mp4');
    const len = r.headers.get('content-length');
    if (len) res.setHeader('Content-Length', len);
    res.setHeader('Cache-Control', 'no-store');
    const stream = Readable.fromWeb(r.body);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  } catch (e) {
    if (!res.headersSent) return send(res, 502, { error: 'Could not download the clip.' });
    res.destroy();
  }
};
