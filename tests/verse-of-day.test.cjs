const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const handlerPath=path.join(__dirname,'../api/verse-of-day.js');
function getHandler(){delete require.cache[require.resolve(handlerPath)];return require(handlerPath);}
function nowDay(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Jamaica',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const get=t=>Number(parts.find(p=>p.type===t).value), y=get('year'),m=get('month'),d=get('day');
 return Math.floor((Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/86400000)+1;
}
function response(body,status=200){return {ok:status>=200&&status<300,status,json:async()=>body};}
function request(handler,method='GET'){
 const res={headers:{},code:0,body:null,setHeader(k,v){this.headers[k]=v},status(code){this.code=code;return this},json(body){this.body=body;return this}};
 return handler({method},res).then(()=>res);
}
test('daily scripture uses exact selected KJV passage, never sends key to Bible API, caches only public text',async()=>{
 process.env.YVP_APP_KEY='test-key';const calls=[];const handler=getHandler();
 global.fetch=async(url,options)=>{
   calls.push(url);
   if(url.startsWith('https://api.youversion.com/')){assert.equal(options.headers['X-YVP-App-Key'],'test-key');return response({day:nowDay(),passage_id:'JHN.3.16-17'});}
   assert.equal(url,'https://bible-api.com/data/kjv/JHN/3');assert.equal(options.headers['X-YVP-App-Key'],undefined);
   return response({translation:{identifier:'kjv'},verses:[{book_id:'JHN',book:'John',chapter:3,verse:15,text:'unrequested'},{book_id:'JHN',book:'John',chapter:3,verse:16,text:'\nFirst verse. '},{book_id:'JHN',book:'John',chapter:3,verse:17,text:'Second verse.'}]});
 };
 const r=await request(handler);assert.equal(r.code,200);assert.equal(r.body.source,'youversion');assert.equal(r.body.version,'KJV');assert.equal(r.body.reference,'John 3:16-17');assert.equal(r.body.text,'First verse. Second verse.');
 await request(handler);assert.equal(calls.filter(x=>x.includes('bible-api.com')).length,1);assert.equal(calls.filter(x=>x.includes('youversion.com')).length,2);
});
test('failed upstream or absent key returns labeled local KJV scripture',async()=>{
 process.env.YVP_APP_KEY='test-key';global.fetch=async()=>response({},403);const r=await request(getHandler());assert.equal(r.code,200);assert.equal(r.body.source,'church');assert.match(r.body.copyright,/Shooters Hill daily selection/);assert.ok(r.body.text);
 delete process.env.YVP_APP_KEY;const absent=await request(getHandler());assert.equal(absent.body.source,'church');assert.equal(absent.body.reference,r.body.reference);
});
test('incorrect translation and missing verse cannot be displayed as YouVersion daily scripture',async()=>{
 process.env.YVP_APP_KEY='test-key';global.fetch=async url=>url.includes('youversion.com')?response({day:nowDay(),passage_id:'JHN.3.16'}):response({translation:{identifier:'web'},verses:[]});const r=await request(getHandler());assert.equal(r.body.source,'church');
 global.fetch=async url=>url.includes('youversion.com')?response({day:nowDay(),passage_id:'JHN.3.16-17'}):response({translation:{identifier:'kjv'},verses:[{book_id:'JHN',book:'John',chapter:3,verse:16,text:'Incomplete'}]});assert.equal((await request(getHandler())).body.source,'church');
});
test('non-GET request rejected',async()=>{const r=await request(getHandler(),'POST');assert.equal(r.code,405);assert.equal(r.headers.Allow,'GET');});
