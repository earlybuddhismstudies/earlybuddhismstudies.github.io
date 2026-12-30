// Shared persistent reading controls. Public search never indexes private workspace content.
import {createPageFinder} from './page-find.mjs?v=1';
import {preferences} from './view-preferences.mjs?v=1';
const root=document.documentElement;
let night=preferences.get('reading.night');
function applyNight(value){night=value;root.toggleAttribute('data-ebs-night',night);for(const b of document.querySelectorAll('[data-ebs-night-toggle]')){b.setAttribute('aria-pressed',String(night));b.title=night?'Switch to day mode':'Switch to night mode';b.setAttribute('aria-label',b.title)}}
preferences.subscribe('reading.night',applyNight);
const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/header-tools.css?v=workspace-shortcut-29';document.head.append(css);
export function mountHeaderTools(header,nightButton,icon){
 document.head.append(css);nightButton.dataset.ebsNightToggle='';nightButton.onclick=()=>preferences.set('reading.night',!night);applyNight(night);nightButton.setAttribute('aria-pressed',String(night));nightButton.title=night?'Switch to day mode':'Switch to night mode';nightButton.setAttribute('aria-label',nightButton.title);
 const form=document.createElement('form');form.className='ebs-header-search';form.action='/search.html';form.method='get';form.setAttribute('role','search');form.setAttribute('aria-label','Search EBS');form.setAttribute('data-no-pali-lookup','');
 const scope=document.createElement('select');scope.className='ebs-header-search-scope';scope.dataset.ebsSearchScope='';scope.setAttribute('aria-label','Search scope');
 for(const [value,label] of [['all','All EBS'],['page','This page']]){const option=document.createElement('option');option.value=value;option.textContent=label;scope.append(option)}
 const input=document.createElement('input');input.type='search';input.name='q';input.placeholder='Search EBS';input.autocomplete='off';input.maxLength=150;input.setAttribute('aria-label','Search Early Buddhism Studies');input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-expanded','false');input.setAttribute('aria-controls','ebs-header-suggestions');
 const submit=document.createElement('button');submit.type='submit';submit.setAttribute('aria-label','Search');submit.append(icon('search'));
 const list=document.createElement('div');list.id='ebs-header-suggestions';list.className='ebs-header-suggestions';list.setAttribute('role','listbox');list.setAttribute('aria-label','Study suggestions');list.hidden=true;
 const status=document.createElement('span');status.className='ebs-search-sr';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const pageBar=document.createElement('div');pageBar.className='ebs-page-find-bar';pageBar.hidden=true;pageBar.setAttribute('role','group');pageBar.setAttribute('aria-label','Page matches');
 const pageStatus=document.createElement('span');pageStatus.className='ebs-page-find-count';pageStatus.setAttribute('role','status');pageStatus.setAttribute('aria-live','polite');
 const pageButton=(label,content)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',label);b.title=label;b.textContent=content;return b};
 const prev=pageButton('Previous match','↑'),next=pageButton('Next match','↓'),done=pageButton('Close page search','×');done.className='ebs-page-find-close';
 pageBar.append(pageStatus,prev,next,done);form.append(scope,input,submit,list,pageBar,status);
 let seq=0,timer,active=-1,options=[],engine,finder,lastPageQuery=null;
 const isPage=()=>scope.value==='page';
 function updatePage(result){
  const {count,index,truncated,supported}=result;const total=count.toLocaleString()+(truncated?'+':'');
  pageStatus.textContent=count===0?'No matches':index<0?total+(count===1?' match':' matches'):(index+1).toLocaleString()+' of '+total;
  pageStatus.title=supported?'':'Only the active match is marked in this browser.';
  prev.disabled=next.disabled=!count;pageBar.hidden=false;
 }
 function clearPage({clearQuery=false}={}){clearTimeout(timer);finder?.clear();lastPageQuery=null;pageBar.hidden=true;if(clearQuery)input.value='';}
 function findPage(){const q=input.value.trim();if(!q){clearPage();return false;}finder ||= createPageFinder();lastPageQuery=q;updatePage(finder.find(q));return true;}
 function requestPage(){clearTimeout(timer);if(!input.value.trim()){clearPage();return;}pageBar.hidden=false;pageStatus.textContent='Finding…';prev.disabled=next.disabled=true;timer=setTimeout(()=>{if(isPage())findPage()},120);}
 function movePage(direction){clearTimeout(timer);if(lastPageQuery!==input.value.trim()||pageBar.hidden){if(!findPage())return;}
  const before=finder.snapshot();let result=finder.step(direction);if(before.count&&!result.count){findPage();result=finder.step(direction)}updatePage(result);
 }
 function switchScope(){close();clearPage();const page=isPage();form.dataset.searchScope=scope.value;form.setAttribute('aria-label',page?'Find on this page':'Search EBS');
  input.placeholder=page?'Find on this page':'Search EBS';input.setAttribute('aria-label',page?'Find text on this page':'Search Early Buddhism Studies');submit.setAttribute('aria-label',page?'Find next match':'Search EBS');
  if(page){input.removeAttribute('role');input.removeAttribute('aria-autocomplete');input.removeAttribute('aria-controls');input.removeAttribute('aria-expanded');requestPage();}
  else{input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');input.setAttribute('aria-controls',list.id);input.setAttribute('aria-expanded','false');request();}
 }
 scope.addEventListener('change',()=>{preferences.set('search.scope',scope.value);switchScope();input.focus()});prev.addEventListener('click',()=>movePage(-1));next.addEventListener('click',()=>movePage(1));done.addEventListener('click',()=>{clearPage({clearQuery:true});input.focus()});
 function close(){seq++;clearTimeout(timer);list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');active=-1;}
 function open(){list.hidden=false;input.setAttribute('aria-expanded','true')}
 function select(i){active=i;options.forEach((a,j)=>a.setAttribute('aria-selected',String(j===i)));if(i<0){input.removeAttribute('aria-activedescendant');return}input.setAttribute('aria-activedescendant',options[i].id);options[i].scrollIntoView({block:'nearest'})}
 function addOption(label,kind,href){const a=document.createElement('a');a.id='ebs-header-option-'+options.length;a.href=href;a.setAttribute('role','option');a.setAttribute('aria-selected','false');a.tabIndex=-1;const title=document.createElement('span');title.textContent=label;a.append(title);if(kind){const detail=document.createElement('small');detail.textContent=kind;a.append(detail)}options.push(a);list.append(a)}
 function resultsURL(q){return '/search.html?q='+encodeURIComponent(q)}
 function render(matches,q){list.replaceChildren();active=-1;options=[];input.removeAttribute('aria-activedescendant');for(const {item} of matches)addOption(item.title,item.kind,item.href);addOption(matches.length?'View all results':'Search all EBS indexes','',resultsURL(q));open();status.textContent=matches.length+' study suggestions available.'}
 function request(){if(isPage()){requestPage();return}clearTimeout(timer);const q=input.value.trim();if(q.length<2){close();return}const id=++seq;timer=setTimeout(async()=>{list.replaceChildren();options=[];active=-1;input.removeAttribute('aria-activedescendant');const loading=document.createElement('div');loading.className='ebs-search-loading';loading.textContent='Finding studies…';list.append(loading);open();try{engine ||= import('/assets/site-search-index.mjs?v=header-tools-1');const api=await engine;const {groups}=await api.loadIndex('all',{quick:true});if(id!==seq||isPage()||input.value.trim()!==q)return;render(api.rank(Object.values(groups).flat(),q).slice(0,7),q)}catch{if(id===seq&&!isPage())render([],q)}},120)}
 input.addEventListener('input',request);input.addEventListener('focus',()=>{if(isPage()){if(input.value.trim()&&pageBar.hidden)requestPage()}else if(input.value.trim().length>=2)request()});
 input.addEventListener('keydown',e=>{if(isPage()){if(e.key==='Escape'&&!pageBar.hidden){e.preventDefault();e.stopPropagation();clearPage({clearQuery:true})}else if(e.key==='Enter'&&e.shiftKey){e.preventDefault();movePage(-1)}return;}if(e.key==='Escape'){if(!list.hidden){e.preventDefault();e.stopPropagation();close()}return}if(list.hidden||!options.length)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();select(e.key==='ArrowDown'?(active+1)%options.length:(active<=0?options.length-1:active-1))}else if(e.key==='Enter'&&active>=0){e.preventDefault();location.assign(options[active].href)}});
 form.addEventListener('submit',e=>{if(isPage()){e.preventDefault();movePage(1);return;}if(!input.value.trim()){e.preventDefault();input.focus()}});
 document.addEventListener('pointerdown',e=>{if(!isPage()&&!form.contains(e.target))close()});form.addEventListener('focusout',e=>{if(!isPage()&&!form.contains(e.relatedTarget))close()});list.addEventListener('mousedown',e=>e.preventDefault());
 preferences.subscribe('search.scope',value=>{if(scope.value!==value){scope.value=value;switchScope()}});
 return {form,focus(){input.focus()}};
}

// Upgrade a mounted legacy shell as well: account and breadcrumb scripts can
// cache different entry versions. The current shell mounts these controls itself.
function upgradeLegacy(){
 const header=document.querySelector('body > header.ps-head'),tools=header?.querySelector('.ps-icons');
 if(!header||!tools)return false;
 const existing=header.querySelector('.ebs-header-search');
 if(existing?.querySelector('[data-ebs-search-scope]'))return true;
 const ns='http://www.w3.org/2000/svg';
 const glyph=name=>{const s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('class','ps-icon');p.setAttribute('d',name==='moon'?'M20.9 13.35A9 9 0 1 1 10.65 3.1a7 7 0 0 0 10.25 10.25Z':'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0M15 15 22 22');s.append(p);return s};
 const nightButton=tools.querySelector('[data-ebs-night-toggle]')||document.createElement('button');nightButton.type='button';nightButton.className='ps-action';if(!nightButton.hasChildNodes())nightButton.append(glyph('moon'));
 const controls=mountHeaderTools(header,nightButton,glyph);
 const oldSearch=tools.querySelector('button[aria-label="Search and site navigation"]');oldSearch?.remove();
 document.body.classList.toggle('ebs-essay-page',location.pathname.startsWith('/essays/'));
 if(existing)existing.replaceWith(controls.form);else header.insertBefore(controls.form,tools);if(!tools.contains(nightButton))tools.append(nightButton);
 return true;
}
if(!upgradeLegacy()){
 const observer=new MutationObserver(()=>{if(upgradeLegacy())observer.disconnect()});
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
