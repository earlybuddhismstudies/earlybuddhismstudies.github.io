/* EBS site-wide style quality gate. Public HTML is discovered from Git, not
   from a maintained list. Reports are machine-readable, with exact routes,
   widths, themes and rule violations. No network services or AI are needed. */
import { spawn, execFileSync } from 'node:child_process';
import { readFile, writeFile, mkdir, mkdtemp, rm, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { editorialDividerConflicts } from '../assets/editorial-dividers.mjs';
import { siteSections } from '../assets/white-lotus.js';

const args = process.argv.slice(2);
const widths = [1440,1024,768,390,320];
const git = (...a) => execFileSync('git',a,{encoding:'utf8',maxBuffer:32*1024*1024});
const sleep = n => new Promise(r=>setTimeout(r,n));
const routeFor = p => '/' + p.replace(/(^|\/)index\.html$/, '$1');
const publicPath = p => p.endsWith('.html') && !p.split('/').some(s=>s.startsWith('.') || s.startsWith('_') || ['assets','scripts','node_modules'].includes(s));
const globalChange = p => /^assets\/.+\.(?:css|js|mjs)$/.test(p) ||
  /^scripts\/.*(?:template|page_factory|layout|build-|refresh_navigation|audit_all_public_styles)/.test(p) ||
  p === '.github/workflows/ebs-public-style-quality.yml';

async function plan() {
  const tracked = git('ls-files','-z').split('\0').filter(Boolean).filter(p=>p.endsWith('.html'));
  // Embedded legacy registers and Vinaya sections are loaded inside actual
  // reading documents. Only explicitly recognized fragment locations qualify.
  const fragments=[];
  for(const path of tracked.filter(p=>publicPath(p)&&/^(?:concepts\/[^/]+\.html|themes\/vinaya\/content\/[^/]+\.html)$/.test(p))){
    const source=await readFile(path,'utf8');
    if(!/<(?:!doctype\s+html|html\b|head\b|body\b)/i.test(source))fragments.push(path);
  }
  const all = [...new Set(tracked.filter(p=>publicPath(p)&&!fragments.includes(p)).map(routeFor))].sort();
  const excluded = tracked.filter(p=>!publicPath(p)).map(path=>({path,reason:'implementation asset, build template or non-public directory'}));
  excluded.push(...fragments.map(path=>({path,reason:'embedded HTML fragment; audited in its standalone reading host'})));
  const base=process.env.EBS_STYLE_BASE;
  let changed=null;
  if (!process.env.EBS_STYLE_FULL && /^[a-f0-9]{40}$/.test(base||'') && !/^0+$/.test(base)) {
    try { changed=git('diff','--name-only','-z','--diff-filter=AMR',base,'HEAD').split('\0').filter(Boolean); } catch { /* full inventory when the base is unavailable */ }
  }
  const full=!changed||changed.some(p=>globalChange(p)||fragments.includes(p));
  const selected=full?all:[...new Set(changed.filter(publicPath).map(routeFor))].filter(p=>all.includes(p)).sort();
  const shardCount=Math.max(1,Math.min(10,Math.ceil(selected.length/40)));
  const out={commit:git('rev-parse','HEAD').trim(),mode:full?'full':'changed-pages',all,selected,excluded,shardCount,widths,themes:['day','night']};
  await mkdir('style-plan',{recursive:true});
  await writeFile('style-plan/plan.json',JSON.stringify(out,null,2));
  console.log('EBS_STYLE_INVENTORY '+JSON.stringify({publicPages:all.length,selected:selected.length,excluded:excluded.length,mode:out.mode,shards:shardCount}));
  if(process.env.GITHUB_OUTPUT)await writeFile(process.env.GITHUB_OUTPUT,'matrix='+JSON.stringify(Array.from({length:shardCount},(_,i)=>i))+'\n',{flag:'a'});
}


/* Check the actual computed presentation of every visible element addressed by
   the approved typography layer, not just its stylesheet or a sample heading.
   The layer defines semantic exclusions (cards, diagrams, exercises, source
   language, etc.); those are not silently restyled as ordinary reading text. */
function inspectTypography(night) {
  const issues=[], metrics={headings:0,prose:0,tables:0,captions:0,credits:0,links:0,other:0};
  const add=(detail)=>{if(issues.length<12)issues.push({rule:'editorial-typography',detail:String(detail).slice(0,240)});};
  const root=getComputedStyle(document.documentElement),rem=parseFloat(root.fontSize);
  if(root.getPropertyValue('--ebs-typography-version').trim()!=='1')add('Shared editorial typography version missing');
  const tokens={ink:night?'rgb(233, 223, 204)':'rgb(48, 45, 39)',muted:night?'rgb(189, 178, 159)':'rgb(117, 99, 78)',link:night?'rgb(224, 187, 126)':'rgb(133, 81, 44)'};
  const width=innerWidth, sizes=width<=760?[38,28,23,20,18,15,14,13]:width<=1180?[44,31,24,20,18.5,15.5,14,13]:[52,34,26,21,19,16,14,13];
  const typeNames=['h1','h2','h3','h4','body','table','caption','credit'];
  const expectedSize=Object.fromEntries(typeNames.map((name,i)=>[name,sizes[i]*rem/16]));
  const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden="true"]');
  const normalizeFont=s=>(s||'').replace(/["']/g,'').replace(/\s+/g,' ').replace(/\s*,\s*/g,',').trim().toLowerCase();
  const matches=new Map(),seen=new Set();let layerCount=0;
  const properties=['font-size','color','line-height','font-family','font-style','font-weight'];
  function walk(rules,inLayer=false){
    for(const rule of rules){
      if(rule.styleSheet){sheet(rule.styleSheet,inLayer);continue;}
      if(rule.constructor.name==='CSSMediaRule'&&!matchMedia(rule.conditionText).matches)continue;
      if(rule.constructor.name==='CSSSupportsRule'&&!CSS.supports(rule.conditionText))continue;
      const isLayer=rule.constructor.name==='CSSLayerBlockRule'&&rule.name==='ebs-typography';
      if(isLayer)layerCount++;
      if(rule.cssRules&&!rule.selectorText){walk(rule.cssRules,inLayer||isLayer);continue;}
      if(!inLayer||!rule.selectorText||!rule.style)continue;
      const styles=Object.fromEntries(properties.flatMap(p=>{const v=rule.style.getPropertyValue(p);return v?[[p,v.trim()]]:[]}));
      if(!Object.keys(styles).length)continue;
      let nodes;try{nodes=document.querySelectorAll(rule.selectorText)}catch{add('Unusable typography selector: '+rule.selectorText);continue;}
      for(const node of nodes){
        if(!visible(node))continue;
        if(!matches.has(node))matches.set(node,{});
        Object.assign(matches.get(node),styles);
      }
    }
  }
  function sheet(s,inLayer=false){if(!s||seen.has(s))return;seen.add(s);try{walk(s.cssRules,inLayer)}catch{}}
  for(const s of document.styleSheets)sheet(s);
  if(!layerCount)add('Approved typography layer not loaded');
  if(document.body.classList.contains('discovery-home')){
    if(matches.size)add('The shared editorial type layer must not override homepage typography');
    const group=document.querySelector('.home-directory-group h2'),link=document.querySelector('.home-directory-link h3'),desc=document.querySelector('.home-directory-link p');
    if(!group||Math.abs(parseFloat(getComputedStyle(group).fontSize)-.83*rem)>.25||getComputedStyle(group).textTransform!=='uppercase')add('Homepage category typography changed');
    if(!link||getComputedStyle(link).fontWeight!=='400')add('Homepage link-heading typography changed');
    if(!desc||Math.abs(parseFloat(getComputedStyle(desc).fontSize)-(innerWidth<=600?16:17))>.25)add('Homepage description typography changed');
    return {issues,metrics};
  }
  const label=e=>(e.tagName+(e.id?'#'+e.id:'')+' '+(e.textContent||'').trim().replace(/\s+/g,' ').slice(0,75));
  const colorToken=v=>v?.match(/var\(--ebs-type-(ink|muted|link)\)/)?.[1];
  for(const [e,p] of matches){
    const type=p['font-size']?.match(/var\(--ebs-type-(h[1-4]|body|table|caption|credit)\)/)?.[1];
    const c=getComputedStyle(e),size=parseFloat(c.fontSize);
    if(type){
      const metric=/^h/.test(type)?'headings':type==='body'?'prose':type==='table'?'tables':type==='caption'?'captions':'credits';
      metrics[metric]++;
      if(Math.abs(size-expectedSize[type])>.25)add(label(e)+' size '+size+' expected '+expectedSize[type]);
      const lead=p['line-height']==='var(--ebs-type-leading)'?1.65:Number(p['line-height']);
      if(Number.isFinite(lead)&&lead>0&&Math.abs(parseFloat(c.lineHeight)/size-lead)>.035)add(label(e)+' leading '+c.lineHeight+' expected '+lead);
    }else if(e.tagName==='A')metrics.links++;else metrics.other++;
    const tok=colorToken(p.color);
    if(tok&&c.color!==tokens[tok])add(label(e)+' ink '+c.color+' expected '+tokens[tok]);
    if(p['font-family']){
      const ref=p['font-family'].startsWith('var(--ebs-serif')?root.getPropertyValue('--ebs-serif'):p['font-family'].startsWith('var(--wl-face')?c.getPropertyValue('--wl-face')||'Lotus,Georgia,serif':null;
      if(ref&&normalizeFont(ref)!==normalizeFont(c.fontFamily))add(label(e)+' typeface '+c.fontFamily+' expected '+ref);
    }
    if(p['font-style']==='normal'&&c.fontStyle!=='normal')add(label(e)+' heading is not upright');
    if(p['font-weight']&&/^\d+$/.test(p['font-weight'])&&c.fontWeight!==p['font-weight'])add(label(e)+' weight '+c.fontWeight+' expected '+p['font-weight']);
  }
  // An unrecognized visible page title cannot quietly evade coverage through a
  // new legacy wrapper. Navigation and interactive component titles are exempt.
  for(const e of document.querySelectorAll('h1')){
    if(!visible(e)||e.closest('header,nav,aside,footer,form,figure,table,dialog,[role=dialog],[data-ebs-preserve-typography],.flashcard,.study-card,.ts-card,.home-card,.tile,#owner-workspace')||e.closest('#workspace')&&e.id!=='page-title')continue;
    if(!matches.has(e))add(label(e)+' page title is outside the approved typography scope');
  }
  return {issues,metrics};
}

function inspect(expectedWidth,night,findEditorialDividerConflicts,expectedMenu,checkTypography) {
  const issues=[], metrics={links:0,underlined:0,notes:0,diagrams:0,progress:0,figures:0};
  const add=(rule,detail)=>{if(issues.filter(x=>x.rule===rule).length<8)issues.push({rule,detail:String(detail).slice(0,240)})};
  const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden="true"]');
  const label=e=>(e?.id?'#'+e.id:(e?.className?.baseVal||e?.className||e?.tagName||'')).toString().slice(0,100);
  const ink=e=>getComputedStyle(e);
  const header=document.querySelector('.ps-head');
  const root=document.documentElement;
  const main=document.querySelector('main,.home-shell,article.hub,#paper,.world-shell,.text-shell');
  if(!document.body.classList.contains('ps-shell')||!header||!document.querySelector('#ps-nav'))add('shared-shell','Shared masthead/navigation missing');
  const menu=document.querySelector('#ps-nav');
  if(menu){
    const groups=[...menu.querySelectorAll(':scope > .ps-menu-section')].map(g=>[g.getAttribute('aria-label')||'',...[...g.querySelectorAll(':scope > a[data-page]')].map(a=>a.dataset.page).filter(p=>p!=='/owner-workspace.html')]);
    if(JSON.stringify(groups)!==JSON.stringify(expectedMenu))add('shared-menu-order','Navigation groups or link order differ from the shared siteSections');
    if(expectedWidth<600&&!header?.querySelector('[aria-controls="ps-nav"]'))add('mobile-menu-control','Mobile navigation trigger missing');
  }
  if(![...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href.includes('/assets/white-lotus.css')&&l.sheet))add('shared-stylesheet','White Lotus stylesheet missing or not loaded');
  if(header&&!header.querySelector('[data-ebs-night-toggle]'))add('night-control','Night mode control missing');
  if(root.hasAttribute('data-ebs-night')!==night)add('night-state','Requested theme not applied');
  if(Math.abs(innerWidth-expectedWidth)>2||root.scrollWidth>expectedWidth+2){
    add('viewport-overflow','viewport '+innerWidth+', document '+root.scrollWidth+', expected '+expectedWidth);
    const offenders=[...document.querySelectorAll('body *')].filter(e=>visible(e)&&e.getBoundingClientRect().right>expectedWidth+2&&!e.closest('.ps-head,#ps-nav,.ebs-editorial-table-wrap table,.ts-table-wrap table,.table-scroll table,[style*="overflow-x:auto"] table')).sort((a,b)=>b.getBoundingClientRect().right-a.getBoundingClientRect().right);
    for(const e of offenders.slice(0,6))add('viewport-overflow',label(e)+' right='+Math.round(e.getBoundingClientRect().right)+' width='+Math.round(e.getBoundingClientRect().width)+'; '+(e.textContent||'').trim().slice(0,80));
  }
  if(main&&visible(main)){const r=main.getBoundingClientRect();if(r.left<-2||r.right>expectedWidth+2)add('reading-width',label(main)+' outside viewport');}
  if(main?.tagName==='MAIN')for(const section of document.querySelectorAll('body > section'))if(visible(section)&&section.querySelector('h2,h3')&&section.querySelector('p')&&(section.textContent||'').trim().length>200)add('orphan-editorial-section',label(section)+' is outside the shared reading column');
  const cue=s=>s.content==='""'&&s.display!=='none'&&parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderRightWidth)>0;
  for(const a of document.querySelectorAll('a[href]')){
    if(!visible(a))continue;
    metrics.links++;
    const style=ink(a), txt=(a.innerText||a.textContent||'').trim();
    if(style.textDecorationLine.includes('underline')){
      metrics.underlined++;
      if(style.textDecorationStyle!=='dotted')add('link-ink',txt+' ('+style.textDecorationStyle+')');
    }
    const after=getComputedStyle(a,'::after');
    let cues=cue(after)?1:0;
    for(const child of a.querySelectorAll('span,h2,h3,strong')){
      if(!visible(child)&&!child.classList.contains('ebs-link-chevron'))continue;
      if(cue(getComputedStyle(child,'::after'))||child.classList.contains('ebs-link-chevron'))cues++;
    }
    const tail=/[→›➜⟶»❯]\s*$/.test(txt);
    if(cues>1||(cues&&tail))add('duplicate-chevron',txt);
    if(tail&&!cues&&!a.closest('pre,code'))add('legacy-chevron',txt);
  }
  const path=location.pathname.replace(/index\.html$/,'');
  const disclosureExcluded=['/','/account.html','/search.html','/project-guide.html','/about.html','/owner-workspace.html'].includes(path)||/^\/pali\/(?:study|vocabulary|inflections)\//.test(path);
  const heading=[...document.querySelectorAll('main h1,.home-shell h1,.world-shell h1,.text-shell h1,article h1')].find(e=>visible(e)&&!e.closest('aside,nav,form,dialog'));
  const subSelector='p:not([class],[id]),.ebs-page-subtitle,.subtitle,#subtitle,.article-subtitle,.guide-subtitle,.faq-subtitle,.ts-lead,.concept-description,.history-subtitle,.path-hub-lead,.voices-lead,.lead,.intro,.description,.legacy-description';
  if(heading&&!disclosureExcluded){
    const notes=[...document.querySelectorAll('[data-ebs-research-note]')].filter(visible);
    metrics.notes=notes.length;
    if(notes.length!==1)add('ai-disclosure-count','Expected one visible title disclosure; got '+notes.length);
    else {
      const n=notes[0],prev=n.previousElementSibling;
      const isSubtitle=prev?.matches(subSelector)&&prev.previousElementSibling===heading;
      if(prev!==heading&&!isSubtitle)add('ai-disclosure-position','Not immediately after heading/subtitle: '+label(prev));
      if(isSubtitle&&getComputedStyle(prev,'::after').content!=='none'&&getComputedStyle(prev,'::after').display!=='none')add('ai-disclosure-divider','Separator between subtitle and disclosure');
      if(!n.querySelector('a[href$="project-guide.html#ai"]'))add('ai-disclosure-link','Project Guide AI disclosure link missing');
    }
  }
  if(heading){
    const subtitle=heading.nextElementSibling;
    if(subtitle?.matches('.ebs-page-subtitle,.subtitle,#subtitle,.article-subtitle,.guide-subtitle,.faq-subtitle,.ts-lead,.concept-description,.history-subtitle,.path-hub-lead,.voices-lead,.lead,.legacy-description')&&visible(subtitle)){
      const style=ink(subtitle);
      if(style.fontStyle!=='italic'||!/Lotus|Cormorant/i.test(style.fontFamily))add('subtitle-typography',label(subtitle)+': '+style.fontStyle+', '+style.fontFamily);
    }
  }
  // Plain reading paragraphs, not captions, navigation, controls or labels.
  // Audit the shared body-text floor on complete Textual/Thematic studies.
  for(const p of document.querySelectorAll('body.wl-site .ts-section.study-part > p:not([class],[id])')){
    if(visible(p)&&p.textContent.trim().length>=80&&parseFloat(ink(p).fontSize)<17.9)
      add('reading-text-size',label(p)+' is '+ink(p).fontSize+'; ordinary prose must be at least 18px');
  }
  for(const e of document.querySelectorAll('progress')){
    if(!visible(e))continue;metrics.progress++;
    const s=ink(e);if(s.appearance!=='none'||parseFloat(s.borderTopWidth)>0||parseFloat(s.borderBottomWidth)>0)add('progress-frame',label(e)+' native or double-edged progress frame');
  }
  for(const e of document.querySelectorAll('.ts-summary+.ts-section')){
    if(visible(e)&&parseFloat(ink(e).borderTopWidth)>0&&parseFloat(ink(e.previousElementSibling).borderBottomWidth)>0)
      add('duplicate-divider','The opening synthesis and following section each have a separating line');
  }
  for(const conflict of findEditorialDividerConflicts())add('duplicate-editorial-divider',label(conflict.previous)+' / '+label(conflict.next)+' ('+conflict.kind+')');
  for(const e of document.querySelectorAll('.dhp-study-entry+.dhp-study-entry')){
    if(!visible(e))continue;const a=ink(e),b=ink(e.previousElementSibling);
    if(parseFloat(a.borderTopWidth)>0&&parseFloat(b.borderBottomWidth)>0)add('duplicate-divider','Adjacent study links both have a separating border');
  }
  for(const e of document.querySelectorAll('figure.ebs-flow-figure,figure.ep-pathway')){
    if(!visible(e))continue;metrics.diagrams++;
    const s=ink(e);const parent=ink(e.parentElement);
    if((s.backgroundColor!=='rgba(0, 0, 0, 0)'&&s.backgroundColor!==parent.backgroundColor)||s.backgroundImage!=='none'||s.boxShadow!=='none')add('diagram-surface',label(e)+' has an enclosing background or shadow');
  }
  for(const e of document.querySelectorAll('figure.ebs-illustrated-passage,.ebs-prose-illustrated,.ana-prose-illustrated')){
    if(!visible(e))continue;metrics.figures++;
    for(const im of e.querySelectorAll('img')){
      if(!visible(im))continue;const r=im.getBoundingClientRect(),s=ink(im);
      if(r.left<-2||r.right>expectedWidth+2)add('illustration-overflow',label(im));
      if(expectedWidth<600&&s.cssFloat!=='none')add('mobile-illustration-float',label(im));
    }
  }
  const typography=checkTypography(night);
  issues.push(...typography.issues);metrics.typography=typography.metrics;
  return {issues,metrics};
}

async function audit() {
  const shard=Number(args[1]||0);
  const base=args[2]||'http://127.0.0.1:8765';
  const chromePath=args[3]||'google-chrome';
  const cfg=JSON.parse(await readFile('style-plan/plan.json','utf8'));
  const routes=cfg.selected.filter((_,i)=>i%cfg.shardCount===shard);
  const profile=await mkdtemp(join(tmpdir(),'ebs-all-style-'));
  const results=[];
  await mkdir('style-results',{recursive:true});
  const output='style-results/shard-'+shard+'.json';
  const browser=spawn(chromePath,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
  let socket,seq=0;const pending=new Map();
  async function until(fn,label,ms=12000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v}catch{}await sleep(100)}throw Error(label+' timed out');}
  try{
    const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome',45000);
    const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
    await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
    socket.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
    const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},20000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
    const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
    await call('Page.enable');
    const retried=new Set();
    for(let i=0;i<routes.length;i++){
      const route=routes[i];
      const cases=[];
      try{
        const expected=new URL(route,base).href;
        await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
        const nav=await call('Page.navigate',{url:expected});
        if(nav.errorText)throw Error(nav.errorText);
        await until(()=>evaluate('document.readyState==="interactive"||document.readyState==="complete"'),route+' DOM');
        await until(()=>evaluate('!!document.body&&document.readyState==="complete"'),route+' load',10000).catch(()=>{});
        // A genuine redirect is recorded, not silently counted as a page.
        const actual=await evaluate('location.href');
        if(new URL(actual).origin!==new URL(base).origin||new URL(actual).pathname!==new URL(expected).pathname){
          const sourcePath=route.slice(1)+(route.endsWith('/')?'index.html':'');
          const source=await readFile(sourcePath,'utf8').catch(()=> '');
          if(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh|(?:window\.)?location\.(?:replace|assign)\s*\(/i.test(source)){
            results.push({route,redirect:actual,cases:[],issues:[]});continue;
          }
          throw Error('Unexpected navigation to '+actual);
        }
        await until(()=>evaluate('document.body.classList.contains("ps-shell")&&!!document.querySelector("link[href*=white-lotus]")?.sheet&&document.documentElement.dataset.ebsLayoutReady==="1"'),route+' shared layout',10000).catch(()=>{});
        await evaluate('Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))])');
        // This is a static computed-style audit, not a transition animation test.
        // A lazy link can start its colour transition on its first style read, long
        // after the theme toggle. Disable only transition timing for the audit;
        // the production selectors, colour tokens, sizes and layout remain intact.
        await evaluate(`(()=>{const s=document.createElement('style');s.dataset.ebsAuditSettledLinks='1';s.textContent='a[href]{transition-property:none!important;transition-duration:0s!important;transition-delay:0s!important}';document.head.append(s);})()`);
        for(const width of widths){
          await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<=1024});
          await call('Emulation.setTouchEmulationEnabled',{enabled:width<=1024,maxTouchPoints:1});
          for(const night of [false,true]){
            await evaluate('(()=>{if(document.documentElement.hasAttribute("data-ebs-night")!=='+night+')document.querySelector("[data-ebs-night-toggle]")?.click()})()');
            await until(()=>evaluate('document.documentElement.hasAttribute("data-ebs-night")==='+night),route+' theme '+night,3000);
            await evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
            const state=await evaluate('('+inspect.toString()+')('+width+','+night+',('+editorialDividerConflicts.toString()+'),'+JSON.stringify(siteSections.map(([title,...links])=>[title,...links.map(([href])=>href)]))+',('+inspectTypography.toString()+'))');
            cases.push({width,theme:night?'night':'day',...state});
          }
        }
        const issues=cases.reduce((n,c)=>n+c.issues.length,0);
        console.log('EBS_STYLE_PAGE '+JSON.stringify({route,cases:cases.length,issues}));
        results.push({route,cases});
      }catch(error){if(!retried.has(route)){retried.add(route);console.log('EBS_STYLE_RETRY '+JSON.stringify({route,error:String(error.message||error)}));i--;continue;}results.push({route,cases,error:String(error.message||error)});console.log('EBS_STYLE_ERROR '+JSON.stringify({route,error:String(error.message||error)}));}
      finally{await writeFile(output,JSON.stringify({shard,commit:cfg.commit,results},null,2));}
    }
    await writeFile(output,JSON.stringify({shard,commit:cfg.commit,results},null,2));
  }finally{socket?.close();browser.kill();await sleep(300);await rm(profile,{recursive:true,force:true}).catch(()=>{});}
}

async function report(){
  const cfg=JSON.parse(await readFile('style-plan/plan.json','utf8'));
  const files=(await readdir('style-results').catch(()=>[])).filter(f=>/^shard-\d+\.json$/.test(f));
  const map=new Map();let malformed=0;
  for(const file of files){const data=JSON.parse(await readFile(join('style-results',file),'utf8'));if(data.commit!==cfg.commit){malformed++;continue;}for(const page of data.results){if(map.has(page.route))malformed++;map.set(page.route,page);}}
  const missing=cfg.selected.filter(p=>!map.has(p)),failed=[],redirects=[],counts={};
  let cases=0,passed=0;
  const typographyTotals={headings:0,prose:0,tables:0,captions:0,credits:0,links:0,other:0},typographyFailures=[];
  for(const [route,p] of map){
    if(p.redirect){redirects.push({route,to:p.redirect});continue;}
    cases+=p.cases.length;
    for(const c of p.cases){for(const [k,v] of Object.entries(c.metrics?.typography||{}))typographyTotals[k]=(typographyTotals[k]||0)+v;}
    const typeIssues=p.cases.flatMap(c=>c.issues.filter(i=>i.rule==='editorial-typography').map(i=>({...i,width:c.width,theme:c.theme})));
    if(typeIssues.length)typographyFailures.push({route,issues:typeIssues});
    const issues=p.cases.flatMap(c=>c.issues.map(i=>({...i,width:c.width,theme:c.theme})));
    const combinations=new Set(p.cases.map(c=>c.width+':'+c.theme));
    if(p.error||p.cases.length!==widths.length*2||widths.some(w=>['day','night'].some(t=>!combinations.has(w+':'+t)))||issues.length){
      failed.push({route,error:p.error,issues});
      for(const i of issues)counts[i.rule]=(counts[i.rule]||0)+1;
    }else passed++;
  }
  const result={commit:cfg.commit,mode:cfg.mode,publicPages:cfg.all.length,selected:cfg.selected.length,passed,redirects,excluded:cfg.excluded,failed,missing,malformed,cases,byRule:counts,typography:{measurements:typographyTotals,failed:typographyFailures}};
  await writeFile('style-results/report.json',JSON.stringify(result,null,2));
  const lines=['# EBS public style quality','',
    'Commit: '+cfg.commit,'Mode: '+cfg.mode,'',
    '| Public HTML inventory | Selected | Passed | Redirects | Failed | Missing | Viewport/theme cases |','|---:|---:|---:|---:|---:|---:|---:|',
    '| '+[cfg.all.length,cfg.selected.length,passed,redirects.length,failed.length,missing.length,cases].join(' | ')+' |','',
    'Widths: 1440, 1024, 768, 390 and 320 CSS px, day and night. Full per-route evidence and explicitly excluded implementation files are in the JSON artifacts.','',
    '## Findings by rule',...Object.entries(counts).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'- '+k+': '+v),'',
    '## Failed routes (first 80 shown)',...failed.slice(0,80).map(p=>'- '+p.route+': '+(p.error||[...new Set(p.issues.map(i=>i.rule))].join(', ')||'incomplete cases'))];
  if(missing.length)lines.push('Missing: '+missing.slice(0,30).join(', '));
  if(malformed)lines.push('Invalid or duplicate shard entries: '+malformed);
  const summary=lines.join('\n')+'\n';
  await writeFile('style-results/report.md',summary);
  if(process.env.GITHUB_STEP_SUMMARY)await writeFile(process.env.GITHUB_STEP_SUMMARY,summary,{flag:'a'});
  console.log('EBS_STYLE_SUMMARY '+JSON.stringify({inventory:cfg.all.length,selected:cfg.selected.length,passed,failed:failed.length,redirects:redirects.length,missing:missing.length,cases,malformed,byRule:counts}));
  console.log('EBS_TYPE_AUDIT_SUMMARY '+JSON.stringify({selected:cfg.selected.length,cases,redirects:redirects.length,measurements:typographyTotals,failed:typographyFailures.length,missing:missing.length,examples:typographyFailures.slice(0,20).map(p=>({route:p.route,issue:p.issues[0]}))}));
  if(failed.length||missing.length||malformed)process.exitCode=1;
}
if(args[0]==='plan')await plan();
else if(args[0]==='audit')await audit();
else if(args[0]==='report')await report();
else throw Error('Usage: audit_all_public_styles.mjs plan|audit|report');
