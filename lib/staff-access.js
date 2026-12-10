'use strict';
const {createPublicKey,verify}=require('node:crypto');
const ISSUER='https://lingering-wildflower-5a17.cloudflareaccess.com';
const AUD='0a80546acce07a41a561d4503be43908c609b045d81093c4a754727b93b6f9f9';
const identityRoles=Object.freeze({'kenny.kwb@gmail.com':['admin'],'cogshill@gmail.com':['pastor','info']});
const allowed=(identity,role)=>Object.hasOwn(identityRoles,identity)&&identityRoles[identity].includes(role);
let cached=null,pending=null;
function parse(s){if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Invalid token');return JSON.parse(Buffer.from(s,'base64url').toString('utf8'));}
async function keys(){
  if(cached&&cached.until>Date.now())return cached.keys;
  if(!pending)pending=(async()=>{
    const r=await fetch(ISSUER+'/cdn-cgi/access/certs',{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
    if(!r.ok)throw Error('Access verification unavailable');
    const d=await r.json();
    if(!Array.isArray(d.keys)||d.keys.length>10)throw Error('Invalid verification keys');
    const result=new Map();
    for(const k of d.keys)if(k.kty==='RSA'&&typeof k.kid==='string'&&(!k.alg||k.alg==='RS256'))result.set(k.kid,createPublicKey({key:k,format:'jwk'}));
    cached={keys:result,until:Date.now()+60000};return result;
  })().finally(()=>{pending=null});
  return pending;
}
async function identity(token){
  if(typeof token!=='string'||token.length>16384)return null;
  try{
    const parts=token.split('.');
    if(parts.length!==3)return null;
    const [h,p,s]=parts;
    const header=parse(h),claims=parse(p),now=Math.floor(Date.now()/1000);
    if(header.alg!=='RS256'||typeof header.kid!=='string'||!Array.isArray(claims.aud)||!claims.aud.includes(AUD)||claims.iss!==ISSUER||claims.type!=='app'||!Number.isSafeInteger(claims.exp)||claims.exp<=now||!Number.isSafeInteger(claims.iat)||claims.iat>now+60||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>now))||typeof claims.email!=='string'||!Object.hasOwn(identityRoles,claims.email)||! /^[A-Za-z0-9_-]+$/.test(s))return null;
    const key=(await keys()).get(header.kid);
    if(!key||!verify('RSA-SHA256',Buffer.from(h+'.'+p),key,Buffer.from(s,'base64url')))return null;
    return claims.email;
  }catch{return null;}
}
module.exports={identity,allowed,ISSUER,AUD};
