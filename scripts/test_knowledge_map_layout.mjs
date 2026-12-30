/* Render real EBS HTML and test the knowledge map in wide, narrow and phone views. */
import { spawn } from 'node:child_process';
import { readFile,mkdtemp,mkdir,writeFile,rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { indexData,related } from '../assets/dhamma-knowledge-map.mjs';
const base=process.argv[2]||'http://127.0.0.1:8765';
const chrome=process.argv[3]||'google-chrome';
const data=JSON.parse(await readFile('assets/dhamma-knowledge-map.json','utf8')), index=indexData(data);
const ranked=[...index.nodes.keys()].sort((a,b)=>related(index,b).length-related(index,a).length);
const concepts=[...new Set(['anussati','sila','atthangikamagga','sanna','sankappa','khandha','upadanakkhandha','phassa',...ranked.slice(0,3)])].filter(x=>index.nodes.has(x));
const profile=await mkdtemp(join(tmpdir(),'ebs-map-layout-')),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const browser=spawn(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let socket,seq=0;const pending=new Map(),reports=[];
async function until(fn,label,ms=20000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v}catch{}await sleep(100)}throw Error(label+' timed out')}
function inspect(width,expected){
 const g=document.querySelector('#km-map'), box=g.getBoundingClientRect();
 const nodes=[...g.querySelectorAll('.km-node')],edges=[...g.querySelectorAll('.km-relation-button')];
 const controls=[...nodes,...edges],rects=controls.map(e=>e.getBoundingClientRect()),errors=[];
 if(edges.length!==expected)errors.push('relationship count '+edges.length+' expected '+expected);
 if(document.documentElement.scrollWidth>width+2||g.scrollWidth>g.clientWidth+2)errors.push('horizontal overflow');
 for(let i=0;i<controls.length;i++){
  const e=controls[i],r=rects[i],s=getComputedStyle(e);
  if(r.left<box.left-2||r.right>box.right+2||r.width<44||r.height<36||e.scrollWidth>e.clientWidth+2)errors.push('clipped control: '+e.textContent);
  if(e.matches('.km-node')&&['Top','Right','Bottom','Left'].some(side=>parseFloat(s['border'+side+'Width'])<.5))errors.push('missing node outline: '+e.textContent);
  for(let j=0;j<i;j++){const q=rects[j];if(Math.min(q.right,r.right)-Math.max(q.left,r.left)>2&&Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top)>2)errors.push('overlap between controls')}
 }
 if(expected>=6){
  const center=g.querySelector('.km-center').getBoundingClientRect();
  if(g.dataset.density!=='dense'||[...g.querySelectorAll('.km-column:not(.km-column-empty)')].some(e=>e.getBoundingClientRect().top<center.bottom-2))errors.push('dense focus is not above relation groups');
 }
 return {width,concept:document.querySelector('#km-concept').value,expected,relations:edges.length,density:g.dataset.density,height:Math.round(box.height),minNodeWidth:Math.round(Math.min(...nodes.map(e=>e.getBoundingClientRect().width))),errors};
}
function inspectSearch(width){
 const search=document.querySelector('#km-search'),route=document.querySelector('#km-route'),concept=document.querySelector('#km-concept'),status=document.querySelector('#km-search-status'),errors=[];
 const type=v=>{search.value=v;search.dispatchEvent(new Event('input',{bubbles:true}))};
 const choose=(select,v)=>{select.value=v;select.dispatchEvent(new Event('change',{bubbles:true}))};
 const has=(select,v)=>[...select.options].some(o=>o.value===v);
 choose(route,'all');type('MN78');
 if(!has(route,'intention-cessation-mn78')||status.hidden)errors.push('source search failed');
 choose(route,'intention-cessation-mn78');type('');choose(concept,'kusala-sankappa');
 document.querySelector('[data-edge="skillful-intentions-second-jhana"]')?.click();
 if(!document.querySelector('#km-evidence').textContent.includes('second jhāna'))errors.push('MN 78 evidence not selected');
 choose(route,'intention-cessation-ma179');choose(concept,'kusala-sankappa');
 document.querySelector('[data-edge="skillful-intentions-fourth-jhana"]')?.click();
 if(!document.querySelector('#km-evidence').textContent.includes('fourth jhāna'))errors.push('MĀ 179 evidence not selected');
 choose(route,'all');type('sanna');
 if(!has(concept,'sanna'))errors.push('accent-insensitive concept search failed');
 choose(concept,'sanna');type('qzx-no-matches');
 if(!status.textContent.startsWith('0 matching formulations')||concept.value!=='sanna')errors.push('empty search lost current concept');
 const box=search.getBoundingClientRect();
 if(box.left<0||box.right>width+2||box.height<36||document.documentElement.scrollWidth>width+2)errors.push('search input overflow/clipping');
 type('');choose(route,'all');
 return {width,concept:'search and source variants',errors};
}
try{
 const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome',45000);
 const tabs=await(await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
 socket.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
 const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},20000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 const nav=await call('Page.navigate',{url:new URL('/dhamma-knowledge-map.html?concept=anussati',base).href});if(nav.errorText)throw Error(nav.errorText);
 await until(()=>evaluate('document.documentElement.dataset.ebsLayoutReady==="1" && !document.querySelector("#km-app").hidden && !!document.querySelector("#km-map .km-node")'),'map');
 await evaluate('Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))])');
 await mkdir('knowledge-map-results',{recursive:true});
 for(const width of [1440,1024,390,320]){
  await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
  await call('Emulation.setTouchEmulationEnabled',{enabled:width<600,maxTouchPoints:1});
  for(const night of [false,true]){
   await evaluate('(()=>{if(document.documentElement.hasAttribute("data-ebs-night")!=='+night+')document.querySelector("[data-ebs-night-toggle]")?.click()})()');
   for(const concept of concepts){
    await evaluate('(()=>{const s=document.querySelector("#km-concept");s.value='+JSON.stringify(concept)+';s.dispatchEvent(new Event("change"))})()');
    await sleep(100);
    const expected=related(index,concept).length;
    const result=await evaluate('('+inspect.toString()+')('+width+','+expected+')');
    result.theme=night?'night':'day';reports.push(result);
    console.log('EBS_MAP_CASE '+JSON.stringify(result));
    if(concept===ranked[0]){
     await evaluate('document.querySelector("#km-map").scrollIntoView({block:"start"})');
     const image=await call('Page.captureScreenshot',{format:'png'});
     await writeFile('knowledge-map-results/'+width+'-'+result.theme+'.png',Buffer.from(image.data,'base64'));
    }
   }
  }
  const searchResult=await evaluate('('+inspectSearch.toString()+')('+width+')');
  searchResult.theme='night';reports.push(searchResult);console.log('EBS_MAP_SEARCH '+JSON.stringify(searchResult));
 }
 await writeFile('knowledge-map-results/report.json',JSON.stringify(reports,null,2));
 const failures=reports.filter(r=>r.errors.length);
 console.log('EBS_MAP_SUMMARY '+JSON.stringify({cases:reports.length,failures:failures.length,concepts:concepts.map(id=>({id,relations:related(index,id).length}))}));
 if(failures.length)process.exitCode=1;
}finally{socket?.close();browser.kill();await sleep(300);await rm(profile,{recursive:true,force:true}).catch(()=>{})}
