/* Full White Lotus language-layout regression. No remote account is required for the static shell. */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);
const files=(await readdir('pali',{recursive:true})).filter(p=>p.endsWith('.html')).sort();
const pages=files.map(p=>'/pali/'+p.replace(/index\.html$/,''));
const studioRoutes=['home','course','lesson','practice','studio','knowledge','read','words','ready','grammar','build','translate','listen'];
assert.ok(pages.includes('/pali/study/')&&pages.includes('/pali/pericopes/'),'Language directory inventory');
const profile=await mkdtemp(join(tmpdir(),'ebs-pali-layout-'));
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
 const width=async w=>{
   await call('Emulation.setDeviceMetricsOverride',{width:w,height:900,deviceScaleFactor:1,mobile:w<600});
   await call('Emulation.setTouchEmulationEnabled',{enabled:w<600,maxTouchPoints:1});
 };
 const open=async path=>{
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate(`location.pathname===${JSON.stringify(path.split('#')[0])} && document.body?.classList.contains('ps-shell') && document.documentElement.dataset.ebsLayoutReady==='1'`),path+' layout');
 };
 const failures=[];
 const staticMeasure=`(()=>{
   const body=document.body,main=document.querySelector('main'),rail=document.querySelector('body>.wl-rail'),h=main.querySelector('h1'),r=rail?.getBoundingClientRect(),m=main.getBoundingClientRect(),style=rail&&getComputedStyle(rail);
   const contents=document.querySelector('.pali-local-contents'),control=document.querySelector('.pc-reading-controls');
   const targets=[...document.querySelectorAll('.pali-local-contents a[href^="#"]')].map(a=>[a.hash,!!document.getElementById(a.hash.slice(1))]);
   return {kind:body.dataset.paliLayout,background:body.classList.contains('pali-background-context'),rails:document.querySelectorAll('body>.wl-rail').length,
     art:rail?.querySelectorAll('img[src*="manuscript.webp"]').length,h:!!h?.textContent.trim(),align:getComputedStyle(h).textAlign,
     geometry:!!r&&r.left>=-1&&r.right<=innerWidth+1&&m.left>=-1&&m.right<=innerWidth+1,position:style?.position,
     separated:!!r&&m.right<=r.left+2,border:style?.borderTopWidth,radius:style?.borderTopLeftRadius,
     contents:contents?.parentElement===rail?'rail':main.contains(contents)?'main':null,
     controls:control?.parentElement===rail?'rail':main.contains(control)?'main':null,
     originalControls:!control||['pcHidePali','pcHideEnglish','pcTranslation'].every(id=>document.querySelectorAll('#'+id).length===1),
     targets,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,railOverflow:rail?rail.scrollWidth-rail.clientWidth:null,
     backgroundContents:!!main.querySelector('.pali-background-mobile-contents')?.getClientRects().length,
     overflowing:[...main.querySelectorAll('*')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&b.right>innerWidth+2&&!e.closest('table,.pali-table-wrap,.vocab-table-wrap')}).slice(0,8).map(e=>[e.tagName,e.id,e.className?.baseVal||String(e.className),Math.round(e.getBoundingClientRect().right)])};
 })()`;
 for(const path of pages.filter(p=>p!=='/pali/study/')){
   try{
   await width(1440);await open(path);
   await until(()=>evaluate('!!document.querySelector("body>.wl-rail")'),path+' contextual pane');
   const representative=!path.startsWith('/pali/pericopes/')||path==='/pali/pericopes/'||path.endsWith('/five-hindrances.html');
   for(const w of representative?[1440,1024,390,320]:[1440,390]){
     await width(w);
     const state=await until(async()=>{
       const s=await evaluate(staticMeasure);
       return (s.background||s.contents===(w>=1180?'rail':'main'))?s:null;
     },path+' responsive contents '+w);
     assert.equal(state.rails,1,path+' one contextual rail');
     assert.equal(state.art,1,path+' manuscript art');
     assert.ok(state.h&&state.align==='left'&&state.geometry,path+' reading geometry '+w+' '+JSON.stringify(state));
     assert.ok(state.targets.every(([,exists])=>exists),path+' all local anchors exist');
     assert.ok(state.overflow<=2&&state.railOverflow<=2,path+' document/rail overflow '+w+' '+JSON.stringify(state));
     if(w>=1180)assert.ok(state.position==='fixed'&&state.separated&&parseFloat(state.border)>0&&parseFloat(state.radius)>0,path+' right column '+JSON.stringify(state));
     else assert.equal(state.position,'static',path+' inline/tablet rail');
     if(state.background&&w<1180)assert.ok(state.backgroundContents,path+' mobile article contents');
     if(state.kind==='formula'){
       assert.equal(state.controls,w>=1180?'rail':'main',path+' original reading controls');
       assert.ok(state.originalControls,path+' unique original input IDs');
     }
   }
   if(representative){
     await width(1440);
     await evaluate("document.querySelector('[data-focus-mode]').click()");
     await until(()=>evaluate('document.body.classList.contains("ps-focus")'),path+' Focus');
     const state=await evaluate(staticMeasure);
     assert.ok(state.background?state.backgroundContents:state.contents==='main',path+' Focus preserves contents');
     if(state.kind==='formula'){
       assert.equal(state.controls,'main',path+' Focus preserves reading settings');
       const matched=await evaluate(`(()=>{const input=document.querySelector('#pcHidePali'),passage=document.querySelector('#passage');const before=input.checked;input.click();const ok=passage.classList.contains('pc-hide-pali')===input.checked&&before!==input.checked;input.click();return ok})()`);
       assert.ok(matched,path+' moved toggle still controls text');
     }
     await evaluate("document.querySelector('[data-focus-mode]').click()");
   }
   console.log(path+' PASS desktop and mobile contextual layout');
   }catch(error){failures.push(path+': '+error.message);console.error(path+' FAILED: '+error.message)}
 }
 // The studio's application owns this rail; check every view, not a second rail.
 await width(1440);await open('/pali/study/');
 for(const route of studioRoutes){
   await evaluate(`location.hash=${JSON.stringify('#'+route)}`);
   await until(()=>evaluate(`document.body.dataset.courseView===${JSON.stringify(route)} && !!document.querySelector('#page-title')?.textContent.trim()`),'studio '+route);
   for(const w of (route==='lesson'?[1920,1440,390]:[1440,390])){
     await width(w);await sleep(100);
     const s=await evaluate(`(()=>{const paper=document.querySelector('#paper'),rail=document.querySelector('#rail'),h=document.querySelector('#page-title'),p=paper.getBoundingClientRect(),r=rail.getBoundingClientRect();return {rail:!!rail,duplicated:document.querySelectorAll('body>.wl-rail').length,art:rail.querySelectorAll('img[src*="manuscript.webp"]').length,align:getComputedStyle(h).textAlign,fit:p.left>=-1&&p.right<=innerWidth+1,railFits:!r.width||r.right<=innerWidth+1,separated:p.right<=r.left+2}})()`);
     assert.ok(s.rail&&!s.duplicated&&s.art===1&&s.align==='left'&&s.fit&&s.railFits,'studio '+route+' '+w+' '+JSON.stringify(s));
     if(w>=1180)assert.ok(s.separated,'studio '+route+' word/support pane not covering paper');
     if(route==='lesson'){
       const measure=await evaluate(`(()=>{const el=document.querySelector('#paper .ps-course.ps-lesson');if(!el)return null;const p=el.parentElement,c=getComputedStyle(p),available=p.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight);return {width:el.getBoundingClientRect().width,available,cap:getComputedStyle(el).maxWidth,chapter:el.querySelector('.ps-lesson-chapter')?.getBoundingClientRect().width}})()`);
       assert.ok(measure&&measure.cap==='none'&&Math.abs(measure.width-measure.available)<3&&(!measure.chapter||Math.abs(measure.chapter-measure.width)<3),'lesson fills actual reading column '+w+' '+JSON.stringify(measure));
     }
   }
   console.log('studio #'+route+' PASS desktop and mobile');
 }
 assert.deepEqual(failures,[],'All static language layouts must pass');
 console.log('Verified '+(pages.length-1)+' static language pages and '+studioRoutes.length+' studio routes.');
}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
