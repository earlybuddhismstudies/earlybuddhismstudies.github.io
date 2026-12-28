import {importWorkspaceKey,decryptWorkspaceWithKey} from './owner-workspace-crypto.mjs?v=2';
import {createOwnerWorkspaceKeyStore} from './owner-workspace-key-store.mjs?v=1';
const $=id=>document.getElementById(id);
const status=$('ow-status'), reader=$('ow-reader'), access=$('ow-access'), form=$('ow-unlock'), login=$('ow-login'), field=$('ow-key'), doc=$('ow-document');
const submit=form.querySelector('button');
const element=(tag,cls,content)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(content!==undefined)n.textContent=content;return n};
function inline(node,text){
  // The format supports only bold spans. No decrypted content is ever interpreted as HTML.
  for(const [i,t] of text.split('**').entries())node.append(i%2?element('strong','',t):document.createTextNode(t));
  return node;
}
function makeNode(line,primary=false){
  const [name,...desc]=line.split(' — ');
  const box=element('div','ow-node'+(primary?' ow-center':''));
  box.append(element('strong','',name));
  if(desc.length)box.append(element('span','',desc.join(' — ')));
  return box;
}
function arrow(){return element('div','ow-arrow','↓')}
function renderMarkdown(raw){
  const lines=raw.replace(/\r/g,'').split('\n'), fragment=document.createDocumentFragment(), toc=element('details','ow-toc'), tocList=element('ol'), intro=element('div','ow-intro');
  const mast=element('div','ow-document-title');
  mast.append(element('img','ow-lotus'),element('h1','',lines[0].replace(/^# /,'')));
  const img=mast.querySelector('img');img.src='/assets/lotus/lotus.webp';img.alt='';img.width=140;img.height=100;
  let i=1;while(!lines[i]?.trim()&&i<lines.length)i++;
  mast.append(element('p','',lines[i++]||''));
  toc.open=true;toc.append(element('summary','','Innehåll'),tocList);
  fragment.append(mast,intro,toc);
  let container=intro,n=0;
  while(i<lines.length){
    const line=lines[i++].trim();if(!line)continue;
    if(line.startsWith('## ')){
      const sec=element('section','ow-section'),id='section-'+(++n);
      sec.id=id;sec.append(element('h2','',line.slice(3)));fragment.append(sec);container=sec;
      const a=element('a','',line.slice(3));a.href='#'+id;const li=element('li');li.append(a);tocList.append(li);
    }else if(line.startsWith('### ')){container.append(element('h3','',line.slice(4)))}
    else if(line.startsWith('- ')){
      const ul=element('ul');ul.append(inline(element('li'),line.slice(2)));
      while(lines[i]?.startsWith('- '))ul.append(inline(element('li'),lines[i++].slice(2)));
      container.append(ul);
    }else if(line.startsWith('| ')){
      const wrap=element('div','ow-table-wrap'),table=element('table','ow-table'),head=element('thead'),body=element('tbody');
      const row=(s,header)=>{const tr=element('tr');for(const cell of s.split('|').slice(1,-1)){const x=inline(element(header?'th':'td'),cell.trim());if(header)x.scope='col';tr.append(x)}return tr};
      head.append(row(line,true));while(lines[i]?.startsWith('| '))body.append(row(lines[i++],false));table.append(head,body);wrap.append(table);container.append(wrap);
    }else if(line.startsWith('> ')){
      const quote=element('blockquote');quote.append(inline(element('p'),line.slice(2)));
      while(lines[i]?.startsWith('> '))quote.append(inline(element('p'),lines[i++].slice(2)));
      container.append(quote);
    }else if(line==='@diagram-source'){
      const diagram=element('div','ow-diagram'),top=element('div','ow-grid'),bottom=element('div','ow-grid');
      while(lines[i]&&lines[i]!=='@diagram-center')top.append(makeNode(lines[i++]));
      i++;const middle=makeNode(lines[i++]||'',true);if(lines[i]==='@diagram-output')i++;
      while(lines[i]&&lines[i]!=='@end-diagram')bottom.append(makeNode(lines[i++]));
      i++;diagram.append(top,arrow(),middle,arrow(),bottom);container.append(diagram);
    }else if(line==='@sequence'||line==='@principles'){
      const sequence=line==='@sequence',group=element('div',sequence?'ow-sequence':'ow-grid');
      const end=sequence?'@end-sequence':'@end-principles';
      while(lines[i]&&lines[i]!==end){if(sequence&&group.children.length)group.append(arrow());group.append(makeNode(lines[i++]));}
      i++;container.append(group);
    }else{container.append(inline(element('p'),line))}
  }
  doc.replaceChildren(fragment);
}
const rememberChoice=$('ow-remember'),forgetSaved=$('ow-forget-saved'),readerNote=$('ow-reader-note');
const keyStore=createOwnerWorkspaceKeyStore();
let auth=null,user=null,generation=0,signOutAccount=null;
const current=(uid,gen)=>gen===generation&&user?.uid===uid&&auth?.currentUser?.uid===uid;
function clear(){
  generation++;doc.replaceChildren();field.value='';rememberChoice.checked=false;
  readerNote.textContent='';reader.hidden=true;access.hidden=false;submit.disabled=false;form.hidden=true;forgetSaved.hidden=true;forgetSaved.disabled=false;login.hidden=!!user;
}
function fallback(uid,gen,message='Signed in. Unlock your private document.',hasKey=false){
  if(!current(uid,gen))return;
  status.textContent=message;form.hidden=false;submit.disabled=false;forgetSaved.hidden=!hasKey;
}
function rememberShortcut(uid){
  // The account-scoped marker only controls the link in the navigation.
  try{
    localStorage.setItem('ebs-private-workspace-v1:'+uid,'1');
    // Storage events are not fired in the writing tab; notify its own menu too.
    window.dispatchEvent?.(new Event('ebs-owner-workspace-marker-ready'));
  }catch{}
}
async function readDocument(key){
  const response=await fetch('/assets/owner-workspace.enc.json?v=1',{cache:'no-store',credentials:'omit'});
  if(!response.ok)throw new Error('Document unavailable');
  const raw=await decryptWorkspaceWithKey(await response.json(),key);
  if(!raw.startsWith('# ')||raw.length>200000)throw new Error('Invalid document');
  return raw;
}
function reveal(raw,uid,gen,remembered,saveFailed=false,focus=false,forgetFailed=false){
  if(!current(uid,gen))return;
  renderMarkdown(raw);rememberShortcut(uid);access.hidden=true;reader.hidden=false;
  readerNote.textContent=forgetFailed
    ? 'Dokumentet öppnades, men en tidigare sparad nyckel kunde inte tas bort. Rensa webbplatsdata om du vill återkalla sparad åtkomst.'
    : saveFailed
    ? 'Dokumentet öppnades, men webbläsaren kunde inte spara nyckeln. Du får ange koden nästa gång.'
    : remembered
      ? 'Upplåsningen koms ihåg på den här enheten. Välj Lås och glöm enheten om du vill att koden ska krävas igen.'
      : 'Upplåsningen sparades inte. Koden behövs nästa gång du öppnar dokumentet.';
  if(focus)$('ow-lock').focus();
}
async function showState(){
  clear();
  if(!user){status.textContent='Log in with your EBS study account first.';return}
  const uid=user.uid,gen=generation;
  if(!current(uid,gen)){status.textContent='Checking your study account…';return}
  status.textContent='Checking for a saved unlock key…';
  let key=null;
  try{key=await keyStore.load(uid)}catch{}
  if(!current(uid,gen))return;
  if(!key){fallback(uid,gen);return}
  status.textContent='Unlocking your document…';
  try{reveal(await readDocument(key),uid,gen,true)}
  catch{fallback(uid,gen,'Saved key could not unlock the document. Enter your private access code or forget the saved key.',true)}
}
form.addEventListener('submit',async e=>{
  e.preventDefault();if(!user||auth?.currentUser?.uid!==user.uid)return;
  const uid=user.uid,gen=++generation,code=field.value.trim(),shouldRemember=rememberChoice.checked,hadKey=!forgetSaved.hidden;
  field.value='';submit.disabled=true;forgetSaved.disabled=true;status.textContent='Unlocking…';
  try{
    const key=await importWorkspaceKey(code),raw=await readDocument(key);
    if(!current(uid,gen))return;
    let remembered=false,saveFailed=false,forgetFailed=false;
    if(shouldRemember){
      try{await keyStore.save(uid,key);remembered=true}
      catch{saveFailed=true}
    }else if(hadKey){
      try{await keyStore.forget(uid)}catch{forgetFailed=true}
    }
    reveal(raw,uid,gen,remembered,saveFailed,true,forgetFailed);
  }catch{fallback(uid,gen,'Unable to unlock the document. Check your private access code and try again.',hadKey)}
  finally{if(current(uid,gen)){submit.disabled=false;forgetSaved.disabled=false}}
});
async function lockAndForget(){
  if(!user||auth?.currentUser?.uid!==user.uid){clear();return}
  const uid=user.uid;clear();const gen=generation;
  status.textContent='Removing saved key…';
  try{
    await keyStore.forget(uid);
    fallback(uid,gen,'Saved unlock key removed. Enter your private access code.');
    if(current(uid,gen))field.focus();
  }catch{fallback(uid,gen,'Could not verify removal of the local key. Clear the site data in this browser to revoke saved access.',true)}
}
$('ow-lock').addEventListener('click',lockAndForget);
forgetSaved.addEventListener('click',lockAndForget);
$('ow-logout').addEventListener('click',async()=>{
  clear();status.textContent='Signing out…';try{await signOutAccount(auth)}
  catch{if(user&&auth?.currentUser?.uid===user.uid)fallback(user.uid,generation,'Logout failed. Please try again.')}
});
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',e=>{if(e.persisted)showState()});
try{
  const core=await import('/assets/account-core.js?v=1');
  const {signOut}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
  auth=core.auth;signOutAccount=signOut;
  core.onAuthStateChanged(auth,next=>{user=next;showState()},()=>{user=null;clear();login.hidden=true;status.textContent='Account service unavailable. Please reload.'});
}catch{user=null;clear();login.hidden=true;status.textContent='Account service unavailable. Please reload.'}
