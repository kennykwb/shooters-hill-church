const {test,beforeEach} = require('node:test');
const assert = require('node:assert/strict');
const {createHash,createHmac} = require('node:crypto');
const handler = require('../api/staff-mail');
const password = 'test-only-high-entropy-password-123456789';
const origin = 'https://cog7dayshootershill.org';
let calls;
beforeEach(() => {
  process.env.RESEND_API_KEY = 'test-only-key';
  process.env.STAFF_MAIL_PASSWORD_HASH = createHash('sha256').update(password).digest('hex');
  process.env.STAFF_MAIL_SESSION_SECRET = 's'.repeat(64);
  calls=[];
  global.fetch=async (url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({data:[],has_more:false})};};
});
async function request(action='session',options={}) {
  const req={url:'/api/staff-mail/?action='+action,method:options.body?'POST':'GET',headers:{...(options.body?{origin,'content-type':'application/json'}:{}),...options.headers},body:options.body,socket:{remoteAddress:options.ip||'test'}};
  const res={headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.code=n;return this},json(data){this.data=data;return this}};
  await handler(req,res);return res;
}
async function login(){const r=await request('login',{body:{email:'info@cog7dayshootershill.org',password}});assert.equal(r.code,200);return {cookie:r.headers['Set-Cookie'].split(';')[0],csrf:r.data.csrf};}
test('unconfigured endpoint fails closed and never calls provider',async()=>{delete process.env.RESEND_API_KEY;assert.equal((await request('threads')).code,503);assert.equal(calls.length,0)});
test('anonymous, forged and cross-origin sessions cannot read mail',async()=>{assert.equal((await request('threads')).code,401);assert.equal((await request('threads',{headers:{cookie:'__Host-church_mail=fake.fake'}})).code,401);assert.equal((await request('threads',{headers:{origin:'https://evil.example'}})).code,403);assert.equal(calls.length,0)});
test('login rejects wrong mailbox and password without leaking credentials',async()=>{const r=await request('login',{body:{email:'admin@cog7dayshootershill.org',password}});assert.equal(r.code,401);assert.equal((await request('login',{body:{email:'info@cog7dayshootershill.org',password:'wrong'}})).code,401);assert.equal(calls.length,0)});
test('secure session and fixed inbox access with validated pagination',async()=>{const auth=await login(); const r=await request('threads&inbox=other',{headers:{cookie:auth.cookie}});assert.equal(r.code,200);assert.match(calls[0].url,/\/inboxes\/fe2a8e08-99ea-4291-af5a-0c7281f1140e\/threads/);assert.equal(r.headers['Cache-Control'],'private, no-store, max-age=0');assert.equal((await request('messages&thread=..%2F..',{headers:{cookie:auth.cookie}})).code,400);assert.equal((await request('threads&after=invalid',{headers:{cookie:auth.cookie}})).code,400)});
test('session cookie is HttpOnly Secure Strict and expires after one hour',async()=>{const r=await request('login',{body:{email:'info@cog7dayshootershill.org',password}});assert.match(r.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=3600/); const payload=Buffer.from(JSON.stringify({mailbox:'info@cog7dayshootershill.org',exp:1,csrf:'expired'})).toString('base64url');const sig=createHmac('sha256',process.env.STAFF_MAIL_SESSION_SECRET+process.env.STAFF_MAIL_PASSWORD_HASH).update(payload).digest('base64url');assert.equal((await request('threads',{headers:{cookie:'__Host-church_mail='+payload+'.'+sig}})).code,401)});
test('logout requires CSRF token and clears session cookie',async()=>{const auth=await login();assert.equal((await request('logout',{body:{},headers:{cookie:auth.cookie}})).code,401);const r=await request('logout',{body:{},headers:{cookie:auth.cookie,'x-csrf-token':auth.csrf}});assert.equal(r.code,200);assert.match(r.headers['Set-Cookie'],/Max-Age=0/)});
test('credential rotation invalidates issued sessions',async()=>{const auth=await login();process.env.STAFF_MAIL_PASSWORD_HASH='a'.repeat(64);assert.equal((await request('threads',{headers:{cookie:auth.cookie}})).code,401)});
test('provider errors are generic and never expose provider response or key',async()=>{const auth=await login();global.fetch=async()=>{throw new Error('secret upstream response')};const r=await request('threads',{headers:{cookie:auth.cookie}});assert.equal(r.code,502);assert.doesNotMatch(JSON.stringify(r.data),/secret|test-only-key/)});
test('unsupported methods, invalid JSON and folders are rejected',async()=>{const auth=await login();assert.equal((await request('threads&folder=secret',{headers:{cookie:auth.cookie}})).code,400);assert.equal((await request('login',{body:'{'})).code,400);assert.equal((await request('login',{body:{password},headers:{origin:'https://evil.example'}})).code,403)});
test('repeated failed logins are throttled per instance',async()=>{for(let i=0;i<5;i++) assert.equal((await request('login',{body:{password:'wrong'},ip:'throttled'})).code,401);assert.equal((await request('login',{body:{password:'wrong'},ip:'throttled'})).code,429)});
