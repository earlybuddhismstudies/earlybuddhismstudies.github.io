/* Real-time Chromium smoke test using only Node's built-in CDP transport.
   Runs against the local CI copy of the site; no accounts or external services required. */
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const base = process.argv[2] || 'http://127.0.0.1:8765';
const executable = process.argv[3] || 'google-chrome';
const profile = await mkdtemp(join(tmpdir(),'ebs-scroll-'));
const chrome = spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label,ms=12000){
  const end=Date.now()+ms; let last;
  while(Date.now()<end){try{if(await fn())return}catch(error){last=error}await sleep(100)}
  throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
let socket;
try{
  let port;
  await waitFor(async()=>{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];return !!port},'Chromium startup');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let id=0; const pending=new Map();
  socket.addEventListener('message',e=>{
    const data=JSON.parse(e.data); const job=pending.get(data.id);
    if(job){pending.delete(data.id);clearTimeout(job.timer);data.error?job.reject(Error(data.error.message)):job.resolve(data.result)}
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const seq=++id;
    const timer=setTimeout(()=>{pending.delete(seq);reject(Error(method+' timeout'))},15000);
    pending.set(seq,{resolve,reject,timer});socket.send(JSON.stringify({id:seq,method,params}));
  });
  const evaluate=async expression=>{
    const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
    return r.result.value;
  };
  const state=()=>evaluate(`(()=>{
    const b=document.getElementById('ebs-back-to-top'), f=document.getElementById('ebs-feedback-launch');
    const r=b?.getBoundingClientRect(), q=f?.getBoundingClientRect();
    const hit=r&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {path:location.pathname, hash:location.hash, ready:document.readyState, y:scrollY, max:document.scrollingElement?.scrollHeight-innerHeight,
      vw:innerWidth,vh:innerHeight,mobile:matchMedia('(max-width:600px)').matches, bodyVisible:getComputedStyle(document.body).visibility==='visible',
      found:!!b, feedbackReady:!!f&&getComputedStyle(f).position==='fixed',count:document.querySelectorAll('#ebs-back-to-top').length,
      hidden:b?.hidden, position:b&&getComputedStyle(b).position, rect:r?.toJSON(),feedbackTop:q?.top,feedbackLeft:q?.left,railLeft:document.querySelector('body > .wl-rail, .wrap .evidence-rail')?.getBoundingClientRect().left,rootWidth:document.documentElement.clientWidth,hit:!!hit&&b.contains(hit),active:document.activeElement?.id};
  })()`);
  const cases=[
    ['Home','/',390,844,true],
    ['Textual study','/texts/dn4.html',320,640,true],
    ['Concept study','/study/anapanasati/index.html',390,844,true],
    ['Thematic study','/from-the-gross-to-the-subtle.html',390,844,true],
    ['Language study','/pali/study/#course',320,640,true],
    ['Project guide','/project-guide.html',390,844,true],
    ['Desktop Textual study','/texts/dn4.html',1280,720,false],
    ['Desktop Concept study','/study/anapanasati/index.html',1440,900,false],
    ['Desktop Project guide','/project-guide.html',1920,900,false],
    ['Desktop Language study','/pali/study/#course',1280,720,false]
  ];
  let failures=0;
  let scrollTests=0;
  for(const [name,path,width,height,mobile] of cases){
    let s;
    try{
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
      await call('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:1}:{enabled:false});
      await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await call('Page.navigate',{url:base+path});
      const target=new URL(base+path);
      await waitFor(async()=>{s=await state();return s.path===target.pathname&&s.hash===target.hash&&s.found&&s.feedbackReady&&s.bodyVisible&&s.ready!=='loading'},name+' layout');
      assert.equal(s.vw,width,name+' viewport');assert.equal(s.mobile,mobile,name+' mobile media query');
      // Let dynamic article layout finish before establishing the start position.
      await sleep(350);
      // The title is shared by the desktop sidebar and the responsive study menu.
      await waitFor(()=>evaluate("!!document.querySelector('#ps-nav [role=group][aria-label=\\\"Early Buddhism Studies\\\"] .ps-label')"),name+' renamed study group');
      const heading=await evaluate(`document.querySelector('#ps-nav [role=group][aria-label="Early Buddhism Studies"] .ps-label').textContent.trim()`);
      assert.equal(heading,'Early Buddhism Studies',name+' study-group label');
      if(mobile){
        const openRect=await evaluate(`document.querySelector('header button[aria-label="Study menu"]').getBoundingClientRect().toJSON()`);
        assert.ok(openRect.width>0&&openRect.height>0,name+' mobile menu trigger');
        const touch=async r=>{
          await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]});
          await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        };
        await touch(openRect);
        await waitFor(()=>evaluate(`document.body.dataset.panel==='menu' && getComputedStyle(document.getElementById('ps-nav')).display!=='none'`),name+' mobile menu opened');
        await evaluate("document.getElementById('ps-nav').scrollTop=0");
        await waitFor(()=>evaluate(`(()=>{
          const label=document.querySelector('#ps-nav [role=group][aria-label="Early Buddhism Studies"] .ps-label');
          const r=label.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.y>=0&&r.y+r.height<=innerHeight+1&&label.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })()`),name+' renamed heading visible in mobile menu');
        const closeRect=await evaluate(`document.querySelector('#ps-nav button[aria-label="Close menu"]').getBoundingClientRect().toJSON()`);
        await touch(closeRect);
        await waitFor(()=>evaluate("document.body.dataset.panel!=='menu'"),name+' mobile menu closed');
        console.log(name+' '+width+'px PASS: Early Buddhism Studies visible after opening mobile menu');
      }else{
        assert.ok(await evaluate(`document.querySelector('#ps-nav [role=group][aria-label="Early Buddhism Studies"] .ps-label').getBoundingClientRect().height>0`),name+' desktop study group visible');
        console.log(name+' '+width+'px PASS: Early Buddhism Studies visible in desktop menu');
      }
      if(path.includes('/study/anapanasati/')){
        // Only the opt-in Ānāpānasati reading pilot uses nested chapter navigation.
        assert.ok(await evaluate(`document.querySelector('.ana-main-article')&&
          document.querySelectorAll('#definitions .ana-definition h4').length===17&&
          document.querySelectorAll('.ana-appendix[open]').length===0`),name+' pilot content');
        // The illustration pilot adds only source-linked, responsive reading aids.
        const visual=await evaluate(`(async()=>{
          const figs=[...document.querySelectorAll('.ana-visual-figure')];
          const imgs=[...document.querySelectorAll('.ana-visual-illustration img')];
          imgs.forEach(img=>img.loading='eager');
          await Promise.all(imgs.map(img=>img.decode()));
          const defs=[...document.querySelectorAll('.ana-visual-table a[href^="#ana-definition-family-"]')];
          return {figures:figs.length, tables:document.querySelectorAll('.ana-visual-table table').length,
            images:imgs.map(img=>[img.naturalWidth,img.naturalHeight]),
            definitionLinks:defs.length, linked:defs.every(a=>document.querySelector(a.hash)?.tagName==='H4'),
            allFit:figs.every(f=>{
              const r=f.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&f.scrollWidth<=f.clientWidth+2;
            }),
            diagramColumns:document.querySelectorAll('.ana-visual-sequence').length,
            stepLinks:document.querySelectorAll('tr[id^="ana-step-"] a[lang="pi"]').length};
        })()`);
        assert.equal(visual.figures,8,name+' eight visual reading aids');
        assert.equal(visual.tables,4,name+' four evidence and glossary tables');
        assert.equal(visual.images.length,3,name+' three illustrations');
        assert.ok(visual.images.every(([w,h])=>w===1536&&h===1024),name+' images decoded');
        assert.equal(visual.definitionLinks,17,name+' definition map entries');
        assert.ok(visual.linked&&visual.allFit,name+' definition targets and responsive figures');
        assert.equal(visual.stepLinks,16,name+' source-linked Pāli steps');
        assert.equal(visual.diagramColumns,2,name+' both distinct development sequences');
        console.log(name+' '+width+'px PASS: all illustrations decoded, source links correct, reading aids fit viewport');
        const pedagogy=await evaluate(`(()=>{
          const leads=[...document.querySelectorAll('.ana-chapter-lead')];
          const quotes=[...document.querySelectorAll('.ana-reading-quote')];
          const map=[...document.querySelectorAll('.ana-step-map-link')];
          const discussions=[...document.querySelectorAll('.ana-step-discussion')];
          const glossary=[...document.querySelectorAll('.ana-glossary tbody tr')];
          return {leads:leads.length,quotes:quotes.length,
            quoteSources:quotes.every(q=>q.querySelector('blockquote')&&q.querySelector('figcaption a[href]')),
            allFit:[...leads,...quotes].every(f=>{let r=f.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&f.scrollWidth<=f.clientWidth+2}),
            map:map.length,discussions:discussions.length,
            localLinks:[...map,...discussions].every(a=>document.querySelector(a.hash)),
            faq:document.querySelectorAll('.ana-practice-questions h4').length,glossary:glossary.length};
        })()`);
        assert.equal(pedagogy.leads,10,name+' ten chapter leads');
        assert.equal(pedagogy.quotes,9,name+' nine reviewed quotations');
        assert.ok(pedagogy.quoteSources&&pedagogy.allFit,name+' quotations have references and fit viewport');
        assert.equal(pedagogy.map,16,name+' interactive steps');
        assert.equal(pedagogy.discussions,16,name+' step discussion links');
        assert.ok(pedagogy.localLinks,name+' all step links resolve');
        assert.equal(pedagogy.faq,4,name+' four text-based practice questions');
        assert.equal(pedagogy.glossary,12,name+' glossary terms');
        const readingUrl=await evaluate('location.href');
        await evaluate("document.querySelector('.ana-step-map-link[href=\"#ana-step-10\"]').click()");
        await waitFor(()=>evaluate(`location.hash==='#ana-step-10'&&document.getElementById('ana-step-10').getBoundingClientRect().top>=0&&document.getElementById('ana-step-10').getBoundingClientRect().top<innerHeight`),name+' interactive step jumps to its source row');
        await evaluate("document.querySelector('#ana-step-10 .ana-step-discussion').click()");
        await waitFor(()=>evaluate(`location.hash==='#gladness-example'&&document.getElementById('gladness-example').getBoundingClientRect().top<innerHeight`),name+' step discussion opens matching analysis');
        await evaluate(`history.replaceState(null,'',${JSON.stringify(readingUrl)})`);
        console.log(name+' '+width+'px PASS: chapter leads, reviewed quotations, glossary and clickable source-to-discussion steps');

        await evaluate("document.getElementById('ana-mind-body').scrollIntoView({block:'start',behavior:'instant'})");
        await waitFor(()=>evaluate(`(()=>{
          const nav=[...document.querySelectorAll('nav[aria-label="Article contents"]')];
          return nav.length===2&&nav.every(n=>{
            const active=n.querySelector('.ana-chapter-item > a[aria-current="location"]');
            const sub=n.querySelector('.ana-subtoc:not([hidden]) a[aria-current="location"]');
            return active?.hash==='#reader-research'&&sub?.hash==='#ana-mind-body'&&
              n.querySelectorAll('.ana-subtoc:not([hidden])').length===1;
          });
        })()`),name+' active chapter and nested heading');
        assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth+1`),name+' horizontal page overflow');
        await evaluate("location.hash='#ANA-F106'");
        await waitFor(()=>evaluate(`document.getElementById('ANA-F106').getClientRects().length>0&&
          document.querySelectorAll('.ana-appendix[open]').length===1`),name+' direct source link opens only its appendix');
        await evaluate(`document.querySelectorAll('.ana-appendix[open]').forEach(n=>n.open=false);
          history.replaceState(null,'',${JSON.stringify(readingUrl)})`);
        console.log(name+' '+width+'px PASS: visible definitions, nested navigation, no page overflow, and source deep link');
      }
      await evaluate("window.scrollTo({top:0,behavior:'instant'})");
      await waitFor(async()=>{s=await state();return s.y<1&&s.hidden},name+' initially hidden');
      assert.equal(s.count,1,name+' duplicate');
      if(s.max<240){console.log(name+' '+width+'px PASS (short page: correctly hidden)');continue}
      const url=await evaluate('location.href');
      await evaluate("window.scrollTo({top:Math.min(700,document.scrollingElement.scrollHeight-innerHeight),behavior:'instant'})");
      await waitFor(async()=>{s=await state();return s.y>=240&&!s.hidden},name+' button visible after scroll');
      assert.equal(s.position,'fixed',name+' position');
      const r=s.rect;assert.ok(r.width>=44&&r.height>=44,name+' tap-target size');
      assert.ok(r.left>=0&&r.right<=s.vw+1&&r.top>=0&&r.bottom<=s.vh+1,name+' outside viewport');
      if(mobile){
        assert.ok(r.bottom<=s.feedbackTop,name+' overlaps Feedback');
      }else{
        assert.ok(r.right<=s.feedbackLeft,name+' overlaps Feedback');
        assert.ok(Math.abs((s.vh-r.bottom)-16)<=3,name+' desktop bottom inset');
        if(s.railLeft>0){
          assert.ok(Math.abs(s.railLeft-r.right-16)<=3,name+' not aligned to central column, gap '+(s.railLeft-r.right));
        }
      }
      assert.ok(s.hit,name+' occluded');
      const x=r.x+r.width/2,y=r.y+r.height/2;
      if(mobile){
        await call('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        await call('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await call('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',clickCount:1});
        await call('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',clickCount:1});
      }
      await waitFor(async()=>{s=await state();return s.y<1&&s.hidden},name+' returned to top after tap/click');
      assert.equal(await evaluate('location.href'),url,name+' changed path or hash');
      scrollTests++;
      console.log(name+' '+width+'px PASS: shown, unobstructed, '+Math.round(r.width)+'x'+Math.round(r.height)+', restored top and hidden'+(mobile?'':'; desktop column alignment checked'));
    }catch(error){failures++;console.error(name+' '+width+'px FAIL: '+error.message+' | '+JSON.stringify(s))}
  }
  assert.ok(scrollTests>=5,'Not enough long-page scroll tests');
  if(failures)process.exitCode=1;
}finally{
  socket?.close();chrome.kill();
  await new Promise(resolve=>{if(chrome.exitCode!==null||chrome.signalCode!==null)resolve();else chrome.once('exit',resolve)});
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}

