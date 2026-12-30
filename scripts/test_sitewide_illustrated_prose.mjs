/* Sitewide illustrated prose geometry audit, sharded by public route. */
import { illustrationAuditExpression, illustratedArticlePaths } from './illustration-layout-audit.mjs';
import { conceptArticlePaths } from './concept-art-audit.mjs';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome',inventoryFile,shardArg='0',totalArg='4',only='']=process.argv.slice(2);
const shard=Number(shardArg), total=Number(totalArg);
const inventory=JSON.parse(await readFile(inventoryFile,'utf8'));
const routes=only?only.split(','):[...new Set([...Object.keys(inventory.routes).map(p=>'/'+p),...await illustratedArticlePaths(),...await conceptArticlePaths()])].sort().filter((p,i)=>i%total===shard);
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

 let checked=0, illustrations=0, failures=[], withoutFigures=0;
 for(const path of routes){
   let count=0;
   try{
     await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
     const archive=/^\/study\/(?:anapanasati|uposatha)\/index\.html$/.test(path);
     await call('Page.navigate',{url:base+path+'?sitewideflow='+Date.now()+(archive?'&view=research':'')});
     await until(()=>evaluate('document.readyState==="complete" && ([ '+JSON.stringify(path)+', '+JSON.stringify(path.replace(/index\.html$/,''))+', '+JSON.stringify(/^\/study\/[^/]+\/index\.html$/.test(path)?path.replace(/index\.html$/,'article.html'):path)+' ].includes(location.pathname))'),'page '+path,30000);
     await until(()=>evaluate('!!document.body && (!document.querySelector("script[src*=site-navigation]") || window.__ebsSiteNavigationStarted===true)'),'shared shell '+path,12000);
     for(const [width,height,touch] of [[1440,1000,false],[390,844,true],[768,1024,true],[1024,768,true]]){
       await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:touch});
       await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
       for(const night of [false,true]){
         await evaluate('(()=>{const t=document.querySelector("[data-ebs-night-toggle]");if(t&&document.documentElement.hasAttribute("data-ebs-night")!=='+night+')t.click()})()');
         await until(()=>evaluate('!document.querySelector("[data-ebs-night-toggle]") || document.documentElement.hasAttribute("data-ebs-night")==='+night),'night preference '+path,5000);
         const a=await evaluate(illustrationAuditExpression({strict:false}));
         const caps=await evaluate('(async()=>{const selected=[...document.querySelectorAll("figure.history-illustration, .ana-prose-illustrated > figure, .ebs-prose-flow > figure, figure.ebs-illustrated-passage__media")].filter(f=>f.querySelector(":scope > img")&&f.querySelector(":scope > figcaption")&&f.getClientRects().length); const imgs=selected.map(f=>f.querySelector(":scope > img")); for(const i of imgs)i.loading="eager"; await Promise.all(imgs.map(i=>i.decode().catch(()=>{}))); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); return selected.map(f=>{const i=f.querySelector(":scope > img"),c=f.querySelector(":scope > figcaption"),a=i.getBoundingClientRect(),b=c.getBoundingClientRect();return {src:i.getAttribute("src"),gap:b.top-a.bottom,align:Math.abs(a.left-b.left),width:Math.abs(a.width-b.width),image:!!i.naturalWidth,fit:c.scrollWidth<=c.clientWidth+2&&b.right<=innerWidth+2&&b.left>=-2}})})()');
         const errors=a.errors.filter(e=>e!=='Illustrated page has horizontal viewport overflow'||a.checked>0);
         for(const c of caps)if(!c.image||c.gap<-2||c.gap>12||c.align>3||c.width>3||!c.fit)errors.push('Caption geometry '+JSON.stringify(c));
         if(errors.length)failures.push({path,width,night,errors});
         count=Math.max(count,a.checked+caps.length);
         checked++;
       }
     }
     if(!count)withoutFigures++;
     illustrations+=count;
     console.log('EBS_ROUTE '+JSON.stringify({path,figures:count}));
   }catch(error){failures.push({path,error:String(error)});}
   finally{
     await evaluate('(()=>{const t=document.querySelector("[data-ebs-night-toggle]");if(t&&document.documentElement.hasAttribute("data-ebs-night"))t.click()})()').catch(()=>{});
   }
 }
 for(const failure of failures)console.log('EBS_LAYOUT_FAILURE '+JSON.stringify(failure));
 console.log('EBS_LAYOUT_SUMMARY '+JSON.stringify({shard,routes:routes.length,checked,illustrations,withoutFigures,failures:failures.length}));
 if(failures.length)process.exitCode=1;
}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
