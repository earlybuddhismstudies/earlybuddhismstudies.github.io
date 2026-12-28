/* Real-time Chromium check of browser-native IndexedDB key cloning.
   Only a localhost fixture with synthetic data; no live Firebase or credentials. */
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const base=process.argv[2]||'http://127.0.0.1:8765';
const executable=process.argv[3]||'google-chrome';
const profile=await mkdtemp(join(tmpdir(),'ebs-owner-key-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label,ms=20000){
  const until=Date.now()+ms;let last;
  while(Date.now()<until){try{const result=await fn();if(result)return result}catch(error){last=error}await pause(100)}
  throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
let socket;
try{
  const port=await waitFor(async()=>{return (await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]},'Chromium startup');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let id=0;const pending=new Map(),exceptions=[];
  let intercept=null;
  socket.addEventListener('message',e=>{
    const data=JSON.parse(e.data);
    if(data.method==='Fetch.requestPaused'){intercept?.(data.params).catch(error=>exceptions.push(String(error)));return}
    if(data.method==='Runtime.exceptionThrown'){exceptions.push(data.params.exceptionDetails.text+' '+(data.params.exceptionDetails.exception?.description||''));return}
    const item=pending.get(data.id);if(!item)return;
    pending.delete(data.id);if(data.error)item.reject(Error(data.error.message));else item.resolve(data.result);
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const seq=++id;pending.set(seq,{resolve,reject});socket.send(JSON.stringify({id:seq,method,params}));
  });
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Page.navigate',{url:base+'/.github/fixtures/owner-workspace-key-smoke.html'});
  const result=await waitFor(async()=>{
    const probe=await call('Runtime.evaluate',{expression:"JSON.stringify({result:document.body?.dataset.result||'',text:document.getElementById('result')?.textContent||''})",returnByValue:true});
    const state=JSON.parse(probe.result.value||'{}');
    if(state.result==='pass'||state.result==='fail')return state;
    if(exceptions.length)return {result:'fail',text:exceptions.join(' | ')};
    return null;
  },'IndexedDB key test');
  assert.equal(result.result,'pass',result.text);
  console.log('PASS: non-extractable CryptoKey survived IndexedDB reopen, decrypted fixture, remained separate by account, and was removed by Forget.');

// Exercise the real private page with only synthetic authentication and ciphertext.
// No live Google sign-in or private document is accessed.
const uid='owner-layout-fixture';
const rawKey=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
const key=await crypto.subtle.importKey('raw',rawKey,{name:'AES-GCM'},false,['encrypt']);
const FORMAT='ebs-owner-document-v1';
const b64=x=>Buffer.from(x).toString('base64url');
const plain='# Synthetic workspace\n\nPrivate layout test\n\n## Section\nFixture only; no real private data.\n\n| Topic | Item |\n| Example | Example |';
const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(FORMAT)},key,new TextEncoder().encode(plain));
const payload=JSON.stringify({format:FORMAT,iv:b64(iv),ciphertext:b64(cipher)});
const authMock=`
const listeners=new Set();
let uid=sessionStorage.getItem('ebs-test-auth-uid')??'owner-layout-fixture';
export const auth={currentUser:uid?{uid}:null};
export function onAuthStateChanged(_auth,next){listeners.add(next);queueMicrotask(()=>next(auth.currentUser));return()=>listeners.delete(next)}
globalThis.__ownerTestSetUid=value=>{
 sessionStorage.setItem('ebs-test-auth-uid',value||'');
 auth.currentUser=value?{uid:value}:null;
 for(const fn of listeners)fn(auth.currentUser);
};
`;
intercept=async({requestId,request})=>{
 const u=new URL(request.url);
 let body,type;
 if(u.origin===new URL(base).origin&&u.pathname==='/assets/account-core.js'){body=authMock;type='text/javascript'}
 else if(u.href==='https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'){body='export async function signOut(){globalThis.__ownerTestSetUid(null)}';type='text/javascript'}
 else if(u.origin===new URL(base).origin&&u.pathname==='/assets/owner-workspace.enc.json'){body=payload;type='application/json'}
 else if(u.origin!==new URL(base).origin){await call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});return}
 else{await call('Fetch.continueRequest',{requestId});return}
 await call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:type},{name:'Access-Control-Allow-Origin',value:'*'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(body).toString('base64')});
};
await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
const evaluate=async expression=>{
 const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
 return result.result.value;
};
const metric=async width=>call('Emulation.setDeviceMetricsOverride',{width,height:850,deviceScaleFactor:1,mobile:false});
const linkSelector='#ps-nav a[href="/owner-workspace.html"]';
const navGeometry=()=>evaluate(`(()=>{const n=document.querySelector('#ps-nav'),m=document.querySelector('main,.guide-shell');if(!n||!m)return null;const a=n.getBoundingClientRect(),b=m.getBoundingClientRect();return {width:a.width,right:a.right,mainLeft:b.left,display:getComputedStyle(n).display,scrollWidth:document.documentElement.scrollWidth,innerWidth:innerWidth}})()`);
const waitLayout=(path,label)=>waitFor(()=>evaluate(`location.pathname===${JSON.stringify(path)} && document.documentElement.dataset.ebsLayoutReady==='1' && !!document.querySelector('#ps-nav')`),label);
await metric(1280);
await call('Page.navigate',{url:base+'/project-guide.html'});
await waitLayout('/project-guide.html','public reference layout');
const publicNav=await navGeometry();
assert.equal(publicNav.display,'block');assert.ok(publicNav.width>=245);
await call('Page.navigate',{url:base+'/owner-workspace.html'});
await waitLayout('/owner-workspace.html','private layout');
await waitFor(()=>evaluate("!document.getElementById('ow-unlock').hidden"),'signed-in locked workspace');
const locked=await navGeometry();
assert.equal(locked.display,'block');assert.equal(locked.width,publicNav.width);
assert.ok(locked.mainLeft>=locked.right-1,'private content overlaps sidebar');
assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(linkSelector)})`),false);
assert.equal(await evaluate("document.getElementById('ow-document').textContent"),'');
await evaluate(`document.getElementById('ow-key').value=${JSON.stringify(b64(rawKey))};document.getElementById('ow-remember').checked=true;document.getElementById('ow-unlock').requestSubmit()`);
await waitFor(()=>evaluate("!document.getElementById('ow-reader').hidden"),'synthetic unlock');
await waitFor(()=>evaluate(`document.querySelector(${JSON.stringify(linkSelector)})?.getAttribute('aria-current')==='page'`),'same-tab private shortcut selected');
assert.equal(await evaluate("document.getElementById('ow-document').textContent.includes('Fixture only; no real private data.')"),true);
assert.equal(await evaluate("!!document.querySelector('#ebs-feedback-launch,.wl-rail,[data-ebs-research-note]')"),false);
const publicReaders=await evaluate("performance.getEntriesByType('resource').map(r=>new URL(r.name).pathname).filter(path=>/\\/(research-feedback|back-to-top|pali-lookup|path-references|source-passages)\\.(?:js|mjs)$/.test(path))");
assert.deepEqual(publicReaders,[],'private page must not load public reader scripts');
assert.ok((await navGeometry()).mainLeft>=locked.right-1);
const previousOrigin=await evaluate('performance.timeOrigin');
await call('Page.reload',{ignoreCache:true});
await waitFor(()=>evaluate(`performance.timeOrigin!==${previousOrigin}`),'new document after reload');
await waitLayout('/owner-workspace.html','private reopened layout');
await waitFor(()=>evaluate("!document.getElementById('ow-reader').hidden"),'remembered automatic unlock');
await waitFor(()=>evaluate(`document.querySelector(${JSON.stringify(linkSelector)})?.getAttribute('aria-current')==='page'`),'reopened shortcut selected');
await metric(390);
await waitFor(async()=> (await navGeometry())?.display==='none','mobile menu closed by default');
await evaluate("document.querySelector('.ps-head .ps-menu').click()");
await waitFor(async()=> (await navGeometry())?.display==='block','mobile menu opened');
assert.equal(await evaluate(`document.querySelector(${JSON.stringify(linkSelector)})?.getAttribute('aria-current')`),'page');
const mobile=await navGeometry();assert.ok(mobile.scrollWidth<=mobile.innerWidth+1,'mobile viewport overflows');
await evaluate("document.querySelector('#ps-nav .ps-menu').click()");
await waitFor(async()=> (await navGeometry())?.display==='none','mobile close');
await evaluate("globalThis.__ownerTestSetUid('another-fixture')");
await waitFor(()=>evaluate("document.getElementById('ow-reader').hidden && !document.getElementById('ow-unlock').hidden"),'other account locked');
assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(linkSelector)})`),false);
assert.equal(await evaluate("document.getElementById('ow-document').textContent"),'');
await evaluate("globalThis.__ownerTestSetUid('owner-layout-fixture')");
await waitFor(()=>evaluate("!document.getElementById('ow-reader').hidden"),'owner returns');
await evaluate("document.getElementById('ow-logout').click()");
await waitFor(()=>evaluate("document.getElementById('ow-reader').hidden && !document.getElementById('ow-login').hidden"),'logged out');
assert.equal(await evaluate("document.getElementById('ow-document').textContent"),'');
assert.equal(await evaluate(`!!document.querySelector(${JSON.stringify(linkSelector)})`),false);
await call('Fetch.disable');
console.log('PASS: shared desktop navigation, mobile drawer, same-tab private shortcut, automatic reopen, account isolation and no public feedback modules on private workspace.');

}finally{
  socket?.close();chrome.kill();
  await pause(300);
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
