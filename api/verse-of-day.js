// Official YouVersion Platform API; no keys or upstream errors exposed to visitors.
const BASE='https://api.youversion.com/v1';
const BIBLE=114;
const timezone='America/Jamaica';
function jamaicaDay(now){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get=t=>parts.find(p=>p.type===t).value;
  const y=get('year'),m=get('month'),d=get('day');
  return {date:[y,m,d].join('-'),day:Math.floor((Date.UTC(+y,+m-1,+d)-Date.UTC(+y,0,1))/86400000)+1};
}
async function get(path,key){
  const r=await fetch(BASE+path,{headers:{'X-YVP-App-Key':key,Accept:'application/json'},signal:AbortSignal.timeout(4500)});
  if(!r.ok){console.warn('YouVersion upstream status',path.split('/').slice(0,3).join('/'),r.status);throw Error('YouVersion request failed');}
  return r.json();
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
  const key=process.env.YVP_APP_KEY;
  if(!key){console.warn('YouVersion app key not configured');return res.status(503).json({error:'Daily scripture temporarily unavailable'});}
  try{
    const {date,day}=jamaicaDay(new Date());
    const [selection,version]=await Promise.all([get('/verse-of-the-days/'+day,key),get('/bibles/'+BIBLE,key)]);
    const id=selection.passage_id;
    if(selection.day!==day||typeof id!=='string'||!/^[1-3A-Z][A-Z0-9]{2}\.\d+\.\d+(?:-\d+)?$/.test(id)||version.id!==BIBLE||version.abbreviation!=='NKJV')throw Error('Unexpected version or passage');
    const attribution=String(version.copyright||version.promotional_content||'').trim();
    const passage=await get('/bibles/'+BIBLE+'/passages/'+encodeURIComponent(id)+'?format=text',key);
    if(!attribution||typeof passage.content!=='string'||!passage.content.trim()||typeof passage.reference!=='string'||!passage.reference.trim())throw Error('Incomplete passage');
    if(jamaicaDay(new Date()).date!==date)throw Error('Date changed during request');
    return res.status(200).json({date,version:'NKJV',text:passage.content,reference:passage.reference,copyright:attribution,url:'https://www.bible.com/bible/114/'+encodeURIComponent(id)+'.NKJV'});
  }catch(error){console.warn('Daily scripture unavailable', ['Unexpected version or passage','Incomplete passage','Date changed during request','YouVersion request failed'].includes(error?.message)?error.message:'Network or response error');return res.status(503).json({error:'Daily scripture temporarily unavailable'});}
};
