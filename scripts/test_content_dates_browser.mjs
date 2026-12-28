/* Verify actual date placement and values on representative public layouts. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);
const {pages}=JSON.parse(await readFile('assets/content-updates.json','utf8'));
const paths=['/','/concepts.html','/study/sila/','/thematic-studies.html','/texts/dhamma-path-guide.html','/voices-of-awakening.html','/pali/study/','/project-guide.html','/pali/vocabulary/'];
const footerOnly=new Set(['/','/pali/study/','/project-guide.html','/pali/vocabulary/']);
const profile=await mkdtemp(join(tmpdir(),'ebs-content-date-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket,seq=0;const pending=new Map();
async function until(fn,label){const end=Date.now()+15000;while(Date.now()<end){try{let v=await fn();if(v)return v}catch{}await sleep(100)}throw Error(label+' timed out');}
try{
 const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
 const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},20000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 for(const path of paths){
   assert.match(pages[path],/^\d{4}-\d{2}-\d{2}$/,path+' has a historical date');
   await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate('location.pathname==='+JSON.stringify(path)+' && !!document.querySelector("[data-ebs-content-date] time") && document.documentElement.dataset.ebsLayoutReady==="1"'),path+' content date');
   for(const width of [1440,390,320]){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await sleep(120);
     const state=await evaluate(`(()=>{const items=[...document.querySelectorAll('[data-ebs-content-date]')],e=items[0],r=e.getBoundingClientRect(),c=getComputedStyle(e);return {count:items.length,date:e.querySelector('time')?.dateTime,label:e.innerText,notice:!!e.closest('[data-ebs-research-note]'),footer:!!e.closest('footer'),width:r.width,fits:r.left>=-2&&r.right<=innerWidth+2,font:parseFloat(c.fontSize),border:c.borderTopWidth,shadow:c.boxShadow}})()`);
     assert.equal(state.count,1,path+' one date');
     assert.equal(state.date,pages[path],path+' date comes from content index');
     assert.ok(state.label.startsWith('Content updated '),path+' explicit content date');
     assert.equal(state.notice,!footerOnly.has(path),path+' proper placement '+JSON.stringify(state));
     assert.ok(state.width>0&&state.fits&&state.font<=15&&state.border==='0px'&&state.shadow==='none',path+' discreet responsive date at '+width+' '+JSON.stringify(state));
   }
   console.log('PASS '+path+' '+pages[path]+' (desktop, mobile, 320px)');
 }
 console.log('All representative content dates passed.');
}finally{socket?.close();chrome.kill();await sleep(250);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
