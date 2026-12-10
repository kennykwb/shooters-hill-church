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
test('login rejects wrong mailbox and password without leaking credentials',async()=>{const r=await request('login',{body:{email:'unknown@cog7dayshootershill.org',password}});assert.equal(r.code,401);assert.equal((await request('login',{body:{email:'info@cog7dayshootershill.org',password:'wrong'}})).code,401);assert.equal(calls.length,0)});
test('secure session and fixed inbox access with validated pagination',async()=>{const auth=await login(); const r=await request('threads&inbox=other',{headers:{cookie:auth.cookie}});assert.equal(r.code,200);assert.match(calls[0].url,/\/inboxes\/fe2a8e08-99ea-4291-af5a-0c7281f1140e\/threads/);assert.equal(r.headers['Cache-Control'],'private, no-store, max-age=0');assert.equal((await request('messages&thread=..%2F..',{headers:{cookie:auth.cookie}})).code,400);assert.equal((await request('threads&after=invalid',{headers:{cookie:auth.cookie}})).code,400)});
test('session cookie is HttpOnly Secure Strict and expires after one hour',async()=>{const r=await request('login',{body:{email:'info@cog7dayshootershill.org',password}});assert.match(r.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict; Path=\/; Max-Age=3600/); const payload=Buffer.from(JSON.stringify({mailbox:'info@cog7dayshootershill.org',exp:1,csrf:'expired'})).toString('base64url');const sig=createHmac('sha256',process.env.STAFF_MAIL_SESSION_SECRET+process.env.STAFF_MAIL_PASSWORD_HASH).update(payload).digest('base64url');assert.equal((await request('threads',{headers:{cookie:'__Host-church_mail='+payload+'.'+sig}})).code,401)});
test('logout requires CSRF token and clears session cookie',async()=>{const auth=await login();assert.equal((await request('logout',{body:{},headers:{cookie:auth.cookie}})).code,401);const r=await request('logout',{body:{},headers:{cookie:auth.cookie,'x-csrf-token':auth.csrf}});assert.equal(r.code,200);assert.match(r.headers['Set-Cookie'],/Max-Age=0/)});
test('credential rotation invalidates issued sessions',async()=>{const auth=await login();process.env.STAFF_MAIL_PASSWORD_HASH='a'.repeat(64);assert.equal((await request('threads',{headers:{cookie:auth.cookie}})).code,401)});
test('provider errors are generic and never expose provider response or key',async()=>{const auth=await login();global.fetch=async()=>{throw new Error('secret upstream response')};const r=await request('threads',{headers:{cookie:auth.cookie}});assert.equal(r.code,502);assert.doesNotMatch(JSON.stringify(r.data),/secret|test-only-key/)});
test('unsupported methods, invalid JSON and folders are rejected',async()=>{const auth=await login();assert.equal((await request('threads&folder=secret',{headers:{cookie:auth.cookie}})).code,400);assert.equal((await request('login',{body:'{'})).code,400);assert.equal((await request('login',{body:{password},headers:{origin:'https://evil.example'}})).code,403)});
test('repeated failed logins are throttled per instance',async()=>{for(let i=0;i<5;i++) assert.equal((await request('login',{body:{password:'wrong'},ip:'throttled'})).code,401);assert.equal((await request('login',{body:{password:'wrong'},ip:'throttled'})).code,429)});

const draftId='11111111-1111-4111-8111-111111111111', sentId='22222222-2222-4222-8222-222222222222', threadId='33333333-3333-4333-8333-333333333333';
const mail={key:'44444444-4444-4444-8444-444444444444',to:['person@example.com'],subject:'Test message',text:'Test body'};
function writeAuth(a){return {cookie:a.cookie,'x-csrf-token':a.csrf};}
test('send cannot be invoked anonymously or without CSRF',async()=>{const a=await login();assert.equal((await request('send',{body:mail})).code,401);assert.equal((await request('send',{body:mail,headers:{cookie:a.cookie}})).code,401);assert.equal(calls.length,0)});
test('send validates recipients and rejects header injection',async()=>{const a=await login();for(const input of [{...mail,to:['bad']},{...mail,subject:'bad\nheader'},{...mail,key:'bad'},{...mail,text:''}])assert.equal((await request('send',{body:input,headers:writeAuth(a)})).code,400);assert.equal(calls.length,0)});
test('compose creates and sends a draft using the fixed inbox, then signs delivery receipt',async()=>{const a=await login();global.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>url.endsWith('/drafts')?{id:draftId}:url.endsWith('/send')?{id:sentId}:{last_event:'delivered'}}};const r=await request('send',{body:mail,headers:writeAuth(a)});assert.equal(r.code,200);assert.equal(r.data.status,'accepted');assert.equal(calls.length,2);assert.match(calls[0].url,/\/inboxes\/fe2a8e08-99ea-4291-af5a-0c7281f1140e\/drafts$/);assert.equal(calls[0].options.method,'POST');assert.equal(JSON.parse(calls[0].options.body).text,mail.text);assert.match(calls[1].url,new RegExp(draftId+'/send$'));const keys=calls.map(x=>x.options.headers['Idempotency-Key']);await request('send',{body:mail,headers:writeAuth(a)});assert.deepEqual(calls.slice(2).map(x=>x.options.headers['Idempotency-Key']),keys);const result=await request('delivery&id='+sentId+'&receipt='+encodeURIComponent(r.data.receipt),{headers:{cookie:a.cookie}});assert.equal(result.data.status,'delivered');assert.equal((await request('delivery&id='+draftId+'&receipt='+encodeURIComponent(r.data.receipt),{headers:{cookie:a.cookie}})).code,403)});
test('reply uses the fixed thread and rejects invalid identifiers',async()=>{const a=await login();global.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>({id:sentId})}};const body={key:mail.key,text:'Reply',thread:threadId,email:draftId};assert.equal((await request('reply',{body:{...body,thread:'../bad'},headers:writeAuth(a)})).code,400);const r=await request('reply',{body,headers:writeAuth(a)});assert.equal(r.code,200);assert.match(calls[0].url,new RegExp('/threads/'+threadId+'/emails/'+draftId+'/reply$'));assert.equal(JSON.parse(calls[0].options.body).text,'Reply')});

test('salted scrypt password works and old password is rejected',async()=>{const {scryptSync,randomBytes}=require('node:crypto');const salt=randomBytes(16);const p='mock-new-password-only';process.env.STAFF_MAIL_PASSWORD_HASH='scrypt$'+salt.toString('hex')+'$'+scryptSync(p,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex');assert.equal((await request('login',{body:{email:'info@cog7dayshootershill.org',password}})).code,401);assert.equal((await request('login',{body:{email:'info@cog7dayshootershill.org',password:p}})).code,200)});

test('separate accounts require activation and isolate mailbox access',async()=>{
  const storage=require('../lib/staff-credentials');
  const {scryptSync,randomBytes}=require('node:crypto');
  const oldRead=storage.read,oldCreate=storage.create;
  const saved=new Map(),salt=randomBytes(16),temporary='mock-temp-only';
  const env=['BLOB_READ_WRITE_TOKEN','STAFF_MAIL_TEMP_PASSWORD_HASH','STAFF_MAIL_ACTIVATION_PASTOR','STAFF_MAIL_ACTIVATION_ADMIN'];
  try {
    process.env.BLOB_READ_WRITE_TOKEN='mock-only';
    process.env.STAFF_MAIL_TEMP_PASSWORD_HASH='scrypt$'+salt.toString('hex')+'$'+scryptSync(temporary,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex');
    process.env.STAFF_MAIL_ACTIVATION_PASTOR=createHash('sha256').update('mock-pastor-activation').digest('hex');
    process.env.STAFF_MAIL_ACTIVATION_ADMIN=createHash('sha256').update('mock-admin-activation').digest('hex');
    storage.read=async role=>saved.get(role)||null;
    storage.create=async(role,credential)=>{if(saved.has(role))throw Error('exists');saved.set(role,credential)};
    const pastor='pastor@cog7dayshootershill.org',admin='admin@cog7dayshootershill.org',newPastor='Pastor-Mock!1234',newAdmin='Admin-Mock!5678';
    const pending=await request('login',{body:{email:pastor,password:temporary},ip:'pastor-start'});
    assert.equal(pending.code,200);assert.equal(pending.data.setupRequired,true);assert.equal(pending.headers['Set-Cookie'],undefined);
    assert.equal((await request('threads')).code,401);
    const activation={email:pastor,password:temporary,activation:'mock-pastor-activation',newPassword:newPastor};
    assert.equal((await request('activate',{body:{...activation,activation:'bad'},ip:'invalid-activation'})).code,401);
    assert.equal((await request('activate',{body:{...activation,newPassword:'weak'},ip:'weak-activation'})).code,400);
    const pa=await request('activate',{body:activation,ip:'pastor-activate'});assert.equal(pa.code,200);assert.equal(pa.data.mailbox,pastor);
    const pc=pa.headers['Set-Cookie'].split(';')[0];
    const session=await request('session',{headers:{cookie:pc}});assert.equal(session.data.mailbox,pastor);assert.equal(session.data.credential,undefined);
    assert.equal((await request('threads&inbox=b3d91c85-324a-431f-a448-1207b073e218',{headers:{cookie:pc}})).code,200);assert.match(calls.at(-1).url,/ede2ef9c-575c-46ec-ba7f-ab3c66d5ccb4/);
    assert.equal((await request('login',{body:{email:pastor,password:temporary},ip:'pastor-old'})).code,401);
    assert.equal((await request('activate',{body:activation,ip:'pastor-replay'})).code,401);
    assert.equal((await request('login',{body:{email:pastor,password:newPastor},ip:'pastor-new'})).code,200);
    const aa=await request('activate',{body:{email:admin,password:temporary,activation:'mock-admin-activation',newPassword:newAdmin},ip:'admin-activate'});
    assert.equal(aa.code,200);const ac=aa.headers['Set-Cookie'].split(';')[0];
    assert.equal((await request('threads',{headers:{cookie:ac}})).code,200);assert.match(calls.at(-1).url,/b3d91c85-324a-431f-a448-1207b073e218/);
    assert.equal((await request('login',{body:{email:admin,password:newPastor},ip:'wrong-account'})).code,401);
    global.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>url.endsWith('/drafts')?{id:draftId}:{id:sentId}}};
    const sent=await request('send',{body:mail,headers:{cookie:pc,'x-csrf-token':pa.data.csrf}});assert.equal(sent.code,200);assert.match(calls.at(-1).url,/ede2ef9c-575c-46ec-ba7f-ab3c66d5ccb4/);
    assert.equal((await request('delivery&id='+sentId+'&receipt='+encodeURIComponent(sent.data.receipt),{headers:{cookie:ac}})).code,403);
    storage.read=async()=>{throw Error('unavailable')};assert.equal((await request('login',{body:{email:pastor,password:temporary},ip:'storage-down'})).code,503);
    assert.equal((await request('threads',{headers:{cookie:pc}})).code,401);
    const info=await login();assert.equal((await request('threads',{headers:{cookie:info.cookie}})).code,200);assert.match(calls.at(-1).url,/fe2a8e08-99ea-4291-af5a-0c7281f1140e/);
  } finally {storage.read=oldRead;storage.create=oldCreate;for(const k of env)delete process.env[k];}
});

test('attachment upload is authenticated, bounded and isolated; files are reassembled for send and reply',async()=>{
  const files=require('../lib/staff-attachments'),store=new Map(),old={...files.blobs};
  const key=mail.key, fileId='55555555-5555-4555-8555-555555555555';
  const auth=await login(), headers=writeAuth(auth);
  process.env.BLOB_READ_WRITE_TOKEN='mock-only';
  try {
    files.blobs.put=async(p,b)=>store.set(p,Buffer.from(b));
    files.blobs.get=async p=>{if(!store.has(p))throw Error('missing');return store.get(p)};
    files.blobs.del=async paths=>{for(const p of paths)store.delete(p)};
    const big=Buffer.alloc(10000000,77), f={id:fileId,filename:'church-report.pdf',size:big.length,contentType:'application/pdf'};
    const initial={key,files:[f],fileId,index:0,content:big.subarray(0,files.CHUNK).toString('base64')};
    assert.equal((await request('upload-attachment',{body:initial})).code,401);
    assert.equal((await request('upload-attachment',{body:initial,headers:{cookie:auth.cookie}})).code,401);
    assert.equal((await request('upload-attachment',{body:{...initial,files:[{...f,size:10000001}]},headers})).code,400);
    assert.equal((await request('upload-attachment',{body:{...initial,files:[f,{...f,id:'66666666-6666-4666-8666-666666666666',size:1}]},headers})).code,400);
    assert.equal((await request('upload-attachment',{body:{...initial,files:[{...f,filename:'unsafe.exe'}]},headers})).code,400);
    assert.equal((await request('upload-attachment',{body:{...initial,content:'YQ=='},headers})).code,400);
    const parts=[];
    for(let index=0;index<5;index++){
      const r=await request('upload-attachment',{body:{...initial,index,content:big.subarray(index*files.CHUNK,(index+1)*files.CHUNK).toString('base64')},headers});
      assert.equal(r.code,200);parts.push(r.data);
    }
    const attachment={...f,parts};
    const other=await login();
    assert.equal((await request('send',{body:{...mail,attachments:[attachment]},headers:writeAuth(other)})).code,400);
    assert.equal((await request('send',{body:{...mail,attachments:[{...attachment,filename:'changed.pdf'}]},headers})).code,400);
    assert.equal((await request('send',{body:{...mail,attachments:[{...attachment,parts:parts.slice(0,4)}]},headers})).code,400);
    assert.equal(calls.length,0);
    global.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>url.endsWith('/drafts')?{id:draftId}:{id:sentId}}};
    const sent=await request('send',{body:{...mail,attachments:[attachment]},headers});
    assert.equal(sent.code,200);const sentAttachment=JSON.parse(calls[0].options.body).attachments[0];
    assert.equal(sentAttachment.filename,f.filename);assert.equal(sentAttachment.content_type,f.contentType);assert.equal(sentAttachment.contentType,undefined);assert.ok(Buffer.from(sentAttachment.content,'base64').equals(big));
    assert.equal(store.size,0);
    const small={...f,size:3,filename:'notes.txt',contentType:'text/plain'};
    const part=await request('upload-attachment',{body:{key,files:[small],fileId,index:0,content:'YWJj'},headers});assert.equal(part.code,200);
    const reply=await request('reply',{body:{key,thread:threadId,email:draftId,text:'Reply',attachments:[{...small,parts:[part.data]}]},headers});
    assert.equal(reply.code,200);const replyAttachment=JSON.parse(calls.at(-1).options.body).attachments[0];assert.deepEqual(replyAttachment,{filename:'notes.txt',content_type:'text/plain',content:'YWJj'});assert.equal(store.size,0);
  } finally {Object.assign(files.blobs,old);delete process.env.BLOB_READ_WRITE_TOKEN;}
});

test('Cloudflare pilot fails closed and binds each signed identity to its own mailbox',async()=>{
  const {generateKeyPairSync,sign}=require('node:crypto'),access=require('../lib/staff-access');
  const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const jwk={...publicKey.export({format:'jwk'}),kid:'test-access-key',alg:'RS256'};
  const original=global.fetch;
  global.fetch=async(url,options)=>url===access.ISSUER+'/cdn-cgi/access/certs'?{ok:true,json:async()=>({keys:[jwk]})}:original(url,options);
  const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
  const jwt=(email,changes={},algorithm='RS256')=>{
    const h=encode({alg:algorithm,kid:jwk.kid}), now=Math.floor(Date.now()/1000);
    const p=encode({iss:access.ISSUER,aud:[access.AUD],type:'app',iat:now,exp:now+180,email,...changes});
    return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),privateKey).toString('base64url');
  };
  const mailOrigin='https://mail.cog7dayshootershill.org';
  const headers={host:'mail.cog7dayshootershill.org',origin:mailOrigin};
  const info='info@cog7dayshootershill.org';
  const attempt=(token,mailbox=info)=>request('login',{body:{email:mailbox,password},headers:{...headers,'cf-access-jwt-assertion':token},ip:'cf-'+Math.random()});
  try {
    assert.equal((await attempt(undefined)).code,403);
    assert.equal((await attempt(jwt('cogshill@gmail.com',{aud:['wrong']}))).code,403);
    assert.equal((await attempt(jwt('cogshill@gmail.com',{iss:'https://wrong.example'}))).code,403);
    assert.equal((await attempt(jwt('cogshill@gmail.com',{exp:1}))).code,403);
    assert.equal((await attempt(jwt('unknown@example.com'))).code,403);
    assert.equal((await attempt(jwt('cogshill@gmail.com',{},'none'))).code,403);
    const token=jwt('cogshill@gmail.com'),parts=token.split('.');
    assert.equal((await attempt(parts[0]+'.'+parts[1]+'.'+Buffer.alloc(256,1).toString('base64url'))).code,403);
    assert.equal((await attempt(jwt('kenny.kwb@gmail.com'))).code,401);
    assert.equal((await attempt(token,'admin@cog7dayshootershill.org')).code,401);
    const loginResult=await attempt(token);assert.equal(loginResult.code,200);
    const cookie=loginResult.headers['Set-Cookie'].split(';')[0];
    assert.equal((await request('threads',{headers:{...headers,cookie}})).code,403);
    assert.equal((await request('threads',{headers:{...headers,cookie,'cf-access-jwt-assertion':jwt('kenny.kwb@gmail.com')}})).code,401);
    assert.equal((await request('threads',{headers:{...headers,cookie,'cf-access-jwt-assertion':token}})).code,200);
    assert.equal(calls.length,1);
  } finally {global.fetch=original;}
});
