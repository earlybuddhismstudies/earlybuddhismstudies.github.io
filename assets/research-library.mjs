import {loadIndex,rank,labels} from './site-search-index.mjs';
const $=id=>document.getElementById(id);
const form=$('rl-search').querySelector('form'), query=$('rl-query'), type=$('rl-type'), status=$('rl-status'), results=$('rl-results');
const sv={...{"The Research Library":"Forskningsbiblioteket","Explore the studies, textual witnesses and connections behind Early Buddhism Studies.":"Utforska studierna, textvittnena och sambanden bakom Early Buddhism Studies.","Explore the collections":"Utforska samlingarna","Concept Studies":"Begreppsstudier","Meanings, usage and relationships of Pāli concepts.":"Pālibegreppens betydelser, användning och samband.","Textual Studies":"Textstudier","Individual discourses and their surviving parallels.":"Enskilda lärotal och deras bevarade paralleller.","Thematic Studies":"Tematiska studier","Questions and themes across the early texts.":"Frågor och teman i de tidiga texterna.","Pāli Language Studies":"Studier i pāli","Language, grammar and reading the original texts.":"Språk, grammatik och läsning av originaltexterna.","History of Early Buddhism":"Den tidiga buddhismens historia","The community, its setting and the transmission of the texts.":"Gemenskapen, dess sammanhang och texternas överföring.","Vinaya":"Vinaya","Monastic discipline, training and textual traditions.":"Klosterlivets disciplin, träning och texttraditioner.","Comparative Studies":"Jämförande studier","Comparisons of early and later traditions.":"Jämförelser mellan tidiga och senare traditioner.","Search the research":"Sök i forskningen","Search existing study indexes by concept, topic or text reference. This is not a full-text search of the canon.":"Sök i befintliga studieregister efter begrepp, ämne eller texthänvisning. Detta är inte en fulltextsökning i kanon.","Follow the evidence":"Följ textbeläggen","Research Findings":"Forskningsresultat","Working hypotheses, supporting evidence and open questions.":"Arbetshypoteser, stödjande belägg och öppna frågor.","Dhamma Knowledge Map":"Dhammans kunskapskarta","Explore relationships and their underlying evidence.":"Utforska samband och de textbelägg som ligger till grund för dem.","Early Buddhist Texts":"Tidiga buddhistiska texter","Collections, textual witnesses and the annotated catalogue.":"Textsamlingar, textvittnen och den kommenterade katalogen.","Early Text Comparisons":"Jämförelser av tidiga texter","Existing comparative research and parallel witnesses.":"Befintlig jämförande forskning och parallella textvittnen.","The Early Buddhist Path":"Den tidiga buddhistiska vägen","Read the practical synthesis of the research.":"Läs forskningens praktiska syntes.","Project Guide":"Projektguide","How the research is conducted and how to assess the evidence.":"Hur forskningen bedrivs och hur du kan bedöma beläggen."},'Concept, topic or text reference':'Begrepp, ämne eller texthänvisning','Collection':'Samling','All research':'All forskning','Textual Studies & cited sources':'Textstudier och citerade källor','Search':'Sök','Searching…':'Söker…','No results. Try a Pāli spelling, English term or text ID.':'Inga träffar. Prova ett pāliord, en engelsk term eller ett text-ID.','Some indexes could not be loaded. Results may be incomplete.':'Vissa register kunde inte läsas in. Resultaten kan vara ofullständiga.','Study titles and descriptions may still be in English.':'Studiernas titlar och beskrivningar kan fortfarande vara på engelska.','Cited primary source':'Citerad primärkälla','Discourse guide':'Textstudie','Concept article':'Begreppsstudie','Thematic study':'Tematisk studie','Research register':'Forskningsregister','Textual atlas':'Textatlas','Study directory':'Studieöversikt','Learning tool':'Studieverktyg','Recurring passage':'Återkommande textavsnitt','Comparative study':'Jämförande studie','Linked in:':'Hänvisas till i:','Show more':'Visa fler','Search could not load.':'Sökningen kunde inte läsas in.'};
let locale='en', last=null, generation=0, busy=false;
const t=s=>locale==='sv'?(sv[s]||s):s;
const params=new URLSearchParams(location.search);
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
const link=(href,title)=>{const a=el('a',null,title);a.href=href;return a};
function updateLocale(lang){
 locale=lang==='sv'?'sv':'en';$('rl-search').lang=locale;
 form.setAttribute('aria-label',t('Search the research'));
 for(const [id,label] of [['rl-query','Concept, topic or text reference'],['rl-type','Collection']])form.querySelector('label[for="'+id+'"]').textContent=t(label);
 query.placeholder=locale==='sv'?'t.ex. jhāna, MN 19':'e.g. jhāna, MN 19';
 for(const option of type.options)option.textContent=t(option.value==='all'?'All research':labels[option.value]);
 form.querySelector('button').textContent=t('Search');
 if(busy)status.textContent=t('Searching…');else if(last)render(last);
}
function displayItem(item){
 const box=el('article','ebs-search-result');
 box.append(el('div','result-kind',t(item.kind)));
 box.append(link(item.href,item.title));
 if(item.description)box.append(el('p',null,item.description));
 if(item.related?.length){const p=el('p','result-related',t('Linked in:')+' ');for(const [href,title] of item.related){try{const u=new URL(href,location.origin);if(u.origin!==location.origin)continue;if(p.childNodes.length>1)p.append(' · ');p.append(link(u.pathname+u.hash,title))}catch{}}if(p.childNodes.length>1)box.append(p)}
 return box;
}
function render(data){
 const {groups,errors,q,chosen}=data;results.replaceChildren();let total=0;
 for(const [group,items] of Object.entries(groups)){
  if(chosen!=='all'&&chosen!==group)continue;
  const matches=rank(items,q);total+=matches.length;if(!matches.length)continue;
  const section=el('section','ebs-search-group');section.append(el('h2',null,t(labels[group])+' ('+matches.length+')'));const list=el('div');section.append(list);
  let shown=0;const more=el('button','ebs-search-more',t('Show more'));more.type='button';
  const append=()=>{const end=Math.min(shown+8,matches.length);for(;shown<end;shown++)list.append(displayItem(matches[shown].item));more.hidden=shown===matches.length;};more.addEventListener('click',append);section.append(more);append();results.append(section);
 }
 status.textContent=total?(locale==='sv'?total+' träffar för ”'+q+'”. '+t('Study titles and descriptions may still be in English.'):total+' results for “'+q+'”.'):t('No results. Try a Pāli spelling, English term or text ID.');
 if(errors.length)status.append(' '+t('Some indexes could not be loaded. Results may be incomplete.'));
}
async function search(){
 const q=query.value.trim(),chosen=type.value;if(!q)return;
 const token=++generation;busy=true;last=null;results.replaceChildren();status.textContent=t('Searching…');
 const url=new URL(location.href);url.searchParams.set('q',q);url.searchParams.set('type',chosen);history.replaceState(null,'',url);
 try{
  // Reuse EBS indexes; only load the large cited-source list for text/all queries.
  const data=await loadIndex(chosen,{quick:true});
  const full=(chosen==='all'||chosen==='texts')?await loadIndex('texts'):null;
  if(token!==generation)return;
  busy=false;last={groups:{...data.groups,...(full?{texts:full.groups.texts}:{})},errors:[...data.errors,...(full?.errors||[])],q,chosen};render(last);
 }catch{if(token===generation){busy=false;status.textContent=t('Search could not load.')}}
}
form.addEventListener('submit',e=>{e.preventDefault();search()});
type.addEventListener('change',()=>{if(query.value.trim())search()});
document.addEventListener('ebs-reader-language',e=>updateLocale(e.detail.lang));
updateLocale(window.ebsReaderLocale?.lang||params.get('lang')||document.documentElement.dataset.ebsReaderLanguage||'en');
if(params.get('q'))query.value=params.get('q').slice(0,150);
if([...type.options].some(o=>o.value===params.get('type')))type.value=params.get('type');
if(query.value.trim())search();
