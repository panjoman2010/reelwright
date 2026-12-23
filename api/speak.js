const { BASE, send, guard, upstreamHeaders, upstreamError } = require('./_lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return send(res, 405, { error: 'Use POST.' });
  }
  if (!guard(req, res)) return;

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const text = String(b.text || '').replace(/\s+/g, ' ').trim().slice(0, 1000);
  if (!text) return send(res, 400, { error: 'There is no text to speak.' });

  const model = process.env.TTS_MODEL || 'heygen/heygen-voice-1-turbo:free';
  const voiceEnv = process.env.TTS_VOICE;
  const defVoice = voiceEnv === 'none' ? '' : (voiceEnv || (model.startsWith('heygen/') ? 'nadine' : ''));
  const allowed = String(process.env.TTS_VOICES || '').split(',').map(x => x.trim()).filter(Boolean);
  const voice = b.voice && allowed.includes(String(b.voice)) ? String(b.voice) : defVoice;
  const body = { model, input: text, response_format: 'mp3' };
  if (voice) body.voice = voice;

  try {
    const r = await fetch(BASE + '/audio/speech', { method: 'POST', headers: upstreamHeaders(), body: JSON.stringify(body) });
    if (!r.ok) return send(res, r.status === 401 ? 502 : r.status, { error: await upstreamError(r) });
    const type = r.headers.get('content-type') || '';
    if (!/^audio\//.test(type)) return send(res, 502, { error: 'The voice service did not return audio.' });
    const buf = Buffer.from(await r.arrayBuffer());
    res.statusCode = 200;
    res.setHeader('Content-Type', type);
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Cache-Control', 'no-store');
    res.end(buf);
  } catch (e) {
    return send(res, 502, { error: 'Could not reach the voice service.' });
  }
};
