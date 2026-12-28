/* Real Chromium geometry checks for the shared primary-art mobile contract.
 * Runs on a loopback checkout, not on visitor sessions or external sites.
 * Registry/markup inventory automatically includes future illustrated studies.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, readdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { conceptArticlePaths } from './concept-art-audit.mjs';
const [base='http://127.0.0.1:8765', executable='chromium', output='/tmp/ebs-mobile-art'] = process.argv.slice(2);
const root = new URL('../', import.meta.url);
const read = p => readFile(new URL(p.replace(/^\//,''),root),'utf8');
const registry = await read('assets/white-lotus.js');
function keys(name) {
  const block = registry.match(new RegExp('const '+name+' = new Map\\(\\[([\\s\\S]*?)\\]\\);'))?.[1];
  assert.ok(block, name+' registry exists');
  return [...block.matchAll(/\[\s*['"]([^'"]+)['"]\s*,/g)].map(m=>m[1]);
}
const concept = 'img[data-concept-opening-art]';
const hero = ':is(.ts-hero,.faq-hero,.world-hero)>img.wl-art[data-lotus-ink="native"]';
const history = '.history-hero > .history-illustration > img';
const rows = new Map([
  ['/', ['.dhamma-path img','.dhamma-path']],
  ['/texts/dhamma-path.html',['#path-hub-guide > img','#path-hub-guide']],
  ['/texts/dhamma-path.html?art=going-forth',['#path-hub-going-forth > img','#path-hub-going-forth']],
  ['/texts/dhamma-path-guide.html',['.pg-hero img.pg-illustration','.pg-hero']],
  ['/essays/from-a-single-breath-to-liberation.html',[concept,'.ana-opening']],
]);
for (const id of keys('suttaArt')) rows.set('/texts/'+id+'.html',[hero,':is(.ts-hero,.faq-hero,.world-hero)']);
// A registered drawing may be prepared before the page factory publishes its
// article. Exclude only a positively identified unpublished page request;
// missing registered pages without a corresponding request remain errors.
const deferred=[];
for (const p of keys('themeArt')) {
  try { await read(p); }
  catch(error) {
    if(error.code!=='ENOENT')throw error;
    const slug=p.replace(/^\//,'').replace(/\.html$/,'');
    try {
      const request=JSON.parse(await read('_page_requests/'+slug+'.json'));
      if(request.family==='thematic'&&request.id===slug){
        deferred.push(p);console.log('DEFERRED_UNPUBLISHED '+p);continue;
      }
    } catch {}
  }
  rows.set(p,[hero,':is(.ts-hero,.faq-hero,.world-hero)']);
}
for (const p of await conceptArticlePaths()) rows.set(p,[concept,'.ebs-prose-flow, .ana-opening, .concept-magazine-chapter, #ana-main-article > section']);
for (const p of ['/study/anapanasati/article.html','/study/uposatha/article.html']) rows.set(p,[concept,'.ebs-prose-flow, .ana-opening, .concept-magazine-chapter, #ana-main-article > section']);
for (const directory of ['history','going-forth']) {
  for (const file of await readdir(new URL(directory+'/',root))) {
    if (!file.endsWith('.html')) continue;
    const p='/'+directory+'/'+file;
    if ((await read(p)).includes('class="history-illustration"')) rows.set(p,[history,'.history-hero']);
  }
}
const samples = new Set(['/','/texts/sn42.13.html','/ethical-purification-in-early-buddhism.html','/from-the-gross-to-the-subtle.html','/study/uposatha/index.html','/study/dhammavicaya/index.html','/study/anapanasati/article.html','/history/world-of-the-buddha.html','/going-forth/the-decision-to-go-forth.html','/texts/dhamma-path.html','/texts/dhamma-path.html?art=going-forth','/essays/from-a-single-breath-to-liberation.html']);
const profile=await mkdtemp(join(tmpdir(),'ebs-mobile-art-'));
await mkdir(output,{recursive:true});
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let socket, pending=new Map(), id=0;
const results=[];
async function until(fn,label,timeout=14000) {
  const end=Date.now()+timeout;let last;
  while(Date.now()<end){try {const result=await fn();if(result)return result;}catch(e){last=e;}await sleep(100);}
  throw Error(label+(last?': '+last.message:' timed out'));
}
try {
  const port=await until(async()=> (await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chromium startup');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true});});
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data),task=pending.get(m.id);if(!task)return;pending.delete(m.id);clearTimeout(task.timer);m.error?task.no(Error(m.error.message)):task.ok(m.result);});
  const call=(method,params={})=>new Promise((ok,no)=>{const seq=++id;const timer=setTimeout(()=>{pending.delete(seq);no(Error(method+' timeout'));},15000);pending.set(seq,{ok,no,timer});socket.send(JSON.stringify({id:seq,method,params}));});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
  await call('Page.enable');
  for(const [path,[selector,columnSelector]] of rows){
    for(const width of (samples.has(path)?[320,390,430,740]:[390])){
      let result={path,width,passed:false};
      try {
        await call('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
        await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
        const query = ['/study/anapanasati/index.html','/study/uposatha/index.html'].includes(path)?'?view=research':'';
        const expected=new URL(path,base).pathname;
        await call('Page.navigate',{url:base+path+query});
        await until(()=>evaluate('location.pathname==='+JSON.stringify(expected)+'&&document.readyState==="complete"&&!!document.querySelector('+JSON.stringify(selector)+')&&getComputedStyle(document.body).visibility==="visible"'),path+' main artwork ready');
        const metrics=await evaluate(`(async()=>{
          const img=document.querySelector(${JSON.stringify(selector)}),col=img.closest(${JSON.stringify(columnSelector)});
          if(!col)return {error:'Primary art is outside its expected reading block'};
          img.loading='eager';
          await Promise.all([document.fonts.ready,img.decode()]);
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const r=img.getBoundingClientRect(),c=col.getBoundingClientRect(),style=getComputedStyle(col);
          const left=c.left+parseFloat(style.paddingLeft)+parseFloat(style.borderLeftWidth);
          const right=c.right-parseFloat(style.paddingRight)-parseFloat(style.borderRightWidth);
          const parent=img.closest('figure')||img;
          return {actualViewport:innerWidth, imageWidth:r.width, imageHeight:r.height, readingWidth:right-left,
            leftGap:r.left-left,rightGap:right-r.right,naturalWidth:img.naturalWidth,naturalHeight:img.naturalHeight,
            duplicate:document.querySelectorAll(${JSON.stringify(selector)}).length,
            floated:['left','right'].includes(getComputedStyle(parent).float),
            overflow:document.documentElement.scrollWidth>innerWidth+2,
            visible:r.width>0&&r.height>0&&getComputedStyle(img).visibility==='visible'};
        })()`);
        Object.assign(result,metrics);
        assert.equal(metrics.actualViewport,width,'viewport must be the emulated phone width');
        assert.equal(metrics.duplicate,1,'one primary illustration');
        assert.ok(metrics.visible&&metrics.naturalWidth&&!metrics.floated,'visible, decoded, not floated on phone');
        assert.ok(Math.abs(metrics.imageWidth-metrics.readingWidth)<=3&&Math.abs(metrics.leftGap)<=3&&Math.abs(metrics.rightGap)<=3,'image must fill the same reading measure');
        assert.ok(Math.abs(metrics.imageHeight-metrics.imageWidth*metrics.naturalHeight/metrics.naturalWidth)<=3,'intrinsic proportions preserved');
        assert.ok(!metrics.overflow,'no horizontal page overflow');
        result.passed=true;
      } catch(error){result.error=error.message;}
      if((samples.has(path)&&width===390)||!result.passed){
        try {
          await evaluate('document.querySelector('+JSON.stringify(selector)+')?.scrollIntoView({block:"center",behavior:"instant"})');
          const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
          const filename=(path==='/'?'home':path.replace(/^\//,'').replace(/[^a-zA-Z0-9._-]+/g,'-'))+'-'+width+'.png';
          await writeFile(join(output,filename),Buffer.from(shot.data,'base64'));
          result.screenshot=filename;
        }catch{}
      }
      results.push(result);
      console.log(JSON.stringify(result));
    }
  }
} finally {
  socket?.close();chrome.kill();
  await new Promise(r=>{if(chrome.exitCode!==null||chrome.signalCode!==null)r();else chrome.once('exit',r);});
  await rm(profile,{recursive:true,force:true,maxRetries:3});
  const failures=results.filter(r=>!r.passed);
  await writeFile(join(output,'report.json'),JSON.stringify({pages:rows.size,cases:results.length,failures:failures.length,deferred,results},null,2)+'\n');
  console.log('MOBILE_ART_SUMMARY '+JSON.stringify({pages:rows.size,cases:results.length,failures:failures.length,deferred,failed:failures.map(r=>({path:r.path,width:r.width,error:r.error}))}));
  if(failures.length||!results.length)process.exitCode=1;
}
