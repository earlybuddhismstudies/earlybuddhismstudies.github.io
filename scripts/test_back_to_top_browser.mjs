/* Real-time Chromium smoke test using only Node's built-in CDP transport.
   Runs against the local CI copy of the site; no accounts or external services required. */
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtemp, readFile, rm, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { illustrationAuditExpression, illustratedArticlePaths } from './illustration-layout-audit.mjs';
import { conceptArtAuditExpression, conceptArticlePaths } from './concept-art-audit.mjs';

const base = process.argv[2] || 'http://127.0.0.1:8765';
const executable = process.argv[3] || 'google-chrome';
const options = process.argv.slice(4);
const option = key => options.find(value => value.startsWith(key + '='))?.slice(key.length + 1);
const illustrationsOnly = options.includes('--illustrations-only');
const conceptsOnly = options.includes('--concept-art-only');
const illustrationOutput = option('--illustration-output');
const illustrationWidths = (option('--illustration-widths') || '390,1280,1920').split(',').map(Number);
assert.ok(illustrationWidths.every(width => Number.isInteger(width) && width >= 320 && width <= 2560));
const illustrationReports = [], illustrationVisits = new Set();
const conceptReports = [];
const readerReports = [];
const conceptPages = option('--illustration-path') && !conceptsOnly ? [] : await conceptArticlePaths();
const extraPages = conceptsOnly ? [] : option('--illustration-path') ? [option('--illustration-path')] : await illustratedArticlePaths();
if ((illustrationsOnly || conceptsOnly) && !extraPages.length && !conceptPages.length) {
  console.log('No changed illustrated articles or concept openings require a browser check.');
  process.exit(0);
}
const profile = await mkdtemp(join(tmpdir(),'ebs-scroll-'));
const chrome = spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label,ms=12000){
  const end=Date.now()+ms; let last;
  while(Date.now()<end){try{if(await fn())return}catch(error){last=error}await sleep(100)}
  throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
let socket, browserFailure, captureCurrent;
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
  captureCurrent = async filename => {
    if (!illustrationOutput) return;
    await mkdir(illustrationOutput, { recursive: true });
    const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(join(illustrationOutput, filename), Buffer.from(screenshot.data, 'base64'));
  };
  const state=()=>evaluate(`(()=>{
    const b=document.getElementById('ebs-back-to-top'), f=document.getElementById('ebs-feedback-launch');
    const feedbackStyle=f&&getComputedStyle(f);
    const feedbackStyled=[...document.querySelectorAll('link[rel="stylesheet"]')].some(l=>
      l.sheet&&!l.disabled&&new URL(l.href,location.href).pathname==='/assets/research-feedback.css');
    const r=b?.getBoundingClientRect(), q=f?.getBoundingClientRect();
    const hit=r&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    return {path:location.pathname, hash:location.hash, ready:document.readyState, y:scrollY, max:document.scrollingElement?.scrollHeight-innerHeight,
      vw:innerWidth,vh:innerHeight,mobile:matchMedia('(max-width:600px)').matches, bodyVisible:getComputedStyle(document.body).visibility==='visible',
      found:!!b, feedbackReady:!!f&&feedbackStyled&&feedbackStyle.display==='flex',feedbackPosition:feedbackStyle?.position,
      courseReady:document.body.dataset.view==='course'&&!!document.querySelector('.ps-course-home'),count:document.querySelectorAll('#ebs-back-to-top').length,
      hidden:b?.hidden, position:b&&getComputedStyle(b).position, rect:r?.toJSON(),feedbackTop:q?.top,feedbackLeft:q?.left,railLeft:[...document.querySelectorAll('body > .wl-rail, .wrap .evidence-rail, #workspace > #rail')].map(e=>e.getBoundingClientRect()).find(r=>r.width>0&&r.height>0)?.left,rootWidth:document.documentElement.clientWidth,hit:!!hit&&b.contains(hit),active:document.activeElement?.id,
      magazineReady:document.documentElement.dataset.ebsConceptMagazineReady,
      magazine:document.body.classList.contains('concept-magazine-page'),
      activeChapter:document.querySelector('.concept-magazine-nav-item > a[aria-current="location"], .ana-chapter-item > a[aria-current="location"]')?.getAttribute('href')};
  })()`);
  async function checkIllustrations(label, strict = true) {
    const report = await evaluate(illustrationAuditExpression({ strict }));
    illustrationReports.push({ path: await evaluate('location.pathname'), focus: await evaluate('document.body.classList.contains("ps-focus")'), ...report });
    if (report.errors.length && illustrationOutput) {
      await evaluate('document.getElementById(' + JSON.stringify(report.errors[0].split(':')[0]) + ')?.scrollIntoView({block:"center",behavior:"instant"})');
      await captureCurrent('failure-' + label.replace(/[^a-zA-Z0-9._-]+/g, '-') + '.png');
    }
    assert.deepEqual(report.errors, [], label + ' illustration geometry: ' + JSON.stringify(report));
    if (report.checked) console.log(label + ' PASS: illustration balance and attached captions ' + JSON.stringify(report.figures));
    return report;
  }
  // A deliberately bad whole-figure float must fail even though it fits the
  // viewport. This prevents a future no-op or overflow-only audit from passing.
  for (const width of conceptsOnly ? [] : [390, 768, 1024, 1440]) {
    await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await call('Page.navigate', { url: base + '/.github/fixtures/illustration-layout-smoke.html' });
    await waitFor(() => evaluate('document.readyState==="complete" && !!document.getElementById("fixture-compact")'), 'illustration regression fixture');
    const good = await evaluate(illustrationAuditExpression({ selector: '#fixture-compact' }));
    illustrationReports.push({ fixture: 'compact', ...good });
    assert.equal(good.compact, 1, 'Illustrated fixture actually exercises the shared component');
    assert.deepEqual(good.errors, [], 'Compact illustration fixture at ' + width + 'px: ' + JSON.stringify(good));
    const detached = await evaluate(illustrationAuditExpression({ selector: '#fixture-detached' }));
    assert.ok(detached.errors.some(message=>message.includes('Caption must stay directly below')), 'Geometry gate must reject detached captions: '+JSON.stringify(detached));
    if(width>=768){
      const cleared=await evaluate(illustrationAuditExpression({selector:'#fixture-cleared'}));
      assert.ok(cleared.errors.some(message=>message.includes('Following prose unnecessarily clears')), 'Reject avoidable prose gaps: '+JSON.stringify(cleared));
    }
    if (width === 1440) {
      const bad = await evaluate(illustrationAuditExpression({ selector: '#fixture-old' }));
      illustrationReports.push({ fixture: 'old-short-float', expectedRejection: true, ...bad });
      assert.ok(bad.errors.some(message => message.includes('Unbalanced whole-figure float')),
        'Geometry gate must reject the old short-prose/tall-caption float: ' + JSON.stringify(bad));
      console.log('Illustration regression PASS: compact mobile/desktop accepted; short whole-figure float rejected');
    }
  }
  async function checkMagazine(name,path,width,mobile,initialAnchor=false){
    await waitFor(()=>evaluate(`document.documentElement.dataset.ebsConceptMagazineReady==='1'&&
      document.body.classList.contains('concept-magazine-page')`),name+' shared magazine ready');
    const readingUrl=await evaluate('location.href');
    const requested=new URL(path,base);
    if(initialAnchor){
      assert.ok(requested.hash,name+' initial source fragment supplied');
      await waitFor(()=>evaluate("document.fonts.status==='loaded'"),name+' initial source fonts loaded');
      const position=await evaluate(`(()=>{
        const target=document.getElementById(decodeURIComponent(${JSON.stringify(requested.hash)}.slice(1)));
        return {hash:location.hash,top:target?.getBoundingClientRect().top,
          padding:parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0,
          magazineReady:document.documentElement.dataset.ebsConceptMagazineReady,
          fonts:document.fonts.status};
      })()`);
      assert.equal(position.hash,requested.hash,name+' initial source fragment retained');
      assert.ok(position.magazineReady==='1'&&position.fonts==='loaded'&&
        typeof position.top==='number'&&Math.abs(position.top-position.padding)<=4,
        name+' initial source target aligned after layout and fonts: '+JSON.stringify(position));
      console.log(name+' '+width+'px PASS: initial source fragment aligned after layout and fonts');
    }
    const source=await readFile(new URL('..'+requested.pathname,import.meta.url),'utf8');
    // Compare the rendered page with its own source, not a doctrinal fixture.
    // Raw research IDs and external references must survive the enhancement.
    const preserved=await evaluate(`(()=>{
      const original=new DOMParser().parseFromString(${JSON.stringify(source)},'text/html').querySelector('main');
      if(!original)return {hasOriginal:false};
      const ids=[...original.querySelectorAll('[id]')].map(e=>e.id);
      const external=[...new Set([...original.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')).filter(h=>/^https?:/.test(h)))];
      const liveLinks=new Set([...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href')));
      const sourceSelector='.ebs-source-passage, .ts-source-quote, .ts-quote';
      const passages=root=>[...root.querySelectorAll(sourceSelector)];
      const signature=root=>passages(root).flatMap(p=>[...p.querySelectorAll('blockquote[lang]')].map(q=>
        q.getAttribute('lang')+'|'+q.textContent.replace(/\\s+/g,' ').trim())).sort();
      const before=signature(original), after=signature(document);
      return {hasOriginal:true,ids:ids.length,references:external.length,
        missingIds:ids.filter(id=>!document.getElementById(id)),
        missingReferences:external.filter(h=>!liveLinks.has(h)),
        sourcePassages:passages(original).length,livePassages:passages(document).length,
        pairedQuotations:before.length,pairedTextPreserved:JSON.stringify(before)===JSON.stringify(after),
        specializedRestyled:[...document.querySelectorAll('.concept-magazine-pullquote')].some(q=>q.closest(sourceSelector))};
    })()`);
    assert.ok(preserved.hasOriginal,name+' source main exists');
    assert.deepEqual(preserved.missingIds,[],name+' original research IDs retained');
    assert.deepEqual(preserved.missingReferences,[],name+' original external references retained');
    assert.equal(preserved.livePassages,preserved.sourcePassages,name+' specialized source passages retained');
    assert.ok(preserved.pairedTextPreserved&&!preserved.specializedRestyled,name+' source-language pairs remain intact and distinct from pull quotes');
    const visual=await evaluate(`(async()=>{
      const articles=[...document.querySelectorAll('.concept-magazine-article')], article=articles[0];
      const figures=[...document.querySelectorAll('figure.concept-magazine-illustration')];
      const images=figures.map(f=>f.querySelector(':scope > img')).filter(Boolean);
      images.forEach(img=>img.loading='eager');
      await Promise.all(images.map(img=>img.decode()));
      const chapters=[...(article?.querySelectorAll('.concept-magazine-chapter > h2')||[])];
      const narrative=chapters.filter(h=>!h.closest('.concept-magazine-reference'));
      const references=[...(article?.querySelectorAll('h2.concept-magazine-reference, .concept-magazine-reference > h2')||[])];
      const navs=[...document.querySelectorAll('nav[aria-label="Article contents"]')];
      const links=navs.flatMap(n=>[...n.querySelectorAll('a[href^="#"]')]);
      const fits=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=innerWidth+1};
      return {articles:articles.length,figures:figures.length,images:images.length,
        decoded:images.every(i=>i.complete&&i.naturalWidth>0&&i.naturalHeight>0),
        visible:images.every(i=>fits(i)&&getComputedStyle(i).visibility==='visible'&&getComputedStyle(i).display!=='none'),
        folios:narrative.map(h=>getComputedStyle(h,'::before').content),
        referenceFolios:references.map(h=>getComputedStyle(h,'::before').content),
        navs:navs.length,links:links.length,targets:links.every(a=>document.getElementById(decodeURIComponent(a.hash.slice(1)))),
        compactContents:!!document.querySelector('.mobile-toc')&&!document.querySelector('.mobile-toc').open,
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        titleFits:!!document.querySelector('.article-heading h1')&&fits(document.querySelector('.article-heading h1'))};
    })()`);
    assert.equal(visual.articles,1,name+' one central reader article');
    assert.equal(visual.figures,1,name+' one central study illustration');
    assert.equal(visual.images,1,name+' illustration uses its existing image');
    assert.ok(visual.decoded&&visual.visible,name+' illustration decoded and fits reading width');
    assert.ok(visual.folios.length>0,name+' narrative chapters are present');
    assert.deepEqual(visual.folios,visual.folios.map((_,i)=>JSON.stringify(String(i+1).padStart(2,'0'))),name+' consecutive visible chapter folios');
    assert.ok(visual.referenceFolios.every(s=>['none','normal','""',''].includes(s)),name+' reference sections are unnumbered');
    assert.equal(visual.navs,2,name+' desktop and mobile contents retained');
    assert.ok(visual.links>0&&visual.targets,name+' contents destinations resolve');
    assert.ok(visual.compactContents,name+' contents starts compact');
    assert.ok(visual.titleFits&&!visual.overflow,name+' title and reading page fit the viewport');
    const opening = await evaluate(conceptArtAuditExpression());
    assert.deepEqual(opening.errors, [], name + ' article opening illustration: ' + JSON.stringify(opening));
    const chapter=await evaluate(`(()=>{
      const article=document.querySelector('.concept-magazine-article');
      const compact=document.querySelector('.mobile-toc');
      if(${mobile}&&!compact.open)compact.querySelector('summary').click();
      const nav=${mobile} ? compact.querySelector('nav[aria-label="Article contents"]') :
        [...document.querySelectorAll('nav[aria-label="Article contents"]')].find(n=>!n.closest('.mobile-toc')&&n.getBoundingClientRect().width>0);
      const choices=[...nav.querySelectorAll('.concept-magazine-nav-item > a[href^="#"]')].filter(a=>{
        const target=document.getElementById(decodeURIComponent(a.hash.slice(1)));return target&&article.contains(target);
      });
      const a=choices[1]||choices[0];
      if(!a)return null;
      a.click();return a.getAttribute('href');
    })()`);
    assert.ok(chapter,name+' a narrative contents link is available');
    await waitFor(()=>evaluate(`(()=>{
      const hash=${JSON.stringify(chapter)}, target=document.getElementById(decodeURIComponent(hash.slice(1)));
      const r=target?.getBoundingClientRect();
      return location.hash===hash&&r?.top>=0&&r.top<innerHeight;
    })()`),name+' contents link reaches its chapter');
    await waitFor(()=>evaluate(`(()=>{
      const navs=[...document.querySelectorAll('nav[aria-label="Article contents"]')];
      return navs.length===2&&navs.every(n=>n.querySelector('.concept-magazine-nav-item > a[aria-current="location"]')?.getAttribute('href')===${JSON.stringify(chapter)});
    })()`),name+' current chapter follows reading position');
    await evaluate(`document.querySelector('.mobile-toc').open=false;
      document.querySelector('header button[aria-label="Focus mode"]').click()`);
    await waitFor(()=>evaluate("document.body.classList.contains('ps-focus')"),name+' Focus mode enabled');
    await evaluate(`document.querySelector('figure.concept-magazine-illustration > img').scrollIntoView({block:'center',behavior:'instant'})`);
    await waitFor(()=>evaluate(`(()=>{
      const img=document.querySelector('figure.concept-magazine-illustration > img'), r=img.getBoundingClientRect();
      return img.complete&&img.naturalWidth>0&&getComputedStyle(img).visibility==='visible'&&
        r.width>0&&r.height>0&&r.left>=-1&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1&&
        document.documentElement.scrollWidth<=innerWidth+1;
    })()`),name+' illustration remains visible in Focus mode');
    await evaluate(`document.querySelector('header button[aria-label="Focus mode"]').click()`);
    await waitFor(()=>evaluate("!document.body.classList.contains('ps-focus')"),name+' Focus mode restored');
    await evaluate(`history.replaceState(null,'',${JSON.stringify(readingUrl)})`);
    console.log(name+' '+width+'px PASS: shared magazine, preserved source IDs/references'+
      (preserved.pairedQuotations?', '+preserved.pairedQuotations+' paired source quotations':'')+
      ', chapter navigation, central illustration and Focus mode');
  }
  const cases=illustrationsOnly || conceptsOnly ? [] : [
    // Run before other pages so the initial deep link also starts with a fresh font cache.
    ['Magazine initial source link','/study/uposatha/index.html#unique-formulations',1440,900,false,true,true],
    ['Home','/',390,844,true],
    ['Textual study','/texts/dn4.html',320,640,true],
    ['Concept study','/study/anapanasati/index.html?view=research',390,844,true],
    ['Thematic study','/from-the-gross-to-the-subtle.html',390,844,true],
    ['Language study','/pali/study/#course',320,640,true],
    ['Project guide','/project-guide.html',390,844,true],
    ['Desktop Textual study','/texts/dn4.html',1280,720,false],
    ['Desktop Concept study','/study/anapanasati/index.html?view=research',1440,900,false],
    ['Desktop Project guide','/project-guide.html',1920,900,false],
    ['Desktop Language study','/pali/study/#course',1280,720,false],
    // Cover the three source-markup families without treating one study's
    // doctrinal content or research maturity as a template for the others.
    ['Magazine static article','/study/anupubbikatha/index.html',390,844,true,true],
    ['Desktop magazine static article','/study/anupubbikatha/index.html',1440,900,false,true],
    ['Magazine shared-register reader','/study/avijja/index.html',390,844,true,true],
    ['Desktop magazine shared-register reader','/study/avijja/index.html',1440,900,false,true],
    ['Magazine adapted article','/study/piti/index.html',390,844,true,true],
    ['Desktop magazine adapted article','/study/piti/index.html',1440,900,false,true],
    ['Magazine paired source passages','/study/uposatha/index.html?view=research',390,844,true,true],
    ['Magazine nested subject navigation','/study/kaya/index.html',390,844,true,true],
    ['Magazine long heading','/study/ajjhatta-bahiddha/index.html',320,640,true,true]
  ];
  let failures=0;
  let scrollTests=0;
  async function checkDesktopSidebar(label, width) {
    if (width < 981) return;
    const nav = await evaluate(`(async()=>{
      await document.fonts.ready;
      const menu=document.getElementById('ps-nav');
      const history=[...menu.querySelectorAll('a[data-page]')].find(a=>a.textContent.trim()==='History of Early Buddhism');
      if(!history)return null;
      const range=document.createRange();range.selectNodeContents(history);
      const lines=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
      return {width:menu.getBoundingClientRect().width, lineCount:new Set(lines.map(r=>Math.round(r.top))).size,
        visible:getComputedStyle(menu).display!=='none'};
    })()`);
    const expected=Math.min(315,Math.max(245,width*.23));
    assert.ok(nav?.visible && Math.abs(nav.width-expected)<2,label+' uses the shared desktop navigation width');
    if(width>=1280) assert.equal(nav.lineCount,1,label+' History of Early Buddhism stays on one line');
  }
  for(const [name,path,width,height,mobile,magazine=false,initialAnchor=false] of cases){
    let s;
    try{
      await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
      await call('Emulation.setTouchEmulationEnabled',mobile?{enabled:true,maxTouchPoints:1}:{enabled:false});
      await call('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      await call('Page.navigate',{url:base+path});
      const target=new URL(base+path);
      const isCourse=target.pathname==='/pali/study/'&&target.hash==='#course';
      // The initialized course deliberately keeps Participate inline on narrow screens.
      const expectedFeedbackPosition=isCourse&&width<=980?'static':'fixed';
      await waitFor(async()=>{s=await state();return s.path===target.pathname&&s.hash===target.hash&&s.found&&s.feedbackReady&&
        s.feedbackPosition===expectedFeedbackPosition&&(!isCourse||s.courseReady)&&s.bodyVisible&&s.ready!=='loading'},name+' layout');
      assert.equal(s.vw,width,name+' viewport');assert.equal(s.mobile,mobile,name+' mobile media query');
      // Let dynamic article layout finish before establishing the start position.
      await sleep(350);
      if(name.includes('Language study')){
        await waitFor(()=>evaluate("!!document.querySelector('.ps-course-home')"),name+' course home');
        const support=()=>evaluate(`(()=>{
          const rail=document.getElementById('rail'),home=document.querySelector('.ps-course-home');
          const rendered=e=>!!e&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
          const p=document.querySelector('.ps-course-progress-detail'),h=document.querySelector('.ps-course-home .ps-course-help, #rail .ps-course-help');
          const panel=getComputedStyle(rail);
          return {rail:rendered(rail),warm:panel.backgroundColor==='rgb(250, 242, 231)'&&panel.borderRadius==='14px',
            art:rendered(rail.querySelector('.wl-art')),fallback:rendered(home.querySelector('.ps-course-welcome-art')),
            inRail:rail.contains(p)&&rail.contains(h),inMain:home.contains(p)&&home.contains(h),
            one:document.querySelectorAll('.ps-course-progress-detail').length===1&&!!h};
        })()`);
        let supportState=await support();
        if(mobile)assert.ok(!supportState.rail&&supportState.inMain&&supportState.fallback&&supportState.one,name+' phone retains course tools');
        else{
          assert.ok(supportState.rail&&supportState.warm&&supportState.art&&!supportState.fallback&&supportState.inRail&&supportState.one,name+' warm rail has one illustration and the course disclosures');
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(async()=>{const v=await support();return !v.rail&&v.inMain&&v.fallback&&v.one},name+' Focus fallback');
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(async()=>{const v=await support();return v.rail&&v.inRail&&v.art&&!v.fallback},name+' restored wide rail');
        }
        console.log(name+' PASS: responsive course support and single visible artwork');
      }
      // The title is shared by the desktop sidebar and the responsive study menu.
      await waitFor(()=>evaluate("!!document.querySelector('#ps-nav [role=group][aria-label=\\\"Dhamma Studies\\\"] .ps-label')"),name+' renamed study group');
      const heading=await evaluate(`document.querySelector('#ps-nav [role=group][aria-label="Dhamma Studies"] .ps-label').textContent.trim()`);
      assert.equal(heading,'Dhamma Studies',name+' study-group label');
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
          const label=document.querySelector('#ps-nav [role=group][aria-label="Dhamma Studies"] .ps-label');
          const r=label.getBoundingClientRect();
          return r.width>0&&r.height>0&&r.y>=0&&r.y+r.height<=innerHeight+1&&label.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
        })()`),name+' renamed heading visible in mobile menu');
        const closeRect=await evaluate(`document.querySelector('#ps-nav button[aria-label="Close menu"]').getBoundingClientRect().toJSON()`);
        await touch(closeRect);
        await waitFor(()=>evaluate("document.body.dataset.panel!=='menu'"),name+' mobile menu closed');
        console.log(name+' '+width+'px PASS: Dhamma Studies visible after opening mobile menu');
      }else{
        assert.ok(await evaluate(`document.querySelector('#ps-nav [role=group][aria-label="Dhamma Studies"] .ps-label').getBoundingClientRect().height>0`),name+' desktop study group visible');
        await checkDesktopSidebar(name,width);
        console.log(name+' '+width+'px PASS: Dhamma Studies visible in desktop menu');
      }
      if(path.includes('/study/anapanasati/')){
        // Only the opt-in Ānāpānasati reading pilot uses nested chapter navigation.
        assert.ok(await evaluate(`document.querySelector('.ana-main-article')&&
          document.querySelectorAll('#definitions .ana-definition h4').length===17&&
          document.querySelectorAll('.ana-appendix[open]').length===0`),name+' pilot content');
        // The illustration pilot adds only source-linked, responsive reading aids.
        const visual=await evaluate(`(async()=>{
          const figs=[...document.querySelectorAll('.ana-visual-figure, figure.ebs-illustrated-passage, #breathing-and-jhana .ebs-flow-figure:has(> .ebs-flow-compare)')];
          const imgs=[...document.querySelectorAll('.ana-visual-illustration img, .ebs-illustrated-passage__image')];
          imgs.forEach(img=>img.loading='eager');
          await Promise.all(imgs.map(img=>img.decode()));
          const defs=[...document.querySelectorAll('.ana-visual-table a[href^="#ana-definition-family-"]')];
          const originals=['training','crossroads','rain'].map(name=>'/assets/lotus/anapanasati/'+name+'.webp');
          const response=await fetch('/assets/lotus/alpha/manifest.json');
          const manifest=response.ok?await response.json():{images:{}};
          const mode=document.documentElement.hasAttribute('data-ebs-night')?'night':'day';
          const images=imgs.map(img=>{
            const src=new URL(img.getAttribute('src'),location.href).pathname;
            const source=originals.find(original=>original===src||
              (img.dataset.lotusAlpha===mode&&manifest.images?.[original]?.[mode]&&
               new URL(manifest.images[original][mode],location.href).pathname===src));
            return {source,src,w:img.naturalWidth,h:img.naturalHeight};
          });
          return {figures:figs.length, tables:document.querySelectorAll('.ana-visual-table table').length,
            images,
            definitionLinks:defs.length, linked:defs.every(a=>document.querySelector(a.hash)?.tagName==='H4'),
            allFit:figs.every(f=>{
              const r=f.getBoundingClientRect();
              return r.left>=-1&&r.right<=innerWidth+1&&f.scrollWidth<=f.clientWidth+2;
            }),
            diagramColumns:document.querySelectorAll('#breathing-and-jhana .ebs-flow-compare .ebs-flow-lane').length,
            stepLinks:document.querySelectorAll('tr[id^="ana-step-"] a[lang="pi"]').length};
        })()`);
        assert.equal(visual.figures,8,name+' eight visual reading aids');
        assert.equal(visual.tables,4,name+' four evidence and glossary tables');
        assert.equal(visual.images.length,3,name+' three illustrations');
        assert.equal(new Set(visual.images.map(img=>img.source)).size,3,name+' three distinct original illustrations');
        assert.ok(visual.images.every(({source,src,w,h})=>source &&
          (source===src ? w===1536&&h===1024 : w===1080&&h===720)),
          name+' original or exact registered alpha illustrations decoded');
        const opening = await evaluate(conceptArtAuditExpression({ expectedSource: '/assets/lotus/anapanasati/training.webp' }));
        assert.deepEqual(opening.errors, [], name + ' existing article opening artwork: ' + JSON.stringify(opening));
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
        // Test the scroll spy at an actual, stable reading position: a late
        // image decode or navigation expansion must not leave the target
        // below the reading line before we assert the selected heading.
        let nestedState;
        try {
          await waitFor(async()=>{
            nestedState=await evaluate(`(()=>{
              const target=document.getElementById('ana-mind-body');
              const top=target.getBoundingClientRect().top;
              const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
              const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
              const line=Math.max(Math.min(240,innerHeight*.30),padding+margin+2);
              const navs=[...document.querySelectorAll('nav[aria-label="Article contents"]')];
              const nav=navs.map(n=>({
                active:n.querySelector('.ana-chapter-item > a[aria-current="location"]')?.hash,
                sub:n.querySelector('.ana-subtoc:not([hidden]) a[aria-current="location"]')?.hash,
                expanded:n.querySelectorAll('.ana-subtoc:not([hidden])').length
              }));
              if(top<0||top>line){
                target.scrollIntoView({block:'start',behavior:'instant'});
                return {top,line,nav,settled:false};
              }
              return {top,line,nav,settled:true};
            })()`);
            return nestedState.settled&&nestedState.nav.length===2&&nestedState.nav.every(n=>
              n.active==='#reader-research'&&n.sub==='#ana-mind-body'&&n.expanded===1);
          },name+' active chapter and nested heading');
        } catch(error) {
          throw Error(error.message+' | nested navigation '+JSON.stringify(nestedState));
        }
        assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth+1`),name+' horizontal page overflow');
        await evaluate("location.hash='#ANA-F106'");
        await waitFor(()=>evaluate(`document.getElementById('ANA-F106').getClientRects().length>0&&
          document.querySelectorAll('.ana-appendix[open]').length===1`),name+' direct source link opens only its appendix');
        await evaluate(`document.querySelectorAll('.ana-appendix[open]').forEach(n=>n.open=false);
          history.replaceState(null,'',${JSON.stringify(readingUrl)})`);
        console.log(name+' '+width+'px PASS: visible definitions, nested navigation, no page overflow, and source deep link');
      }
      if(magazine)await checkMagazine(name,path,width,mobile,initialAnchor);
      await checkIllustrations(name + ' ' + width + 'px', false);
      illustrationVisits.add(new URL(path,base).pathname + '|' + width);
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
    }catch(error){
      failures++;
      try{s=await state()}catch{}
      console.error(name+' '+width+'px FAIL: '+error.message+' | '+JSON.stringify(s));
    }
  }
  // The directory, rather than a hard-coded sample, defines this coverage.
  // One load per concept then both resize directions exercise the old rail/
  // mobile-title relocation failure without repeating the full interaction suite.
  async function checkDefinitionGroups(path) {
    const slug=path.split('/')[2];
    let profile;
    try { profile=JSON.parse(await readFile(new URL('../scripts/concept-definitions/'+slug+'.json',import.meta.url),'utf8')); }
    catch (error) { if(error.code==='ENOENT') return; throw error; }
    await waitFor(()=>evaluate('document.querySelector("#definitions")?.dataset.ebsDefinitionGroups==="1"'),path+' definition grouping');
    const actual=await evaluate(`(()=>{
      const defs=document.querySelector('#definitions');
      const groups=[...defs.querySelectorAll('[data-definition-role]')];
      return groups.map(g=>({role:g.dataset.definitionRole,ids:[...g.querySelectorAll('[data-definition-family]')].map(e=>e.dataset.definitionFamily)}));
    })()`);
    const expected=['explicit','classification','functional','context'].map(role=>({
      role,ids:profile.families.filter(f=>(f.definition_role||f.kind)===role).map(f=>f.id).sort()
    })).filter(g=>g.ids.length);
    assert.deepEqual(actual.map(g=>({role:g.role,ids:g.ids.sort()})),expected,path+' exact definition families and ordering');
    // The following definition groups have a paper-coloured top spacer.
    // The left accent must be painted only inside the heading surface.
    await waitFor(()=>evaluate(`[...document.querySelectorAll('#definitions .ebs-definition-band > th')].every(th=>{
      const css=getComputedStyle(th);
      return css.backgroundClip==='padding-box' && css.backgroundImage.startsWith('linear-gradient(') &&
        parseFloat(css.borderInlineStartWidth)===0;
    })`),path+' definition heading accent aligned with background');
  }
  if (!illustrationsOnly && !conceptsOnly) {
    try {
      await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
      await call('Page.navigate',{url:base+'/concepts.html'});
      await waitFor(()=>evaluate('location.pathname==="/concepts.html" && document.documentElement.dataset.ebsLayoutReady==="1" && !!document.querySelector("#ps-nav")'),'Concept index sidebar ready');
      await checkDesktopSidebar('Concept index',1440);
      console.log('Concept index 1440px PASS: same desktop navigation width as articles');
    } catch(error) {failures++;console.error('Concept index sidebar FAIL: '+error.message);}
  }
  for (const path of conceptPages) {
    try {
      await call('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await call('Page.navigate', { url: base + path + (['/study/anapanasati/index.html','/study/uposatha/index.html'].includes(path)?'?view=research':'') });
      await waitFor(() => evaluate('location.pathname===' + JSON.stringify(path) +
        ' && document.documentElement.dataset.ebsConceptMagazineReady==="1" && document.documentElement.dataset.ebsLayoutReady==="1" && getComputedStyle(document.body).visibility==="visible"'),
      path + ' concept opening ready');
      await checkDefinitionGroups(path);
      const expectedSource = path === '/study/anapanasati/index.html' ? '/assets/lotus/anapanasati/training.webp' : undefined;
      const rows = [];
      for (const width of [1440, 390, 1440]) {
        await call('Emulation.setDeviceMetricsOverride', { width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1, mobile: width < 600 });
        if (path === '/study/dhammavicaya/index.html') {
          await checkDesktopSidebar('Dhammavicaya',width);
          const prose = await evaluate(`(() => {
            const paragraphs=[...document.querySelectorAll('#lexical-analysis > p')];
            return paragraphs.map(p=>({width:p.getBoundingClientRect().width,max:getComputedStyle(p).maxWidth}));
          })()`);
          assert.ok(prose.length>=2 && prose.every(p=>p.max==='100%') &&
            Math.max(...prose.map(p=>p.width))-Math.min(...prose.map(p=>p.width))<2,
            'Dhammavicaya paragraphs share the reading-column width');
        }
        // Related-concept links are a final next-reading group, not part of
        // the current article's navigation or evidence.
        const relatedOrder = await evaluate(`(() => {
          const rail=document.querySelector('.wrap .evidence-rail');
          const related=rail?.querySelector(':scope > .wl-related-concepts');
          const original=rail?.querySelector('.sidebar .other:has(nav.concept-nav)');
          const mobile=document.querySelector('.article-flow .mobile-toc .other:has(nav.concept-nav)');
          const links=group=>[...group?.querySelectorAll('nav.concept-nav a[href]')||[]].map(a=>a.getAttribute('href'));
          return {old:!!original, present:!!related, last:related===rail?.lastElementChild,
            links:links(related), fallback:links(mobile),
            duplicateVisible:!!mobile&&getComputedStyle(mobile).display!=='none',
            count:rail?.querySelectorAll(':scope > .wl-related-concepts').length||0};
        })()`);
        if(width>=981){
          const panel=await evaluate(`(()=>{const e=document.querySelector('.wrap .evidence-rail');if(!e||!e.getBoundingClientRect().width)return null;const c=getComputedStyle(e);return {background:c.backgroundColor,radius:c.borderRadius}})()`);
          if(panel)assert.ok(panel.background==='rgb(250, 242, 231)'&&panel.radius==='14px',path+' uses the standard warm evidence rail');
        }
        assert.equal(relatedOrder.old,false,path+' related concepts moved outside Article navigation');
        if (relatedOrder.fallback.length || ['/study/vedana/index.html','/study/jhana/index.html'].includes(path))
          assert.ok(relatedOrder.present,path+' retains the related concepts group');
        if (relatedOrder.present) {
          assert.ok(relatedOrder.last && relatedOrder.count===1 && relatedOrder.links.length,
            path+' related links last, once, and nonempty');
          if (relatedOrder.fallback.length) {
            assert.deepEqual(relatedOrder.links,relatedOrder.fallback,path+' preserved related links');
            assert.equal(relatedOrder.duplicateVisible,false,path+' hides duplicate Contents links outside Focus');
          }
        }
        if (width===1440 && rows.length===0 && relatedOrder.fallback.length &&
            ['/study/vedana/index.html','/study/jhana/index.html'].includes(path)) {
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(()=>evaluate('document.body.classList.contains("ps-focus")'),path+' related links Focus mode');
          assert.ok(await evaluate(`(() => {
            const fallback=document.querySelector('.article-flow .mobile-toc .other');
            return !!fallback && getComputedStyle(fallback).display!=='none' &&
              getComputedStyle(fallback.closest('.mobile-toc')).display!=='none';
          })()`),path+' Focus Contents retains related links');
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(()=>evaluate('!document.body.classList.contains("ps-focus")'),path+' Focus restored');
        }
        // The magazine reader must distinguish narrative chapters from
        // full registers without losing their stable destinations. Split
        // canonical research views deliberately retain their archive.
        const arrangement = await evaluate(`(() => {
          const article=document.querySelector('.concept-magazine-article');
          if(!article||document.querySelector('script[data-ebs-concept-entry]'))return null;
          const docs=article.querySelector(':scope > details[data-concept-research]');
          const technical=['unique-formulations','occurrence-register','complete-occurrence-register',
            'comparative-studies','research-findings','definition-catalogue','definition-coverage','research-coverage'];
          return {direct:technical.filter(id=>article.querySelector(':scope > section#'+id)),
            disclosure:!!docs, open:docs?.open, duplicate:article.querySelectorAll(':scope > details[data-concept-research]').length>1,
            pointers:docs?[...article.querySelectorAll('a[href^="#"]')].filter(a=>docs.contains(document.getElementById(a.hash.slice(1)))).length:0};
        })()`);
        if(arrangement){
          assert.deepEqual(arrangement.direct,[],path+' technical registers stay outside reader chapters');
          assert.ok(!arrangement.duplicate,path+' only one generated research disclosure');
          if(arrangement.disclosure)assert.ok(!arrangement.open&&arrangement.pointers>0,path+' research remains accessible but initially collapsed');
        }
        // Adjacent prose chapters must not accumulate section margins, padding
        // and a trailing paragraph margin. Inspect the actual rendered gap.
        const gaps = await evaluate(`(() => {
          if (document.body.classList.contains('ana-editorial-pilot')) return [];
          const selector = 'section:is(.ts-section,.concept-magazine-chapter)';
          return [...document.querySelectorAll('.article-flow article ' + selector)].flatMap(section => {
            const previous = section.previousElementSibling;
            if (!previous?.matches(selector)) return [];
            const paragraph = previous.lastElementChild, heading = section.firstElementChild;
            if (!paragraph?.matches('p') || !heading?.matches('h2')) return [];
            const a = paragraph.getBoundingClientRect(), b = heading.getBoundingClientRect();
            if (!a.height || !b.height) return [];
            return [{id:section.id, gap:b.top-a.bottom}];
          });
        })()`);
        if (path === '/study/jhana/index.html') {
          for (const id of ['progressive-relinquishment','aspiration-and-embodiment'])
            assert.ok(gaps.some(row => row.id === id), 'Jhāna spacing fixture missing: ' + id);
        }
        assert.ok(gaps.every(row => row.gap >= 0 && row.gap <= 64),
          path + ' ' + width + 'px adjacent section spacing: ' + JSON.stringify(gaps.filter(row => row.gap < 0 || row.gap > 64)));
        const report = await evaluate(conceptArtAuditExpression({ expectedSource }));
        if (path === '/study/dhammavicaya/index.html') assert.ok(report.opening?.flow?.large, 'Dhammavicaya uses the larger opening art');
        rows.push(report);
        conceptReports.push({ path, visit: rows.length, ...report });
        assert.deepEqual(report.errors, [], path + ' ' + width + 'px concept artwork: ' + JSON.stringify(report));
        assert.equal(report.opening.source, rows[0].opening.source, path + ' same opening artwork after resizing');
        if (rows.length < 3 && illustrationOutput && ['/study/anapanasati/index.html', '/study/avijja/index.html', '/study/sukha/index.html'].includes(path)) {
          await evaluate('(()=>{const section=document.querySelector("img[data-concept-opening-art]").closest("section"); window.scrollTo({top:scrollY+section.getBoundingClientRect().top-85,behavior:"instant"});})()');
          await captureCurrent('concept-opening-' + path.split('/')[2] + '-' + width + '.png');
        }
      }
      console.log(path + ' PASS: one article opening image, no rail/title image; desktop → mobile → desktop');
    } catch (error) {
      failures++;
      console.error(path + ' FAIL: ' + error.message);
      await captureCurrent('failure-concept-opening-' + path.split('/')[2] + '.png');
    }
  }
  // Opted-in ordinary textbook readers keep their existing single-page archive.
  // Limit this review to selected concepts; shared art and legacy gates stay above.
  function textbookState(source) {
    const original=new DOMParser().parseFromString(source,'text/html');
    const article=document.querySelector('.reader-article-source > article[data-reader-format="encyclopedic"]');
    const archive=document.getElementById('original-study'), liveIds=[...document.querySelectorAll('[id]')].map(n=>n.id);
    const ids=[...original.querySelectorAll('[id]')].map(n=>n.id), chapters=[...(article?.children||[])].filter(n=>n.matches('section[id]')&&n.querySelector(':scope > h2'));
    const toc=[...document.querySelectorAll('nav[aria-label="Article contents"] a[href^="#"]')].map(a=>decodeURIComponent(a.hash.slice(1)));
    const families=[...document.querySelectorAll('#definition-catalogue [id^="def-"]')].map(n=>n.id);
    const definitions=article?.querySelector('#definitions'), linked=new Set([...(definitions?.querySelectorAll('a[href^="#def-"]')||[])].map(a=>a.hash.slice(1)));
    const box=article?.getBoundingClientRect(), geometry=[];
    for(const n of article?.querySelectorAll('p,li,h2,h3,h4,dt,dd,figcaption,.ebs-flow-figure,.concept-magazine-table-scroll')||[]) {
      const r=n.getBoundingClientRect(); if(!r.width||!r.height||n.closest('table'))continue;
      const bounds=b=>({left:+b.left.toFixed(2),right:+b.right.toFixed(2),width:+b.width.toFixed(2)});
      const detail={tag:n.tagName,id:n.id,figure:n.closest('figure')?.id,text:n.textContent.trim().slice(0,90),node:bounds(r),column:bounds(box),scrollWidth:n.scrollWidth,clientWidth:n.clientWidth};
      const scrollTable=n.matches('.concept-magazine-table-scroll'), flowStep=n.matches('.ebs-flow-step');
      if(r.left<box.left-3||r.right>box.right+3)geometry.push({...detail,kind:'column-placement'});
      // Horizontal step connectors deliberately extend to the next node. Test
      // real children and text lines instead of counting those pseudo-elements.
      if(flowStep) {
        const content=[...n.children].filter(c=>!c.matches('.ebs-flow-connector')).flatMap(c=>[...c.getClientRects()].map(rect=>({kind:'child',rect})));
        const walker=document.createTreeWalker(n,NodeFilter.SHOW_TEXT);let text;
        while((text=walker.nextNode())) {
          if(!text.textContent.trim()||text.parentElement.closest('.ebs-flow-connector'))continue;
          const range=document.createRange();range.selectNodeContents(text);
          content.push(...[...range.getClientRects()].map(rect=>({kind:'text-line',rect})));
        }
        const outside=content.find(({rect})=>rect.width&&rect.height&&(rect.left<r.left-3||rect.right>r.right+3));
        if(outside)geometry.push({...detail,kind:'flow-content',contentKind:outside.kind,content:bounds(outside.rect)});
      }else if(!scrollTable&&n.scrollWidth>n.clientWidth+3)geometry.push({...detail,kind:'internal-overflow'});
    }
    const tables=[...(article?.querySelectorAll('table')||[])], flows=[...(article?.querySelectorAll('.ebs-flow-figure')||[])];
    const eligible=tables.filter(t=>!t.closest('.ebs-source-passage,.ts-source-quote,.ts-quote,.source-passage,.source-original,.source-translation,.vocabulary,.aligned-reader,[data-reader],[data-pali-align]')&&!t.querySelector('input,select,textarea'));
    const tableErrors=eligible.filter(t=>{const w=t.closest('.concept-magazine-table-scroll');return !w||w.tabIndex!==0||w.getAttribute('role')!=='region'||!(w.getAttribute('aria-label')||w.getAttribute('aria-labelledby'))}).map(t=>t.id||t.caption?.textContent.trim()||'Unlabelled table');
    const links=[...(article?.querySelectorAll('a[href^="#"]')||[])].filter(a=>archive?.contains(document.getElementById(decodeURIComponent(a.hash.slice(1)))));
    const sourceLink=links.find(a=>document.getElementById(decodeURIComponent(a.hash.slice(1)))?.querySelector('blockquote'))||links[0];
    const definitionTable=definitions?.querySelector('table'), otherTables=tables.filter(t=>t!==definitionTable&&!definitions?.contains(t)).slice(0,2);
    const targets=[{kind:'chapter',index:0,label:chapters[0]?.id},...([...new Set([definitionTable,...otherTables].filter(Boolean))].map(t=>({kind:'table',index:tables.indexOf(t),label:t.id||t.caption?.textContent.trim()||'Table'}))),...flows.slice(0,2).map((f,index)=>({kind:'flow',index,label:f.id||'Teaching figure'}))];
    return {articleCount:document.querySelectorAll('.reader-article-source > article[data-reader-format="encyclopedic"]').length,chapters:chapters.map(n=>({id:n.id,title:n.querySelector(':scope > h2').textContent.trim()})),
      missingIds:ids.filter(id=>!liveIds.includes(id)),duplicateIds:[...new Set(liveIds.filter((id,i)=>liveIds.indexOf(id)!==i))],
      missingChapterLinks:chapters.filter(n=>!toc.includes(n.id)).map(n=>n.id),missingTocTargets:toc.filter(id=>!document.getElementById(id)),
      definitions:!!definitions,familyCount:families.length,missingFamilies:families.filter(id=>!linked.has(id)),
      tableCount:tables.length,flowCount:flows.length,tableErrors,geometry,pageOverflow:document.documentElement.scrollWidth>innerWidth+2,
      sourceHref:sourceLink?.getAttribute('href'),archiveTag:archive?.tagName,archiveOpen:archive?.open,targets};
  }
  function assertTextbook(row,label) {
    assert.equal(row.articleCount,1,label+' one marked reader');assert.ok(row.chapters.length&&row.definitions,label+' chapters and definitions');
    assert.equal(row.archiveTag,'DETAILS',label+' ordinary source disclosure');assert.equal(row.pageOverflow,false,label+' page fits');
    for(const key of ['missingIds','duplicateIds','missingChapterLinks','missingTocTargets','missingFamilies','tableErrors','geometry'])assert.deepEqual(row[key],[],label+' '+key);
  }
  const scrollReaderTarget=async target=>{
    assert.ok(await evaluate('('+function(t){
      const a=document.querySelector('.reader-article-source > article[data-reader-format="encyclopedic"]');
      const nodes=t.kind==='chapter'?[...a.children].filter(n=>n.matches('section[id]')&&n.querySelector(':scope > h2')):[...a.querySelectorAll(t.kind==='table'?'table':'.ebs-flow-figure')];
      const n=nodes[t.index];if(!n)return false;n.scrollIntoView({block:'start',behavior:'instant'});return true;
    }.toString()+')('+JSON.stringify(target)+')'),'Reader screenshot target exists');
    await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
  };
  if(!conceptsOnly)for(const path of conceptPages) {
    const source=await readFile(new URL('..'+path,import.meta.url),'utf8');
    if(!/<article\b[^>]*\bdata-reader-format=["']encyclopedic["']/i.test(source))continue;
    for(const width of [1440,390,1920]) {
      const row={path,width,passed:false,screenshots:[]};readerReports.push(row);
      const label=path+' textbook '+width+'px', prefix='reader-'+path.split('/')[2]+'-'+width;
      try {
        await call('Emulation.setDeviceMetricsOverride',{width,height:width<600?844:900,deviceScaleFactor:1,mobile:width<600});
        await call('Page.navigate',{url:base+path});
        await waitFor(()=>evaluate('location.pathname==='+JSON.stringify(path)+' && document.documentElement.dataset.ebsConceptMagazineReady==="1" && document.documentElement.dataset.ebsLayoutReady==="1" && getComputedStyle(document.body).visibility==="visible"'),label+' ready');
        await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
        row.reading=await evaluate('('+textbookState.toString()+')('+JSON.stringify(source)+')');assertTextbook(row.reading,label);
        assert.equal(row.reading.archiveOpen,false,label+' archive initially closed');
        row.artwork=await evaluate(conceptArtAuditExpression());assert.deepEqual(row.artwork.errors,[],label+' opening artwork');
        const chapter=row.reading.chapters[1]||row.reading.chapters[0];
        await evaluate('('+function(id){
          const mobile=document.querySelector('.mobile-toc');if(innerWidth<600&&mobile)mobile.open=true;
          const link=[...document.querySelectorAll('nav[aria-label="Article contents"] a[href^="#"]')].find(a=>a.hash==='#'+id&&a.getBoundingClientRect().width>0);
          if(!link)throw Error('Visible chapter link missing');link.click();
        }.toString()+')('+JSON.stringify(chapter.id)+')');
        await waitFor(()=>evaluate('(()=>{const n=document.getElementById('+JSON.stringify(chapter.id)+'),r=n?.getBoundingClientRect();return location.hash==='+JSON.stringify('#'+chapter.id)+'&&r?.top>=-3&&r.top<innerHeight})()'),label+' contents navigation');
        await evaluate('document.querySelector(".mobile-toc").open=false');
        for(const [index,target] of row.reading.targets.entries()) {
          await scrollReaderTarget(target);
          if(illustrationOutput){const filename=prefix+'-'+(index+1)+'-'+target.kind+'.png';await captureCurrent(filename);row.screenshots.push({filename,target});}
        }
        assert.ok(row.reading.sourceHref,label+' reader links to archived material');
        await evaluate('('+function(href){
          const a=[...document.querySelectorAll('.reader-article-source > article a[href]')].find(a=>a.getAttribute('href')===href);
          if(!a)throw Error('Source link missing');a.click();
        }.toString()+')('+JSON.stringify(row.reading.sourceHref)+')');
        await waitFor(()=>evaluate('(()=>{const t=document.getElementById(decodeURIComponent('+JSON.stringify(row.reading.sourceHref)+'.slice(1))),r=t?.getBoundingClientRect();return document.getElementById("original-study").open&&r?.top>=-3&&r.top<innerHeight})()'),label+' source link opens archive');
        row.sourceLinkOpened=true;
        if(illustrationOutput){const filename=prefix+'-source.png';await captureCurrent(filename);row.screenshots.push({filename,href:row.reading.sourceHref});}
        await evaluate('history.replaceState(null,"",location.pathname);document.getElementById("original-study").open=false;document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
        await waitFor(()=>evaluate('document.body.classList.contains("ps-focus")'),label+' Focus mode');
        await evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))');
        row.focus=await evaluate('('+textbookState.toString()+')('+JSON.stringify(source)+')');assertTextbook(row.focus,label+' Focus');
        row.focusArtwork=await evaluate(conceptArtAuditExpression());assert.deepEqual(row.focusArtwork.errors,[],label+' Focus opening artwork');
        await scrollReaderTarget(row.focus.targets.find(t=>t.kind==='flow')||row.focus.targets[0]);
        if(illustrationOutput){const filename=prefix+'-focus.png';await captureCurrent(filename);row.screenshots.push({filename,focus:true});}
        await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
        await waitFor(()=>evaluate('!document.body.classList.contains("ps-focus")'),label+' Focus restored');
        row.passed=true;console.log(label+' PASS: chapters, definitions, source links, geometry and Focus mode');
      }catch(error){
        failures++;row.error=error.message;console.error(label+' FAIL: '+error.message);
        try {
          await captureCurrent(prefix+'-failure.png');
          for(const target of (row.focus?.targets||row.reading?.targets||[]).filter(t=>t.kind==='flow').slice(0,2)) {
            await scrollReaderTarget(target);
            if(illustrationOutput){const filename=prefix+'-failure-flow-'+(target.index+1)+'.png';await captureCurrent(filename);row.screenshots.push({filename,target,failure:true});}
          }
        }catch(captureError){row.captureError=captureError.message;}
      }
    }
  }

  // The reader is a prebuilt magazine page; keep the archive-specific checks above,
  // and verify the actual public entry and article illustration independently.
  if (conceptPages.includes('/study/anapanasati/index.html') || extraPages.some(path=>path.startsWith('/study/anapanasati/')) || (!illustrationsOnly && !conceptsOnly)) {
    execFileSync(process.execPath,[fileURLToPath(new URL('./split-anapanasati-research.mjs',import.meta.url)),'--check'],{stdio:'inherit'});
    for (const width of [1440,390]) {
      try {
        await call('Emulation.setDeviceMetricsOverride', {width,height:900,deviceScaleFactor:1,mobile:width<600});
        await call('Page.navigate',{url:base+'/study/anapanasati/index.html'});
        await waitFor(()=>evaluate('location.pathname==="/study/anapanasati/article.html" && document.documentElement.dataset.ebsLayoutReady==="1" && getComputedStyle(document.body).visibility==="visible"'),'Ānāpānasati reference entry');
        const opening=await evaluate(conceptArtAuditExpression({expectedSource:'/assets/lotus/anapanasati/training.webp'}));
        assert.deepEqual(opening.errors,[], 'long-form opening '+width+'px');
        // The comprehensive reader links to each technical register directly,
        // rather than requiring visitors to navigate through a second article.
        const registerIds=['definition-catalogue','unique-formulations','occurrence-register','lexical-analysis','comparative-studies','research-coverage'];
        assert.ok(await evaluate(`(()=>{const ids=${JSON.stringify(registerIds)};return !document.getElementById('original-study') && ids.every(id=>['#explore-research','.evidence-rail .rail-desktop','.evidence-rail .rail-mobile'].every(scope=>!!document.querySelector(scope+' a[href="sources.html#'+id+'"]')))})()`), 'comprehensive article links directly to every technical register on desktop and mobile without embedding the archive');
        // Essays are temporarily unlisted; the preserved document is checked directly below.
        assert.ok(await evaluate(`document.querySelectorAll('tr[id^="ana-step-"]').length===16 && !!document.querySelector('#definitions table')`),'reference article contains all sixteen steps and definitions');
        await call('Page.navigate',{url:base+'/essays/from-a-single-breath-to-liberation.html'});
        await waitFor(()=>evaluate(`document.querySelector('h1')?.textContent==='From a single breath to liberation' && document.documentElement.dataset.ebsLayoutReady==='1' && !!document.querySelector('a[href="/study/anapanasati/article.html"]')`),'essay with reciprocal concept link');
        await call('Page.navigate',{url:base+'/study/anapanasati/sources.html#definition-catalogue'});
        await waitFor(()=>evaluate(`(()=>{const target=document.getElementById('definition-catalogue');if(!target||document.documentElement.dataset.ebsLayoutReady!=='1'||document.fonts.status!=='loaded')return false;const top=target.getBoundingClientRect().top;return target.closest('details').open&&top>=-5&&top<innerHeight*0.7})()`),'long-form source deep link settled');
        assert.ok(await evaluate(`(${JSON.stringify(registerIds)}).every(id=>!!document.getElementById(id))`),'every linked technical register exists on the source page');
      } catch(error) {failures++;console.error('Long-form reading article FAIL: '+error.message);await captureCurrent('failure-anapanasati-reader-'+width+'.png');}
    }
  }
  if (conceptPages.includes('/study/uposatha/index.html') || (!illustrationsOnly && !conceptsOnly)) {
    execFileSync('python3',[fileURLToPath(new URL('./split_uposatha_research.py',import.meta.url)),'--check'],{stdio:'inherit'});
    for (const width of [1440,390]) {
      try {
        await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
        await call('Page.navigate',{url:base+'/study/uposatha/index.html'});
        await waitFor(()=>evaluate('location.pathname==="/study/uposatha/article.html" && document.documentElement.dataset.ebsLayoutReady==="1" && getComputedStyle(document.body).visibility==="visible"'),'Uposatha reference entry');
        await waitFor(()=>evaluate('document.documentElement.dataset.ebsConceptMagazineReady==="1"'),'Uposatha shared magazine ready');
        assert.ok(await evaluate(`[...document.querySelectorAll('.concept-magazine-chapter:not(.concept-magazine-reference) > h2')].every((h,i)=>getComputedStyle(h,'::before').content===JSON.stringify(String(i+1).padStart(2,'0')))`),'Uposatha follows the same consecutive chapter folios');
        await checkDefinitionGroups('/study/uposatha/article.html');
        await checkDesktopSidebar('Uposatha article',width);
        const opening=await evaluate(conceptArtAuditExpression({expectedSource:'/assets/lotus/concepts/uposatha.webp'}));
        assert.deepEqual(opening.errors,[], 'Uposatha responsive opening artwork');
        assert.ok(opening.opening?.flow?.large, 'Uposatha uses the larger continuous opening flow');
        console.log('Uposatha ' + width + 'px PASS: larger opening artwork and continuous paragraphs');
        const quote=await evaluate(`(() => {
          const f=document.querySelector('.ebs-source-passage:has(>blockquote[lang="pi"]):has(>blockquote[lang="en"])');
          if(!f)return null;
          const pi=f.querySelector(':scope > blockquote[lang="pi"]'),en=f.querySelector(':scope > blockquote[lang="en"]');
          return {borderless:[f,pi,en].every(e=>['Top','Right','Bottom','Left'].every(side=>parseFloat(getComputedStyle(e)['border'+side+'Width'])===0)),
            tint:getComputedStyle(f).backgroundColor,piStyle:getComputedStyle(pi).fontStyle,enStyle:getComputedStyle(en).fontStyle,
            piLabel:getComputedStyle(pi,'::before').content,enLabel:getComputedStyle(en,'::before').content,
            source:!!f.querySelector('figcaption a[href]'),fits:f.scrollWidth<=f.clientWidth+1};
        })()`);
        assert.ok(quote && quote.borderless && quote.tint!=='rgba(0, 0, 0, 0)' &&
          quote.piStyle==='italic' && quote.enStyle==='normal' && quote.piLabel.includes('Pāli') &&
          quote.enLabel.includes('English translation') && quote.source && quote.fits,
          'Uposatha quotation has borderless bilingual typography, tint and source link');
        assert.ok(await evaluate(`!!document.querySelector('#overview img[data-concept-opening-art]') && document.querySelectorAll('#definitions tbody tr').length>=16 && document.querySelectorAll('#eight-factors tbody tr').length===8 && !!document.querySelector('#explore-research a[href^="sources.html"]')`),'Uposatha reference content and links');
        await call('Page.navigate',{url:base+'/study/uposatha/sources.html#UPO-P003'});
        await waitFor(()=>evaluate(`document.documentElement.dataset.ebsLayoutReady==="1" && document.getElementById('UPO-P003')?.open`),'Uposatha source deep link');
      } catch(error) {failures++;console.error('Uposatha reference FAIL: '+error.message);await captureCurrent('failure-uposatha-reader-'+width+'.png');}
    }
  }
  if (conceptPages.length) console.log('Concept opening artwork coverage: ' + conceptPages.length + ' indexed pages; two viewport widths and return resize.');
  // New and remodeled illustrated articles are selected independently of the
  // fixed navigation matrix and independently of template metadata changes.
  for (const path of extraPages) for (const width of illustrationWidths) {
    if (!illustrationOutput && illustrationVisits.has(path + '|' + width)) continue;
    try {
      await call('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await call('Page.navigate', { url: base + path + (['/study/anapanasati/index.html','/study/uposatha/index.html'].includes(path)?'?view=research':'') });
      await waitFor(() => evaluate('location.pathname===' + JSON.stringify(path) +
        ' && document.readyState==="complete" && getComputedStyle(document.body).visibility==="visible" && !!document.getElementById("ebs-back-to-top")'), path + ' illustration layout');
      if (path.startsWith('/study/') && !/\/study\/(anapanasati|uposatha)\/(article|research|sources)\.html$/.test(path)) {
        await waitFor(() => evaluate('document.documentElement.dataset.ebsConceptMagazineReady==="1"'), path + ' magazine ready');
      }
      const modes = options.includes('--illustration-focus') && width >= 1280 ? [false, true] : [false];
      for (const focus of modes) {
        if (focus) {
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(() => evaluate('document.body.classList.contains("ps-focus")'), path + ' illustration Focus mode');
        }
        await checkIllustrations(path + ' ' + width + 'px' + (focus ? ' Focus' : ''));
        if (illustrationOutput) {
          await mkdir(illustrationOutput, { recursive: true });
          const count = await evaluate('document.querySelectorAll("figure.ebs-illustrated-passage").length');
          for (let index = 0; index < count; index++) {
            await evaluate('(async()=>{const f=document.querySelectorAll("figure.ebs-illustrated-passage")[' + index +
              ']; const n=f.closest(".ana-subtopic")||f; window.scrollTo({top:scrollY+n.getBoundingClientRect().top-85,behavior:"instant"}); await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));})()');
            const screenshot = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
            const filename = path.replace(/[^a-zA-Z0-9._-]+/g, '-') + '-' + width +
              (focus ? '-focus' : '') + '-figure-' + (index + 1) + '.png';
            await writeFile(join(illustrationOutput, filename), Buffer.from(screenshot.data, 'base64'));
          }
        }
        if (focus) {
          await evaluate('document.querySelector("header button[aria-label=\\"Focus mode\\"]").click()');
          await waitFor(() => evaluate('!document.body.classList.contains("ps-focus")'), path + ' illustration Focus restored');
        }
      }
    } catch (error) {
      failures++;
      console.error(path + ' ' + width + 'px FAIL: ' + error.message);
    }
  }
  if (!illustrationsOnly && !conceptsOnly) assert.ok(scrollTests>=5,'Not enough long-page scroll tests');
  if(failures)process.exitCode=1;
}catch(error){
  browserFailure = error;
  process.exitCode = 1;
  console.error(error.stack || String(error));
  try { await captureCurrent?.('failure-current.png'); } catch {}
}finally{
  if (illustrationOutput) {
    await mkdir(illustrationOutput, { recursive: true });
    await writeFile(join(illustrationOutput, 'illustration-report.json'), JSON.stringify({
      passed: !browserFailure && !process.exitCode, error: browserFailure?.message || null,
      scope: 'Actual reading-column geometry at requested mobile/desktop widths; visual editorial review remains separate.',
      results: illustrationReports,
    }, null, 2) + '\n');
    await writeFile(join(illustrationOutput, 'concept-reader-report.json'), JSON.stringify({
      passed: !browserFailure && readerReports.every(row => row.passed),
      scope: 'Selected ordinary encyclopedic readers at 1440/390/1920 CSS pixels: chapter navigation, identified definition links, preserved IDs, table/flow/text geometry, source disclosure and Focus mode. Internal table scrolling is permitted. Screenshots require separate editorial inspection; source meaning and completeness are not certified.',
      selectedPages: [...new Set(readerReports.map(row => row.path))], results: readerReports,
    }, null, 2) + '\n');
    await writeFile(join(illustrationOutput, 'concept-art-report.json'), JSON.stringify({
      passed: !browserFailure && !process.exitCode,
      scope: 'Indexed concept article openings on desktop and mobile, including return resize; drawing style is reviewed separately.',
      selectedPages: conceptPages, results: conceptReports,
    }, null, 2) + '\n');
  }
  socket?.close();chrome.kill();
  await new Promise(resolve=>{if(chrome.exitCode!==null||chrome.signalCode!==null)resolve();else chrome.once('exit',resolve)});
  await rm(profile,{recursive:true,force:true,maxRetries:3});
}

