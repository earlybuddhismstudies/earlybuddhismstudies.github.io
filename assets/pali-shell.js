// One shared masthead; keep the studio's task-specific navigation and panels.
import {decorate,siteSections,siteCurrent,flower} from './white-lotus.js?v=8';
const paths={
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
const sections=[
 ['My studies',['home','My Pāli Studies','home'],['course','Guided course','layers'],['knowledge','My knowledge','cap'],['ready','Reading readiness','chart']],
 ['Read & study',['studio','Sutta Reading','book'],['read','Reading trainer','pages'],['/dhammapada.html','Dhammapada','book'],['/pali/pericopes/','Pericopes & Formulas','list']],
 ['Language',['/pali/alphabet.html','Alphabet','alpha'],['words','Vocabulary','words'],['grammar','Grammar','book'],['/pali/inflections/','Inflections','inflect']],
 ['Practice',['/pali/vocabulary/','Flashcards','cards'],['build','Sentence builder','pen'],['translate','Translation','translate'],['listen','Listening','phones']]
];
export function focusMode(){
 const on=document.body.classList.toggle('ps-focus');
 for(const b of document.querySelectorAll('[data-focus-mode]'))b.setAttribute('aria-pressed',String(on));
}
function mount(){
 const body=document.body,header=body.querySelector(':scope > header');
 if(!header||body.classList.contains('ps-shell'))return;
 const style=document.createElement('link');style.rel='stylesheet';style.href='/assets/pali-shell.css?v=lotus1';
 if(!document.querySelector('link[href*="pali-shell.css"]'))document.head.append(style);
 body.classList.add('ps-shell',language?'wl-language':'wl-site');
 const dividerVersion='/assets/branches-v1.css?v=plain-line-1';
 const divider=document.querySelector('link[href^="/assets/branches-v1.css"]');
 if(divider){
   if(divider.getAttribute('href')!==dividerVersion)divider.href=dividerVersion;
 }else{
   const link=document.createElement('link');link.rel='stylesheet';link.href=dividerVersion;document.head.append(link);
 }
 const theme=document.createElement('link');theme.rel='stylesheet';theme.href='/assets/white-lotus.css?v=6';document.head.append(theme);
 if(path.startsWith('/dhammapada'))body.classList.add('ps-dhp');
 // The chapter replaces the index after fragment navigation. Start at its heading.
 if(path==='/dhammapada-study.html'){
  const startChapter=()=>{
   if(document.querySelector('.chapter:target,#vagga-practice:target'))window.scrollTo({top:0,behavior:'instant'});
  };
  theme.addEventListener('load',()=>requestAnimationFrame(startChapter),{once:true});
  window.addEventListener('hashchange',startChapter);
 }
 const nav=document.createElement('nav');nav.id='ps-nav';nav.setAttribute('aria-label',language?'Pāli studies':'Explore EBS');nav.setAttribute('data-no-pali-lookup','');
 const veil=document.createElement('div');veil.id='ps-veil';
 const logo=document.createElement('a');logo.href='/';logo.textContent='Early Buddhism Studies';logo.className='ps-logo';logo.insertAdjacentHTML('afterbegin',flower);
 const menu=action('menu','Study menu',()=>toggle('menu')),search=action('search','Search and site navigation',()=>toggle('search')),user=action('user','Study account',()=>toggle('account'));
 const focus=action('focus','Focus mode',focusMode);focus.dataset.focusMode='';focus.classList.add('ps-mobile-focus');
 const tools=document.createElement('div');tools.className='ps-icons';tools.append(search,user,focus);
 function restore(){if(!header.contains(logo))header.replaceChildren(menu,logo,tools)}
 restore();new MutationObserver(restore).observe(header,{childList:true});header.classList.add('ps-head');
 menu.classList.add('ps-menu');menu.setAttribute('aria-controls',nav.id);
 const close=action('close','Close menu',()=>toggle(''));close.classList.add('ps-menu');nav.append(close);
 const controls={menu,search,account:user};
 function toggle(key){
   const active=body.dataset.panel===key?'':key;body.dataset.panel=active;
   for(const [k,b] of Object.entries(controls))b.setAttribute('aria-expanded',String(k===active));
   if(active==='search')document.querySelector('.ebs-global-search input')?.focus();
   if(active==='menu')close.focus();
 }
 toggle('');veil.onclick=()=>toggle('');
 for(const [title,...items] of (language?sections:siteSections)){
   if(title){
     const h=document.createElement('div');h.className='ps-label';h.append(icon(items[0][2]),title);nav.append(h);
   }
   for(const [id,title,img] of items){
     const link=document.createElement('a');link.href=id.startsWith('/')?id:(path===base?'':base)+'#'+id;
     link.dataset.page=id;link.append(title);nav.append(link);
   }
 }
 const secondary=document.createElement('div');secondary.className='ps-icons';
 secondary.append(action('search','Search and navigation',()=>toggle('search')),action('user','Study account menu',()=>toggle('account')));nav.prepend(secondary);
 const overview=document.createElement('a');overview.href='/pali/';overview.textContent='Pāli Language Studies';overview.className='ps-back';if(language){overview.dataset.page='/pali/';nav.insertBefore(overview,nav.querySelector('.ps-label'));const home=document.createElement('a');home.className='ps-back';home.href='/';home.textContent='← Early Buddhism Studies';nav.append(home)}
 const account=document.createElement('div');account.id='ps-account';
 const login=document.createElement('a');login.href='/dhammapada-vocabulary.html#accountpanel';login.textContent='Study account';account.append(login);
 function receive(){const bar=document.querySelector('[data-ps-account]');if(bar)account.replaceChildren(bar)}
 window.addEventListener('ps-account-ready',receive);receive();
 body.append(veil,nav,account);decorate(path,language);
 function sync(){
  const id=!language?siteCurrent(path):path===base?(location.hash.slice(1)||'home'):path.startsWith('/dhammapada')?'/dhammapada.html':path.startsWith('/pali/pericopes/')?'/pali/pericopes/':path;
  for(const a of nav.querySelectorAll('a[data-page]')){
    if(a.dataset.page===id)a.setAttribute('aria-current',a.pathname===path||!id.startsWith('/')?'page':'location');else a.removeAttribute('aria-current')
  }
  toggle('');
 }
 sync();window.addEventListener('hashchange',sync);
 nav.addEventListener('click',e=>{if(e.target.closest('a'))toggle('')});
 document.addEventListener('keydown',e=>{
   if(e.key!=='Escape')return;
   if(body.dataset.panel){const b=controls[body.dataset.panel];toggle('');b.focus()}
   else if(body.classList.contains('ps-focus')&&!body.classList.contains('ps-selected'))focusMode();
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
