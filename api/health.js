const { send, configured } = require('./_lib');

module.exports = (req, res) => {
  send(res, 200, {
    ok: configured(),
    tts: configured(),
    images: Boolean(process.env.APP_PASSWORD),
    model: process.env.VIDEO_MODEL || 'alibaba/wan-3.0',
    maxSeconds: Math.max(2, Number(process.env.MAX_SECONDS) || 10)
  });
};
