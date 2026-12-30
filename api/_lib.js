const crypto = require('crypto');

const BASE = 'https://openrouter.ai/api/v1';

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

// A wrong code is answered after a short pause, which makes guessing the password slow.
function deny(res) { setTimeout(() => send(res, 401, { error: 'Wrong access code.' }), 700); }

// Pasted keys often carry spaces, a line break, quotes or a leading "Bearer ". Clean them so they still work.
function apiKey() {
  let k = String(process.env.OPENROUTER_API_KEY || '').trim();
  k = k.replace(/^(authorization:\s*)?bearer\s+/i, '').replace(/^["'`]+|["'`]+$/g, '').replace(/\s+/g, '');
  return k;
}

const KEY_HELP = 'The server\'s OpenRouter key is not valid. In Vercel open Settings, then Environment Variables, and paste OPENROUTER_API_KEY again: the whole key, starting with sk-or-v1-, with no quotes or spaces. Then redeploy.';

function configured() {
  return Boolean(apiKey() && process.env.APP_PASSWORD);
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
    deny(res);
    return false;
  }
  if (!/^sk-or-/.test(apiKey())) {
    send(res, 503, { error: KEY_HELP });
    return false;
  }
  return true;
}

function upstreamHeaders() {
  return {
    Authorization: 'Bearer ' + apiKey(),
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
  if (r.status === 401 || r.status === 403 || /authenticat|auth cred|api key|user not found/i.test(msg)) return KEY_HELP;
  return msg;
}

const ID_RE = /^[A-Za-z0-9_-]{6,128}$/;

module.exports = { BASE, send, configured, apiKey, guard, upstreamHeaders, upstreamError, ID_RE };

// Lighter check for routes that never touch the OpenRouter key (image search).
function guardCode(req, res) {
  if (!process.env.APP_PASSWORD) {
    send(res, 503, { error: 'The server is missing APP_PASSWORD.' });
    return false;
  }
  if (!authorized(req)) {
    deny(res);
    return false;
  }
  return true;
}

module.exports.guardCode = guardCode;
