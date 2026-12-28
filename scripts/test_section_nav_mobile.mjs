/* Responsive contents regression in the real Chromium used by EBS mobile audits.
 * Runs on the loopback checkout, and automatically includes future collection guides.
 */
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp, mkdir, readFile, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765', executable='chromium', output='/tmp/ebs-mobile-nav']=process.argv.slice(2);
const index=JSON.parse(await readFile(new URL('../assets/collection-guide-index.json', import.meta.url),'utf8'));
const pages=['/texts/library.html',...index.filter(x=>x.kind==='Collection guide').map(x=>x.href),'/project-guide.html','/texts/mn39.html','/ethical-purification-in-early-buddhism.html'];
const selector='nav.ebs-section-nav,nav.ts-reading-nav';
const profile=await mkdtemp(join(tmpdir(),'ebs-mobile-nav-'));
await mkdir(output,{recursive:true});
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket, id=0; const pending=new Map(), results=[];
async function until(fn,label,timeout=14000){
 const end=Date.now()+timeout;
 while(Date.now()<end){try{const value=await fn();if(value)return value}catch {} await sleep(100)}
 throw Error(label+' timed out');
}
try{
 const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chromium startup');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(p=>p.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data),task=pending.get(m.id);if(!task)return;pending.delete(m.id);clearTimeout(task.timer);m.error?task.no(Error(m.error.message)):task.ok(m.result)});
 const call=(method,params={})=>new Promise((ok,no)=>{const seq=++id,timer=setTimeout(()=>{pending.delete(seq);no(Error(method+' timeout'))},15000);pending.set(seq,{ok,no,timer});socket.send(JSON.stringify({id:seq,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 for(const path of pages){
   for(const width of (path==='/texts/library.html'||path==='/project-guide.html'?[320,390,430,740]:[390])){
     const result={path,width,passed:false};
     try{
       await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
       await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
       await call('Page.navigate',{url:base+path});
       await until(()=>evaluate('location.pathname==='+JSON.stringify(path)+'&&document.readyState==="complete"&&document.body.classList.contains("ps-shell")&&!!document.querySelector('+JSON.stringify(selector)+')'),path+' contents ready');
       const m=await evaluate(`(async()=>{
         await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
         const nav=document.querySelector(${JSON.stringify(selector)}),n=nav.getBoundingClientRect();
         const links=[...nav.querySelectorAll('a[href^="#"]')].filter(a=>a.getClientRects().length).map(a=>{let r=a.getBoundingClientRect(),s=getComputedStyle(a);return {text:a.textContent.trim(),display:s.display,x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom,target:!!document.getElementById(decodeURIComponent(a.hash.slice(1)))}});
         const overlap=links.some((a,i)=>links.slice(i+1).some(b=>Math.min(a.right,b.right)-Math.max(a.x,b.x)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y)>1));
         return {actualViewport:innerWidth,navWidth:n.width,visible:getComputedStyle(nav).display!=='none'&&n.height>0,navLeft:n.left,navRight:n.right,links,overlap};
       })()`);
       Object.assign(result,m);
       assert.equal(m.actualViewport,width);
       assert.ok(m.visible&&m.links.length>=2,'visible list with contents');
       assert.ok(!m.overlap,'links must not overlap');
       for(const a of m.links){
         assert.ok(a.display!=='inline'&&a.h>=43.5,'individual 44px touch target: '+a.text);
         assert.ok(a.x>=Math.max(0,m.navLeft)-2&&a.right<=Math.min(width,m.navRight)+2,'link fits reading width: '+a.text);
         assert.ok(a.target,'valid heading anchor: '+a.text);
       }
       if(width<=430)assert.ok(m.links.every((a,i)=>i===0||a.y>=m.links[i-1].bottom-1),'individual vertically ordered rows on phone');
       result.passed=true;
     }catch(error){result.error=error.message}
     if((width===390&&['/texts/library.html','/project-guide.html','/texts/collections/samyutta.html'].includes(path))||!result.passed){
       try{await evaluate('document.querySelector('+JSON.stringify(selector)+')?.scrollIntoView({block:"start",behavior:"instant"})');const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});result.screenshot=path.replace(/^\//,'').replace(/[^a-zA-Z0-9._-]+/g,'-')+'-'+width+'.png';await writeFile(join(output,result.screenshot),Buffer.from(shot.data,'base64'))}catch{}
     }
     results.push(result);console.log(JSON.stringify({path,width,passed:result.passed,links:result.links?.length,minHeight:result.links?.length?Math.min(...result.links.map(a=>a.h)):null,error:result.error}));
   }
 }
}finally{
 socket?.close();chrome.kill();
 await new Promise(r=>{if(chrome.exitCode!==null||chrome.signalCode!==null)r();else chrome.once('exit',r)});
 await rm(profile,{recursive:true,force:true,maxRetries:3});
 const failed=results.filter(r=>!r.passed);
 await writeFile(join(output,'section-nav-report.json'),JSON.stringify({pages:pages.length,cases:results.length,failures:failed.length,results},null,2)+'\n');
 console.log('MOBILE_NAV_SUMMARY '+JSON.stringify({pages:pages.length,cases:results.length,failures:failed.length,failed:failed.map(x=>({path:x.path,width:x.width,error:x.error}))}));
 if(failed.length||!results.length)process.exitCode=1;
}
