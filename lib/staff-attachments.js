'use strict';
const {createHash,createHmac,timingSafeEqual}=require('node:crypto');
const LIMIT=10000000, CHUNK=2000000, MAX_FILES=10;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const sha=b=>createHash('sha256').update(b).digest('hex');
const same=(a,b)=>typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
function validateFile(f) {
  if(!f||!uuid.test(f.id||'')||typeof f.filename!=='string'||!f.filename.trim()||f.filename.length>200||/[\\/\x00-\x1f\x7f]/.test(f.filename)||/\.(exe|com|bat|cmd|msi|scr|ps1|vbs|js|jar|hta|lnk|pif|cpl|dll|reg|sh|apk|iso)$/i.test(f.filename)||!Number.isSafeInteger(f.size)||f.size<1||f.size>LIMIT||typeof f.contentType!=='string'||f.contentType.length>127||!/^[-a-z0-9!#$&^_.+]+\/[-a-z0-9!#$&^_.+]+$/i.test(f.contentType))throw Error('Invalid attachment.');
  return {id:f.id,filename:f.filename,size:f.size,contentType:f.contentType};
}
function manifest(files) {
  if(!Array.isArray(files)||files.length>MAX_FILES)throw Error('Too many attachments.');
  const out=files.map(validateFile);
  if(new Set(out.map(f=>f.id)).size!==out.length||out.reduce((n,f)=>n+f.size,0)>LIMIT)throw Error('Attachments exceed 10 MB.');
  return out;
}
function scope(data,key) {
  if(!uuid.test(key||''))throw Error('Invalid upload.');
  return createHmac('sha256',process.env.STAFF_MAIL_SESSION_SECRET).update(JSON.stringify([data.mailbox,data.csrf,key])).digest('hex');
}
function pathFor(data,key,file,index,digest) {return 'church-mail-attachments-v1/'+scope(data,key)+'/'+file.id+'/'+index+'-'+digest;}
function expectedSize(f,index) {
  if(!Number.isSafeInteger(index)||index<0||index>=Math.ceil(f.size/CHUNK))throw Error('Invalid attachment part.');
  return Math.min(CHUNK,f.size-index*CHUNK);
}
function receipt(data,key,f,index,digest) {
  return createHmac('sha256',process.env.STAFF_MAIL_SESSION_SECRET).update(JSON.stringify([scope(data,key),f,index,digest])).digest('hex');
}
const blobs={
  async put(path,bytes){const {put}=await import('@vercel/blob');await put(path,bytes,{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/octet-stream',cacheControlMaxAge:60,abortSignal:AbortSignal.timeout(12000)});},
  async get(path){const {get}=await import('@vercel/blob');const r=await get(path,{access:'private',useCache:false,abortSignal:AbortSignal.timeout(12000)});if(!r||r.statusCode!==200||!r.stream)throw Error('Attachment part missing.');return Buffer.from(await new Response(r.stream).arrayBuffer());},
  async del(paths){const {del}=await import('@vercel/blob');await del(paths);}
};
async function stage(data,body) {
  const files=manifest(body.files),f=files.find(f=>f.id===body.fileId);
  if(!f)throw Error('Invalid attachment.');
  const size=expectedSize(f,body.index);
  if(typeof body.content!=='string'||body.content.length!==4*Math.ceil(size/3)||!/^[A-Za-z0-9+/]+={0,2}$/.test(body.content))throw Error('Invalid attachment data.');
  const bytes=Buffer.from(body.content,'base64');
  if(bytes.length!==size||bytes.toString('base64')!==body.content)throw Error('Invalid attachment size.');
  const digest=sha(bytes),path=pathFor(data,body.key,f,body.index,digest);
  await blobs.put(path,bytes);
  return {digest,receipt:receipt(data,body.key,f,body.index,digest)};
}
async function collect(data,key,files) {
  const clean=manifest(files);
  const paths=[], jobs=[];
  for(let i=0;i<clean.length;i++){
    const f=clean[i],parts=files[i].parts;
    if(!Array.isArray(parts)||parts.length!==Math.ceil(f.size/CHUNK))throw Error('Missing attachment parts.');
    jobs.push(parts.map((p,index)=>{
      if(!p||typeof p.digest!=='string'||!(/^[a-f0-9]{64}$/).test(p.digest)||!same(receipt(data,key,f,index,p.digest),p.receipt))throw Error('Invalid attachment receipt.');
      const path=pathFor(data,key,f,index,p.digest);paths.push(path);
      return {path,digest:p.digest,size:expectedSize(f,index)};
    }));
  }
  const attachments=await Promise.all(clean.map(async(f,i)=>{
    const parts=await Promise.all(jobs[i].map(async p=>{const b=await blobs.get(p.path);if(b.length!==p.size||sha(b)!==p.digest)throw Error('Attachment integrity error.');return b;}));
    // Resend's raw Inbox API expects snake_case; the browser manifest stays camelCase.
    return {filename:f.filename,content_type:f.contentType,content:Buffer.concat(parts).toString('base64')};
  }));
  return {attachments,paths};
}
module.exports={LIMIT,CHUNK,MAX_FILES,manifest,stage,collect,blobs};
