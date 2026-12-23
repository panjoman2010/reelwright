const { send, configured } = require('./_lib');

module.exports = (req, res) => {
  send(res, 200, {
    ok: configured(),
    tts: configured(),
    images: Boolean(process.env.APP_PASSWORD),
    voices: String(process.env.TTS_VOICES || '').split(',').map(x => x.trim()).filter(Boolean),
    voice: process.env.TTS_VOICE || (String(process.env.TTS_VOICES || '').split(',')[0] || '').trim() || undefined,
    model: process.env.VIDEO_MODEL || 'alibaba/wan-3.0',
    maxSeconds: Math.max(2, Number(process.env.MAX_SECONDS) || 10)
  });
};
