'use strict';
const $ = id => document.getElementById(id);
let csrf = '', expires = 0, threadCursor = '', selectedThread = '', generation = 0, timer;
function node(tag, text, className) { const el = document.createElement(tag); if (text != null) el.textContent = text; if (className) el.className = className; return el; }
function status(text) { $('status').textContent = text; }
let composeKey = '', replyTarget = null, receipt = null, pendingLogin = null;
let attachedFiles=[];
const ATTACH_LIMIT=10000000, ATTACH_CHUNK=2000000;
function closeCompose() {
  attachedFiles=[]; renderAttachments();
  $('composer').hidden = true; $('compose-form').reset(); composeKey = ''; replyTarget = null;
}
function openCompose(reply = null) {
  if ($('send').disabled) return;
  if (!$('composer').hidden && !window.confirm('Discard the current unsent message?')) return;
  closeCompose(); replyTarget = reply; composeKey = crypto.randomUUID();
  $('compose-title').textContent = reply ? 'Reply to ' + reply.from : 'New message';
  $('to-fields').hidden = !!reply; $('composer').hidden = false;
  $('composer').scrollIntoView({block:'start'}); $(reply ? 'body' : 'to').focus();
}
function clearActivation() {
  pendingLogin = null;
  $('activation-form').reset(); $('activation-panel').hidden = true;
}
function clearSession() {
  clearActivation(); $('signed-in-address').textContent=''; $('compose-from').textContent=''; $('email').value='';
  closeCompose(); receipt = null; $('delivery-panel').hidden = true; $('delivery-text').textContent = '';
  generation++; csrf = ''; expires = 0; selectedThread = ''; clearTimeout(timer);
  $('threads').replaceChildren(); $('reader').replaceChildren();
  $('mail-panel').hidden = true; $('login-panel').hidden = false; $('password').value = '';
}
async function api(params, body) {
  const response = await fetch('/api/staff-mail/?' + new URLSearchParams(params), {
    method: body ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store',
    headers: body ? {'Content-Type':'application/json','X-CSRF-Token':csrf} : {},
    body: body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(['send','reply'].includes(params.action) ? 95000 : params.action==='upload-attachment' ? 25000 : 16000)
  });
  const data = await response.json();
  if (!response.ok) { if (response.status === 401 && !['login','activate'].includes(params.action)) clearSession(); throw new Error(data.error || 'Unable to load email.'); }
  return data;
}
function date(value) { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('en-JM',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Jamaica'}); }
function signedIn(data) {
  clearActivation(); $('signed-in-address').textContent=data.mailbox; $('compose-from').textContent=data.mailbox;
  $('folder').value='inbox';
  csrf = data.csrf; expires = data.exp * 1000;
  $('login-panel').hidden = true; $('mail-panel').hidden = false; $('password').value = '';
  clearTimeout(timer); timer = setTimeout(() => { clearSession(); status('Your session has ended. Please sign in again.'); }, Math.max(0, expires-Date.now()));
}
async function threads(append = false) {
  const request = ++generation; selectedThread = '';
  $('reader').replaceChildren(node('p','Select a conversation to read it.'));
  $('refresh').disabled = true; $('more-threads').disabled = true;
  if (!append) { threadCursor = ''; $('threads').replaceChildren(); $('more-threads').hidden = true; }
  status('Loading conversations…');
  try {
    const data = await api({action:'threads',folder:$('folder').value,...(append && threadCursor ? {after:threadCursor} : {})});
    if (request !== generation || !csrf) return;
    for (const thread of data.data || []) {
      const button = node('button',null,'thread'); button.type='button'; button.setAttribute('aria-pressed','false');
      button.append(node('strong',thread.subject || '(No subject)'),node('span',thread.from || ''),node('span',date(thread.received_at)));
      button.onclick = () => { document.querySelectorAll('.thread').forEach(el => el.setAttribute('aria-pressed','false')); button.setAttribute('aria-pressed','true'); selectedThread = thread.id; messages(thread.id,thread.subject); };
      $('threads').append(button);
    }
    if (!append && !data.data?.length) $('threads').append(node('p','No conversations in this folder.','empty'));
    threadCursor = data.data?.at(-1)?.id || ''; $('more-threads').hidden = !data.has_more || !threadCursor;
    status('Mailbox refreshed. Times shown in Jamaica time.');
  } catch (error) { if (request === generation) status(error.message); }
  finally { $('refresh').disabled = false; $('more-threads').disabled = false; }
}
function renderMessage(email, thread) {
  const article = node('article',null,'message');
  article.append(node('h3',email.from || 'Message'),node('p',date(email.received_at) + '\nTo: ' + (email.to || []).join(', '),'small'));
  if (email.text) article.append(node('pre',email.text));
  else if (email.html) {
    // A template stays inert. Only its plain text is inserted into the page.
    const template = document.createElement('template');
    template.innerHTML = email.html;
    template.content.querySelectorAll('script,style,noscript,template,iframe,object,svg').forEach(el => el.remove());
    template.content.querySelectorAll('br,p,div,tr,li,h1,h2,h3').forEach(el => el.append(document.createTextNode('\n')));
    article.append(node('pre',template.content.textContent || 'This message has no readable text.'));
  } else article.append(node('p','This message has no readable body.'));
  if (email.attachments?.length) {
    article.append(node('h3','Attachments'));
    const list = node('ul'); for (const a of email.attachments) list.append(node('li',a.filename || 'Unnamed attachment')); article.append(list);
  }
  if (email.direction === 'inbound' && email.id) {
    const reply = node('button','Reply','secondary reply-action');
    reply.type = 'button'; reply.onclick = () => openCompose({thread,email:email.id,from:email.from || 'sender'}); article.append(reply);
  }
  return article;
}
async function messages(thread, subject, after) {
  const request = generation;
  if (!after) { $('reader').replaceChildren(node('h2',subject || '(No subject)')); $('reader').focus(); }
  status('Loading messages…');
  try {
    const data = await api({action:'messages',thread,...(after ? {after} : {})});
    if (request !== generation || selectedThread !== thread || !csrf) return;
    $('reader').querySelector('.more-messages')?.remove();
    for (const email of data.data || []) $('reader').append(renderMessage(email, thread));
    if (data.has_more && data.data?.length) {
      const more = node('button','More messages','secondary more-messages');
      more.onclick = async () => { more.disabled=true; await messages(thread,subject,data.data.at(-1).id); more.disabled=false; };
      $('reader').append(more);
    }
    status('');
  } catch (error) { if (request === generation && selectedThread === thread) status(error.message); }
}
$('login-form').onsubmit = async event => {
  event.preventDefault(); $('sign-in').disabled=true; status('Signing in…');
  try {
    const username=$('email').value.trim().toLowerCase();
    const domain='@cog7dayshootershill.org';
    const local=username.endsWith(domain) ? username.slice(0,-domain.length) : username;
    if (!['admin','info','pastor'].includes(local)) throw new Error('Enter your church username: admin, info or pastor.');
    const email=local+domain, password=$('password').value;
    const data=await api({action:'login'},{email,password});
    if (data.setupRequired) {
      pendingLogin={email,password}; $('password').value=''; $('login-panel').hidden=true;
      $('activation-account').textContent=data.mailbox; $('activation-panel').hidden=false;
      $('activation-code').focus(); status('Choose your permanent password.'); return;
    }
    signedIn(data); await threads();
  }
  catch (error) { status(error.message); $('password').value=''; }
  finally { $('sign-in').disabled=false; }
};
$('activation-form').onsubmit = async event => {
  event.preventDefault();
  if (!pendingLogin) return;
  if ($('new-password').value !== $('confirm-password').value) {status('Passwords do not match.'); return;}
  $('activate').disabled=true; $('cancel-activation').disabled=true;
  try {
    const data=await api({action:'activate'},{...pendingLogin,activation:$('activation-code').value,newPassword:$('new-password').value});
    signedIn(data); await threads();
  } catch(error) {status(error.message);}
  finally {$('activate').disabled=false; $('cancel-activation').disabled=false;}
};
$('cancel-activation').onclick = () => { clearSession(); status('Sign in again.'); };
$('sign-out').onclick = async () => { try { await api({action:'logout'},{}); clearSession(); status('Signed out.'); } catch(error) { clearSession(); status('Local email view cleared. Close this browser window to finish signing out if the connection is unavailable.'); } };
$('folder').onchange = () => threads(); $('refresh').onclick = () => threads(); $('more-threads').onclick = () => threads(true);
window.addEventListener('pageshow', event => { if (event.persisted) { clearSession(); initialise(); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && expires && Date.now() >= expires) { clearSession(); status('Please sign in again.'); } });
async function initialise() { try { const data = await api({action:'session'}); signedIn(data); await threads(); } catch(error) { if (error.message !== 'Please sign in.') status(error.message); } }
initialise();
$('compose').onclick = () => openCompose();
$('cancel-compose').onclick = () => { if (!$('body').value || window.confirm('Discard this unsent message?')) closeCompose(); };
function renderAttachments() {
  const list=$('attachment-list');list.replaceChildren();
  for(const entry of attachedFiles) {
    const item=node('li');item.append(node('span',entry.file.name+' ('+(entry.file.size/1000000).toFixed(2)+' MB)'));
    const remove=node('button','Remove','secondary');remove.type='button';remove.setAttribute('aria-label','Remove '+entry.file.name);
    remove.onclick=()=>{if($('send').disabled)return;attachedFiles=attachedFiles.filter(x=>x.id!==entry.id);renderAttachments();};item.append(remove);list.append(item);
  }
  $('attachment-total').textContent=(attachedFiles.reduce((n,e)=>n+e.file.size,0)/1000000).toFixed(2)+' MB of 10 MB';
}
$('attachments').onchange=()=>{
  const selected=[...$('attachments').files];$('attachments').value='';
  if(selected.some(f=>f.size===0||f.name.length>200||/\.(exe|com|bat|cmd|msi|scr|ps1|vbs|js|jar|hta|lnk|pif|cpl|dll|reg|sh|apk|iso)$/i.test(f.name))){status('Empty files and unsafe executable file types cannot be attached.');return;}
  if(attachedFiles.length+selected.length>10||attachedFiles.reduce((n,e)=>n+e.file.size,0)+selected.reduce((n,f)=>n+f.size,0)>ATTACH_LIMIT){status('Attachments must not exceed 10 MB in total (up to 10 files).');return;}
  attachedFiles.push(...selected.map(file=>({file,id:crypto.randomUUID()})));renderAttachments();status('');
};
async function encodeChunk(blob) {
  const bytes=new Uint8Array(await blob.arrayBuffer());let s='';
  for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
async function uploadAttachments(entries,key,session) {
  const files=entries.map(e=>({id:e.id,filename:e.file.name,size:e.file.size,contentType:e.file.type||'application/octet-stream'}));
  const out=[];let done=0,total=files.reduce((n,f)=>n+f.size,0);
  for(let i=0;i<entries.length;i++){
    const f=files[i],parts=[];
    for(let offset=0,index=0;offset<f.size;offset+=ATTACH_CHUNK,index++){
      if(csrf!==session)throw Error('Session changed. Sign in again.');
      const chunk=entries[i].file.slice(offset,offset+ATTACH_CHUNK);
      status('Uploading attachments… '+Math.round(done/total*100)+'%');
      const content=await encodeChunk(chunk);
      parts.push(await api({action:'upload-attachment'},{key,files,fileId:f.id,index,content}));
      done+=chunk.size;
    }
    out.push({...f,parts});
  }
  return out;
}
function addresses(id) { return $(id).value.split(',').map(x=>x.trim()).filter(Boolean); }
$('compose-form').onsubmit = async event => {
  event.preventDefault();
  if (!csrf || !composeKey || $('send').disabled) return;
  const payload = {key:composeKey,text:$('body').value,cc:addresses('cc'),bcc:addresses('bcc')};
  const action = replyTarget ? 'reply' : 'send';
  if (replyTarget) Object.assign(payload,{thread:replyTarget.thread,email:replyTarget.email});
  else Object.assign(payload,{to:addresses('to'),subject:$('subject').value});
  const target = replyTarget ? 'the original sender' : payload.to.join(', ');
  if (!target || !payload.text.trim() || (!replyTarget && !payload.subject.trim())) { status('Enter the recipients, subject and message.'); return; }
  if (!window.confirm('Send this email to ' + target + (payload.cc.length ? '\nCc: '+payload.cc.join(', ') : '') + (payload.bcc.length ? '\nBcc: '+payload.bcc.join(', ') : '') + (attachedFiles.length ? '\nAttachments: '+attachedFiles.map(e=>e.file.name).join(', ') : '') + '? A sent email cannot be recalled.')) return;
  const currentSession = csrf;
  const controls = [...$('compose-form').querySelectorAll('input,textarea,button'),$('compose')];
  controls.forEach(el => el.disabled=true); status('Submitting message to Resend…');
  try {
    if(attachedFiles.length) payload.attachments=await uploadAttachments([...attachedFiles],composeKey,currentSession);
    if(csrf!==currentSession)return;
    status('Submitting message to Resend…');
    const data = await api({action},payload);
    if (csrf !== currentSession) return;
    receipt = {id:data.id,receipt:data.receipt};
    closeCompose(); $('delivery-panel').hidden = false;
    $('delivery-text').textContent = 'Accepted by Resend. Recipient delivery has not yet been confirmed.';
    status('Message submitted. Open Sent to view the conversation.');
  } catch(error) { if (csrf === currentSession) status(error.message); }
  finally { controls.forEach(el => el.disabled=false); }
};
$('check-delivery').onclick = async () => {
  if (!receipt || !csrf) return;
  const current = receipt;
  $('check-delivery').disabled = true;
  try {
    const data = await api({action:'delivery',...current});
    if (receipt !== current || !csrf) return;
    const labels = {sent:'Sent to mail transport; delivery not yet confirmed.',delivered:'Delivered to the recipient’s mail server.',delivery_delayed:'Delivery delayed.',bounced:'Bounced.',complained:'Marked as spam by recipient.',failed:'Sending failed.',opened:'Reported opened.',clicked:'Reported link click.',scheduled:'Scheduled.',canceled:'Canceled.',suppressed:'Suppressed.',unknown:'Delivery status is unavailable; check Resend’s dashboard.'};
    $('delivery-text').textContent = labels[data.status] || labels.unknown;
  } catch(error) { if (receipt === current) status(error.message); }
  finally { $('check-delivery').disabled = false; }
};
