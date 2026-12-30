/* Account navigation regression, independent of external credentials and study data. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);

const paths=['/','/study/sila/','/pali/study/'];
const profile=await mkdtemp(join(tmpdir(),'ebs-account-access-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket,seq=0;const pending=new Map();
async function until(fn,label){const end=Date.now()+15000;while(Date.now()<end){try{let v=await fn();if(v)return v}catch{}await sleep(100)}throw Error(label+' timed out');}
try{
 const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
 let intercept=null;
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.method==='Fetch.requestPaused'){void intercept?.(m.params).catch(err=>console.error(err));return}const p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
 const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},20000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 const measure=()=>evaluate(`(()=>{const h=document.querySelector('body>header'),b=h?.querySelector('[data-ebs-account-toggle]'),r=b?.getBoundingClientRect(),t=h?.querySelector('.ps-icons')?.getBoundingClientRect();return {exists:!!b,visible:!!(r?.width&&r?.height)&&getComputedStyle(b).visibility!=='hidden',fit:!!r&&r.left>=-1&&r.right<=innerWidth+1&&t.right<=innerWidth+1,hit:!!r&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)),controls:b?.getAttribute('aria-controls'),lang:document.documentElement.dataset.ebsReaderLanguage,focus:document.body.classList.contains('ps-focus')}})()`);
 async function verify(path,width,focus){
   const state=await measure();
   assert.ok(state.exists&&state.visible&&state.fit&&state.hit&&state.controls==='ps-account'&&state.focus===focus,path+' '+width+' '+JSON.stringify(state));
   await evaluate("document.querySelector('header [data-ebs-account-toggle]').click()");
   await until(()=>evaluate(`(()=>{const panel=document.getElementById('ps-account'),link=panel?.querySelector('a[href^="/account.html"]');return document.body.dataset.panel==='account'&&!!panel?.getClientRects().length&&!!link?.getClientRects().length})()`),path+' visible account route '+width);
   await evaluate("document.querySelector('header [data-ebs-account-toggle]').click()");
   assert.notEqual(await evaluate('document.body.dataset.panel'),'account','Account panel closes');
   console.log('PASS '+path+' '+width+'px '+state.lang+' focus='+focus);
 }
 for(const path of paths) {
   for(const lang of path==='/'?['en','sv']:['en']){
     await call('Page.navigate',{url:base+path+'?lang='+lang});
     await until(()=>evaluate(`location.pathname===${JSON.stringify(path)}&&document.documentElement.dataset.ebsLayoutReady==='1'&&!!document.querySelector('.ebs-language-switch')&&!!document.querySelector('link[href*=header-tools]')?.sheet&&document.documentElement.dataset.ebsReaderLanguage===${JSON.stringify(lang)}`),path+' shell '+lang);
     for(const width of (path==='/'?[1440,1024,834,768,640,481,430,390,375,320]:[1440,834,390,320])){
       await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
       await sleep(120);
       await verify(path,width,false);
       await evaluate("document.querySelector('[data-focus-mode]').click()");
       await verify(path,width,true);
       await evaluate("document.querySelector('[data-focus-mode]').click()");
     }
   }
 }
 console.log('Account access verified on desktop, tablet and phone, in both languages and Focus mode.');
 // Fresh device, authenticated owner, only a synthetic server-synced link.
 // No real account, Firebase traffic, stored unlock key or private document.
 const mockAuth=`const listeners=new Set();export const auth={currentUser:{uid:'owner-fixture',email:'fixture@example.invalid'}};
 export function onAuthStateChanged(_auth,callback){listeners.add(callback);queueMicrotask(()=>callback(auth.currentUser))}
 globalThis.__testAccount=uid=>{auth.currentUser=uid?{uid,email:'fixture@example.invalid'}:null;for(const cb of listeners)cb(auth.currentUser)};`;
 intercept=async({requestId,request})=>{
   const url=new URL(request.url);let body;
   if(url.origin===new URL(base).origin&&url.pathname==='/assets/account-core.js')body=mockAuth;
   else if(url.origin===new URL(base).origin&&url.pathname==='/assets/owner-workspace-shortcut-cloud.mjs')body="export async function hasWorkspaceShortcut(uid){return uid==='owner-fixture'};export async function rememberWorkspaceShortcut(){};export async function isCommunityOwner(){return false}";
   else if(url.href==='https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')body="export const signOut=async()=>globalThis.__testAccount(null);export const getAuth=()=>({});export const onAuthStateChanged=()=>{};export const signInWithEmailAndPassword=()=>{};export const createUserWithEmailAndPassword=()=>{};export const sendPasswordResetEmail=()=>{}";
   else if(url.origin!==new URL(base).origin){await call('Fetch.failRequest',{requestId,errorReason:'BlockedByClient'});return}
   else{await call('Fetch.continueRequest',{requestId});return}
   await call('Fetch.fulfillRequest',{requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(body).toString('base64')});
 };
 await call('Network.enable');
 await call('Network.setCacheDisabled',{cacheDisabled:true});
 await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});
 await call('Page.navigate',{url:base+'/?lang=en&fixture=workspace'});
 const shortcut='#ps-account a[href="/owner-workspace.html"]',navShortcut='#ps-nav a[href="/owner-workspace.html"]';
 await until(()=>evaluate(`!!document.querySelector('${shortcut}')&&!!document.querySelector('${navShortcut}')&&!!globalThis.__testAccount`),'new device account shortcut');
 assert.equal(await evaluate("Object.keys(localStorage).some(k=>k.startsWith('ebs-private-workspace-v1:'))"),false);
 await evaluate("document.querySelector('header [data-ebs-account-toggle]').click()");
 await until(()=>evaluate(`(()=>{const a=document.querySelector('${shortcut}'),r=a?.getBoundingClientRect();return !!r&&r.width>0&&r.left>=0&&r.right<=innerWidth+1&&a.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})()`),'mobile account roadmap reachable');
 await evaluate("document.querySelector('header [data-ebs-account-toggle]').click();document.querySelector('[data-focus-mode]').click();document.querySelector('header [data-ebs-account-toggle]').click()");
 await until(()=>evaluate(`document.body.classList.contains('ps-focus')&&!!document.querySelector('${shortcut}')?.getClientRects().length`),'Focus mode roadmap');
 await evaluate("globalThis.__testAccount('other-fixture')");
 await until(()=>evaluate(`!document.querySelector('${shortcut}')&&!document.querySelector('${navShortcut}')`),'different account has no private shortcut');
 await evaluate("globalThis.__testAccount('owner-fixture')");
 await until(()=>evaluate(`!!document.querySelector('${shortcut}')&&!!document.querySelector('${navShortcut}')`),'owner returns');
 await evaluate('globalThis.__testAccount(null)');
 await until(()=>evaluate(`!document.querySelector('${shortcut}')&&!document.querySelector('${navShortcut}')`),'signed out hides private shortcut');
 await call('Page.navigate',{url:base+'/account.html'});
 await until(()=>evaluate("location.pathname==='/account.html'&&!!document.querySelector('#owner-workspace-shortcut')&&!document.querySelector('#owner-workspace-shortcut').hidden"),'account page shows synced roadmap');
 await call('Fetch.disable');
 console.log('PASS mobile synced roadmap in account panel, Focus mode, account page and menu; account switch and sign-out hide it.');
}finally{socket?.close();chrome.kill();await sleep(250);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
