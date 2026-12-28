/* Targeted responsive check of the Ethical Purification reading model. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);
const directory=await readFile('thematic-studies.html','utf8');
const study=JSON.parse(await readFile('themes/vinaya/study.json','utf8'));
const paths=[...new Set([...directory.matchAll(/<a href="([^"]+)" class="theme-entry"/g)].map(m=>m[1]).concat(study.chapters.map(x=>x.path),'/ethical-purification-in-early-buddhism-research.html','/ethical-purification-to-jhana-research.html','/texts/dhamma-path-guide.html'))];
const profile=await mkdtemp(join(tmpdir(),'ebs-thematic-'));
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
   await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate('location.pathname==='+JSON.stringify(path)+' && !!document.querySelector("main.ebs-thematic-reader") && !!document.querySelector("link[href*=thematic-reader]")?.sheet && document.documentElement.dataset.ebsLayoutReady==="1"'),path+' reader');
   const states=[];
   for(const width of [1440,390]){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await sleep(180);
     const state=await evaluate(`(()=>{const main=document.querySelector('main.ebs-thematic-reader'),rect=main.getBoundingClientRect();const ds=[...main.querySelectorAll('details.ebs-research-detail')];const openFigures=[...main.querySelectorAll('.ebs-flow-figure')].filter(e=>e.getClientRects().length);const c=e=>getComputedStyle(e);return {width:innerWidth,mainFits:rect.left>=-2&&rect.right<=innerWidth+2,details:ds.map(d=>({label:d.querySelector('summary').innerText,border:c(d).borderTopWidth,background:c(d).backgroundColor,shadow:c(d).boxShadow,open:d.open})),figures:openFigures.map(f=>({background:c(f).backgroundColor,shadow:c(f).boxShadow,border:c(f).borderTopWidth}))}})()`);
     assert.ok(state.mainFits,path+' reading column fits '+width+': '+JSON.stringify(state));
     for(const d of state.details){assert.ok(d.label&&d.border==='0px'&&d.shadow==='none'&&d.background==='rgba(0, 0, 0, 0)',path+' open evidence styling '+JSON.stringify(d));}
     for(const f of state.figures){assert.ok(f.border==='0px'&&f.shadow==='none'&&f.background==='rgba(0, 0, 0, 0)',path+' open analytical diagram '+JSON.stringify(f));}
     states.push(width);
   }
   const target=await evaluate(`(()=>{const d=document.querySelector('main.ebs-thematic-reader details.ebs-research-detail');if(!d)return null;return [...d.querySelectorAll('[id]')].find(e=>e.id)?.id||null})()`);
   if(target){
     await call('Page.navigate',{url:base+path+'#'+encodeURIComponent(target)});
     await until(()=>evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(target)});return e?.closest('details.ebs-research-detail')?.open})()`),path+' direct evidence target');
   }
   console.log('PASS '+path+' '+states.join('/')+(target?' direct evidence link':''));
 }
 console.log('Checked '+paths.length+' reader routes.');
}finally{socket?.close();chrome.kill();await sleep(250);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
