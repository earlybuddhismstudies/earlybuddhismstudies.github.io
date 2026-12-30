/* Responsive regression for the shared forward-navigation marker. */
import assert from 'node:assert/strict';
import {siteSections} from '../assets/white-lotus.js';
import {illustrationAuditExpression} from './illustration-layout-audit.mjs';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome']=process.argv.slice(2);
const pages=['/','/dhamma-knowledge-map.html','/thematic-studies.html','/concepts.html','/study/sanna/','/study/uposatha/','/study/anapanasati/article.html','/study/jhana/','/texts/sutta-studies.html','/texts/dhamma-path.html','/texts/dhamma-path-guide.html','/texts/dn.html','/texts/an5.57.html','/pali/','/pali/pericopes/','/pali/study/','/voices-of-awakening.html','/buddhas-world.html','/comparative-buddhist-studies.html','/comparative/early-buddhism-and-theravada.html','/ethical-purification-in-early-buddhism.html','/dhammapada.html','/dhammapada-study.html','/dhammapada-vocabulary.html','/going-forth/','/project-guide.html','/rejected-views.html','/history/'];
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
 const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Page.enable');
 const checkAccount=async(path,width)=>{
   const account=await evaluate(`(()=>{
     const b=document.querySelector('header [data-ebs-account-toggle]');
     const r=b?.getBoundingClientRect();
     return {exists:!!b,visible:!!(r?.width&&r?.height)&&getComputedStyle(b).visibility!=='hidden',
       withinViewport:!!r&&r.left>=-1&&r.right<=innerWidth+1,controls:b?.getAttribute('aria-controls')};
   })()`);
   assert.ok(account.exists&&account.visible&&account.withinViewport&&account.controls==='ps-account',path+' account button accessible at '+width+' '+JSON.stringify(account));
   await evaluate("document.querySelector('header [data-ebs-account-toggle]').click()");
   await until(()=>evaluate(`(()=>{const panel=document.getElementById('ps-account'),link=panel?.querySelector('a[href^="/account.html"]');return document.body.dataset.panel==='account'&&!!panel?.getClientRects().length&&!!link?.getClientRects().length})()`),path+' account panel and account link '+width);
   await evaluate("document.querySelector('header [data-ebs-account-toggle]').click()");
   assert.notEqual(await evaluate('document.body.dataset.panel'),'account',path+' account panel closes');
 };
 for(const path of pages){
   await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate('document.readyState==="complete" && document.body.classList.contains("ps-shell") && !!document.querySelector("link[href*=white-lotus]")'),path+' shared shell');
   await until(()=>evaluate('document.querySelector("#ebs-feedback")?.dataset.accountInbox==="true"'),path+' account-only Participate panel');
   assert.equal(await evaluate('document.querySelector("#ebs-feedback .ef-submit")?.textContent.trim()'),'Send contribution',path+' must not hand off to GitHub');
   await until(()=>evaluate('!!document.querySelector("link[href*=header-tools]")?.sheet && !!document.querySelector(".ebs-language-switch")'),path+' header tools and language control');
   // Include the tablet breakpoint and phone sizes where the language selector
   // shares the masthead; verify Focus mode keeps the account accessible.
   if(path==='/'){
     for(const width of [834,768,640,481,430,375,320]){
       await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
       await sleep(120);
       await checkAccount(path,width);
       await evaluate("document.querySelector('[data-focus-mode]').click()");
       await checkAccount(path+' Focus',width);
       await evaluate("document.querySelector('[data-focus-mode]').click()");
     }
   }
   for(const width of (path==='/'||path==='/ethical-purification-in-early-buddhism.html'||path==='/texts/sutta-studies.html'||path==='/concepts.html'||path==='/pali/'||path==='/texts/dhamma-path-guide.html'?[1440,390,320]:[1440,390])){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await call('Emulation.setTouchEmulationEnabled',{enabled:width<600,maxTouchPoints:1});
     await sleep(250);
     await checkAccount(path,width);
     const state=await evaluate(`(()=>{
       const old=[],duplicates=[],invalid=[],solid=[];let total=0;
       const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';
       const shape=s=>s.content==='""'&&parseFloat(s.borderTopWidth)>0&&parseFloat(s.borderRightWidth)>0&&s.display!=='none';
       for(const a of document.querySelectorAll('a[href]')){
         if(!visible(a))continue;
         const text=a.innerText.trim(),s=getComputedStyle(a,'::after');
         const ink=getComputedStyle(a);if(ink.textDecorationLine.includes('underline')&&ink.textDecorationStyle!=='dotted')solid.push(text.slice(0,100));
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
       return {old,duplicates,invalid,solid,total,viewport:innerWidth,themes:[...document.querySelectorAll('a.theme-entry')].map(a=>shape(getComputedStyle(a,'::after')))};
     })()`);
     assert.deepEqual(state.old,[],path+' legacy right arrows at '+width);
     assert.deepEqual(state.solid,[],path+' non-dotted underlined links at '+width);
     if(['/texts/sutta-studies.html','/thematic-studies.html','/ethical-purification-in-early-buddhism.html','/dhammapada.html'].includes(path)){
       const note=await evaluate(`(()=>{const n=document.querySelector('[data-ebs-research-note]');return {count:document.querySelectorAll('[data-ebs-research-note]').length,previous:n?.previousElementSibling?.tagName,style:n&&getComputedStyle(n.querySelector('a')).textDecorationStyle}})()`);
       assert.ok(note.count===1&&note.previous==='P'&&note.style==='dotted',path+' disclosure directly after subtitle '+JSON.stringify(note));
     }
     if(path==='/dhammapada.html'){
       const dhp=await evaluate(`(()=>{const entry=document.querySelector('.dhp-study-entry'),register=document.querySelector('.dhp-chapter-register'),notes=document.querySelector('.dhp-project-notes');return {chapters:register?.querySelectorAll('a.dhp-chapter-title').length,sourceLinks:register?.querySelectorAll('.dhp-chapter-sources a').length,grid:getComputedStyle(entry).display,registerBeforeNotes:!!(register?.compareDocumentPosition(notes)&Node.DOCUMENT_POSITION_FOLLOWING),fits:register.scrollWidth<=register.clientWidth+2}})()`);
       assert.equal(dhp.chapters,26,'Dhammapada chapter destinations');
       assert.equal(dhp.sourceLinks,52,'Dhammapada source links');
       assert.equal(dhp.grid,'grid','Dhammapada study action and chevron share a row');
       const ink=await evaluate(`(()=>{const subtitle=document.querySelector('.dhp-overview>.ebs-page-subtitle'),note=document.querySelector('.dhp-overview>.ebs-research-note'),entries=[...document.querySelectorAll('.dhp-study-entry')],links=[...document.querySelectorAll('.dhp-chapter-sources a')];return {noteAdjacent:subtitle.nextElementSibling===note,subtitleRule:getComputedStyle(subtitle,'::after').content,firstBottom:getComputedStyle(entries[0]).borderBottomWidth,secondTop:getComputedStyle(entries[1]).borderTopWidth,dotted:links.every(a=>getComputedStyle(a).textDecorationStyle==='dotted'),gap:note.getBoundingClientRect().top-subtitle.getBoundingClientRect().bottom}})()`);
       assert.ok(ink.noteAdjacent&&ink.subtitleRule==='none'&&ink.firstBottom==='0px'&&ink.secondTop==='1px'&&ink.dotted&&ink.gap<16,'Dhammapada disclosure and link ink '+JSON.stringify(ink));
       assert.ok(dhp.registerBeforeNotes&&dhp.fits,'Dhammapada register before project notes, no horizontal overflow');
     }
     if(path==='/dhammapada.html'||path==='/dhammapada-study.html'||path==='/dhammapada-vocabulary.html'){
       const rail=await evaluate(`(()=>{
         const rail=document.querySelector('aside.dhp-context-rail'),main=document.querySelector('.dhp-overview,body>main'),r=rail?.getBoundingClientRect(),m=main?.getBoundingClientRect(),style=rail&&getComputedStyle(rail);
         return {visible:!!(r?.width&&r?.height),position:style?.position,paper:style?.backgroundColor,border:style?.borderTopWidth,radius:style?.borderTopLeftRadius,
           artwork:!!rail?.querySelector('img[src*="manuscript.webp"]'),afterArticle:!!(main?.compareDocumentPosition(rail)&Node.DOCUMENT_POSITION_FOLLOWING),
           separated:!!(r&&m&&m.right<=r.left+1),fit:!!(r&&r.left>=-1&&r.right<=innerWidth+1&&rail.scrollWidth<=rail.clientWidth+2),
           links:[...rail?.querySelectorAll('a[href]')||[]].map(a=>a.getAttribute('href'))};
       })()`);
       assert.ok(rail.visible&&rail.artwork&&rail.fit&&rail.afterArticle,path+' shared contextual rail '+JSON.stringify(rail));
       assert.ok(rail.links.includes('/pali/study/#course')&&rail.links.includes('https://dpdict.net/'),path+' real study resources');
       if(width>=981)assert.ok(rail.position==='fixed'&&rail.separated&&parseFloat(rail.border)>0&&parseFloat(rail.radius)>0,path+' right column reserves reading width '+JSON.stringify(rail));
       else assert.equal(rail.position,'static',path+' mobile rail follows content');
       if(path==='/dhammapada.html')assert.ok(rail.links.includes('#chapter-register')&&rail.links.includes('#study-project'),path+' local contents');
       if(path==='/dhammapada-study.html')assert.ok(await evaluate(`(()=>{const audio=document.querySelector('.personal-audio-panel'),title=document.querySelector('#home>h1');return !audio||!!(title.compareDocumentPosition(audio)&Node.DOCUMENT_POSITION_FOLLOWING)})()`),'Dhammapada title before audio utilities');
       if(path==='/dhammapada-vocabulary.html'){
         const modes=await evaluate(`(()=>{
           const card=document.querySelector('#card'),main=document.querySelector('main'),management=document.querySelector('#dhp-study-management'),rail=document.querySelector('.dhp-context-rail');
           return {cardFirst:card.getBoundingClientRect().bottom<=innerHeight+1,visible:card.getBoundingClientRect().width>0,
             management:management.parentElement===rail?'rail':management.parentElement===main?'main':'elsewhere',
             actions:[...document.querySelectorAll('#actions button')].every(b=>{const r=b.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1&&r.height>=44}),
             progress:!!document.querySelector('#dhp-flashcards #savestatus'),forms:!!management.querySelector('#accountform')&&!!management.querySelector('#backupfile'),
             details:['grammarPractice','reverse','cloze','dashboard'].every(id=>document.getElementById(id)?.tagName==='DETAILS')};
         })()`);
         assert.ok(modes.cardFirst&&modes.visible&&modes.actions&&modes.progress&&modes.forms&&modes.details,'Dhammapada flashcards before administration '+JSON.stringify(modes));
         assert.equal(modes.management,width>=981?'rail':'main','Dhammapada account and backup responsive placement');
       }
       await evaluate(`document.querySelector('[data-focus-mode]').click()`);
       assert.equal(await evaluate(`getComputedStyle(document.querySelector('.dhp-context-rail')).display`),'none',path+' Focus hides support rail');
       if(path==='/dhammapada-vocabulary.html'){
         await until(()=>evaluate(`document.querySelector('#dhp-study-management').parentElement===document.querySelector('main')`),'Dhammapada Focus keeps account and backup available');
       }
       await evaluate(`document.querySelector('[data-focus-mode]').click()`);
     }
     assert.deepEqual(state.duplicates,[],path+' double arrows at '+width);
     assert.deepEqual(state.invalid,[],path+' malformed chevrons at '+width);
     if(path==='/thematic-studies.html'){assert.ok(state.themes.length>=9);assert.ok(state.themes.every(Boolean));}
     console.log(path+' '+width+'px PASS, '+state.total+' navigation cues');
     const expected=siteSections.map(([title,...entries])=>[title,entries.map(([,label])=>label)]);
     if(width<600){
       await evaluate(`document.querySelector('header button[aria-label="Study menu"]').click()`);
       await until(()=>evaluate('document.body.dataset.panel==="menu" && getComputedStyle(document.getElementById("ps-nav")).display!=="none"'),path+' mobile menu opens');
     }
     const nav=await evaluate(`(()=>{
       const n=document.querySelector('#ps-nav'),r=n.getBoundingClientRect();
       const groups=[...n.querySelectorAll(':scope > .ps-menu-section')].map(g=>[g.getAttribute('aria-label')||'',[...g.querySelectorAll(':scope > a[data-page]')].map(a=>a.textContent.trim())]);
       const links=[...n.querySelectorAll(':scope > .ps-menu-section > a[data-page],:scope > .ps-menu-section > .ps-label')].map(a=>{const b=a.getBoundingClientRect();return {text:a.textContent.trim(),x:b.x,right:b.right,h:b.height,link:a.matches('a')}});
       return {groups,links,visible:r.width>0&&r.height>0,left:r.left,right:r.right,viewport:innerWidth,client:n.clientWidth,scroll:n.scrollWidth,current:n.querySelector('a[aria-current]')?.getAttribute('href'),extra:n.querySelector('.ps-pali-tools')?.open};
     })()`);
     assert.deepEqual(nav.groups,expected,path+' consistent global menu');
     assert.ok(nav.visible&&nav.left>=-1&&nav.right<=nav.viewport+1&&nav.scroll<=nav.client+2,path+' menu fits viewport');
     assert.ok(nav.links.every(l=>l.h>0&&l.x>=nav.left-1&&l.right<=nav.right+1),path+' menu headings & links fit');
     if(width<600)assert.ok(nav.links.filter(l=>l.link).every(l=>l.h>=43),path+' mobile link touch targets');
     if(path==='/texts/dhamma-path.html'||path==='/texts/dhamma-path-guide.html'||path.startsWith('/going-forth/'))assert.equal(nav.current,'/texts/dhamma-path.html',path+' path active parent');
     if(path.startsWith('/comparative/'))assert.equal(nav.current,'/comparative-buddhist-studies.html',path+' active parent');
     if(path==='/pali/'){
       assert.equal(nav.extra,false,'Pāli tool list stays collapsed at overview');
       await evaluate(`document.querySelector('#ps-nav .ps-pali-tools > summary').click()`);
       const sub=await evaluate(`(()=>{
         const n=document.querySelector('#ps-nav'),details=n.querySelector('.ps-pali-tools');
         const groups=[...details.querySelectorAll(':scope > [role="group"]')];
         return {open:details.open,fits:n.scrollWidth<=n.clientWidth+2,groups:groups.map((g,i)=>{
           const h=g.querySelector('.ps-subheading'),links=[...g.querySelectorAll(':scope > a[data-page]')],s=getComputedStyle(h);
           return {title:h.textContent.trim(),weight:parseInt(s.fontWeight),indent:Math.min(...links.map(a=>parseFloat(getComputedStyle(a).paddingInlineStart)))-parseFloat(s.marginInlineStart),
             gap:i?h.getBoundingClientRect().top-groups[i-1].getBoundingClientRect().bottom:0,
             touch:links.every(a=>a.getBoundingClientRect().height>=43)};
         })};
       })()`);
       assert.ok(sub.open&&sub.fits&&sub.groups.length===4,'expanded Pāli groups fit '+JSON.stringify(sub));
       assert.ok(sub.groups.every((g,i)=>g.weight>=600&&g.indent>=12&&(!i||g.gap>=16)),'Pāli headings are distinct and links subordinate '+JSON.stringify(sub));
       if(width<600)assert.ok(sub.groups.every(g=>g.touch),'Pāli submenu mobile link touch targets');
       await evaluate(`document.querySelector('#ps-nav .ps-pali-tools > summary').click()`);
     }
     if(width<600){
       await evaluate(`document.querySelector('#ps-nav button[aria-label="Close menu"]').click()`);
       await until(()=>evaluate('document.body.dataset.panel!=="menu"'),path+' mobile menu closes');
     }
     console.log(path+' '+width+'px PASS: all six navigation groups fit; no clipped labels');
     const subtitleSelectors={
       '/concepts.html':'.directory-intro>h1+p','/texts/sutta-studies.html':'.ts-hero>.ts-lead',
       '/texts/dn.html':'.text-hero>h1+p','/thematic-studies.html':'.themes-heading>h1+p',
       '/history/':'.history-subtitle','/going-forth/':'.history-subtitle',
       '/study/anapanasati/article.html':'.ana-magazine-masthead .subtitle',
       '/texts/dhamma-path-guide.html':'#gradual-reader .ebs-page-subtitle','/dhammapada.html':'.dhp-overview .ebs-page-subtitle','/dhammapada-study.html':'#home>h1+p','/dhammapada-vocabulary.html':'main>.ebs-page-subtitle','/study/uposatha/':'.subtitle','/study/jhana/':'.subtitle',
       '/pali/':'.concept-masthead .concept-description','/texts/dhamma-path.html':'.path-hub-lead',
       '/voices-of-awakening.html':'.voices-lead','/buddhas-world.html':'.world-hero>h1+p',
       '/comparative-buddhist-studies.html':'.intro>h1+.lead','/project-guide.html':'.lead',
       '/rejected-views.html':'.faq-hero>h1+p','/ethical-purification-in-early-buddhism.html':'.ts-hero>h1+p'
     };
     if(subtitleSelectors[path]){
       const selector=subtitleSelectors[path];
       const subtitle=()=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const s=getComputedStyle(e),r=e.getBoundingClientRect();return {style:s.fontStyle,family:s.fontFamily,size:parseFloat(s.fontSize),weight:s.fontWeight,fit:r.right<=innerWidth+1&&r.left>=-1,color:s.color}})()`);
       const day=await subtitle();
       assert.ok(day&&day.style==='italic'&&day.family.includes('Lotus')&&day.size>=21&&day.size<=24&&day.weight==='400'&&day.fit,path+' shared subtitle '+JSON.stringify(day));
       await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
       await until(()=>evaluate("document.documentElement.hasAttribute('data-ebs-night')"),path+' subtitle night');
       const night=await subtitle();
       assert.ok(night&&night.style==='italic'&&night.family.includes('Lotus')&&night.fit&&night.color!==day.color,path+' night subtitle '+JSON.stringify(night));
       await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
       console.log(path+' '+width+'px PASS shared italic page subtitle in both themes');
     }
     if(path==='/texts/dhamma-path-guide.html'){
       // Audit both the expanded reading edition and the preserved previous guide.
       // Open the latter deliberately; closed disclosures must not count as visible prose.
       const check=async(selector,groupSelector,expected,requireCaptions)=>{
         const audit=await evaluate(illustrationAuditExpression({selector}));
         assert.deepEqual(audit.errors,[],path+' illustration layout '+selector+' '+width);
         const result=await evaluate(`(()=>{const a=document.querySelector(${JSON.stringify(selector)});const groups=[...a.querySelectorAll(${JSON.stringify(groupSelector)})], figures=groups.filter(g=>g.getClientRects().length).map(g=>{const f=g.querySelector('figure'),i=f?.querySelector('img'),c=f?.querySelector('figcaption');return {width:g.getBoundingClientRect().width,flow:getComputedStyle(f).float,loaded:!!i?.naturalWidth,caption:!!c?.textContent.trim()&&c.getBoundingClientRect().top>=i.getBoundingClientRect().bottom-2&&c.getBoundingClientRect().top-i.getBoundingClientRect().bottom<=14}}),cards=[...a.querySelectorAll('.pg-card')];return {count:groups.length,visible:figures.length,flow:figures.every(f=>f.width>=560?f.flow==='right':f.flow==='none'),loaded:figures.every(f=>f.loaded),captions:figures.every(f=>f.caption),cards:cards.every(c=>{const s=getComputedStyle(c);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.borderRadius==='0px'&&s.borderLeftWidth==='0px'})}})()`);
         assert.ok(result.count===expected&&result.visible===audit.checked&&result.visible===expected&&result.flow&&result.loaded&&result.cards&&(!requireCaptions||result.captions),path+' open layout '+selector+' '+JSON.stringify(result));
       };
       const checkBoth=async()=>{
         await check('#gradual-reader','.ebs-prose-illustrated',6,true);
         await evaluate("document.getElementById('previous-path-reader').open=true");
         try { await check('#previous-path-reader > article.path-guide','[data-path-illustration]',10,false); }
         finally { await evaluate("document.getElementById('previous-path-reader').open=false"); }
       };
       await checkBoth();
       await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
       await until(()=>evaluate("document.documentElement.hasAttribute('data-ebs-night')"),'path night');
       await checkBoth();
       await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
       console.log(path+' '+width+'px PASS current and archived illustration placement and open reading panels in day and night');
     }
     if(path==='/concepts.html'){
       const result=await evaluate(`(()=>{
         const grid=document.querySelector('.study-index-grid'),control=document.querySelector('#concept-compact'),query=document.querySelector('#directory-query'),pagination=document.querySelector('#directory-pagination');
         const cards=[...grid.querySelectorAll('a.study-card')];
         const shown=()=>cards.filter(a=>!a.hidden);
         const search=value=>{query.value=value;query.dispatchEvent(new Event('input',{bubbles:true}))};
         const filter=(id,value)=>{const e=document.getElementById(id);e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}))};
         const letter=value=>filter('directory-letters',value);
         const theme=value=>filter('directory-themes',value);
         if(control.checked)control.click();
         search('');letter('All');theme('All themes');
         const initials=()=>{let prior='';return shown().every(a=>{
           const expected=a.querySelector('.study-card-title').textContent.normalize('NFD').replace(/\\p{M}/gu,'').trim().charAt(0).toUpperCase();
           const marker=a.querySelector('.study-card-letter'),first=expected!==prior;prior=expected;
           if(!marker||marker.hidden===first||marker.textContent!==(first?expected:''))return false;
           if(!first)return true;
           const r=marker.getBoundingClientRect(),t=a.querySelector('.study-card-title').getBoundingClientRect(),style=getComputedStyle(marker);
           return style.display==='block'&&style.fontFamily.includes('Lotus')&&parseFloat(style.fontSize)>=30&&r.left>=-1&&r.right<=t.left+1&&Math.abs(r.top-t.top)<=16;
         })};
         const groupRhythm=()=>{let prev=null;return shown().every(a=>{
           const marker=a.querySelector('.study-card-letter'),first=marker&&!marker.hidden;
           const css=getComputedStyle(a),roof=getComputedStyle(a,'::before');
           const gap=prev?a.getBoundingClientRect().top-prev.getBoundingClientRect().bottom:0;
           prev=a;
           return parseFloat(css.borderBottomWidth)===0&&parseFloat(css.borderTopWidth)===1&&
             (!first||(roof.content==='""'&&roof.display==='block'&&parseFloat(roof.height)===1&&parseFloat(roof.insetInlineStart)<=-30&&gap>=0));
         })&&shown().filter(a=>!a.querySelector('.study-card-letter').hidden).slice(1).every(a=>parseFloat(getComputedStyle(a).marginTop)>=12)};
         const note=document.querySelector('.directory-intro>p.ebs-research-note'),intro=note?.parentElement;
         const aiDivider=note&&getComputedStyle(note,'::after').content==='""'&&parseFloat(getComputedStyle(note,'::after').height)===1&&getComputedStyle(intro,'::after').display==='none';
         const detailedInitials=initials()&&groupRhythm();
         const detailed=shown().length===Math.min(25,cards.length)&&getComputedStyle(shown()[0].querySelector('.study-card-meaning')).display!=='none';
         control.click();
         const compactInitials=initials()&&groupRhythm();
         const dayMarkerColor=getComputedStyle(shown()[0].querySelector('.study-card-letter')).color;
         document.querySelector('[data-ebs-night-toggle]').click();
         const nightInitials=initials()&&groupRhythm()&&getComputedStyle(shown()[0].querySelector('.study-card-letter')).color!==dayMarkerColor;
         document.querySelector('[data-ebs-night-toggle]').click();
         const all=shown().length===cards.length&&pagination.hidden;
         const twoFields=shown().every(a=>a.querySelector('.study-card-compact-meaning')?.textContent&&a.querySelector('.study-card-title')?.textContent&&[...a.children].filter(e=>!e.classList.contains('study-card-letter')&&getComputedStyle(e).display!=='none').map(e=>e.className).join('|')==='study-card-title|study-card-compact-meaning'&&getComputedStyle(a,'::after').content==='none');
         const fit=shown().every(a=>{
           const r=a.getBoundingClientRect(),t=a.querySelector('.study-card-title').getBoundingClientRect(),g=a.querySelector('.study-card-compact-meaning').getBoundingClientRect();
           return r.left>=-1&&r.right<=innerWidth+1&&r.height>=43&&t.right<=g.left+1&&g.right<=r.right+1&&t.left>=r.left-1;
         });
         const gloss=key=>cards.find(a=>a.getAttribute('href')==='/study/'+key+'/index.html')?.querySelector('.study-card-compact-meaning')?.textContent;
         const sample=[gloss('nivarana'),gloss('anapanasati'),gloss('piti'),gloss('samadhi')];
         search('nivarana');const found=shown().length===1&&gloss('nivarana')==='Hindrances'&&shown()[0].getAttribute('href').includes('/nivarana/');
         search('');letter('S');const letters=initials()&&shown().length>0&&shown().every(a=>a.querySelector('.study-card-title').textContent.toLowerCase().startsWith('s'));
         letter('All');theme('Ethics & conduct');const filtered=initials()&&shown().length>0&&shown().length<cards.length&&shown().every(a=>a.dataset.themes.split('|').includes('Ethics & conduct'));
         theme('All themes');search('hindrances');const glossSearch=shown().some(a=>a.getAttribute('href').includes('/nivarana/'));
         search('');const persisted=localStorage.getItem('ebs-concept-study-compact')==='true';
         control.click();
         const restored=initials()&&shown().length===Math.min(25,cards.length)&&getComputedStyle(shown()[0].querySelector('.study-card-meaning')).display!=='none'&&getComputedStyle(shown()[0].querySelector('.study-card-compact-meaning')).display==='none'&&(cards.length<=25||!pagination.hidden);
         let pageInitials=true;
         if(cards.length>25){document.querySelector('#directory-next').click();pageInitials=initials();document.querySelector('#directory-prev').click()}
         const box=control.parentElement.getBoundingClientRect();
         const toolbarFits=[query,document.getElementById('directory-themes'),document.getElementById('directory-letters'),control.parentElement].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.height>=43});
         return {aiDivider,toolbarFits,count:cards.length,detailedInitials,compactInitials,nightInitials,pageInitials,detailed,all,twoFields,fit,sample,found,letters,filtered,glossSearch,persisted,restored,controlFits:box.right<=innerWidth+1&&box.height>=43};
       })()`);
       assert.ok(result.aiDivider&&result.toolbarFits&&result.count>=70&&result.detailedInitials&&result.compactInitials&&result.nightInitials&&result.pageInitials&&result.detailed&&result.all&&result.twoFields&&result.fit&&result.found&&result.letters&&result.filtered&&result.glossSearch&&result.persisted&&result.restored&&result.controlFits,path+' compact concept index '+JSON.stringify(result));
       assert.deepEqual(result.sample,['Hindrances','Mindfulness of breathing','Joy','Collectedness']);
       console.log(path+' '+width+'px PASS: all '+result.count+' concepts, two fields, alphabet margin, filters, search, pagination and saved display preference');
     }
     if(path==='/dhamma-knowledge-map.html'){
       await until(()=>evaluate('!document.querySelector("#km-app").hidden'),path+' interactive map');
       const map=await evaluate(`(()=>{
         const route=document.querySelector('#km-route'),concept=document.querySelector('#km-concept'),graph=document.querySelector('#km-map');
         const change=(e,value)=>{e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}))};
         change(route,'all');change(concept,'pamojja');
         const all=graph.querySelectorAll('button[data-edge]').length;
         change(route,'ethics');const chain=document.querySelectorAll('#km-route-view button').length;
         document.querySelector('#km-route-view button[data-node="sila"]').click();
         const selected=concept.value,ethics=graph.querySelectorAll('button[data-edge]').length;
         change(route,'wisdom');graph.querySelector('button[data-edge="sila-panna"]').click();
         const evidence=document.querySelector('#km-evidence').innerText.includes('DN 4');
         const definition=document.querySelector('#km-detail a[href*="#definitions"]')?.getAttribute('href');
         graph.querySelector('button[data-node="panna"]').click();
         const wisdom=concept.value,deepLink=new URL(location.href).searchParams.get('concept');
         change(route,'right-efforts');change(concept,'sammavayama');
         const branchCount=graph.querySelectorAll('button[data-edge]').length,networkArrows=document.querySelectorAll('#km-route-view .km-route-arrow').length;
         graph.querySelector('button[data-edge="effort-akusala"]').click();
         const branchEvidence=document.querySelector('#km-evidence').innerText.includes('SN 45.8')&&document.querySelector('#km-evidence').innerText.includes('prevents');
         change(concept,'kusala');
         const isolated=graph.querySelectorAll('button[data-edge]').length===1&&!graph.querySelector('button[data-edge="akusala-kusala"]');
         change(route,'path-supports');change(concept,'sammasamadhi');
         const supports=graph.querySelectorAll('button[data-type="support"]').length;
         change(route,'eightfold-path');change(concept,'atthangikamagga');
         const fullPath=graph.querySelectorAll('button[data-type="membership"]').length===8&&document.querySelectorAll('#km-route-view button').length===9;
         change(route,'path-cooperation');change(concept,'sammavaca');
         const cooperate=graph.querySelectorAll('button[data-edge]').length===3&&graph.querySelectorAll('button[data-type="practice"]').length===2;
         change(route,'path-groups-mn44');change(concept,'sammavayama');
         const paliEffort=!!graph.querySelector('button[data-edge="sammavayama-samadhi-group"]')&&!graph.querySelector('button[data-edge="sammavayama-panna-group"]');
         change(route,'path-groups-ma210');
         graph.querySelector('button[data-edge="sammavayama-panna-group"]').click();
         const chineseEffort=!!graph.querySelector('button[data-edge="sammavayama-panna-group"]')&&!graph.querySelector('button[data-edge="sammavayama-samadhi-group"]')&&document.querySelector('#km-evidence').innerText.includes('788c12–13');
         change(route,'path-progression-mn117');
         const paliEnd=[...document.querySelectorAll('#km-route-view button')].slice(-2).map(b=>b.dataset.node).join(',')==='sammannana,sammavimutti';
         change(route,'path-progression-ma189');
         const chineseEnd=[...document.querySelectorAll('#km-route-view button')].slice(-2).map(b=>b.dataset.node).join(',')==='sammavimutti,sammannana';
         change(route,'path-supports');change(concept,'sammasamadhi');
         const supportFit=[...document.querySelectorAll("#km-route-view button,#km-map button")].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+3});
         change(route,'awakening-factors');
         const awakening=document.querySelectorAll('#km-route-view button').length===7&&document.querySelectorAll('#km-route-view .km-route-arrow').length===6;
         change(route,'dependent-arising');change(concept,'tanha');
         const arising=document.querySelectorAll('#km-route-view button').length===12&&graph.querySelectorAll('button[data-type="conditional"]').length===2&&!graph.querySelector('button[data-type="cessation"]');
         change(route,'dependent-cessation');
         const cessation=document.querySelectorAll('#km-route-view button').length===12&&[...document.querySelectorAll('#km-route-view button')].every(b=>b.textContent.startsWith('Cessation of '))&&graph.querySelectorAll('button[data-type="cessation"]').length===2&&!graph.querySelector('button[data-type="conditional"]');
         graph.querySelector('button[data-edge="dc-tanha-upadana"]').click();
         const cessationFit=[...document.querySelectorAll("#km-route-view button,#km-map button")].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+3});
         const cessationEvidence=document.querySelector('#km-evidence').innerText.includes('SN 12.1:3.8')&&document.querySelector('#km-evidence').innerText.includes('cessation of grasping');
         change(concept,'vinnana');
         const contextEntry=document.querySelector('#km-detail').innerText.includes('No dedicated Concept Study')&&document.querySelector('#km-detail a[href*="sn12.2/pli/ms#12.2"]');
         change(route,'renewed-existence');change(concept,'bhava');
         const fieldSeed=graph.querySelectorAll('button[data-type="support"]').length===3&&document.querySelectorAll('#km-route-view .km-route-arrow').length===0;
         change(route,'ethics-full');change(concept,'yathabhutananadassana');
         const full=document.querySelectorAll('#km-route-view button').length===10&&[...document.querySelectorAll('#km-route-view button')].some(b=>b.textContent==='Nibbidā–virāga')&&![...document.querySelectorAll('#km-route-view button')].some(b=>b.textContent==='Nibbidā');
         change(route,'ethics-an11');
         const an11=document.querySelectorAll('#km-route-view button').length===11&&![...document.querySelectorAll('#km-route-view button')].some(b=>b.textContent==='Vimutti');
         change(route,'ethics-ma43');change(concept,'viraga');
         graph.querySelector('button[data-edge="viraga-vimutti"]').click();
         const ma43=document.querySelectorAll('#km-route-view button').length===12&&document.querySelector('#km-evidence').innerText.includes('485c08–10')&&document.querySelector('#km-evidence').innerText.includes('liberation');
         change(route,'supporting-conditions');change(concept,'dukkha');
         const upanisa=document.querySelectorAll('#km-route-view button').length===23&&graph.querySelector('button[data-edge="dukkha-saddha"]')&&graph.querySelector('button[data-edge="jati-dukkha"]')&&![...document.querySelectorAll('#km-route-view button')].some(b=>b.textContent==='Jarāmaraṇa');
         change(concept,'yathabhutananadassana');
         const longFit=[...document.querySelectorAll("#km-route-view button,#km-map button")].every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+3});
         change(route,'all');change(concept,'pamojja');
         const controls=[...document.querySelectorAll('#km-app select,#km-app button')].filter(e=>e.getClientRects().length);
         const fit=controls.every(e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+3});
         return {all,chain,selected,ethics,evidence,definition,wisdom,deepLink,branchCount,networkArrows,branchEvidence,isolated,supports,fullPath,cooperate,paliEffort,chineseEffort,paliEnd,chineseEnd,supportFit,awakening,arising,cessation,cessationFit,cessationEvidence,contextEntry:!!contextEntry,fieldSeed,full,an11,ma43,upanisa:!!upanisa,longFit,fit,overflow:document.documentElement.scrollWidth>innerWidth+1};
       })()`);
       assert.ok(map.all===5&&map.chain===7&&map.selected==='sila'&&map.ethics===1&&map.evidence&&map.definition==='/study/sila/index.html#definitions'&&map.wisdom==='panna'&&map.deepLink==='panna'&&map.branchCount===2&&map.networkArrows===0&&map.branchEvidence&&map.isolated&&map.supports===7&&map.fullPath&&map.cooperate&&map.paliEffort&&map.chineseEffort&&map.paliEnd&&map.chineseEnd&&map.supportFit&&map.awakening&&map.arising&&map.cessation&&map.cessationFit&&map.cessationEvidence&&map.contextEntry&&map.fieldSeed&&map.full&&map.an11&&map.ma43&&map.upanisa&&map.longFit&&map.fit&&!map.overflow,path+' interactive graph '+JSON.stringify(map));
       console.log(path+' '+width+'px PASS: relationships, routes, definition, sources, deep link and viewport');
     }
     if(path==='/texts/sutta-studies.html'){
       const result=await evaluate(`(()=>{
         const host=document.querySelector('#individual-study-list'),control=document.querySelector('#study-compact'),sort=document.querySelector('#study-order'),query=document.querySelector('#study-query');
         const change=(e,value)=>{e.value=value;e.dispatchEvent(new Event('change',{bubbles:true}))};
         const search=value=>{query.value=value;query.dispatchEvent(new Event('input',{bubbles:true}))};
         change(sort,'canonical');search('');
         if(control.checked)control.click();
         const original=[...host.querySelectorAll('a[data-discourse]')].map(a=>a.getAttribute('href')).sort();
         const detailed=getComputedStyle(host.querySelector('a[data-discourse] p')).display!=='none';
         control.click();
         const check=()=>{
           const cards=[...host.querySelectorAll('a[data-discourse]')];
           return {links:cards.map(a=>a.getAttribute('href')).sort(),fit:cards.every(a=>{
             const r=a.getBoundingClientRect(),label=a.querySelector('.ts-compact-label'),lr=label.getBoundingClientRect();
             return r.left>=-1&&r.right<=innerWidth+1&&r.height>=43&&lr.right<=r.right+1&&label.scrollWidth<=label.clientWidth+1;
           }),onlyTitles:cards.every(a=>a.querySelector('.ts-compact-title')?.textContent&&a.querySelector('.ts-compact-ref')?.textContent&&getComputedStyle(a.querySelector('p')).display==='none'&&getComputedStyle(a.querySelector('h3')).display==='none'&&getComputedStyle(a.querySelector('.ts-kicker')).display==='none'&&getComputedStyle(a.querySelector('.ts-compact-label')).display!=='none')};
         };
         const canonical=check(),example=host.querySelector('[data-discourse="mn106"] .ts-compact-label')?.innerText,range=host.querySelector('[data-discourse="sn36.7"] .ts-compact-ref')?.textContent,piti=host.querySelector('[data-discourse="an5.176"] .ts-compact-title')?.textContent;
         change(sort,'theme');const themed=check();
         search('MN 106');const searchResult=[...host.querySelectorAll('a[data-discourse]')].map(a=>a.dataset.discourse);
         search('imperturbability');const hiddenSearch=[...host.querySelectorAll('a[data-discourse]')].some(a=>a.dataset.discourse==='mn106');
         const persisted=localStorage.getItem('ebs-sutta-study-compact')==='true';
         search('');change(sort,'canonical');control.click();
         const restored=getComputedStyle(host.querySelector('a[data-discourse] p')).display!=='none'&&getComputedStyle(host.querySelector('.ts-compact-label')).display==='none';
         const box=control.parentElement.getBoundingClientRect();
         return {original,canonical,themed,example,range,piti,searchResult,hiddenSearch,persisted,restored,detailed,controlFits:box.right<=innerWidth+1&&box.height>=43};
       })()`);
       assert.ok(result.detailed&&result.restored&&result.persisted&&result.controlFits,path+' display switch '+JSON.stringify(result));
       assert.deepEqual(result.canonical.links,result.original,path+' canonical keeps all links');
       assert.deepEqual(result.themed.links,result.original,path+' thematic keeps all links');
       assert.ok(result.canonical.fit&&result.themed.fit&&result.canonical.onlyTitles&&result.themed.onlyTitles,path+' compact rows '+JSON.stringify(result));
       assert.ok(result.example?.includes('MN 106')&&result.example?.includes('Āneñjasappāyasutta')&&result.range==='SN 36.7–8'&&result.piti==='Pītisutta',path+' canonical titles '+JSON.stringify(result));
       assert.ok(result.searchResult.includes('mn106')&&result.hiddenSearch,path+' search remains available');
       console.log(path+' '+width+'px PASS: compact and detailed views, both orders, search, complete links and saved preference');
     }
     if(['/ethical-purification-in-early-buddhism.html','/rejected-views.html'].includes(path)){
       const summary=await evaluate(`(()=>{const n=document.querySelector('.ts-summary'),h=n?.querySelector('h2'),r=n?.getBoundingClientRect(),s=n&&getComputedStyle(n),hs=h&&getComputedStyle(h);return {id:h?.id,paragraphs:n?.querySelectorAll('p').length,left:r?.left,right:r?.right,viewport:innerWidth,rule:parseFloat(s?.borderTopWidth),bottomRule:parseFloat(s?.borderBottomWidth),nextIsSection:n.nextElementSibling?.classList.contains('ts-section'),nextRule:parseFloat(getComputedStyle(n.nextElementSibling).borderTopWidth),heading:parseFloat(hs?.fontSize),expectedHeading:(innerWidth<=760?28:innerWidth<=1180?31:34)*parseFloat(getComputedStyle(document.documentElement).fontSize)/16}})()`);
       assert.ok(summary.id==='extended-summary'&&summary.paragraphs>=2&&summary.left>=-1&&summary.right<=summary.viewport+1&&summary.rule>=1&&(!summary.nextIsSection||(summary.bottomRule===0&&summary.nextRule===1))&&Math.abs(summary.heading-summary.expectedHeading)<=.25,path+' opening summary '+JSON.stringify(summary));
     }
     if(path==='/ethical-purification-in-early-buddhism.html'){
       const prose=await evaluate(`(()=>{
         const h=document.querySelector('#well-spoken-speech')||[...document.querySelectorAll('.ts-section>h3')].find(x=>x.textContent.startsWith('Purity is something'));
         const p=h?.nextElementSibling,s=h&&getComputedStyle(h),t=p&&getComputedStyle(p);
         return {weight:s?.fontWeight,heading:parseFloat(s?.fontSize),body:parseFloat(t?.fontSize),gap:parseFloat(s?.marginTop),expectedGap:1.35*parseFloat(getComputedStyle(document.documentElement).fontSize),rule:parseFloat(s?.borderTopWidth),readable:p&&p.getBoundingClientRect().width<=innerWidth,list:document.querySelector('.ts-summary .ep-pathway-list,.ts-summary .ts-summary-list,.ts-summary .ebs-flow-figure .ebs-flow-list')?.children.length,takeaway:!!document.querySelector('.ts-summary .ep-note,.ts-summary-takeaway')};
       })()`);
       assert.ok(+prose.weight>=600&&prose.heading>prose.body&&Math.abs(prose.gap-prose.expectedGap)<0.5&&prose.rule>=1&&prose.readable&&prose.list>=3&&prose.takeaway,'thematic prose hierarchy '+JSON.stringify(prose));
       console.log(path+' '+width+'px PASS: readable subheading hierarchy, list and takeaway');
     }

   }
 }

 // The Dhammapada reader uses the same open typography, a real responsive
 // reading-settings disclosure, and intact source/learning controls.
 await call('Page.navigate',{url:base+'/dhammapada-study.html#kap1'});
 await until(()=>evaluate("document.body.classList.contains('ps-dhp') && !!document.querySelector('#dhp-reading-settings>details') && !!document.querySelector('#dhp-translator')"),'Dhammapada chapter settings');
 assert.ok(await evaluate(`document.querySelector('.dhp-context-rail')?.hidden && !document.body.classList.contains('wl-hub')`),'Dhammapada chapter has only its reading-settings rail');
 assert.equal(await evaluate(`document.querySelector('#dhp-chapter-picker')?.options.length`),26,'All 26 chapters in reading settings');
 assert.deepEqual(await evaluate(`[...document.querySelectorAll('.chapter')].map(c=>c.id)`),Array.from({length:26},(_,i)=>'kap'+(i+1)),'26 stable chapter destinations');


 for(const width of [1440,390,320]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
   await sleep(250);
   for(const night of [false,true]){
     await evaluate(`(()=>{if(document.documentElement.hasAttribute('data-ebs-night')!==${night})document.querySelector('[data-ebs-night-toggle]').click()})()`);
     await until(()=>evaluate(`document.documentElement.hasAttribute('data-ebs-night')===${night}`),'Dhammapada theme');
     const state=await evaluate(`(()=>{
       const panel=document.querySelector('#dhp-reading-settings'),details=panel.querySelector('details'),chapter=document.querySelector('.chapter:target');
       const verses=[...chapter.querySelectorAll('section:has(>.verse-columns)')];
       const subtitle=getComputedStyle(chapter.querySelector('h1+p'));
       const bar=chapter.querySelector('header progress'),track=getComputedStyle(bar),label=chapter.querySelector('.count'),br=bar.getBoundingClientRect(),lr=label.getBoundingClientRect();
       const fits=e=>{const r=e.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&e.scrollWidth<=e.clientWidth+2};
       const open=e=>{const s=getComputedStyle(e);return s.backgroundColor==='rgba(0, 0, 0, 0)'&&s.backgroundImage==='none'&&s.borderRadius==='0px'&&s.borderLeftWidth==='0px'};
       const paired=verses.every(v=>{const p=v.querySelector('.pali-column').getBoundingClientRect(),e=v.querySelector('.translation').getBoundingClientRect();return fits(v.querySelector('.verse-columns'))&&(innerWidth>=1330?p.right<=e.left+1:p.bottom<=e.top+2)});
       return {progress:track.appearance==='none'&&track.borderTopWidth==='0px'&&track.borderBottomWidth==='0px'&&br.width<=145&&br.width>0&&br.height===6&&!!bar.getAttribute('aria-label')&&lr.width>0,count:document.querySelectorAll('.chapter section:has(>.verse-columns)').length,visible:verses.length,open:verses.every(open),paired,position:getComputedStyle(panel).position,expanded:details.open,panelFits:fits(panel),subtitle:subtitle.fontStyle==='italic'&&subtitle.fontFamily.includes('Lotus'),buttons:!!chapter.querySelector('details.word-disclosure')&&!!chapter.querySelector('details.dhp-vocabulary')&&!!chapter.querySelector('.parallel-note')};
     })()`);
     assert.ok(state.count===423&&state.visible===20&&state.open&&state.paired&&state.panelFits&&state.subtitle&&state.buttons&&state.progress,'Dhammapada '+width+' '+JSON.stringify(state));
     assert.equal(state.position,width===1440?'fixed':'static','Dhammapada settings placement');
     assert.equal(state.expanded,width===1440,'Dhammapada default disclosure state');
     console.log('Dhammapada '+width+'px '+(night?'night':'day')+' PASS open verses, paired/stacked text and reading settings');
   }
   await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
 }
 await evaluate(`(()=>{const d=document.querySelector('#dhp-reading-settings details');d.open=true;const c=document.querySelector('#dhp-hide-pali');const prior=c.checked;c.click();const changed=document.querySelector('.chapter:target .verses').classList.contains('hide-pali-text')===!prior;c.click();d.open=false;return changed})()`).then(changed=>assert.ok(changed,'Dhammapada memorization control survives disclosure'));
 // Every chapter shares the same controls; test every target, not just chapter 1.
 for(const width of [1440,390]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
   let verseCount=0;
   for(let i=1;i<=26;i++){
     await evaluate(`location.hash='#kap'+${i}`);
     await until(()=>evaluate(`document.querySelector('.chapter:target')?.id==='kap'+${i} && document.querySelector('#dhp-chapter-picker').value==='#kap'+${i}`),'Dhammapada chapter '+i);
     const state=await evaluate(`(()=>{const c=document.querySelector('.chapter:target'),rr=document.querySelector('#dhp-reading-settings').getBoundingClientRect(),boxes=[...c.querySelectorAll('section:has(>.verse-columns)')];
       return {count:boxes.length,title:!!c.querySelector('h1'),fits:boxes.every(x=>{const r=x.getBoundingClientRect();return r.width>0&&r.left>=-1&&r.right<=(${width}>=1180?rr.left+1:innerWidth+1)&&x.scrollWidth<=x.clientWidth+2})};})()`);
     assert.ok(state.count>0&&state.title&&state.fits,'Dhammapada chapter '+i+' '+width+'px '+JSON.stringify(state));verseCount+=state.count;
   }
   assert.equal(verseCount,423,'Dhammapada total visible verses across all chapters');
   console.log('All 26 Dhammapada chapters / 423 verses fit at '+width+'px');
 }
 // Check the chapter exercise and real vocabulary modes, not only their shell.
 await call('Page.navigate',{url:base+'/dhammapada-study.html#vagga-practice'});
 await until(()=>evaluate(`document.querySelector('#vp-board')?.children.length===26 && !!document.querySelector('.dhp-context-rail')`),'Chapter-order practice');
 for(const width of [1440,390,320]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});await sleep(200);
   const p=await evaluate(`(()=>{const rail=document.querySelector('.dhp-context-rail'),board=document.querySelector('#vp-board');const r=rail.getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();
      return {rail:!rail.hidden&&r.width>0,position:getComputedStyle(rail).position,separate:m.right<=r.left+1,
        fit:[...board.querySelectorAll('button')].every(b=>{const q=b.getBoundingClientRect();return q.left>=-1&&q.right<=innerWidth+1&&q.height>=44}),count:board.querySelectorAll('button').length};})()`);
   assert.ok(p.rail&&p.fit&&p.count===26,'Dhammapada chapter exercise rail and controls '+width+' '+JSON.stringify(p));
   assert.ok(width>=981?p.position==='fixed'&&p.separate:p.position==='static','Dhammapada chapter exercise responsive layout');
 }
 const swapped=await evaluate(`(()=>{const b=document.querySelector('#vp-board'),first=b.querySelector('button').textContent;const buttons=b.querySelectorAll('button');const second=buttons[1].textContent;buttons[0].click();b.querySelectorAll('button')[1].click();return b.querySelector('button').textContent===second&&first!==second})()`);
 assert.ok(swapped,'Chapter ordering keeps click/tap swap working');
 await call('Page.navigate',{url:base+'/dhammapada-vocabulary.html'});
 await until(()=>evaluate(`document.querySelector('#word')?.textContent.trim() && document.querySelector('#dhp-study-management')`),'Dhammapada vocabulary loaded');
 assert.ok(await evaluate(`(()=>{document.querySelector('#card').click();return !document.querySelector('#answer').hidden&&!document.querySelector('#again').disabled})()`),'Dhammapada vocabulary reveal and grading');
 assert.ok(await evaluate(`(()=>{const modes=['grammarPractice','reverse','cloze'];return modes.every(id=>{const d=document.getElementById(id);d.open=true;return d.querySelector('button').getClientRects().length>0})})()`),'All three additional vocabulary practice modes remain available');
 // Reveal and grade in one browser operation: late app initialization can redraw
 // the card after the earlier independent reveal assertion. Check persisted data
 // as well as the UI counter, rather than merely parsing the first displayed word.
 const gradeResult=await evaluate(`(()=>{const before=Number(document.querySelector('#progress').value);if(document.querySelector('#answer').hidden)document.querySelector('#card').click();if(document.querySelector('#easy').disabled)return {before,graded:false};document.querySelector('#easy').click();return {before,graded:true}})()`);
 assert.ok(gradeResult.graded,'Dhammapada flashcard was revealed for grading');
 await until(()=>evaluate(`(()=>{const state=JSON.parse(localStorage.getItem('dhp-vocab-v1')||'{}');const mastered=Object.values(state.items||{}).filter(x=>x.mastered).length;return mastered>${gradeResult.before}&&Number(document.querySelector('#progress').value)===mastered})()`),'Dhammapada flashcard grading saves a mastered word in test profile');
 for(const [start,reveal,rate] of [['gramStart','gramReveal','gramRate'],['revStart','revReveal','revRate'],['clozeStart','clozeReveal','clozeRate']]){
   assert.ok(await evaluate(`(()=>{document.getElementById('${start}').click();const b=document.getElementById('${reveal}');if(b.hidden)return false;b.click();return !document.getElementById('${rate}').hidden})()`),'Dhammapada practice reveal '+reveal);
 }

 console.log('Dhammapada vocabulary and chapter-order exercise PASS interactions and responsive layout');
 // Read-only content panels must remain open in both day and night mode.
 const readingRegisters=[
   ['/texts/dn.html','.text-shell .sutta',34],
   ['/texts/mn.html','.text-shell .sutta',10],
   ['/texts/catalogue.html','.text-shell .text-grid>article',19],
   ['/textual-criticism.html','.faq-shell>article:not([class])',1],
   ['/women-in-early-buddhism.html','.women-shell .w-profile>article',1],
   ['/study/avippatisara/index.html','#definition-catalogue>article',1]
 ];
 for(const [path,selector,minimum] of readingRegisters){
   await call('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
   await call('Page.navigate',{url:base+path});
   await until(()=>evaluate('document.readyState==="complete" && document.body.classList.contains("wl-site") && !!document.querySelector("link[href*=white-lotus]") && !!document.querySelector("[data-ebs-night-toggle]")'),path+' shared reading layout');
   for(const width of (path==='/texts/dn.html'?[1440,390,320]:[1440,390])){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await sleep(200);
     for(const night of [false,true]){
       await evaluate(`(()=>{if(document.documentElement.hasAttribute('data-ebs-night')!==${night})document.querySelector('[data-ebs-night-toggle]').click()})()`);
       await until(()=>evaluate(`document.documentElement.hasAttribute('data-ebs-night')===${night}`),path+' night state');
       const state=await evaluate(`(()=>{
         const items=[...document.querySelectorAll(${JSON.stringify(selector)})].filter(a=>a.getClientRects().length);
         const bad=items.map(a=>{const s=getComputedStyle(a),r=a.getBoundingClientRect();return {id:a.id,bg:s.backgroundColor,image:s.backgroundImage,radius:s.borderRadius,shadow:s.boxShadow,side:parseFloat(s.borderLeftWidth)+parseFloat(s.borderRightWidth),bottom:parseFloat(s.borderBottomWidth),padding:parseFloat(s.paddingLeft)+parseFloat(s.paddingRight),left:r.left,right:r.right}}).filter(o=>o.bg!=='rgba(0, 0, 0, 0)'||o.image!=='none'||o.radius!=='0px'||o.shadow!=='none'||o.side!==0||o.bottom<1||o.padding>1||o.left< -1||o.right>innerWidth+1);
         const first=items[0],label=first?.querySelector(':scope>.status'),h=first?.querySelector('h3'),dl=first?.querySelector('dl');
         return {count:items.length,bad:bad.slice(0,3),statusOpen:!first?.classList.contains("sutta")||!label||getComputedStyle(label).backgroundColor==='rgba(0, 0, 0, 0)',heading:h&&parseFloat(getComputedStyle(h).fontSize),expectedHeading:(innerWidth<=760?23:innerWidth<=1180?24:26)*parseFloat(getComputedStyle(document.documentElement).fontSize)/16,metaFits:!dl||dl.getBoundingClientRect().right<=innerWidth+1};
       })()`);
       assert.ok(state.count>=minimum&&!state.bad.length&&state.statusOpen&&state.metaFits,path+' '+width+'px '+(night?'night':'day')+' open register '+JSON.stringify(state));
       if(path==='/texts/dn.html'||path==='/texts/mn.html')assert.ok(Math.abs(state.heading-state.expectedHeading)<=.25,path+' readable discourse heading');
       console.log(path+' '+width+'px '+(night?'night':'day')+' PASS: '+state.count+' open reading entries; no filled surfaces or frames');
     }
     await evaluate(`document.querySelector('[data-ebs-night-toggle]').click()`);
   }
 }
 // Dynamically added links and semantic arrows are handled independently.
 const probe=await evaluate(`(async()=>{const div=document.createElement('div');div.innerHTML='<a href="/"><span>Example →</span><span aria-hidden="true">›</span></a><p>cause → effect</p>';document.body.append(div);await new Promise(r=>setTimeout(r,50));const a=div.querySelector('a');return {count:a.querySelectorAll('.ebs-link-chevron').length,text:a.textContent,prose:div.querySelector('p').textContent}})()`);
 assert.deepEqual(probe,{count:1,text:'Example',prose:'cause → effect'});
 // A real reload must not accumulate the shell's late layout offsets.
 for(const path of ['/','/study/satipatthana/#reader-section-3']){
   for(const width of [1440,390,320]){
     await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<600});
     await call('Page.navigate',{url:base+path});
     await until(()=>evaluate(`document.readyState==="complete" && document.documentElement.dataset.ebsLayoutReady==="1" && (!document.body.classList.contains("concept-article-page")||document.documentElement.dataset.ebsConceptMagazineReady==="1")`),path+' scroll layout');
     await evaluate(`(async()=>{await document.fonts.ready;scrollTo({top:Math.min(document.documentElement.scrollHeight-innerHeight-30,Math.max(500,scrollY+220)),behavior:'instant'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))})()`);
     const y=await evaluate('scrollY');assert.ok(y>300,path+' reading position away from top');
     for(let round=0;round<2;round++){
       const old=await evaluate('performance.timeOrigin');
       await call('Page.reload');
       await until(()=>evaluate(`performance.timeOrigin!==${old} && document.documentElement.dataset.ebsScrollRestored==="1"`),path+' reload position');
       const actual=await evaluate('scrollY');
       assert.ok(Math.abs(actual-y)<=2,path+' '+width+'px reload '+(round+1)+' expected '+y+' got '+actual);
     }
     console.log(path+' '+width+'px PASS: two reloads preserve reading position');
   }
 }

 // The featured path has one link and one illustration; its mobile/tablet
 // reading order follows the DOM, while the desktop restores its right column.
 await call('Page.navigate',{url:base+'/'});
 await until(()=>evaluate('document.readyState==="complete" && !!document.querySelector(".home-path-layout") && document.documentElement.dataset.ebsLayoutReady==="1" && !!document.querySelector(".ebs-language-switch")'),'homepage feature and language controls');
 for(const [width,touch] of [[1440,false],[390,true],[768,true],[1024,true],[1366,true]]){
   await call('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:touch});
   await call('Emulation.setTouchEmulationEnabled',{enabled:touch,maxTouchPoints:touch?5:1});
   await sleep(200);
   const layout=await evaluate(`(()=>{
     const group=document.querySelector('.home-path-layout'),p=group.querySelector('.dhamma-path'),t=group.querySelector('a[href="/thematic-studies.html"]'),r=group.querySelector('a[href="/research.html"]');
     const b=p.getBoundingClientRect(),a=t.getBoundingClientRect(),c=r.getBoundingClientRect();
     const buttons=[...document.querySelectorAll('.ebs-language-switch button')];
     return {count:group.querySelectorAll('.dhamma-path').length,order:[...group.querySelectorAll('a[href]')].map(e=>e.getAttribute('href')),stacked:b.top>=a.bottom-1&&c.top>=b.bottom-1,right:b.left>=a.right-1&&b.top<c.bottom&&b.bottom>a.top,language:buttons.map(e=>({border:getComputedStyle(e).borderBottomWidth,decoration:getComputedStyle(e).textDecorationLine,pressed:e.getAttribute('aria-pressed'),weight:parseInt(getComputedStyle(e).fontWeight)}))};
   })()`);
   assert.equal(layout.count,1,'One featured Path link');
   assert.deepEqual(layout.order,['/concepts.html','/texts/sutta-studies.html','/thematic-studies.html','/texts/dhamma-path.html','/research.html','/dhamma-knowledge-map.html'],'Homepage actual reading order');
   assert.ok(touch?layout.stacked:layout.right,'Path position at '+width+'px '+JSON.stringify(layout));
   assert.ok(layout.language.length===2&&layout.language.every(e=>e.border==='0px'&&e.decoration==='none')&&layout.language.some(e=>e.pressed==='true'&&e.weight>=600),'Language state indicated without underline');
   console.log(width+'px PASS: featured path placement and language selector');
 }

}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
