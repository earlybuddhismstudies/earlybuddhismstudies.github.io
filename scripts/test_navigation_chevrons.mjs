/* Responsive regression for the shared forward-navigation marker. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);
const pages=['/','/thematic-studies.html','/concepts.html','/study/sanna/','/study/uposatha/','/study/anapanasati/article.html','/study/jhana/','/texts/sutta-studies.html','/texts/dhamma-path.html','/texts/dhamma-path-guide.html','/texts/dn.html','/texts/an5.57.html','/pali/','/pali/pericopes/','/pali/study/','/voices-of-awakening.html','/buddhas-world.html','/comparative-buddhist-studies.html','/dhammapada-study.html','/going-forth/','/project-guide.html','/rejected-views.html','/history/'];
const profile=await mkdtemp(join(tmpdir(),'ebs-chevron-'));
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
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 for(const path of pages){
   await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate('document.readyState==="complete" && document.body.classList.contains("ps-shell") && !!document.querySelector("link[href*=white-lotus]")'),path+' shared shell');
   for(const width of [1440,390]){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await call('Emulation.setTouchEmulationEnabled',{enabled:width<600,maxTouchPoints:1});
     await sleep(250);
     const state=await evaluate(`(()=>{
       const old=[],duplicates=[],invalid=[];let total=0;
       const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
       const shape=s=>s.content==='""'&&parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderRightWidth)>0&&s.display!=='none';
       for(const a of document.querySelectorAll('a[href]')){
         if(!visible(a))continue;
         const text=a.innerText.trim(),s=getComputedStyle(a,'::after');
         let count=shape(s)?1:0;
         if(/[→›➜⟶»❯]\\s*$/.test(text)||/[→›➜⟶»❯]/.test(s.content))old.push(text.slice(-100));
         for(const el of a.querySelectorAll('h3,span')){
           if(!visible(el))continue;
           if(shape(getComputedStyle(el,'::after')))count++;
           if(el.classList.contains('ebs-link-chevron')){
             count++;const c=getComputedStyle(el);
             if(parseFloat(c.width)!==8||parseFloat(c.borderTopWidth)<1||parseFloat(c.borderRightWidth)<1)invalid.push(text.slice(0,100));
           }
         }
         if(count>1)duplicates.push(text.slice(0,100)); if(count)total++;
       }
       return {old,duplicates,invalid,total,viewport:innerWidth,themes:[...document.querySelectorAll('a.theme-entry')].map(a=>shape(getComputedStyle(a,'::after')))};
     })()`);
     assert.deepEqual(state.old,[],path+' legacy right arrows at '+width);
     assert.deepEqual(state.duplicates,[],path+' double arrows at '+width);
     assert.deepEqual(state.invalid,[],path+' malformed chevrons at '+width);
     if(path==='/thematic-studies.html'){assert.ok(state.themes.length>=9);assert.ok(state.themes.every(Boolean));}
     console.log(path+' '+width+'px PASS, '+state.total+' navigation cues');
   }
 }
 // Dynamically added links and semantic arrows are handled independently.
 const probe=await evaluate(`(async()=>{const div=document.createElement('div');div.innerHTML='<a href="/"><span>Example →</span><span aria-hidden="true">›</span></a><p>cause → effect</p>';document.body.append(div);await new Promise(r=>setTimeout(r,50));const a=div.querySelector('a');return {count:a.querySelectorAll('.ebs-link-chevron').length,text:a.textContent,prose:div.querySelector('p').textContent}})()`);
 assert.deepEqual(probe,{count:1,text:'Example',prose:'cause → effect'});
}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
