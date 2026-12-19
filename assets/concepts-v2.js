(()=>{
'use strict';
const concepts=[
{key:'nibbana',name:'Nibbāna',status:'Reviewed · comparative supplements pending',toc:'contents',synthesis:'nib-overall-synthesis',coverage:'coverage',further:'research'},
{key:'anupubbikatha',name:'Anupubbikathā',status:'Research reviewed · open to revision',toc:'anu-contents',synthesis:'anu-final-synthesis'},
{key:'nirodha',name:'Nirodha',status:'Reviewed · comparative supplements pending',toc:'nir-contents',synthesis:'nir-overall-synthesis'},
{key:'sammaditthi',name:'Sammādiṭṭhi',status:'Research cycle completed · open to revision',toc:'sam-contents',synthesis:'sam-overall-synthesis'},
{key:'sankhara',name:'Saṅkhāra',status:'Research cycle reviewed · open to revision',toc:'sank-contents',synthesis:'sank-overall-synthesis',coverage:'sank-quality-review'},
{key:'bhava',name:'Bhava',status:'Stage 15 of 15 addressed · comparative coverage limited',toc:'bhava-contents',synthesis:'bhava-overall-synthesis'},
{key:'sanna',name:'Saññā',status:'Reconstruction in progress · preliminary register',toc:'sanna-contents',synthesis:'sanna-overall',coverage:'sanna-coverage'},
{key:'manasikara',name:'Manasikāra',status:'Reconstruction in progress · preliminary register',toc:'mana-contents',synthesis:'mana-overall-synthesis',coverage:'mana-coverage'}
];
const main=document.getElementById('top'), links=document.getElementById('page-links'), loading=document.getElementById('wiki-loading');
const manifest=new Map(concepts.map(c=>[c.key,c])), views=new Map(), pending=new Map(), indexes=new WeakMap();
let active=null, serial=0;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const link=(id,text,cls)=>{const a=el('a',cls,text);a.href='#'+id;return a};
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const find=(root,id)=>root.id===id?root:[...root.querySelectorAll('[id]')].find(x=>x.id===id);
const getHash=()=>{try{return decodeURIComponent(location.hash.slice(1))||'nibbana'}catch(e){return 'nibbana'}};
function keyFor(id){
 if(id==='top')return 'nibbana';
 if(manifest.has(id))return id;
 const patterns=[[/^(NIB-|nib-|toc-|dn-|mn-|sn-|an-|kn-|coverage$|contents$|research$|q$)/,'nibbana'],[/^(ANU-|anu-)/,'anupubbikatha'],[/^(NIR-|nir-)/,'nirodha'],[/^(SAM-|sam-|research-analayo-mn117$)/,'sammaditthi'],[/^(SAK-|sank-)/,'sankhara'],[/^(BHA-|bhava-)/,'bhava'],[/^(SAN-|sanna-)/,'sanna'],[/^(MAN-|mana-|manasikara-)/,'manasikara']];
 return patterns.find(([p])=>p.test(id))?.[1]||null;
}
function makeSearch(root,c,articles){
 const form=el('div','concept-search'), input=c.key==='nibbana'&&root.querySelector('#q')||el('input'), clear=el('button','','Clear'), status=el('div','concept-search-status');
 input.id=input.id||c.key+'-search'; input.type='search';input.placeholder='Search the register — Pāli or English';input.autocomplete='off';
 const label=el('label','','Search evidence entries');label.htmlFor=input.id;
 clear.type='button';status.setAttribute('role','status');
 form.append(label,input,clear,status);
 let timer;
 function filter(){const q=normalize(input.value.trim());let count=0;for(const a of articles){if(q&&!indexes.has(a))indexes.set(a,normalize(a.textContent));const show=!q||indexes.get(a).includes(q);a.hidden=!show;if(show)count++;}status.textContent=q?count+' of '+articles.length+' entries match.':articles.length+' register entries · Pāli and English search';}
 input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(filter,120)});
 clear.addEventListener('click',()=>{clearTimeout(timer);input.value='';filter();input.focus()});
 root.clearSearch=()=>{clearTimeout(timer);input.value='';filter()};
 filter();return form;
}
function prepare(html,c){
 const wrapper=el('section','concept-view');wrapper.dataset.concept=c.key;wrapper.hidden=true;wrapper.innerHTML=html;
 let root=wrapper.querySelector('section[id="'+c.key+'"]')||wrapper;
 if(root===wrapper)root.id=c.key;
 const title=root.querySelector('h1')||el('h1','',c.name);
 const desc=title.nextElementSibling?.tagName==='P'?title.nextElementSibling:null;
 const articles=[...root.querySelectorAll('article')];
 const mast=el('div','concept-masthead');
 mast.append(el('div','concept-eyebrow','Archived registers  /  '+String(concepts.indexOf(c)+1).padStart(2,'0')+' of '+concepts.length),title);
 if(desc){desc.classList.add('concept-description');mast.append(desc);}
 const meta=el('div','concept-meta'), status=el('strong','',c.status);
 meta.append(status,el('span','',articles.length+' register entries'));mast.append(meta);
 const quick=el('div','concept-quick');
 const toc=find(root,c.toc), synthesis=find(root,c.synthesis), coverage=c.coverage&&find(root,c.coverage), further=c.further&&find(root,c.further);
 if(toc)quick.append(link(c.toc,'Contents'));
 if(synthesis)quick.append(link(c.synthesis,'Overall synthesis'));
 if(coverage)quick.append(link(c.coverage,'Research coverage'));
 if(further)quick.append(link(c.further,'Further research'));
 if(quick.children.length)mast.append(quick);
 root.prepend(mast);
 const search=makeSearch(root,c,articles);mast.after(search);
 if(toc){
  toc.classList.add('concept-toc');
  const groups=[...toc.querySelectorAll('details.toc-group')];
  groups.forEach((g,i)=>{
   if(!g.id)g.id=c.key+'-toc-'+(i+1);
   const summary=g.querySelector('summary');if(!summary)return;
   if(!summary.querySelector('.toc-count')){
    const count=[...g.querySelectorAll('a[href^="#"]')].filter(a=>/^#(?:NIB|ANU|NIR|SAM|SAK|BHA|SAN|MAN)-/.test(a.getAttribute('href'))).length;
    if(count)summary.append(el('span','toc-count',count+' entries'));
   }
   g.open=false;
  });
  const tools=el('div','concept-toc-tools');
  [['Expand all',true],['Collapse all',false]].forEach(([label,state])=>{const b=el('button','',label);b.type='button';b.addEventListener('click',()=>groups.forEach(g=>g.open=state));tools.append(b)});
  const heading=toc.querySelector('h2');if(heading)heading.after(tools);else toc.prepend(el('h2','','Contents'),tools);
  search.after(toc);
 }
 if(synthesis)synthesis.classList.add('concept-synthesis');
 root.querySelectorAll('section[id],aside[id],div[id]').forEach(x=>{if(/(?:-synthesis$|^[a-z]{2}-review$)/.test(x.id)&&!x.closest('article')&&!x.closest('nav'))x.classList.add('concept-synthesis')});
 // Keep earlier editorial notes visible without presenting a historical site-wide version as the current one.
 if(c.key==='nibbana'){const old=[...root.children].find(x=>x.tagName==='SMALL'&&/SIX CONCEPTS/.test(x.textContent));if(old){old.textContent='Historical editorial release · '+old.textContent;old.classList.add('pali-note')}}
 wrapper.registerRoot=root;wrapper.registerTOC=toc;wrapper.clearSearch=root.clearSearch;
 main.append(wrapper);return wrapper;
}
async function load(c){
 if(views.has(c.key))return views.get(c.key);
 if(pending.has(c.key))return pending.get(c.key);
 const task=(async()=>{try{
  const response=await fetch('concepts/'+c.key+'.html?v=20261204-5');
  if(!response.ok)throw Error('HTTP '+response.status);
  const html=await response.text();
  if(!html.includes('<h1'))throw Error('Unexpected register format');
  const wrapper=prepare(html,c);views.set(c.key,wrapper);return wrapper;
 }finally{pending.delete(c.key)}})();
 pending.set(c.key,task);return task;
}
function sidebar(c,view){
 document.querySelectorAll('.concept-index .concept').forEach(a=>{const on=a.getAttribute('href')==='#'+c.key;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 links.replaceChildren(el('div','side-heading','On this page'));
 links.append(link(c.key,'Overview','side-link'));
 [[c.toc,'Contents'],[c.synthesis,'Overall synthesis'],[c.coverage,'Research coverage'],[c.further,'Further research']].forEach(([id,label])=>{if(id&&find(view,id))links.append(link(id,label,'side-link'))});
 if(view.registerTOC){
  const groups=[...view.registerTOC.querySelectorAll('details.toc-group')];
  if(groups.length){const d=el('details','side-collections');d.append(el('summary','','Browse sections'));for(const group of groups){const summary=group.querySelector('summary');if(!summary)continue;const copy=summary.cloneNode(true);copy.querySelectorAll('.toc-count').forEach(x=>x.remove());d.append(link(group.id,copy.textContent.trim(),'side-link collection-link'))}links.append(d)}
 }
 document.title=c.name+' — Early Buddhism Studies';
}
function selectMenu(key){document.querySelectorAll('.concept-index .concept').forEach(a=>{const on=a.getAttribute('href')==='#'+key;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
function showLoading(c){views.forEach(v=>v.hidden=true);selectMenu(c.key);links.replaceChildren();loading.hidden=false;loading.textContent='Loading '+c.name+'…';}
function showError(c,error){loading.hidden=true;const box=el('div','concept-message');box.id='concept-error';box.append(el('h2','',c.name+' could not be loaded'),el('p','','The other concept registers remain available. Please retry this page.'));const b=el('button','','Retry');b.type='button';b.onclick=()=>navigate(c.key);box.append(b);main.append(box);console.error(c.key,error);}
async function navigate(id){
 const request=++serial;document.getElementById('concept-error')?.remove();
 if(id==='top')id='nibbana';
 let known=keyFor(id), c=manifest.get(known||active||'nibbana'), view;
 const mounted=[...views.values()].find(v=>find(v,id));
 if(mounted)c=manifest.get(mounted.dataset.concept);
 if(!views.has(c.key))showLoading(c);
 try{view=await load(c)}catch(e){if(request===serial)showError(c,e);return}
 // Legacy internal anchors outside the known prefix map are resolved without breaking existing links.
 if(!find(view,id)&&!known){
  for(const candidate of concepts){
   if(candidate.key===c.key)continue;
   if(request!==serial)return;
   try{const other=await load(candidate);if(find(other,id)){view=other;c=candidate;break}}catch(e){console.warn(candidate.key,e)}
  }
 }
 if(request!==serial)return;
 views.forEach(v=>v.hidden=v!==view);active=c.key;loading.hidden=true;sidebar(c,view);
 const target=find(view,id)||view.registerRoot;
 if(target.closest('article[hidden]'))view.clearSearch();
 let ancestor=target;
 while(ancestor&&ancestor!==view){if(ancestor.tagName==='DETAILS')ancestor.open=true;ancestor=ancestor.parentElement;}
 // On a direct link to a contents group, reveal that group; no unrelated sections are expanded.
 requestAnimationFrame(()=>{if(request!==serial)return;if(id===c.key||target===view.registerRoot)window.scrollTo({top:0,behavior:'instant'});else target.scrollIntoView({block:'start',behavior:'instant'})});
 const scan=()=>{if(!view.hidden)window.wikiConceptDictionary?.scan(view)};
 if('requestIdleCallback' in window)window.requestIdleCallback(scan,{timeout:350});else setTimeout(scan,0);
}
document.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#"]');if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const raw=a.getAttribute('href').slice(1);if(!raw)return;
 event.preventDefault();let id;try{id=decodeURIComponent(raw)}catch(e){id=raw}
 if(id===getHash())navigate(id);else location.hash=id;
});
window.addEventListener('hashchange',()=>navigate(getHash()));
navigate(getHash());
})();