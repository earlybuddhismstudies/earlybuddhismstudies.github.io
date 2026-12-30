/* Compact public responsive regression for captioned prose. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='https://earlybuddhismstudies.github.io',executable='google-chrome']=process.argv.slice(2);
const profile=await mkdtemp(join(tmpdir(),'ebs-flow-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,timeout=20000){const limit=Date.now()+timeout;let last;while(Date.now()<limit){try{const result=await fn();if(result)return result}catch(e){last=e}await sleep(200)}throw Error(label+' timed out'+(last?' '+last.message:''))}
let socket;
try{
 const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
 let seq=0;const pending=new Map();
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
 const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},30000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');await call('Network.enable');
 await call('Network.setCacheDisabled',{cacheDisabled:true});
 for(const [width,height,touch] of [[1440,1000,false],[390,844,true],[768,1024,true],[1024,768,true],[1366,1024,true]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch});
   await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
   await call('Page.navigate',{url:base+'/study/anapanasati/article.html?flowaudit='+Date.now()+'#functions'});
   await until(()=>evaluate('document.readyState==="complete" && document.documentElement.dataset.ebsLayoutReady==="1" && document.querySelectorAll(".ebs-illustrated-passage__continuation").length>=2 && !!document.querySelector("link[data-ebs-illustrated-flow]")'),'published layout at '+width);
   for(const night of [false,true]){
     await evaluate(`(()=>{if(document.documentElement.hasAttribute('data-ebs-night')!==${night})document.querySelector('[data-ebs-night-toggle]').click()})()`);
     await until(()=>evaluate(`document.documentElement.hasAttribute('data-ebs-night')===${night}`),'theme');
     const state=await evaluate(`(async()=>{
       await document.fonts.ready;
       const figures=[...document.querySelectorAll('figure.ebs-illustrated-passage')].filter(f=>f.querySelector('.ebs-illustrated-passage__continuation') && /(?:rain|crossroads)\.webp/.test(f.querySelector('img')?.getAttribute('src')||''));
       const ink=p=>{const r=document.createRange();r.selectNodeContents(p);return [...r.getClientRects()].filter(x=>x.width>0&&x.height>0)};
       await Promise.all(figures.map(async f=>{const i=f.querySelector('img');i.loading='eager';await i.decode()}));
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
       return {viewport:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth+2,figures:figures.map(f=>{
         const body=f.querySelector('.ebs-illustrated-passage__body'),media=body.querySelector('.ebs-illustrated-passage__media'),img=media.querySelector('img'),caption=media.querySelector('figcaption'),p=body.querySelector('p:not(.ebs-illustrated-passage__continuation)'),next=body.querySelector('.ebs-illustrated-passage__continuation');
         const a=img.getBoundingClientRect(),b=caption.getBoundingClientRect(),c=p.getBoundingClientRect(),d=next.getBoundingClientRect(),g=body.getBoundingClientRect(),pLines=ink(p),nLines=ink(next);
         const floated=getComputedStyle(media).float==='right',lineHeight=parseFloat(getComputedStyle(p).lineHeight)||30;
         return {section:f.closest('section')?.id,readingWidth:g.width,mediaWidth:a.width,captionGap:b.top-a.bottom,captionAligned:Math.abs(a.left-b.left)<=3&&Math.abs(a.width-b.width)<=3,floated,paragraphGap:Math.min(...nLines.map(r=>r.top))-Math.max(...pLines.map(r=>r.bottom)),lineHeight,stackOrder:a.top>=c.bottom-2&&d.top>=b.bottom-2,afterCaption:d.top-b.bottom,contained:b.bottom<=g.bottom+2,hasImage:img.naturalWidth>0,captionFits:caption.scrollWidth<=caption.clientWidth+2};
       })};
     })()`);
     console.log('EBS_FLOW '+width+' '+(night?'night':'day')+' '+JSON.stringify(state));
     assert.equal(state.viewport,width);assert.equal(state.figures.length,2);assert.equal(state.overflow,false);
     for(const f of state.figures){
       assert.ok(f.hasImage&&f.captionAligned&&f.captionGap>=-2&&f.captionGap<=12&&f.captionFits&&f.contained,'caption geometry '+JSON.stringify(f));
       assert.equal(f.floated,f.readingWidth>=560,'responsive float '+JSON.stringify(f));
       if(f.floated)assert.ok(f.paragraphGap>=-2&&f.paragraphGap<=f.lineHeight*1.35,'prose gap '+JSON.stringify(f));
       else assert.ok(f.stackOrder&&f.afterCaption>=-2&&f.afterCaption<=30,'stacked order '+JSON.stringify(f));
     }
   }
 }
 console.log('EBS_FLOW PASS: all five desktop, phone and tablet viewports in both themes');
}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
