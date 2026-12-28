import {decryptWorkspace} from './owner-workspace-crypto.mjs?v=1';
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
let auth=null,user=null,generation=0,signOutAccount=null;
function clear(){
  generation++;doc.replaceChildren();field.value='';reader.hidden=true;access.hidden=false;submit.disabled=false;form.hidden=!user;login.hidden=!!user;
}
function showState(){
  clear();status.textContent=user?'Signed in. Unlock your private document.':'Log in with your EBS study account first.';
}
function remember(uid){
  // The device marker only controls whether the account page shows a shortcut.
  // Never save keys, plaintext, or account identifiers to a network service.
  try{localStorage.setItem('ebs-private-workspace-v1:'+uid,'1')}catch{}
}
form.addEventListener('submit',async e=>{
  e.preventDefault();if(!user||auth?.currentUser?.uid!==user.uid)return;
  const uid=user.uid,gen=++generation,code=field.value.trim();
  field.value='';submit.disabled=true;status.textContent='Unlocking…';
  try{
    const response=await fetch('/assets/owner-workspace.enc.json?v=1',{cache:'no-store',credentials:'omit'});
    if(!response.ok)throw new Error('Document unavailable');
    const raw=await decryptWorkspace(await response.json(),code);
    if(gen!==generation||!user||auth?.currentUser?.uid!==uid)return;
    if(!raw.startsWith('# ')||raw.length>200000)throw new Error('Invalid document');
    renderMarkdown(raw);remember(uid);access.hidden=true;reader.hidden=false;
    $('ow-lock').focus();
  }catch{if(gen===generation)status.textContent='Unable to unlock the document. Check your private access code and try again.'}
  finally{if(gen===generation)submit.disabled=false}
});
$('ow-lock').addEventListener('click',()=>{showState();field.focus()});
$('ow-logout').addEventListener('click',async()=>{clear();form.hidden=true;status.textContent='Signing out…';try{await signOutAccount(auth)}catch{showState();status.textContent='Logout failed. Please try again.'}});
window.addEventListener('pagehide',clear);
window.addEventListener('pageshow',e=>{if(e.persisted)showState()});
try{
  const core=await import('/assets/account-core.js?v=1');
  const {signOut}=await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js');
  auth=core.auth;signOutAccount=signOut;
  core.onAuthStateChanged(auth,next=>{user=next;showState()},()=>{user=null;clear();login.hidden=true;status.textContent='Account service unavailable. Please reload.'});
}catch{user=null;clear();login.hidden=true;status.textContent='Account service unavailable. Please reload.'}
