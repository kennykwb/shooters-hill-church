const { createHash, createHmac, randomBytes, timingSafeEqual, scrypt } = require('node:crypto');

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
const scryptPattern = /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/;
async function verifyPassword(password) {
  const stored = process.env.STAFF_MAIL_PASSWORD_HASH || '';
  if (password.length > 256) return false;
  if (!scryptPattern.test(stored)) return equal(createHash('sha256').update(password).digest('hex'), stored);
  const [, salt, expected] = stored.split('
  return Boolean(process.env.RESEND_API_KEY && (/^[a-f0-9]{64}$/.test(process.env.STAFF_MAIL_PASSWORD_HASH || '') || scryptPattern.test(process.env.STAFF_MAIL_PASSWORD_HASH || '')) && process.env.STAFF_MAIL_SESSION_SECRET?.length >= 43);
}
const addressPattern = /^[^\s@,<>;]+@[^\s@,<>;]+\.[^\s@,<>;]+$/;
function recipientList(value) {
  if (!Array.isArray(value) || value.length > 10 || value.some(v => typeof v !== 'string' || v.length > 254 || !addressPattern.test(v))) throw new Error('Invalid recipients.');
  return [...new Set(value)];
}
function sendInput(body, reply) {
  if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 20000 || !idPattern.test(body.key || '')) throw new Error('Invalid message.');
  const cc = recipientList(body.cc || []), bcc = recipientList(body.bcc || []);
  if (reply) {
    if (!idPattern.test(body.thread || '') || !idPattern.test(body.email || '') || cc.length + bcc.length > 9) throw new Error('Invalid reply.');
    return {text:body.text, cc, bcc};
  }
  const to = recipientList(body.to || []);
  if (!to.length || to.length + cc.length + bcc.length > 10 || typeof body.subject !== 'string' || !body.subject.trim() || body.subject.length > 200 || /[\r\n]/.test(body.subject)) throw new Error('Invalid message.');
  return {to, cc, bcc, subject:body.subject.trim(), text:body.text};
}
async function resend(path, payload, key) {
  const response = await fetch('https://api.resend.com/inboxes/' + INBOX + path, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, ...(payload === undefined ? {} : {'Content-Type':'application/json'}), ...(key ? {'Idempotency-Key':key} : {}) },
    ...(payload === undefined ? {} : {body:JSON.stringify(payload)}),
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
      const maxBody = ['send','reply'].includes(action) ? 96000 : 4096;
      if (Number(req.headers['content-length']) > maxBody) throw new Error();
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      if (Buffer.byteLength(raw, 'utf8') > maxBody) throw new Error();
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
      if (body.email !== MAILBOX || !(await verifyPassword(password))) return res.status(401).json({error:'Email or password is incorrect.'});
      attempts.delete(ip);
      const data = {mailbox:MAILBOX, exp:Math.floor(now / 1000) + TTL, csrf:randomBytes(32).toString('base64url')};
      const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
      cookie(res, payload + '.' + signature(payload), TTL);
      return res.status(200).json(data);
    }
    const data = session(req);
    if (!data || !equal(req.headers['x-csrf-token'], data.csrf)) return res.status(401).json({error:'Please sign in again.'});
    if (action === 'logout') { cookie(res, '', 0); return res.status(200).json({ok:true}); }
    if (action === 'send' || action === 'reply') {
      let payload;
      try { payload = sendInput(body, action === 'reply'); }
      catch { return res.status(400).json({error:'Check recipients, subject and message length.'}); }
      // Stable key, bound to exact content, prevents duplicates on network retries.
      const key = 'church-' + body.key + '-' + createHash('sha256').update(JSON.stringify({action,payload,thread:body.thread,email:body.email})).digest('hex').slice(0,24);
      try {
        let sent;
        if (action === 'reply') {
          sent = await resend('/threads/' + body.thread + '/emails/' + body.email + '/reply', payload, key);
        } else {
          const draft = await resend('/drafts', payload, key + '-draft');
          if (!idPattern.test(draft.id || '')) throw new Error('Invalid provider receipt');
          sent = await resend('/drafts/' + draft.id + '/send', {}, key + '-send');
        }
        if (!idPattern.test(sent.id || '')) throw new Error('Invalid provider receipt');
        return res.status(200).json({id:sent.id, receipt:signature('delivery:' + sent.id), status:'accepted'});
      } catch { return res.status(502).json({error:'Sending could not be confirmed. Retry the unchanged message to avoid duplicate delivery. Check domain verification and the Sent folder.'}); }
    }
    return res.status(400).json({error:'Unknown action.'});
  }
  const data = session(req);
  if (!data) return res.status(401).json({error:'Please sign in.'});
  if (action === 'session') return res.status(200).json(data);
  if (action === 'delivery') {
    const id = url.searchParams.get('id'), receipt = url.searchParams.get('receipt');
    if (!idPattern.test(id || '') || !equal(signature('delivery:' + id), receipt)) return res.status(403).json({error:'Delivery receipt not valid.'});
    try {
      const response = await fetch('https://api.resend.com/emails/' + id, {headers:{Authorization:'Bearer ' + process.env.RESEND_API_KEY},signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error'});
      if (!response.ok) return res.status(200).json({status:'unknown'});
      const result = await response.json();
      const allowed = ['sent','delivered','delivery_delayed','bounced','complained','failed','opened','clicked','scheduled','canceled','suppressed'];
      return res.status(200).json({status:allowed.includes(result.last_event) ? result.last_event : 'unknown'});
    } catch { return res.status(200).json({status:'unknown'}); }
  }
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
);
  const actual = await new Promise((resolve,reject) => scrypt(password, Buffer.from(salt,'hex'), 32, {N:32768,r:8,p:3,maxmem:64*1024*1024}, (err,key) => err ? reject(err) : resolve(key)));
  return equal(actual.toString('hex'), expected);
}
function configured() {
  return Boolean(process.env.RESEND_API_KEY && /^[a-f0-9]{64}$/.test(process.env.STAFF_MAIL_PASSWORD_HASH || '') && process.env.STAFF_MAIL_SESSION_SECRET?.length >= 43);
}
const addressPattern = /^[^\s@,<>;]+@[^\s@,<>;]+\.[^\s@,<>;]+$/;
function recipientList(value) {
  if (!Array.isArray(value) || value.length > 10 || value.some(v => typeof v !== 'string' || v.length > 254 || !addressPattern.test(v))) throw new Error('Invalid recipients.');
  return [...new Set(value)];
}
function sendInput(body, reply) {
  if (typeof body.text !== 'string' || !body.text.trim() || body.text.length > 20000 || !idPattern.test(body.key || '')) throw new Error('Invalid message.');
  const cc = recipientList(body.cc || []), bcc = recipientList(body.bcc || []);
  if (reply) {
    if (!idPattern.test(body.thread || '') || !idPattern.test(body.email || '') || cc.length + bcc.length > 9) throw new Error('Invalid reply.');
    return {text:body.text, cc, bcc};
  }
  const to = recipientList(body.to || []);
  if (!to.length || to.length + cc.length + bcc.length > 10 || typeof body.subject !== 'string' || !body.subject.trim() || body.subject.length > 200 || /[\r\n]/.test(body.subject)) throw new Error('Invalid message.');
  return {to, cc, bcc, subject:body.subject.trim(), text:body.text};
}
async function resend(path, payload, key) {
  const response = await fetch('https://api.resend.com/inboxes/' + INBOX + path, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, ...(payload === undefined ? {} : {'Content-Type':'application/json'}), ...(key ? {'Idempotency-Key':key} : {}) },
    ...(payload === undefined ? {} : {body:JSON.stringify(payload)}),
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
      const maxBody = ['send','reply'].includes(action) ? 96000 : 4096;
      if (Number(req.headers['content-length']) > maxBody) throw new Error();
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      if (Buffer.byteLength(raw, 'utf8') > maxBody) throw new Error();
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
    if (action === 'send' || action === 'reply') {
      let payload;
      try { payload = sendInput(body, action === 'reply'); }
      catch { return res.status(400).json({error:'Check recipients, subject and message length.'}); }
      // Stable key, bound to exact content, prevents duplicates on network retries.
      const key = 'church-' + body.key + '-' + createHash('sha256').update(JSON.stringify({action,payload,thread:body.thread,email:body.email})).digest('hex').slice(0,24);
      try {
        let sent;
        if (action === 'reply') {
          sent = await resend('/threads/' + body.thread + '/emails/' + body.email + '/reply', payload, key);
        } else {
          const draft = await resend('/drafts', payload, key + '-draft');
          if (!idPattern.test(draft.id || '')) throw new Error('Invalid provider receipt');
          sent = await resend('/drafts/' + draft.id + '/send', {}, key + '-send');
        }
        if (!idPattern.test(sent.id || '')) throw new Error('Invalid provider receipt');
        return res.status(200).json({id:sent.id, receipt:signature('delivery:' + sent.id), status:'accepted'});
      } catch { return res.status(502).json({error:'Sending could not be confirmed. Retry the unchanged message to avoid duplicate delivery. Check domain verification and the Sent folder.'}); }
    }
    return res.status(400).json({error:'Unknown action.'});
  }
  const data = session(req);
  if (!data) return res.status(401).json({error:'Please sign in.'});
  if (action === 'session') return res.status(200).json(data);
  if (action === 'delivery') {
    const id = url.searchParams.get('id'), receipt = url.searchParams.get('receipt');
    if (!idPattern.test(id || '') || !equal(signature('delivery:' + id), receipt)) return res.status(403).json({error:'Delivery receipt not valid.'});
    try {
      const response = await fetch('https://api.resend.com/emails/' + id, {headers:{Authorization:'Bearer ' + process.env.RESEND_API_KEY},signal:AbortSignal.timeout(12000),cache:'no-store',redirect:'error'});
      if (!response.ok) return res.status(200).json({status:'unknown'});
      const result = await response.json();
      const allowed = ['sent','delivered','delivery_delayed','bounced','complained','failed','opened','clicked','scheduled','canceled','suppressed'];
      return res.status(200).json({status:allowed.includes(result.last_event) ? result.last_event : 'unknown'});
    } catch { return res.status(200).json({status:'unknown'}); }
  }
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
