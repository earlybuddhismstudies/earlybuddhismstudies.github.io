/* EBS common Pāli lookup. Existing aligned-reader / vocabulary controls keep
   ownership of their words; no speculative morphology in general prose. */
(()=>{
'use strict';
if(window.EBSPaliLookup)return;
const API=window.EBSPaliLookup={scan:()=>{}};
window.wikiConceptDictionary=API;
const norm=s=>s.normalize('NFC').toLowerCase().replace(/ṁ/g,'ṃ');
const wordRE=/[a-zA-ZāīūṅñṭḍṇḷṃṁĀĪŪṄÑṬḌṆḶṂṀ]+/g;
const prose=new Set('anatta anicca dukkha sukha kamma dhamma sati bhava jhana jati kusala akusala nirodha magga citta phassa vedana upadhi lobha dosa moha chanda cetana samatha vipassana samadhi metta mudita upekkha nekkhamma anussati paritta rakkha sotapatti appamada bhikkhu arahant nibbana tanha vitakka vicara nimitta ayatana brahmavihara brahmacariya'.split(' '));
const ordinaryEnglish=new Set(['that','this','some','more','most','same','such','then','than','what','with','from','into','here','there','does','done','have','very','like','only','name','made','main','form','word','text','read','note','part','path','mind','body','view','real','true','well','will','time','case','life','mean','sense','state']);
const explicit='[lang="pi"],[lang="pli"],[lang^="pi-"],[data-pali-text],.pali,.pali-line,#passage .parallel > :first-child';
const excluded='script,style,noscript,template,svg,math,code,pre,textarea,input,select,option,button,nav,header,summary,label,.word-disclosure,.word-popup,.pcGloss,.ebs-word-popup,.ebs-pali-word,.pali-word,.wiki-sidebar,.ebs-global-nav,.ts-reading-nav,.pc-reading-controls,#passage .parallel > :nth-child(2),.demo-pali,.demo-english,.demo-meaning,[data-no-pali-lookup],.flashcard,.pcFlashCard';
const isPaliLang=el=>{const lang=el.closest('[lang]')?.getAttribute('lang');return !lang||lang==='en'||lang.startsWith('en-')||/^(pi|pli)(-|$)/i.test(lang)};
const linked=el=>el.closest('a[href]');
const studyLink=a=>a&&/^\/study\/[a-z-]+\/(?:index\.html)?$/.test(a.getAttribute('href')||'');
const dictionaryPath='/assets/pali-lookup-data/';
const chunks=new Map();
let concepts={},context={},forms=null,observer,scanPending=new Set(),queued=false;
function json(url){return fetch(url).then(r=>{if(!r.ok)throw Error('Lookup data unavailable');return r.json()})}
const indexPromise=json(dictionaryPath+'index.json').then(data=>{
  forms=data.forms;concepts=data.concepts;
  for(const w of data.terms)prose.add(w);
  return data;
}).catch(()=>null);
function loadChunk(id){
 if(!chunks.has(id)){
   const number=String(Math.abs(id)).padStart(2,'0');
   const url=id>0?'/pali/vocabulary/data/cards-'+number+'.json?v=2':'/pali/inflections/data/words-'+number+'.json';
   chunks.set(id,json(url).catch(()=>{chunks.delete(id);return []}));
 }
 return chunks.get(id);
}
async function lookup(k){
 await indexPromise;
 const ids=Object.hasOwn(forms||{},k)?forms[k]:[], entries=Object.create(null);
 function item(lemma){return entries[lemma]??=( {analyses:[],s:[],m:[]} )}
 for(const [id,rows] of await Promise.all(ids.map(async id=>[id,await loadChunk(id)]))){
   if(id>0){
     for(const [lemma,count,senses,examples,ref,example,source] of rows){
       if(![lemma,example,...examples].some(form=>norm(form)===k))continue;
       const entry=item(lemma);
       for(const [pos,meaning] of senses)if(!entry.s.some(s=>s[0]===pos&&s[1]===meaning))entry.s.push([pos,meaning]);
       if(!entry.m.includes(source))entry.m.push(source);
     }
   }else{
     for(const [lemma,kind,gender,meaning,paradigm,rank,cells] of rows){
       const grammar=cells.filter(([,spellings])=>spellings.some(form=>norm(form)===k)).map(([g])=>g);
       if(!grammar.length)continue;
       const entry=item(lemma);
       entry.analyses.push({kind,gender,meaning,grammar});
       if(!entry.m.includes('DPD paradigm'))entry.m.push('DPD paradigm');
     }
   }
 }
 return entries;
}
function knownPali(k){return prose.has(k)||(/[āīūṅñṭḍṇḷṃ]/u.test(k)&&!!forms?.[k])}
function isExcluded(el){return !el||el.closest(excluded)||!isPaliLang(el)}
function addTokens(node){
 const parent=node.parentElement;
 if(!parent||isExcluded(parent))return;
 const a=linked(parent);
 if(a){
   // Keep actual links as links. The label of a single concept link can still
   // provide hover/focus lookup; activation remains its original navigation.
   if(studyLink(a)&&!a.dataset.ebsLookup&&/^[\p{L}\p{M}]+$/u.test(a.textContent.trim())&&knownPali(norm(a.textContent.trim())))a.dataset.ebsLookup=a.textContent.trim();
   return;
 }
 const explicitPali=!!parent.closest(explicit);
 const emphasis=parent.closest('i,em');
 const singleEmphasis=emphasis&&/^[\p{L}\p{M}]+$/u.test(emphasis.textContent.trim());
 const text=node.nodeValue;
 if(!text||!text.trim())return;
 // In ordinary English, mark only known terms. In explicitly marked Pāli,
 // every word is a lookup target, including unknown or ambiguous inflections.
 let cursor=0,frag=null;
 for(const m of text.matchAll(wordRE)){
   const token=m[0],key=norm(token);
   if(!explicitPali){
     // Text collection abbreviations (MĀ, SĀ, etc.) are not lexical forms.
     if(/^[A-ZĀĪŪṄÑṬḌṆḶṂṀ]{2,}$/u.test(token))continue;
     const emphasized=singleEmphasis&&key.length>=4&&Object.hasOwn(forms||{},key)&&!ordinaryEnglish.has(key);
     if(!knownPali(key)&&!emphasized)continue;
   }
   if(!frag)frag=document.createDocumentFragment();
   frag.append(document.createTextNode(text.slice(cursor,m.index)));
   const span=document.createElement('span');
   span.className='ebs-pali-word';span.textContent=token;span.dataset.ebsLookup=token;
   span.tabIndex=0;span.setAttribute('role','button');span.setAttribute('aria-expanded','false');
   span.setAttribute('aria-label',token+' — Pāli word explanation');
   frag.append(span);cursor=m.index+token.length;
 }
 if(frag){frag.append(document.createTextNode(text.slice(cursor)));node.replaceWith(frag)}
}
function scan(root=document.body){
 if(!root)return;
 if(root.nodeType===Node.TEXT_NODE){addTokens(root);return}
 if(root.nodeType===Node.ELEMENT_NODE&&isExcluded(root))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode(n){
   if(n.nodeType===Node.TEXT_NODE)return NodeFilter.FILTER_ACCEPT;
   if(n.matches(excluded)||!isPaliLang(n))return NodeFilter.FILTER_REJECT;
   return NodeFilter.FILTER_SKIP;
 }});
 const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
 for(const n of nodes)addTokens(n);
}
function withObserverPaused(fn){
 observer?.disconnect();
 try{fn()}finally{observer?.observe(document.body,{childList:true,subtree:true,characterData:true})}
}
API.scan=root=>withObserverPaused(()=>scan(root||document.body));
function init(){
 if(!document.body)return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/pali-lookup.css?v=1';document.head.append(css);
 const contextual=document.querySelector('#ebs-pali-context');
 try{if(contextual)context=JSON.parse(contextual.textContent)}catch(e){console.warn('Contextual lookup unavailable',e)}
 const panel=document.createElement('section');
 panel.className='ebs-word-popup';panel.hidden=true;panel.id='ebs-global-word-explanation';panel.setAttribute('role','region');panel.setAttribute('aria-label','Pāli word explanation');document.body.append(panel);
 let anchor=null,pinned=false,timer,serial=0,restoring=false;
 const target=e=>e.target.closest?.('[data-ebs-lookup]');
 function hide(restore=false){
   clearTimeout(timer);const last=anchor;
   if(anchor?.classList.contains('ebs-pali-word'))anchor.setAttribute('aria-expanded','false');
   panel.hidden=true;anchor=null;pinned=false;serial++;
   if(restore&&last&&document.activeElement!==last){restoring=true;last.focus({preventScroll:true});restoring=false;}
 }
 function place(){
   if(!anchor||panel.hidden)return;
   const r=anchor.getBoundingClientRect(),gap=8;
   if(r.bottom<0||r.top>innerHeight){hide();return}
   const h=panel.offsetHeight,w=panel.offsetWidth;
   panel.style.left=Math.max(gap,Math.min(r.left,innerWidth-w-gap))+'px';
   panel.style.top=Math.max(gap,Math.min(innerHeight-h-gap,r.bottom+h+gap<innerHeight?r.bottom+gap:r.top-h-gap))+'px';
 }
 function p(text,cls){const e=document.createElement('p');e.textContent=text;if(cls)e.className=cls;return e}
 function link(url,text,external=false){const a=document.createElement('a');a.href=url;a.textContent=text;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a}
 function later(){clearTimeout(timer);if(!pinned)timer=setTimeout(()=>hide(),180)}
 function show(el,pin=false){
   clearTimeout(timer);
   if(anchor?.classList.contains('ebs-pali-word'))anchor.setAttribute('aria-expanded','false');
   anchor=el;pinned=pin;const id=++serial,w=el.dataset.ebsLookup,k=norm(w);
   if(el.classList.contains('ebs-pali-word')){el.setAttribute('aria-expanded','true');el.setAttribute('aria-controls',panel.id)}
   panel.replaceChildren();panel.hidden=false;
   const close=document.createElement('button');close.type='button';close.className='ebs-lookup-close';close.textContent='×';close.setAttribute('aria-label','Close Pāli explanation');close.onclick=()=>hide(true);panel.append(close);
   const heading=document.createElement('h2');heading.lang='pi';heading.textContent=w;panel.append(heading);
   const area=document.createElement('div');panel.append(area);
   const c=context[k];
   let contextualLemma=null;
   if(c){contextualLemma=c[0];area.append(p(c[1]),p('Lemma / components: '+c[0]+' · Grammar: '+c[2]),p('EBS contextual analysis · '+(c[3]||'study passage'),'ebs-lookup-meta'))}
   else area.append(p('Looking up this form…','ebs-lookup-meta'));
   const links=document.createElement('div');links.className='ebs-lookup-links';
   links.append(link('https://www.dpdict.net/search_html?q='+encodeURIComponent(w),'Digital Pāḷi Dictionary ↗',true),link('/assets/pali-lookup-data/DATA-LICENSE.txt','Dictionary data & licence'));
   panel.append(links,p(pin?'Pinned · press Esc or tap again to close':'Click or tap the word to pin the explanation','ebs-lookup-meta'));
   const addConcept=lemma=>{const url=concepts[norm(lemma)];if(url&&url!==location.pathname&&!Array.from(links.querySelectorAll('a')).some(a=>a.getAttribute('href')===url))links.prepend(link(url,'Concept study: '+lemma))};
   addConcept(k);if(contextualLemma)addConcept(contextualLemma);
   place();
   if(c)return;
   lookup(k).then(data=>{
     if(id!==serial)return;
     const entries=Object.entries(data).sort(([a],[b])=>Number(norm(b)===k)-Number(norm(a)===k));
     area.replaceChildren();
     if(!entries.length){
       area.append(p('No local analysis for this exact form. Consult the dictionary for the meaning and grammar; EBS does not guess an ending.'));
     }else{
       if(entries.length>1||entries.some(([,e])=>e.analyses.length>1))area.append(p('Possible readings; context determines the appropriate analysis.','ebs-lookup-meta'));
       for(const [lemma,entry] of entries.slice(0,6)){
         const block=document.createElement('div');block.className='ebs-lookup-item';
         const head=document.createElement('strong');head.textContent='Lemma: '+lemma;block.append(head);
         const senses=[...entry.s];
         if(concepts[k]&&norm(lemma)===k)senses.sort(([a],[b])=>Number(/^(noun|fem|masc|nt|neut)/i.test(b))-Number(/^(noun|fem|masc|nt|neut)/i.test(a)));
         for(const [pos,meaning] of senses)block.append(p(pos+' · '+meaning));
         for(const analysis of entry.analyses){
           block.append(p([analysis.kind,analysis.gender,analysis.meaning].filter(Boolean).join(' · ')),p('Possible grammar: '+analysis.grammar.join(' / '),'ebs-lookup-meta'));
         }
         if(!entry.analyses.length)block.append(p('Exact inflection not resolved by the local data; the part of speech above describes the headword.','ebs-lookup-meta'));
         block.append(p('Source: '+entry.m.join(', '),'ebs-lookup-meta'));area.append(block);addConcept(lemma);
       }
       if(entries.length>6)area.append(p('More possible readings in the linked dictionary.','ebs-lookup-meta'));
     }
     place();
   });
 }
 document.addEventListener('pointerover',e=>{const t=target(e);if(t&&!pinned&&e.pointerType!=='touch'&&t!==anchor)show(t)});
 document.addEventListener('pointerout',e=>{const t=target(e);if(t&&!t.contains(e.relatedTarget))later()});
 document.addEventListener('focusin',e=>{const t=target(e);if(t&&!restoring&&!pinned&&anchor!==t)show(t)});
 document.addEventListener('focusout',e=>{if(target(e)&&!panel.contains(e.relatedTarget))later()});
 document.addEventListener('click',e=>{const t=target(e);
   if(t&&!t.matches('a')){if(pinned&&anchor===t)hide();else show(t,true)}
   else if(!panel.contains(e.target))hide();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&anchor){const restore=panel.contains(document.activeElement);hide(restore)}else if(['Enter',' '].includes(e.key)&&e.target.matches?.('.ebs-pali-word')){e.preventDefault();if(!pinned||anchor!==e.target){show(e.target,true);panel.querySelector('button').focus({preventScroll:true})}else hide()}});
 panel.addEventListener('pointerenter',()=>clearTimeout(timer));panel.addEventListener('pointerleave',later);
 window.addEventListener('resize',place);window.addEventListener('scroll',place,true);
 // Vocabulary/inflection practice is deliberately excluded: answers must not
 // be exposed before the learner chooses to reveal them.
 const isPractice=/^\/pali\/(vocabulary|inflections)\//.test(location.pathname);
 if(isPractice){document.body.setAttribute('data-no-pali-lookup','');return}
 observer=new MutationObserver(records=>{
   for(const r of records){
     if(r.type==='characterData'){if(!isExcluded(r.target.parentElement))scanPending.add(r.target)}
     else for(const n of r.addedNodes){if(n.nodeType===1?!isExcluded(n):n.nodeType===3&&!isExcluded(n.parentElement))scanPending.add(n)}
   }
   if(scanPending.size&&!queued){queued=true;requestAnimationFrame(()=>{queued=false;const batch=[...scanPending];scanPending.clear();withObserverPaused(()=>{for(const n of batch)if(n.isConnected)scan(n)})})}
 });
 API.scan(document.body);
 // The index points to existing lexical data chunks, loaded selectively as needed.
 indexPromise.then(data=>{if(data)API.scan(document.body)});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
