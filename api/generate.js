const { BASE, send, guard, upstreamHeaders, upstreamError } = require('./_lib');

const RESOLUTIONS = ['480p', '720p', '1080p'];
const RATIOS = ['16:9', '9:16', '1:1'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Use POST.' });
  }
  if (!guard(req, res)) return;

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const prompt = String(b.prompt || '').trim().slice(0, 1000) || 'Gentle cinematic camera movement';
  const maxSeconds = Math.max(2, Number(process.env.MAX_SECONDS) || 10);
  const duration = Math.min(maxSeconds, Math.max(2, Math.round(Number(b.duration) || 5)));
  const resolution = RESOLUTIONS.includes(b.resolution) ? b.resolution : '720p';
  const model = process.env.VIDEO_MODEL || 'alibaba/wan-3.0';

  const body = { model, prompt, duration, resolution };
  if (RATIOS.includes(b.aspect_ratio)) body.aspect_ratio = b.aspect_ratio;

  if (b.image) {
    const ok = typeof b.image === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(b.image) && b.image.length <= 4000000;
    if (!ok) return send(res, 400, { error: 'The image must be a JPEG, PNG or WebP under about 3 MB.' });
    body.frame_images = [{ type: 'image_url', image_url: { url: b.image }, frame_type: 'first_frame' }];
  }

  try {
    const r = await fetch(BASE + '/videos', { method: 'POST', headers: upstreamHeaders(), body: JSON.stringify(body) });
    if (!r.ok) return send(res, r.status === 401 ? 502 : r.status, { error: await upstreamError(r) });
    const j = await r.json();
    if (!j.id) return send(res, 502, { error: 'The video service did not return a job id.' });
    return send(res, 202, { id: j.id, model });
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the video service.' });
  }
};
