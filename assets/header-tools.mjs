// Shared persistent reading controls. Public search never indexes private workspace content.
const root=document.documentElement;
const key='ebs-reading-night';
let night=false;
try{night=localStorage.getItem(key)==='1'}catch{}
function applyNight(value){night=value;root.toggleAttribute('data-ebs-night',night);for(const b of document.querySelectorAll('[data-ebs-night-toggle]')){b.setAttribute('aria-pressed',String(night));b.title=night?'Switch to day mode':'Switch to night mode';b.setAttribute('aria-label',b.title)}}
applyNight(night);
const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/header-tools.css?v=night-contrast-3';document.head.append(css);
export function mountHeaderTools(header,nightButton,icon){
 document.head.append(css);nightButton.dataset.ebsNightToggle='';nightButton.onclick=()=>{applyNight(!night);try{localStorage.setItem(key,night?'1':'0')}catch{}};applyNight(night);nightButton.setAttribute('aria-pressed',String(night));nightButton.title=night?'Switch to day mode':'Switch to night mode';nightButton.setAttribute('aria-label',nightButton.title);
 const form=document.createElement('form');form.className='ebs-header-search';form.action='/search.html';form.method='get';form.setAttribute('role','search');form.setAttribute('aria-label','Search EBS');form.setAttribute('data-no-pali-lookup','');
 const input=document.createElement('input');input.type='search';input.name='q';input.placeholder='Search EBS';input.autocomplete='off';input.maxLength=150;input.setAttribute('aria-label','Search Early Buddhism Studies');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls','ebs-header-suggestions');
 const submit=document.createElement('button');submit.type='submit';submit.setAttribute('aria-label','Search');submit.append(icon('search'));
 const list=document.createElement('div');list.id='ebs-header-suggestions';list.className='ebs-header-suggestions';list.setAttribute('role','listbox');list.setAttribute('aria-label','Study suggestions');list.hidden=true;
 const status=document.createElement('span');status.className='ebs-search-sr';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 form.append(input,submit,list,status);
 let seq=0,timer,active=-1,options=[],engine;
 function close(){seq++;clearTimeout(timer);list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function open(){list.hidden=false;input.setAttribute('aria-expanded','true')}
 function select(i){active=i;options.forEach((a,j)=>a.setAttribute('aria-selected',String(j===i)));if(i<0){input.removeAttribute('aria-activedescendant');return}input.setAttribute('aria-activedescendant',options[i].id);options[i].scrollIntoView({block:'nearest'})}
 function addOption(label,kind,href){const a=document.createElement('a');a.id='ebs-header-option-'+options.length;a.href=href;a.setAttribute('role','option');a.setAttribute('aria-selected','false');a.tabIndex=-1;const title=document.createElement('span');title.textContent=label;a.append(title);if(kind){const detail=document.createElement('small');detail.textContent=kind;a.append(detail)}options.push(a);list.append(a)}
 function resultsURL(q){return '/search.html?q='+encodeURIComponent(q)}
 function render(matches,q){list.replaceChildren();active=-1;options=[];input.removeAttribute('aria-activedescendant');for(const {item} of matches)addOption(item.title,item.kind,item.href);addOption(matches.length?'View all results':'Search all EBS indexes','',resultsURL(q));open();status.textContent=matches.length+' study suggestions available.'}
 function request(){clearTimeout(timer);const q=input.value.trim();if(q.length<2){close();return}const id=++seq;timer=setTimeout(async()=>{list.replaceChildren();options=[];active=-1;input.removeAttribute('aria-activedescendant');const loading=document.createElement('div');loading.className='ebs-search-loading';loading.textContent='Finding studies…';list.append(loading);open();try{engine ||= import('/assets/site-search-index.mjs?v=header-tools-1');const api=await engine;const {groups}=await api.loadIndex('all',{quick:true});if(id!==seq||input.value.trim()!==q)return;render(api.rank(Object.values(groups).flat(),q).slice(0,7),q)}catch{if(id===seq)render([],q)}},120)}
 input.addEventListener('input',request);input.addEventListener('focus',()=>{if(input.value.trim().length>=2)request()});
 input.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!list.hidden){e.preventDefault();e.stopPropagation();close()}return}if(list.hidden||!options.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();select(e.key==='ArrowDown'?(active+1)%options.length:(active<=0?options.length-1:active-1))}else if(e.key==='Enter'&&active>=0){e.preventDefault();location.assign(options[active].href)}});
 form.addEventListener('submit',e=>{if(!input.value.trim()){e.preventDefault();input.focus()}});
 document.addEventListener('pointerdown',e=>{if(!form.contains(e.target))close()});form.addEventListener('focusout',e=>{if(!form.contains(e.relatedTarget))close()});list.addEventListener('mousedown',e=>e.preventDefault());
 return {form,focus(){input.focus()}};
}

// Upgrade a mounted legacy shell as well: account and breadcrumb scripts can
// cache different entry versions. The current shell mounts these controls itself.
function upgradeLegacy(){
 const header=document.querySelector('body > header.ps-head'),tools=header?.querySelector('.ps-icons');
 if(!header||!tools||header.querySelector('.ebs-header-search'))return false;
 const ns='http://www.w3.org/2000/svg';
 const glyph=name=>{const s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','ps-icon');p.setAttribute('d',name==='moon'?'M20.9 13.35A9 9 0 1 1 10.65 3.1a7 7 0 0 0 10.25 10.25Z':'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15 22 22');s.append(p);return s};
 const nightButton=document.createElement('button');nightButton.type='button';nightButton.className='ps-action';nightButton.append(glyph('moon'));
 const controls=mountHeaderTools(header,nightButton,glyph);
 const oldSearch=tools.querySelector('button[aria-label="Search and site navigation"]');oldSearch?.remove();
 document.body.classList.toggle('ebs-essay-page',location.pathname.startsWith('/essays/'));
 header.insertBefore(controls.form,tools);tools.append(nightButton);
 return true;
}
if(!upgradeLegacy()&&!document.querySelector('.ebs-header-search')){
 const observer=new MutationObserver(()=>{if(document.querySelector('.ebs-header-search')||upgradeLegacy())observer.disconnect()});
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
