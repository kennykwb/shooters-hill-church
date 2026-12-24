// YouVersion selects the day's passage; independently licensed, public-domain KJV
// text is supplied by bible-api.com. The YouVersion app key stays server-side.
const BASE='https://api.youversion.com/v1';
const timezone='America/Jamaica';
const FALLBACK=[
  ['PSA.23.1','Psalm 23:1','The LORD is my shepherd; I shall not want.'],
  ['PHP.4.13','Philippians 4:13','I can do all things through Christ which strengtheneth me.'],
  ['PSA.46.1','Psalm 46:1','God is our refuge and strength, a very present help in trouble.'],
  ['MAT.5.16','Matthew 5:16','Let your light so shine before men, that they may see your good works, and glorify your Father which is in heaven.'],
  ['ROM.12.12','Romans 12:12','Rejoicing in hope; patient in tribulation; continuing instant in prayer;'],
  ['1TH.5.16-18','1 Thessalonians 5:16-18','Rejoice evermore. Pray without ceasing. In every thing give thanks: for this is the will of God in Christ Jesus concerning you.'],
  ['PSA.119.105','Psalm 119:105','Thy word is a lamp unto my feet, and a light unto my path.'],
  ['PRO.3.5-6','Proverbs 3:5-6','Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.'],
  ['JHN.14.27','John 14:27','Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.'],
  ['PSA.118.24','Psalm 118:24','This is the day which the LORD hath made; we will rejoice and be glad in it.'],
  ['HEB.13.8','Hebrews 13:8','Jesus Christ the same yesterday, and to day, and for ever.'],
  ['1PE.5.7','1 Peter 5:7','Casting all your care upon him; for he careth for you.'],
  ['ROM.15.13','Romans 15:13','Now the God of hope fill you with all joy and peace in believing, that ye may abound in hope, through the power of the Holy Ghost.'],
  ['PSA.121.2','Psalm 121:2','My help cometh from the LORD, which made heaven and earth.']
];
function jamaicaDay(now){
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  const get=t=>parts.find(p=>p.type===t).value;
  const y=get('year'),m=get('month'),d=get('day');
  const ordinal=Math.floor(Date.UTC(+y,+m-1,+d)/86400000);
  return {date:[y,m,d].join('-'),day:ordinal-Math.floor(Date.UTC(+y,0,1)/86400000)+1,ordinal};
}
function bibleUrl(id){return 'https://www.bible.com/bible/1/'+encodeURIComponent(id)+'.KJV';}
async function getJson(url,headers,label){
  const r=await fetch(url,{headers:{Accept:'application/json',...headers},redirect:'error',signal:AbortSignal.timeout(4000)});
  if(!r.ok){console.warn(label+' upstream status',r.status);throw Error(label+' request failed');}
  return r.json();
}
function parsePassage(id){
  const match=typeof id==='string'&&/^([1-3A-Z][A-Z0-9]{2})\.([1-9]\d{0,2})\.([1-9]\d{0,2})(?:-([1-9]\d{0,2}))?$/.exec(id);
  if(!match)throw Error('Invalid passage ID');
  const [,book,chapter,first,last=first]=match;
  if(+last<+first||+last-+first>50)throw Error('Invalid verse range');
  return {book,chapter:+chapter,first:+first,last:+last};
}
// Cache only independently sourced public-domain scripture text, not YouVersion API data.
let cachedText=null, pendingText=null;
async function getKjv(id){
  if(cachedText?.id===id)return cachedText.value;
  if(pendingText?.id===id)return pendingText.promise;
  const {book,chapter,first,last}=parsePassage(id);
  const promise=(async()=>{
    const data=await getJson('https://bible-api.com/data/kjv/'+book+'/'+chapter,{},'Bible API');
    if(data.translation?.identifier!=='kjv'||!Array.isArray(data.verses))throw Error('Invalid KJV response');
    const verses=data.verses.filter(v=>v.book_id===book&&v.chapter===chapter&&v.verse>=first&&v.verse<=last);
    if(verses.length!==last-first+1||verses.some((v,i)=>v.verse!==first+i||typeof v.text!=='string'||!v.text.trim()||typeof v.book!=='string'||!v.book.trim()))throw Error('Incomplete KJV passage');
    const reference=verses[0].book+' '+chapter+':'+first+(last>first?'-'+last:'');
    const text=verses.map(v=>v.text.replace(/\s+/g,' ').trim()).join(' ');
    const value={text,reference,copyright:'Daily verse selected by YouVersion • King James Version (KJV), text via Bible API.',source:'youversion',url:bibleUrl(id)};
    cachedText={id,value};
    return value;
  })();
  pendingText={id,promise};
  try{return await promise;}finally{if(pendingText?.promise===promise)pendingText=null;}
}
function fallbackVerse(day){
  const [id,reference,text]=FALLBACK[((day.ordinal%FALLBACK.length)+FALLBACK.length)%FALLBACK.length];
  return {date:day.date,version:'KJV',text,reference,copyright:'King James Version (KJV) • Shooters Hill daily selection (YouVersion feed temporarily unavailable).',source:'church',url:bibleUrl(id)};
}
module.exports=async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}
  const day=jamaicaDay(new Date());
  try{
    const key=process.env.YVP_APP_KEY;
    if(!key)throw Error('YouVersion app key not configured');
    const selection=await getJson(BASE+'/verse-of-the-days/'+day.day,{'X-YVP-App-Key':key},'YouVersion');
    if(selection.day!==day.day)throw Error('Invalid daily selection');
    const id=selection.passage_id;
    parsePassage(id);
    const verse=await getKjv(id);
    if(jamaicaDay(new Date()).date!==day.date)throw Error('Date changed during request');
    return res.status(200).json({date:day.date,version:'KJV',...verse});
  }catch{
    console.warn('YouVersion daily scripture unavailable; showing local KJV selection');
    return res.status(200).json(fallbackVerse(jamaicaDay(new Date())));
  }
};
