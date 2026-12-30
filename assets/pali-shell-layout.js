import {hasReloadPosition} from './reading-position.mjs?v=1';
// One shared masthead; keep the studio's task-specific navigation and panels.
const conceptTemplateVersion = document.querySelector('meta[name="ebs-template-version"]')?.content;
const presentationVersion = fallback => /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(conceptTemplateVersion || '') ? conceptTemplateVersion : fallback;
const {decorate,siteSections,siteCurrent,flower} = await import('./white-lotus.js?v=' + presentationVersion('masthead-alphabet-9') + '-reading-position-26');
const {mountEditorialDividers} = await import('./editorial-dividers.mjs?v=single-rule-25');
const {mountHeaderTools} = await import('./header-tools.mjs?v=workspace-shortcut-29');
const {mountResearchDisclosure} = await import('./research-disclosure.js?v=' + presentationVersion('3') + '-content-date-24');
const paths={
 flower:'M12 19Q3 16 3 8Q9 8 12 14Q15 8 21 8Q21 16 12 19ZM12 14Q8 8 12 3Q16 8 12 14ZM12 19H5M12 19H19',
 wheel:'M12 2a10 10 0 1 1 0 20 10 10 0 1 1 0-20M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5M12 2v7.5M12 14.5V22M2 12h7.5M14.5 12H22M5 5l5.2 5.2M13.8 13.8 19 19M5 19l5.2-5.2M13.8 10.2 19 5',
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 layers:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
 cap:'M1 9 12 4 23 9 12 14ZM6 12V17Q12 21 18 17V12M22 10V17',
 book:'M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21',
 pages:'M6 3H20V21H6Q3 21 3 18V6Q3 3 6 3ZM3 18Q3 15 6 15H20M8 7H15M8 10H13',
 list:'M8 6H21M8 12H21M8 18H21M3 6H4M3 12H4M3 18H4',
 alpha:'M5 21 12 7 19 21M8 16H16M8 3H16',words:'M3 6H10V19H3ZM14 4H21V19H14ZM6 10H7M17 8H18',
 inflect:'M2 6H6M10 6H22M2 12H14M18 12H22M2 18H6M10 18H22M6 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M14 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M6 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
 pen:'M3 21 4 16 17 3Q19 1 21 3T21 7L8 20ZM15 5 19 9M4 16 8 20',
 translate:'M3 8H21L16 3M21 16H3L8 21',
 phones:'M3 15V11A9 9 0 0 1 21 11V15M3 14Q3 12 5 12H7V21H5Q3 21 3 19ZM21 14Q21 12 19 12H17V21H19Q21 21 21 19Z',
 speaker:'M3 9H7L12 4V20L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19',
 moon:'M20.9 13.35A9 9 0 1 1 10.65 3.1a7 7 0 0 0 10.25 10.25Z',
 focus:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 user:'M16 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 search:'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15 22 22',
 menu:'M2 5H22M2 12H22M2 19H22',close:'M5 5 19 19M5 19 19 5',
 prev:'M15 4 7 12 15 20',next:'M9 4 17 12 9 20',more:'M5 9 12 16 19 9',
 options:'M4 12h1m6 0h1m6 0h1',chart:'M4 20V14M11 20V9M18 20V4',
 cards:'M6 8H22V20H6ZM2 16V4H18',plus:'M4 12H20M12 4V20'
};
export function icon(name){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','ps-icon');
 p.setAttribute('d',paths[name]);svg.append(p);return svg
}
export function action(id,title,handle,text=''){
 const b=document.createElement('button');b.type='button';b.className='ps-action';b.title=title;b.setAttribute('aria-label',title);
 b.append(icon(id));if(text)b.append(text);b.onclick=handle;return b
}
const base='/pali/study/',path=location.pathname.replace(/index\.html$/,'');
const language=/^\/(?:pali\/|dhammapada(?:-|\.))/.test(path);
const privateWorkspace=path==='/owner-workspace.html';
const moreTools=[
 ['My studies',['home','My Pāli Studies'],['knowledge','My knowledge'],['ready','Reading readiness']],
 ['Texts',['read','Reading trainer'],['/dhammapada.html','Dhammapada'],['/pali/pericopes/','Pericopes & Formulas']],
 ['Language',['/pali/alphabet.html','Alphabet'],['words','Personal vocabulary'],['grammar','Grammar'],['/pali/inflections/','Inflections']],
 ['Practice',['/pali/vocabulary/','Flashcards'],['build','Sentence builder'],['translate','Translation'],['listen','Listening']]
];
export function focusMode(){
 const on=document.body.classList.toggle('ps-focus');
 for(const b of document.querySelectorAll('[data-focus-mode]'))b.setAttribute('aria-pressed',String(on));
}
// A stylesheet already loaded by the HTML may be reused. Dynamically added
// links must finish (or fail) before the final reading layout is revealed.
function stylesheetReady(link){
 if(!link||link.sheet)return Promise.resolve();
 return new Promise(resolve=>{
  link.addEventListener('load',resolve,{once:true});
  link.addEventListener('error',resolve,{once:true});
 });
}
function conceptLayoutReady(){
 if(!/^\/study\/[a-z0-9-]+\/$/.test(path)||document.body.classList.contains('concept-article-page')||document.documentElement.dataset.ebsConceptLayoutReady)return Promise.resolve();
 return new Promise(resolve=>{
  const root=document.documentElement;
  const finish=()=>{observer.disconnect();resolve()};
  const observer=new MutationObserver(()=>{
   if(root.dataset.ebsConceptLayoutReady||document.body.classList.contains('concept-article-page'))finish();
  });
  observer.observe(root,{attributes:true,attributeFilter:['data-ebs-concept-layout-ready']});
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  // The navigation entry point usually loads this already; importing the
  // same module also covers a concept page with a direct shell entry point.
  const declared = document.querySelector('meta[name="ebs-template-version"]')?.content;
  const version = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(declared || '') ? declared : 'concept-magazine-2';
  import('/assets/concept-article-layout.js?v=' + version).catch(finish);
  setTimeout(finish,3000);
 });
}
function revealLayout(styles,conceptReady){
 const root=document.documentElement;
 Promise.race([
  Promise.all([...styles.map(stylesheetReady),conceptReady]),
  new Promise(resolve=>setTimeout(resolve,3000))
 ]).then(()=>requestAnimationFrame(()=>{if(!privateWorkspace){mountResearchDisclosure();mountEditorialDividers()}root.dataset.ebsLayoutReady='1'}));
}
// Use the same lotus icon when adding any EBS reading page to a home screen.
function setSiteIconMetadata(){
 const head=document.head;
 for(const [rel,href,attrs] of [
  ['apple-touch-icon','/assets/app-icons/lotus-180.png',{sizes:'180x180'}],
  ['icon','/assets/app-icons/lotus-192.png',{type:'image/png',sizes:'192x192'}],
  ['manifest','/manifest.webmanifest',{}]
 ]){
  let link=head.querySelector('link[rel="'+rel+'"]');
  if(!link){link=document.createElement('link');link.rel=rel;}
  if(link.getAttribute('href')!==href)link.setAttribute('href',href);
  for(const [name,value] of Object.entries(attrs))link.setAttribute(name,value);
  if(!link.isConnected)head.append(link);
 }
 for(const name of ['apple-mobile-web-app-title','application-name']){
  let meta=head.querySelector('meta[name="'+name+'"]');
  if(!meta){meta=document.createElement('meta');meta.name=name;head.append(meta);}
  meta.content='EBS';
 }
}
function mount(){
 setSiteIconMetadata();
 const body=document.body,header=body.querySelector(':scope > header');
 if(!header){document.documentElement.dataset.ebsLayoutReady='1';return}
 if(body.classList.contains('ps-shell'))return;
 const conceptReady=conceptLayoutReady();
 const style=document.createElement('link');style.rel='stylesheet';style.href='/assets/pali-shell.css?v=' + presentationVersion('lotus1');
 const existingStyle=document.querySelector('link[rel="stylesheet"][href*="pali-shell.css"]');
 if(!existingStyle)document.head.append(style);
 body.classList.add('ps-shell',language?'wl-language':'wl-site');
 if(privateWorkspace)body.dataset.branch='blossom';
 if(path.startsWith('/essays/'))body.classList.add('ebs-essay-page');
 const dividerVersion='/assets/branches-v1.css?v=' + presentationVersion('plain-line-1') + '-single-rule-25';
 const divider=document.querySelector('link[href^="/assets/branches-v1.css"]');
 if(divider){
   if(divider.getAttribute('href')!==dividerVersion)divider.href=dividerVersion;
 }else{
   const link=document.createElement('link');link.rel='stylesheet';link.href=dividerVersion;document.head.append(link);
 }
 const theme=document.createElement('link');theme.rel='stylesheet';theme.href='/assets/white-lotus.css?v=' + presentationVersion('warm-rail-1') + '-reading-position-26';document.head.append(theme);
 const disclosureHref='/assets/research-disclosure.css?v=' + presentationVersion('1') + '-content-date-24';
 let disclosureStyle=document.querySelector('link[rel="stylesheet"][href="'+disclosureHref+'"]');
 if(!disclosureStyle){disclosureStyle=document.createElement('link');disclosureStyle.rel='stylesheet';disclosureStyle.href=disclosureHref;document.head.append(disclosureStyle);}
 if(path.startsWith('/dhammapada'))body.classList.add('ps-dhp');
 // The chapter replaces the index after fragment navigation. Start at its heading.
 if(path==='/dhammapada-study.html'){
  for(const progress of document.querySelectorAll('.chapter>header progress'))if(!progress.hasAttribute('aria-label'))progress.setAttribute('aria-label','Verse memorization progress');
  // Keep the existing live controls and their listeners. The rail is open
  // on wide desktops, a compact disclosure in narrow and Focus layouts.
  const panel=body.querySelector('#dhp-reading-settings');
  if(panel&&!panel.querySelector(':scope > details')){
   const disclosure=document.createElement('details');
   const summary=document.createElement('summary');
   const title=panel.querySelector(':scope > strong');
   summary.textContent=title?.textContent||'Reading settings';
   disclosure.append(summary);
   for(const node of [...panel.childNodes])if(node!==title)disclosure.append(node);
   panel.replaceChildren(disclosure);
   const wide=matchMedia('(min-width:1180px)');
   let previous;
   const syncSettings=()=>{const open=wide.matches&&!body.classList.contains('ps-focus');if(open!==previous){disclosure.open=open;previous=open}};
   wide.addEventListener('change',syncSettings);
   new MutationObserver(syncSettings).observe(body,{attributes:true,attributeFilter:['class']});
   syncSettings();
  }
  const startChapter=()=>{
   if(document.querySelector('.chapter:target,#vagga-practice:target'))window.scrollTo({top:0,behavior:'instant'});
  };
  if(!hasReloadPosition)theme.addEventListener('load',()=>requestAnimationFrame(startChapter),{once:true});
  window.addEventListener('hashchange',startChapter);
 }
 const nav=document.createElement('nav');nav.id='ps-nav';nav.setAttribute('aria-label','Explore EBS');nav.setAttribute('data-no-pali-lookup','');
 const veil=document.createElement('div');veil.id='ps-veil';
 const logo=document.createElement('a');logo.href='/';logo.textContent='Early Buddhism Studies';logo.className='ps-logo';logo.insertAdjacentHTML('afterbegin',flower);
 const openSearch=()=>{body.dataset.panel='';headerTools.focus()};
 const menu=action('menu','Study menu',()=>toggle('menu')),search=action('search','Search and site navigation',openSearch),user=action('user','Study account',()=>toggle('account'));
 user.dataset.ebsAccountToggle='';user.setAttribute('aria-controls','ps-account');
 const focus=action('focus','Focus mode',focusMode);focus.dataset.focusMode='';focus.setAttribute('aria-pressed','false');focus.classList.add('ps-mobile-focus');
 const night=action('moon','Switch to night mode',()=>{});const headerTools=mountHeaderTools(header,night,icon);
 const tools=document.createElement('div');tools.className='ps-icons';tools.append(user,focus,night);
 function restore(){if(!header.contains(logo))header.replaceChildren(menu,logo,headerTools.form,tools)}
 restore();new MutationObserver(restore).observe(header,{childList:true});header.classList.add('ps-head');
 menu.classList.add('ps-menu');menu.setAttribute('aria-controls',nav.id);
 const close=action('close','Close menu',()=>toggle(''));close.classList.add('ps-menu');nav.append(close);
 const controls={menu,search,account:user};
 function revealCurrent(){
   const selected=nav.querySelector('a[aria-current]');
   if(!selected||!nav.clientHeight)return;
   const box=selected.getBoundingClientRect(), viewport=nav.getBoundingClientRect();
   if(box.bottom>viewport.bottom||box.top<viewport.top)
     nav.scrollTop+=box.top-viewport.top-nav.clientHeight/2;
 }
 function toggle(key){
   const active=body.dataset.panel===key?'':key;body.dataset.panel=active;
   for(const [k,b] of Object.entries(controls))b.setAttribute('aria-expanded',String(k===active));
   if(active==='search')document.querySelector('.ebs-global-search input')?.focus();
   if(active==='menu'){close.focus();requestAnimationFrame(revealCurrent)}
 }
 toggle('');veil.onclick=()=>toggle('');
 function addLink(parent,id,label){
   const link=document.createElement('a');
   link.href=id.startsWith('/')?id:base+'#'+id;
   link.dataset.page=link.getAttribute('href');
   link.textContent=label;
   parent.append(link);
   return link;
 }
 const toolsMenu=document.createElement('details');
 toolsMenu.className='ps-pali-tools';
 toolsMenu.open=false;
 const summary=document.createElement('summary');
 summary.textContent='More Pāli tools';
 toolsMenu.append(summary);
 for(const [name,...entries] of moreTools){
   const group=document.createElement('div');
   group.setAttribute('role','group');group.setAttribute('aria-label',name);
   const label=document.createElement('div');label.className='ps-subheading';label.textContent=name;
   group.append(label);
   for(const [id,title] of entries)addLink(group,id,title);
   toolsMenu.append(group);
 }
 let privateGroup=null;
 for(const [title,...items] of siteSections){
   const group=document.createElement('div');
   group.className='ps-menu-section'+(title?'':' ps-menu-start');
   if(title){
     group.setAttribute('role','group');group.setAttribute('aria-label',title);
     const h=document.createElement('div');h.className='ps-label';h.append(icon(items[0][2]),title);group.append(h);
   }
   for(const [id,label] of items)addLink(group,id,label);
   if(items[0][0]==='/pali/')group.append(toolsMenu);
   if(title==='Project')privateGroup=group;
   nav.append(group);
 }
 const secondary=document.createElement('div');secondary.className='ps-icons';
 secondary.append(action('search','Search and navigation',openSearch),action('user','Study account menu',()=>toggle('account')));nav.prepend(secondary);
 const account=document.createElement('div');account.id='ps-account';
 const login=document.createElement('a');login.href='/account.html';login.textContent='Study account';account.append(login);
 function receive(){const bar=document.querySelector('[data-ps-account]');if(bar&&bar.parentNode!==account){login.remove();account.prepend(bar)}}
 window.addEventListener('ps-account-ready',receive);receive();
 body.append(veil,nav,account);
 // Keep the private shortcut handy even in Focus mode or on narrow phones.
 // The public menu/search registry must never contain the private workspace.
 let privateLink=null,accountLink=null;
 import('./owner-workspace-nav.mjs?v=3').then(({subscribeOwnerWorkspaceShortcut})=>{
   subscribeOwnerWorkspaceShortcut(visible=>{
     if(visible){
       if(!privateLink&&privateGroup){
         privateLink=addLink(privateGroup,'/owner-workspace.html','EBS Vision & Roadmap');
         if(privateWorkspace){privateLink.setAttribute('aria-current','page');requestAnimationFrame(revealCurrent)}
       }
       if(!accountLink){
         accountLink=addLink(account,'/owner-workspace.html','EBS Vision & Roadmap');
         accountLink.className='ps-workspace-shortcut';
       }
     }else{
       privateLink?.remove();accountLink?.remove();privateLink=accountLink=null;
     }
   });
 }).catch(()=>{privateLink?.remove();accountLink?.remove()});
 // No content inspection or secondary resource rail in the private reader.
 if(!privateWorkspace)decorate(path,language);
 function sync(){
  const background=siteCurrent(path)==='/pali/#background-reading'||path==='/pali/'&&location.hash==='#background-reading';
  const id=background?'/pali/#background-reading':!language?siteCurrent(path):path===base?base+(location.hash||'#home'):path.startsWith('/dhammapada')?'/dhammapada.html':path.startsWith('/pali/pericopes/')?'/pali/pericopes/':path;
  for(const a of nav.querySelectorAll('a[data-page]')){
    if(a.dataset.page===id){
      a.setAttribute('aria-current',a.pathname===path?'page':'location');
      if(toolsMenu.contains(a))toolsMenu.open=true;
    }else a.removeAttribute('aria-current')
  }
  toggle('');
  requestAnimationFrame(revealCurrent);
 }
 sync();theme.addEventListener('load',revealCurrent,{once:true});requestAnimationFrame(revealCurrent);window.addEventListener('hashchange',sync);
 revealLayout([existingStyle||style,theme,disclosureStyle,document.querySelector('link[rel="stylesheet"][href^="/assets/branches-v1.css"]')],conceptReady);
 nav.addEventListener('click',e=>{if(e.target.closest('a'))toggle('')});
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape')return;
   if(body.dataset.panel){const b=controls[body.dataset.panel];toggle('');b.focus()}
   else if(body.classList.contains('ps-focus')&&!body.classList.contains('ps-selected'))focusMode();
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
