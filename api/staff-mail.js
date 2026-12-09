const { createHash, createHmac, randomBytes, timingSafeEqual } = require('node:crypto');

const MAILBOX = 'info@cog7dayshootershill.org';
const INBOX = 'fe2a8e08-99ea-4291-af5a-0c7281f1140e';
const ORIGIN = 'https://cog7dayshootershill.org';
const COOKIE = '__Host-church_mail';
const TTL = 3600;
const attempts = new Map();
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function equal(a, b) {
  const x = Buffer.from(a || ''), y = Buffer.from(b || '');
  return x.length === y.length && timingSafeEqual(x, y);
}
function signature(value) {
  // Rotating either credential invalidates existing sessions.
  return createHmac('sha256', process.env.STAFF_MAIL_SESSION_SECRET + process.env.STAFF_MAIL_PASSWORD_HASH)
    .update(value).digest('base64url');
}
function session(req) {
  const cookie = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  if (!cookie || cookie.length > 2048) return null;
  const [payload, mac, extra] = cookie.slice(COOKIE.length + 1).split('.');
  if (extra || !payload || !mac || !equal(signature(payload), mac)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const now = Math.floor(Date.now() / 1000);
    return data.mailbox === MAILBOX && Number.isInteger(data.exp) && data.exp > now && data.exp <= now + TTL && typeof data.csrf === 'string' ? data : null;
  } catch { return null; }
}
function cookie(res, token, age) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`);
}
function configured() {
  return Boolean(process.env.RESEND_API_KEY && /^[a-f0-9]{64}$/.test(process.env.STAFF_MAIL_PASSWORD_HASH || '') && process.env.STAFF_MAIL_SESSION_SECRET?.length >= 43);
}
async function resend(path) {
  const response = await fetch('https://api.resend.com/inboxes/' + INBOX + path, {
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY },
    signal: AbortSignal.timeout(12000), cache: 'no-store', redirect: 'error'
  });
  if (!response.ok) throw new Error('Mail provider unavailable');
  return response.json();
}
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Vary', 'Cookie');
  if (!['GET', 'POST'].includes(req.method)) { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({error:'Method not allowed.'}); }
  if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && req.headers.origin !== ORIGIN)) return res.status(403).json({error:'Request denied.'});
  const url = new URL(req.url, ORIGIN);
  const action = url.searchParams.get('action') || 'session';
  if (!configured()) return res.status(503).json({error:'Staff email setup is not complete. Please contact the church administrator.'});
  if (req.method === 'POST') {
    if (req.headers.origin !== ORIGIN || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(403).json({error:'Request denied.'});
    let body;
    try {
      if (Number(req.headers['content-length']) > 4096) throw new Error();
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      if (raw.length > 4096) throw new Error();
      body = JSON.parse(raw);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    } catch { return res.status(400).json({error:'Invalid request.'}); }
    if (action === 'login') {
      const now = Date.now();
      for (const [ip, item] of attempts) if (item.until < now) attempts.delete(ip);
      const ip = String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown');
      const attempt = attempts.get(ip) || {count:0, until:now + 15 * 60000};
      if (attempt.count >= 5 || attempts.size > 10000) { res.setHeader('Retry-After', '900'); return res.status(429).json({error:'Too many attempts. Please try again in 15 minutes.'}); }
      attempt.count++; attempts.set(ip, attempt);
      const password = typeof body.password === 'string' ? body.password : '';
      const hash = createHash('sha256').update(password).digest('hex');
      if (body.email !== MAILBOX || !equal(hash, process.env.STAFF_MAIL_PASSWORD_HASH)) return res.status(401).json({error:'Email or password is incorrect.'});
      attempts.delete(ip);
      const data = {mailbox:MAILBOX, exp:Math.floor(now / 1000) + TTL, csrf:randomBytes(32).toString('base64url')};
      const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
      cookie(res, payload + '.' + signature(payload), TTL);
      return res.status(200).json(data);
    }
    const data = session(req);
    if (!data || !equal(req.headers['x-csrf-token'], data.csrf)) return res.status(401).json({error:'Please sign in again.'});
    if (action === 'logout') { cookie(res, '', 0); return res.status(200).json({ok:true}); }
    return res.status(400).json({error:'Unknown action.'});
  }
  const data = session(req);
  if (!data) return res.status(401).json({error:'Please sign in.'});
  if (action === 'session') return res.status(200).json(data);
  const after = url.searchParams.get('after');
  if (after && !idPattern.test(after)) return res.status(400).json({error:'Invalid page.'});
  const query = new URLSearchParams({limit:'20'});
  if (after) query.set('after', after);
  try {
    if (action === 'threads') {
      const folder = url.searchParams.get('folder') || 'inbox';
      if (!['inbox','sent','archive','spam','trash'].includes(folder)) return res.status(400).json({error:'Invalid folder.'});
      query.set('folders', folder);
      return res.status(200).json(await resend('/threads?' + query));
    }
    if (action === 'messages') {
      const thread = url.searchParams.get('thread');
      if (!idPattern.test(thread || '')) return res.status(400).json({error:'Invalid conversation.'});
      return res.status(200).json(await resend('/threads/' + thread + '/emails?' + query));
    }
    return res.status(400).json({error:'Unknown action.'});
  } catch { return res.status(502).json({error:'Mail is temporarily unavailable. Please try again shortly.'}); }
};
