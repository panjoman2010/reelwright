const crypto = require('crypto');

const BASE = 'https://openrouter.ai/api/v1';

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function configured() {
  return Boolean(process.env.OPENROUTER_API_KEY && process.env.APP_PASSWORD);
}

function authorized(req) {
  const want = String(process.env.APP_PASSWORD || '');
  if (!want) return false;
  const given = String(req.headers['x-access-code'] || '');
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(want).digest();
  return crypto.timingSafeEqual(a, b);
}

// Returns true when the request may continue. Otherwise it has already replied.
function guard(req, res) {
  if (!configured()) {
    send(res, 503, { error: 'The server is missing OPENROUTER_API_KEY or APP_PASSWORD.' });
    return false;
  }
  if (!authorized(req)) {
    send(res, 401, { error: 'Wrong access code.' });
    return false;
  }
  return true;
}

function upstreamHeaders() {
  return {
    Authorization: 'Bearer ' + process.env.OPENROUTER_API_KEY,
    'Content-Type': 'application/json',
    'X-Title': 'Reelwright'
  };
}

async function upstreamError(r) {
  let msg = 'The video service returned ' + r.status + '.';
  try {
    const j = await r.json();
    const m = (j && j.error && (j.error.message || j.error)) || (j && j.message);
    if (typeof m === 'string' && m) msg = m.slice(0, 300);
  } catch (e) { /* keep the default message */ }
  return msg;
}

const ID_RE = /^[A-Za-z0-9_-]{6,128}$/;

module.exports = { BASE, send, configured, guard, upstreamHeaders, upstreamError, ID_RE };

// Lighter check for routes that never touch the OpenRouter key (image search).
function guardCode(req, res) {
  if (!process.env.APP_PASSWORD) {
    send(res, 503, { error: 'The server is missing APP_PASSWORD.' });
    return false;
  }
  if (!authorized(req)) {
    send(res, 401, { error: 'Wrong access code.' });
    return false;
  }
  return true;
}

module.exports.guardCode = guardCode;
