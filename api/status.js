const { BASE, send, guard, upstreamHeaders, upstreamError, ID_RE } = require('./_lib');

module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  const id = String((req.query && req.query.id) || '');
  if (!ID_RE.test(id)) return send(res, 400, { error: 'Bad job id.' });

  try {
    const r = await fetch(BASE + '/videos/' + id, { headers: upstreamHeaders() });
    if (!r.ok) return send(res, r.status === 401 ? 502 : r.status, { error: await upstreamError(r) });
    const j = await r.json();
    const err = j.error && (typeof j.error === 'string' ? j.error : j.error.message);
    return send(res, 200, {
      status: j.status,
      error: err ? String(err).slice(0, 300) : null,
      cost: j.usage && j.usage.cost != null ? j.usage.cost : null
    });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the video service.' });
  }
};
