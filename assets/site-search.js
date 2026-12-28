(()=>{'use strict';
const $=id=>document.getElementById(id), query=new URLSearchParams(location.search), q=(query.get('q')||'').trim().slice(0,150), types=['all','concepts','texts','language','themes','history','comparative'], type=types.includes(query.get('type'))?query.get('type'):'all';
$('site-query').value=q;$('site-type').value=type;if(!q)return;
const normal=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}.–-]+/gu,' ').trim();
const compact=s=>normal(s).replace(/\s+/g,'');
const text=n=>n?.textContent?.trim().replace(/\s+/g,' ')||'';
const local=(href,base='/')=>{try{const u=new URL(href,new URL(base,location.origin));return u.origin===location.origin?u.pathname+u.search+u.hash:''}catch{return''}};
const parse=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return new DOMParser().parseFromString(await r.text(),'text/html')};
const json=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r.json()};
const groups={concepts:[],texts:[],themes:[],history:[],comparative:[],language:[]};const labels={concepts:'Concept Studies',texts:'Textual Studies & cited sources',language:'Pāli Language Studies',themes:'Thematic Studies',history:'History of Early Buddhism',comparative:'Comparative Studies'};
const errors=[];const safe=async(label,fn)=>{try{await fn()}catch(e){errors.push(label);console.warn('Search index unavailable:',label,e)}};
function add(group,item){if(item.title&&item.href)groups[group].push(item)}
function wanted(g){return type==='all'||type===g}
function referenceLabel(id){return id.replace(/^([a-z]+)(\d)/i,(_,a,b)=>a.toUpperCase()+' '+b)}
function score(item){const key=normal(item.title),match=normal([item.title,item.description,item.keywords,item.ref].join(' ')),cq=compact(q),nq=normal(q);if(!nq)return 0;if(key===nq||compact(item.ref)===cq)return 100+(item.kind==='Discourse guide'?4:0);if(key.startsWith(nq))return 80;if(item.ref&&compact(item.ref).startsWith(cq))return 70;if(key.includes(nq))return 60;if(match.includes(nq))return 40;if(nq.split(/\s+/).every(t=>match.includes(t)))return 20;return 0}
function el(tag,cls,content){const node=document.createElement(tag);if(cls)node.className=cls;if(content!=null)node.textContent=content;return node}
function link(href,label){const a=el('a',null,label);a.href=href;return a}
function renderItem(item){const box=el('div','ebs-search-result');box.append(el('div','result-kind',item.kind));const a=link(item.href,item.title);if(item.external)a.append(document.createTextNode(' ↗'));box.append(a);if(item.description)box.append(el('p',null,item.description));if(item.related?.length){const p=el('p','result-related','Linked in: ');item.related.forEach(([url,title],i)=>{if(i)p.append(' · ');const href=local(url);if(href)p.append(link(href,title))});box.append(p)}return box}
function render(){const root=$('search-results');root.replaceChildren();let total=0;
for(const [group,items] of Object.entries(groups)){if(!wanted(group))continue;const seen=new Set();const matches=items.map(item=>({item,score:score(item)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title,'en',{sensitivity:'base',numeric:true})).filter(x=>{if(seen.has(x.item.href))return false;seen.add(x.item.href);return true});total+=matches.length;if(!matches.length)continue;
const section=el('section','ebs-search-group'),h=el('h2',null,labels[group]);h.append(el('small',null,matches.length.toLocaleString('en')+' matches'));section.append(h);let shown=0,step=type==='all'?6:25;const list=el('div');section.append(list);const more=el('button','ebs-search-more');more.type='button';function append(){const stop=Math.min(shown+step,matches.length);for(let i=shown;i<stop;i++)list.append(renderItem(matches[i].item));shown=stop;more.hidden=shown===matches.length;more.textContent='Show '+Math.min(step,matches.length-shown)+' more'}more.addEventListener('click',append);section.append(more);append();root.append(section)}
$('search-status').textContent=total?total.toLocaleString('en')+' matching results for “'+q+'”':'No results for “'+q+'”. Try an English term, a Pāli spelling without diacritics, or a text ID (e.g. MN 56).';if(errors.length)$('search-status').textContent+=' Some indexes could not be loaded: '+errors.join(', ')+'. Results may be incomplete.';}
async function run(){
$('search-status').textContent='Searching the available study indexes…';
const jobs=[];
if(wanted('concepts'))jobs.push(safe('concepts',async()=>{const d=await parse('/concepts.html');for(const a of d.querySelectorAll('.study-index-grid > a.study-card'))add('concepts',{title:text(a.querySelector('.study-card-title')),href:local(a.getAttribute('href')),description:text(a.querySelector('.study-card-meaning')),keywords:a.dataset.aliases+' '+a.dataset.themes,kind:'Concept article'})}));
if(wanted('texts')){
// Preserve hand-picked aliases while indexing every entry in the live directory.
jobs.push(safe('Textual Studies',async()=>{
 const directory='/texts/sutta-studies.html';
 const d=await parse(directory);
 for(const a of d.querySelectorAll('a[data-discourse]')){
  const href=local(a.getAttribute('href'),directory);
  const title=text(a.querySelector('.ts-kicker'))||referenceLabel(a.dataset.discourse);
  const heading=text(a.querySelector('h3'));
  const existing=groups.texts.find(item=>item.href===href);
  if(existing){
   existing.keywords=[existing.keywords,title,heading].join(' ');
   continue;
  }
  add('texts',{title,ref:a.dataset.discourse,href,description:heading,keywords:text(a.querySelector('p')),kind:'Discourse guide'});
 }
}));

add('texts',{title:'MN 39 · Mahāassapurasutta',ref:'mn39',href:'/texts/mn39.html',description:'Purification, five hindrances, joy of freedom, collectedness and liberation in MN 39, MĀ 182 and EĀ 49.8.',keywords:'ma182 ea49.8 assapura sila hiri ottappa indriya nimitta nivarana jhana viveka pitisukha hindrances gladness purity Analayo',kind:'Discourse guide'});
add('texts',{title:'MN 78 · Samaṇamaṇḍikāsutta',ref:'mn78',href:'/texts/mn78.html',description:'From ethical cultivation to liberation: perception, intention, conduct, jhāna and MĀ 179.',keywords:'ma179 samanamandika samanamundika pancakanga carpenter sila sanna sankappa right effort satipatthana cessation ethical cultivation Analayo',kind:'Discourse guide'});
add('texts',{title:'MN 117 · Mahācattārīsakasutta',ref:'mn117',href:'/texts/mn117.html',description:'The integration of the noble path: seven supports, right view, effort, mindfulness and the twofold path-factor definitions; comparison with MĀ 189.',keywords:'ma189 sa785 sa789 mahacattarisaka great forty right view right effort mindfulness sammasamadhi lokuttara mundane supramundane Analayo',kind:'Discourse guide'});
add('texts',{title:'SN 47.10 · Bhikkhunupassayasutta',ref:'sn47.10',href:'/texts/sn47.10.html',description:'Directed and undirected mental development; confidence-inspiring themes, recollection, mindfulness and collectedness; comparison with SĀ 615.',keywords:'sa615 SA 615 bhikkhunupassaya nuns quarters satipatthana nimitta pasadaniya anussati samadhi jhana paṇidhāya appaṇidhāya',kind:'Discourse guide'});
add('texts',{title:'SN 36.7–8 · Gelaññasutta',ref:'sn36.7',href:'/texts/sn36.7.html',description:'Both discourses on illness: body and contact, conditional feeling, mindfulness and relinquishment.',keywords:'SN 36.8 sn36.8 gelanna gilana illness sick vedana phassa kaya satipatthana anusaya sa1028 sa1029',kind:'Discourse guide'});
add('texts',{title:'MN 140 · Dhātuvibhaṅgasutta',ref:'mn140',href:'/texts/mn140.html',description:'The six elements, conditioned feeling, refined equanimity and liberation; comparison with MĀ 162 and T 511.',keywords:'dhatuvibhanga dhatu elements Pukkusati anatta vedana phassa upekkha equanimity formless nibbana ma162 t511',kind:'Discourse guide'});
add('texts',{title:'MN 20 · Vitakkasaṇṭhānasutta',ref:'mn20',href:'/texts/mn20.html',description:'Five methods of abandoning unskillful thoughts, collectedness and MĀ 101.',keywords:'vitakkasanthana thought nimitta adinava attention restraint samadhi ma101',kind:'Discourse guide'});
add('texts',{title:'MN 19 · Dvedhāvitakkasutta',ref:'mn19',href:'/texts/mn19.html',description:'Two kinds of thought, mental inclination, two cowherd similes and the comparison with MĀ 102.',keywords:'dvedhavitakka vitakka vicara thought thinking renunciation goodwill harmlessness inclination cowherd jhana ma102',kind:'Discourse guide'});
add('texts',{title:'MN 135 · Cūḷakammavibhaṅgasutta',ref:'mn135',href:'/texts/mn135.html',description:'The shorter analysis of deeds: heirs of actions, seven contrasts of conduct, AN 5.57 and MĀ 170.',keywords:'karma kamma inheritance heir deeds conduct consequences Subha wisdom ethical inquiry',kind:'Discourse guide'});
add('texts',{title:'AN 11.12 · Dutiyamahānāmasutta',ref:'an11.12',href:'/texts/an11.12.html',description:'Six recollections, ethical joy and collectedness in everyday life; comparison with SĀ 933.',keywords:'mahanama anussati recollection sila caga generosity confidence joy samadhi sa933',kind:'Discourse guide'});
add('texts',{title:'AN 5.57 · Abhiṇhapaccavekkhitabbaṭhānasutta',ref:'an5.57',href:'/texts/an5.57.html',description:'Five frequent reflections, ethical conduct and the arising of the path.',keywords:'Upajjhaṭṭhāna five daily reflections ageing death actions kamma',kind:'Discourse guide'});
for(const [title,href,description] of [['The Early Buddhist Path','/texts/dhamma-path.html','A practical guide and portraits of lives on the early Buddhist path'],['The Path to Liberation','/texts/dhamma-path-guide.html','Practical guide from generosity and ethical conduct to jhāna, insight and liberation'],['Textual Studies','/texts/sutta-studies.html','Individual discourses, comparisons and source collections'],['Sutta Quotations','/quotations.html','Search passages on faith, refuge, joy and practice'],['Early Text Comparisons','/texts/comparative-studies.html','Early textual witnesses and existing comparative research'],['Sutta Connections','/texts/connections.html','Shared wording, related discourses and sources'],['Early Buddhist Texts','/texts/library.html','Collection studies, historical formation, textual witnesses and annotated catalogue']])add('texts',{title,href,description,kind:'Text study directory'});
jobs.push(safe('Early Buddhist Texts',async()=>{const entries=await json('/assets/collection-guide-index.json');for(const item of entries){const href=local(item.href);if(href&&href.startsWith('/texts/'))add('texts',{...item,href});}}));
for(const path of ['/texts/dn.html','/texts/mn.html'])jobs.push(safe(path.includes('dn')?'Dīgha Nikāya':'Majjhima Nikāya',async()=>{const d=await parse(path);for(const a of d.querySelectorAll('article.sutta[id]'))add('texts',{title:referenceLabel(a.id)+' · '+text(a.querySelector('h3')),ref:a.id,href:path+'#'+encodeURIComponent(a.id),description:text(a.querySelector('.subtitle')),kind:'Discourse guide'})}));
jobs.push(safe('cited sources',async()=>{for(const row of await json('/assets/search-references.json?v=5')){if(!/^https:\/\/(suttacentral\.net\/|canon\.pragmaticdharma\.org\/t\/)/.test(row.url))continue;add('texts',{title:referenceLabel(row.id),ref:row.id,href:row.url,external:true,description:'Early textual source linked in EBS research.',related:row.pages,kind:'Cited primary source'})}}));
}
if(wanted('themes'))jobs.push(safe('thematic studies',async()=>{const d=await parse('/thematic-studies.html');for(const a of d.querySelectorAll('.theme-entry,.atlas-links a'))add('themes',{title:text(a.querySelector('h3'))||text(a).replace(/\s*→$/,''),href:local(a.getAttribute('href')),description:text(a.querySelector('p')),kind:a.classList.contains('theme-entry')?'Thematic study':'Textual atlas'});add('themes',{title:'The Buddha’s World',href:'/buddhas-world.html',description:'People, places, beings, cosmology, society and religious traditions.',kind:'Textual atlas'});add('themes',{title:'Research Findings',href:'/research.html',description:'Working hypotheses, textual evidence and open questions.',kind:'Research register'})}));
if(wanted('texts'))jobs.push(safe('Going Forth',async()=>{const entries=await json('/assets/going-forth-index.json');for(const item of entries){const href=local(item.href);if(href&&href.startsWith('/going-forth/'))add('texts',{...item,href});}}));
if(wanted('history'))jobs.push(safe('history readings',async()=>{
 const entries=await json('/assets/history-index.json');
 for(const item of entries){const href=local(item.href);if(href&&href.startsWith('/history/'))add('history',{...item,href});}
}));
if(wanted('comparative')){
add('comparative',{title:'Comparative Studies',href:'/comparative-buddhist-studies.html',description:'Historical comparisons between early and later Buddhist traditions.',kind:'Study directory'});
jobs.push(safe('comparative studies',async()=>{const d=await parse('/comparative-buddhist-studies.html');for(const a of d.querySelectorAll('a[href^="/comparative/"][href$=".html"]'))add('comparative',{title:text(a.querySelector('h2,h3'))||text(a).replace(/\s*→$/,''),href:local(a.getAttribute('href')),kind:'Comparative study'})}));
}
if(wanted('language')){
add('language',{title:'Pericopes & Formulas',href:'/pali/pericopes/',description:'Recurring passages in Pāli and English',kind:'Study directory'});

jobs.push(safe('Pāli pericopes',async()=>{const d=await parse('/pali/pericopes/');for(const a of d.querySelectorAll('a.pcLibraryCard'))add('language',{title:text(a.querySelector('h3')),href:local(a.getAttribute('href')),description:text(a.querySelector('p')),ref:text(a.querySelector('.pcSource')),kind:'Recurring passage'})}));
jobs.push(safe('Pāli vocabulary',async()=>{const parts=await Promise.allSettled(Array.from({length:24},(_,i)=>json('/pali/vocabulary/data/cards-'+String(i+1).padStart(2,'0')+'.json')));if(parts.some(p=>p.status==='rejected'))errors.push('part of the vocabulary');for(const part of parts){if(part.status!=='fulfilled')continue;for(const c of part.value){if(!Array.isArray(c)||!Array.isArray(c[2]))continue;add('language',{title:c[0],href:'/pali/vocabulary/?practice='+encodeURIComponent(c[0]),description:c[2].map(g=>g[1]).join(' · '),keywords:(c[3]||[]).join(' '),kind:'Vocabulary headword'})}}}));
add('language',{title:'Dhammapada',href:'/dhammapada.html',description:'Interactive verse study, vocabulary and memorization',kind:'Verse collection'});
}
await Promise.all(jobs);render();
}run();})();