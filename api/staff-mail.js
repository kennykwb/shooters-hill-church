const { createHash, createHmac, randomBytes, timingSafeEqual, scrypt } = require('node:crypto');

const MAILBOX = 'info@cog7dayshootershill.org';
const ACCOUNTS = Object.freeze({
  [MAILBOX]:{inbox:'fe2a8e08-99ea-4291-af5a-0c7281f1140e',role:'info'},
  'pastor@cog7dayshootershill.org':{inbox:'ede2ef9c-575c-46ec-ba7f-ab3c66d5ccb4',role:'pastor'},
  'admin@cog7dayshootershill.org':{inbox:'b3d91c85-324a-431f-a448-1207b073e218',role:'admin'}
});
function account(email) { return Object.hasOwn(ACCOUNTS,email) ? ACCOUNTS[email] : null; }
const storage = require('../lib/staff-credentials');
const files = require('../lib/staff-attachments');
const access = require('../lib/staff-access');
const PUBLIC_ORIGIN = 'https://cog7dayshootershill.org';
const MAIL_ORIGIN = 'https://mail.cog7dayshootershill.org';
const COOKIE = '__Host-church_mail';
const TTL = 3600;
const attempts = new Map();
const idPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function equal(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function audit(event, result, mailbox) {
  // Do not log passwords, activation codes, request bodies, IPs, mail content or session tokens.
  console.info(JSON.stringify({category:'staff-mail-security',event,result,role:account(mailbox)?.role || 'unknown',at:new Date().toISOString()}));
}
function signature(value, mailbox, credential) {
  // Preserve existing info session signatures; other accounts have separate keys.
  const key = process.env.STAFF_MAIL_SESSION_SECRET + (mailbox === MAILBOX ? credential : ':' + mailbox + ':' + credential);
  return createHmac('sha256', key).update(value).digest('base64url');
}
async function credentialFor(mailbox) {
  if (mailbox === MAILBOX) return {hash:process.env.STAFF_MAIL_PASSWORD_HASH, pending:false};
  const a = account(mailbox);
  if (!a || !process.env.BLOB_READ_WRITE_TOKEN) throw new Error('Account storage unavailable');
  const saved = await storage.read(a.role);
  if (saved) {
    if (!scryptPattern.test(saved.hash)) throw new Error('Invalid credential');
    return {hash:saved.hash,pending:false};
  }
  const hash = process.env.STAFF_MAIL_TEMP_PASSWORD_HASH;
  const activation = process.env['STAFF_MAIL_ACTIVATION_'+a.role.toUpperCase()];
  if (!scryptPattern.test(hash || '') || !/^[a-f0-9]{64}$/.test(activation || '')) throw new Error('Account setup unavailable');
  return {hash,pending:true,activation};
}
function issueSession(res,mailbox,credential) {
  const data = {mailbox, exp:Math.floor(Date.now()/1000)+TTL, csrf:randomBytes(32).toString('base64url')};
  const payload = Buffer.from(JSON.stringify(data)).toString('base64url');
  cookie(res,payload+'.'+signature(payload,mailbox,credential),TTL);
  return res.status(200).json(data);
}
async function session(req) {
  const cookie = (req.headers.cookie || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='));
  if (!cookie || cookie.length > 2048) return null;
  const [payload, mac, extra] = cookie.slice(COOKIE.length + 1).split('.');
  if (extra || !payload || !mac || !/^[A-Za-z0-9_-]+$/.test(payload) || !/^[A-Za-z0-9_-]{43}$/.test(mac)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString());
    const now = Math.floor(Date.now() / 1000);
    if (!account(data.mailbox) || !Number.isInteger(data.exp) || data.exp <= now || data.exp > now + TTL || typeof data.csrf !== 'string') return null;
    const credential = await credentialFor(data.mailbox);
    if (credential.pending || !equal(signature(payload,data.mailbox,credential.hash),mac)) return null;
    return {...data,credential:credential.hash};
  } catch { return null; }
}
function cookie(res, token, age) {
  res.setHeader('Set-Cookie', `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${age}`);
}
const scryptPattern = /^scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/;
async function verifyPassword(password, stored = '') {
  if (password.length > 256) return false;
  if (!scryptPattern.test(stored)) return equal(createHash('sha256').update(password).digest('hex'), stored);
  const [, salt, expected] = stored.split('$');
  const actual = await new Promise((resolve,reject) => scrypt(password, Buffer.from(salt,'hex'), 32, {N:32768,r:8,p:3,maxmem:64*1024*1024}, (err,key) => err ? reject(err) : resolve(key)));
  return equal(actual.toString('hex'), expected);
}
async function hashPassword(password) {
  const salt = randomBytes(16);
  const actual = await new Promise((resolve,reject) => scrypt(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024},(err,key)=>err?reject(err):resolve(key)));
  return 'scrypt$'+salt.toString('hex')+'$'+actual.toString('hex');
}
function strongPassword(password) {
  return typeof password === 'string' && password.length >= 12 && password.length <= 128 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /[0-9]/.test(password) && /[^a-zA-Z0-9\s]/.test(password);
}
function configured() {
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
async function resend(mailbox, path, payload, key) {
  const response = await fetch('https://api.resend.com/inboxes/' + account(mailbox).inbox + path, {
    method: payload === undefined ? 'GET' : 'POST',
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, ...(payload === undefined ? {} : {'Content-Type':'application/json'}), ...(key ? {'Idempotency-Key':key} : {}) },
    ...(payload === undefined ? {} : {body:JSON.stringify(payload)}),
    signal: AbortSignal.timeout(payload?.attachments?.length ? 30000 : 12000), cache: 'no-store', redirect: 'error'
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
  const mailHost = req.headers.host === 'mail.cog7dayshootershill.org';
  const ORIGIN = mailHost ? MAIL_ORIGIN : PUBLIC_ORIGIN;
  // Pilot: keep the current entry point working until the protected hostname is tested.
  // Never accept an unsigned forwarded identity header.
  const accessIdentity = mailHost ? await access.identity(req.headers['cf-access-jwt-assertion']) : null;
  if (mailHost && !accessIdentity) return res.status(403).json({error:'Cloudflare verification required. Open the protected staff email portal.'});
  if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && req.headers.origin !== ORIGIN)) return res.status(403).json({error:'Request denied.'});
  const url = new URL(req.url, ORIGIN);
  const action = url.searchParams.get('action') || 'session';
  if (!configured()) return res.status(503).json({error:'Staff email setup is not complete. Please contact the church administrator.'});
  if (req.method === 'POST') {
    if (req.headers.origin !== ORIGIN || !/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return res.status(403).json({error:'Request denied.'});
    let body;
    try {
      const maxBody = action === 'upload-attachment' ? 2800000 : ['send','reply'].includes(action) ? 96000 : 4096;
      if (Number(req.headers['content-length']) > maxBody) throw new Error();
      const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});
      if (Buffer.byteLength(raw, 'utf8') > maxBody) throw new Error();
      body = JSON.parse(raw);
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    } catch { return res.status(400).json({error:'Invalid request.'}); }
    if (action === 'login' || action === 'activate') {
      const now = Date.now();
      for (const [ip, item] of attempts) if (item.until < now) attempts.delete(ip);
      const ip = String(req.headers['x-vercel-forwarded-for'] || req.socket?.remoteAddress || 'unknown');
      const attempt = attempts.get(ip) || {count:0, until:now + 15 * 60000};
      if (attempt.count >= 5 || attempts.size > 10000) { audit('authentication','throttled'); res.setHeader('Retry-After', '900'); return res.status(429).json({error:'Too many attempts. Please try again in 15 minutes.'}); }
      attempt.count++; attempts.set(ip, attempt);
      const password = typeof body.password === 'string' ? body.password : '';
      const mailbox = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!account(mailbox) || (mailHost && !access.allowed(accessIdentity,account(mailbox).role))) { audit('authentication','denied'); return res.status(401).json({error:'Email or password is incorrect.'}); }
      try {
        const credential = await credentialFor(mailbox);
        if (!(await verifyPassword(password,credential.hash))) { audit('authentication','denied',mailbox); return res.status(401).json({error:'Email or password is incorrect.'}); }
        if (action === 'activate') {
          if (!credential.pending || typeof body.activation !== 'string' || body.activation.length > 128 || !equal(createHash('sha256').update(body.activation.trim()).digest('hex'),credential.activation)) return res.status(401).json({error:'Activation credentials are incorrect or already used.'});
          if (!strongPassword(body.newPassword) || body.newPassword === password) return res.status(400).json({error:'Choose a different password with at least 12 characters, uppercase, lowercase, number and symbol.'});
          const hash = await hashPassword(body.newPassword);
          // Create-only write: even simultaneous activation attempts cannot replace a chosen password.
          await storage.create(account(mailbox).role,{hash});
          audit('activation','completed',mailbox);
          attempts.delete(ip);
          return issueSession(res,mailbox,hash);
        }
        if (credential.pending) { audit('activation','required',mailbox); return res.status(200).json({setupRequired:true,mailbox}); }
        audit('authentication','success',mailbox);
        attempts.delete(ip);
        return issueSession(res,mailbox,credential.hash);
      } catch { audit('authentication','unavailable',mailbox); return res.status(503).json({error:'Account setup or sign-in is temporarily unavailable. Contact the administrator if this continues.'}); }
    }
    const data = await session(req);
    if (!data || (mailHost && !access.allowed(accessIdentity,account(data.mailbox).role)) || !equal(req.headers['x-csrf-token'], data.csrf)) return res.status(401).json({error:'Please sign in again.'});
    if (action === 'logout') { audit('logout','success',data.mailbox); cookie(res, '', 0); return res.status(200).json({ok:true}); }
    if (action === 'upload-attachment') {
      if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({error:'Attachment storage is unavailable.'});
      try { return res.status(200).json(await files.stage(data,body)); }
      catch { return res.status(400).json({error:'Attachment upload failed. Check file type and the 10 MB total limit, then retry.'}); }
    }
    if (action === 'send' || action === 'reply') {
      let payload, staged;
      try { payload = sendInput(body, action === 'reply'); if(body.attachments!==undefined) files.manifest(body.attachments); }
      catch { return res.status(400).json({error:'Check recipients, message and the 10 MB attachment limit.'}); }
      if(body.attachments?.length) {
        try { staged=await files.collect(data,body.key,body.attachments);payload.attachments=staged.attachments; }
        catch {return res.status(400).json({error:'Could not prepare attachments. Select the files again and retry.'});}
      }
      // Stable key, bound to exact content, prevents duplicates on network retries.
      const key = 'church-' + account(data.mailbox).role + '-' + body.key + '-' + createHash('sha256').update(JSON.stringify({action,payload,thread:body.thread,email:body.email})).digest('hex').slice(0,24);
      try {
        let sent;
        if (action === 'reply') {
          sent = await resend(data.mailbox,'/threads/' + body.thread + '/emails/' + body.email + '/reply', payload, key);
        } else {
          const draft = await resend(data.mailbox,'/drafts', payload, key + '-draft');
          if (!idPattern.test(draft.id || '')) throw new Error('Invalid provider receipt');
          sent = await resend(data.mailbox,'/drafts/' + draft.id + '/send', {}, key + '-send');
        }
        if (!idPattern.test(sent.id || '')) throw new Error('Invalid provider receipt');
        if(staged?.paths.length) {try {await files.blobs.del(staged.paths);} catch { /* A successful send remains successful if staging cleanup fails. */ }}
        audit('outbound-mail','accepted',data.mailbox);
        return res.status(200).json({id:sent.id, receipt:signature('delivery:' + sent.id,data.mailbox,data.credential), status:'accepted'});
      } catch { audit('outbound-mail','unconfirmed',data.mailbox); return res.status(502).json({error:'Sending could not be confirmed. Retry the unchanged message to avoid duplicate delivery. Check domain verification and the Sent folder.'}); }
    }
    return res.status(400).json({error:'Unknown action.'});
  }
  const data = await session(req);
  if (!data || (mailHost && !access.allowed(accessIdentity,account(data.mailbox).role))) return res.status(401).json({error:'Please sign in.'});
  if (action === 'session') return res.status(200).json({mailbox:data.mailbox,exp:data.exp,csrf:data.csrf});
  if (action === 'delivery') {
    const id = url.searchParams.get('id'), receipt = url.searchParams.get('receipt');
    if (!idPattern.test(id || '') || !equal(signature('delivery:' + id,data.mailbox,data.credential), receipt)) return res.status(403).json({error:'Delivery receipt not valid.'});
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
      return res.status(200).json(await resend(data.mailbox,'/threads?' + query));
    }
    if (action === 'messages') {
      const thread = url.searchParams.get('thread');
      if (!idPattern.test(thread || '')) return res.status(400).json({error:'Invalid conversation.'});
      return res.status(200).json(await resend(data.mailbox,'/threads/' + thread + '/emails?' + query));
    }
    return res.status(400).json({error:'Unknown action.'});
  } catch { return res.status(502).json({error:'Mail is temporarily unavailable. Please try again shortly.'}); }
};
