export const flower='<svg class="flower" width="53" height="45" viewBox="0 0 62 48" fill="none" stroke="#aa7927" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M31 38Q12 26 31 3Q50 26 31 38Z M31 38Q10 38 9 12Q18 14 22 21 M31 38Q52 38 53 12Q44 14 40 21 M31 38Q13 45 2 24L12 26 M31 38Q49 45 60 24L50 26 M19 43Q31 46 43 43 M31 38V21"/></svg>';
export const siteSections=[
 ['', ['/','Home']],
 ['Dhamma Studies',['/texts/dhamma-path.html','The Early Buddhist Path','book'],['/concepts.html','Concept Studies'],['/texts/sutta-studies.html','Textual Studies','book'],['/thematic-studies.html','Thematic Studies'],['/research.html','Research Findings'],['/dhamma-knowledge-map.html','Dhamma Knowledge Map']],
 ['Texts & History',['/texts/library.html','Early Buddhist Texts','pages'],['/history/','History of Early Buddhism'],['/comparative-buddhist-studies.html','Comparative Studies']],
 ['Reading & Inspiration',['/voices-of-awakening.html','Voices of Awakening','flower'],['/similes.html','Similes & Metaphors'],['/quotations.html','Sutta Quotations']],
 ['Pāli Language Studies',['/pali/','Overview','alpha'],['/pali/study/#course','Guided Course'],['/pali/study/#studio','Sutta Reading'],['/pali/#background-reading','About Pāli']],
 ['Project',['/project-guide.html','Project Guide','pages'],['/about.html','About EBS']]
];
export function siteCurrent(p){
 if(p.startsWith('/going-forth/')||p==='/texts/dhamma-path-guide.html')return '/texts/dhamma-path.html';
 if(p.startsWith('/history/'))return '/history/';
 if(p.startsWith('/comparative/'))return '/comparative-buddhist-studies.html';
 if(p==='/pali/pali-and-its-texts.html'||p==='/pali/oral-transmission.html')return '/pali/#background-reading';
 if(p.startsWith('/themes/vinaya/'))return '/thematic-studies.html';
 if(p.startsWith('/similes/'))return '/similes.html';
 if(p.startsWith('/pali/')||p.startsWith('/dhammapada'))return '/pali/';
 if(p.startsWith('/study/')||p==='/concepts-archive.html')return '/concepts.html';
 if(p==='/texts/library.html'||p==='/texts/catalogue.html'||p.startsWith('/texts/collections/')||p==='/texts/dn.html'||p==='/texts/mn.html')return '/texts/library.html';
 if(p.startsWith('/texts/') && p!=='/texts/dhamma-path.html')return '/texts/sutta-studies.html';
 if(/^\/(vinaya-ethical-purification|from-the-gross-to-the-subtle|ethical-purification-to-jhana|ethical-purification-in-early-buddhism|hearing-dhamma-stream-entry|buddha|people|world-|rejected-|women-|lay-|faq)/.test(p))return '/thematic-studies.html';
 return p;
}
function make(tag,cls,txt){
 const el=document.createElement(tag);el.className=cls||'';if(txt)el.textContent=txt;return el;
}
function link(url,title){const a=make('a','',title);a.href=url;return a}
function artwork(name){
 const img=make('img','wl-art');img.alt='';img.src='/assets/lotus/'+name+'.webp'+(name==='grove'?'?v=grove-bdbf1eb1':name.includes('/')?'?v=lotus-pen1':'');
 if(name==='grove')img.style.maskImage='none';
 if(name.includes('/'))img.dataset.lotusInk='native';
 return img
}
function group(parent,title,...items){
 const section=make('div','wl-group');section.append(make('div','ps-label',title),...items);parent.append(section);
}
// Study contents use the same open-by-default disclosure as concept articles.
function studyContents(parent,expandable,...items){
 if(!expandable){group(parent,'On this page',...items);return}
 const section=make('details','wl-group wl-details wl-study-contents');
 section.open=true;
 const links=make('div','wl-contents-links');
 links.setAttribute('role','navigation');links.setAttribute('aria-label','Study contents');
 links.append(...items);
 section.append(make('summary','ps-label','On this page'),links);parent.append(section);
}
function disclosure(parent,item,title,openByDefault=false){
 if(!item)return;
 const d=make('details','wl-details');d.open=openByDefault;d.append(make('summary','',title),item);parent.append(d)
}
function collection(rail,legacy,title){
 const mobile=matchMedia('(max-width:980px)');
 disclosure(rail,legacy,title);
 const menu=rail.lastElementChild;
 const place=()=>{
  if(mobile.matches)document.querySelector('main').before(menu);
  else rail.querySelector('.wl-art').after(menu);
 };
 mobile.addEventListener('change',place);
 menu.addEventListener('click',e=>{if(mobile.matches&&e.target.closest('a'))menu.open=false});
 place();
}
const conceptArt = new Map([
 ["viriya","Symbolic pen illustration of a lute with tuning pegs and strings, recalling the balanced-energy simile of Soṇa in AN 6.55; not an archaeological reconstruction."],
 ["avippatisara","Fine warm grey-brown drawing of a monk sitting cross-legged beside a young sprout under a bodhi tree."],
 ["pamojja","Fine warm grey-brown drawing of a laywoman offering alms to a standing Buddhist monk."],
 ["passaddhi","Symbolic drawing of a calm cross-legged Buddhist monk beneath a mature tree, in fine warm grey-brown pen strokes."],["sallekha","A carpenter smoothing rough wood symbolizes ethical refinement"],
 ["chanda","A woman planting a seed symbolizes the wish to act"],
 ["dhatu","Stone, water, flame and windblown grass symbolize the elements"],
 ["nekkhamma","A monk with an alms bowl and a distant palace symbolize renunciation"],
 ["sankappa","Two geese flying together symbolize a shared direction of thought"],
 ["kammapatha","Footprints at a fork symbolize the choice of a course of action"],
 ["atammayata","Water resting on a lotus leaf symbolizes non-identification"],
 ["ajjhatta-bahiddha","A woman and her reflection symbolize inward and outward perspectives"],
 ["akusala","An uprooted thorny weed symbolizes abandoning unskillful qualities"],
 ["anapanasati","A nun sits upright, mindful of breathing"],
 ["anatta","A plantain stem peeled apart in layers illustrates the search for a core"],
 ["anicca","Fresh, cut and dried fruit symbolize impermanence"],
 ["anusaya","A shoot growing from a stump symbolizes a latent tendency"],
 ["anupubbikatha","Steps ascending to a heavenly pavilion symbolize an early part of the gradual teaching"],
 ["anussati","A woman and a garlanded deva symbolize recollection of the devas"],
 ["appamada","A man carefully carrying a full bowl of oil symbolizes heedfulness"],
 ["avijja","Clouds obscuring the sun symbolize ignorance"],
 ["ayatana","A lute, fruit and flowers suggest objects of the senses"],
 ["bhava","A germinating seed symbolizes becoming"],
 ["bhavana","A monk watering a sapling symbolizes cultivation"],
 ["bojjhanga","An open lotus symbolizes the flowering of the awakening factors"],
 ["brahmavihara","A woman caring for a bird and a deer symbolizes boundless goodwill"],
 ["caga","A woman offers a basket of fruit to an older man"],
 ["cetana","A potter shaping clay symbolizes intention"],
 ["citta","A polished mirror symbolizes clarity of mind"],
 ["cittekaggata","Three streams meeting in one bowl symbolize unification of mind"],
 ["dhammavicaya","A man examining a flowering plant symbolizes investigation"],
 ["dukkha","A man bent under a heavy bundle symbolizes the burden of suffering"],
 ["indriya","Five peacock feathers bound together symbolize the five faculties"],
 ["jhana","A monk meditating beside a spring evokes the joy of collectedness"],
 ["kaya","A monk takes a deliberate step"],
 ["mannana","A man measuring his shadow symbolizes self-related conceiving"],
 ["kusala","A man removing a thorn from a foot symbolizes skillful action"],
 ["manasikara","A woman examining the roots of rice plants symbolizes careful attention"],
 ["moha","A rope taking the shape of a cobra symbolizes delusion"],
 ["nibbana","An extinguished lamp symbolizes the going out of a fire"],
 ["nimitta","Tracks in the earth illustrate a sign left by a passing animal"],
 ["nirodha","The last drop from a tipped jar symbolizes cessation"],
 ["nivarana","Weeds covering the surface of water illustrate an obstacle to clear seeing"],
 ["panna","An elder holding up a lamp symbolizes discernment"],
 ["paritta","Three monks reciting together evoke protective recitation"],
 ["paticcasamuppada","Two bundles of reeds stand by leaning against each other"],
 ["phassa","A bee touching a blossom symbolizes contact"],
 ["piti","A joyful woman with hands on her heart symbolizes rapture"],
 ["rakkha","A bird sheltering its chicks symbolizes protection"],
 ["samadhi","A mountain reflected in still water symbolizes collectedness"],
 ["sammaditthi","A traveller seeing the path from a ridge symbolizes right view"],
 ["sammavayama","A farmer tending seedlings symbolizes right effort"],
 ["sammasamadhi","A meditator on a supported platform symbolizes collectedness sustained by the path"],
 ["sankhara","A weaver forming cloth from threads symbolizes formative activity"],
 ["sanna","Three distinctive leaves illustrate recognition by shape"],
 ["sati","A watchful gatekeeper symbolizes mindfulness"],
 ["satipatthana","Four lamps on a tray symbolize the four establishments of mindfulness"],
 ["sila","A man releasing a bird symbolizes harmless conduct"],
 ["sotapatti","A woman stepping into flowing water symbolizes stream-entry"],
 ["sukha","A deva resting among lotuses illustrates heavenly happiness"],
 ["tanha","A thirsty traveller drinking from a dwindling pool symbolizes craving"],
 ["uposatha","A laywoman listens to a seated monk beneath a full moon, symbolizing Uposatha observance"],
 ["upadana","A hand tightly gripping firewood symbolizes clinging"],
 ["upekkha","Level scales symbolize equanimity"],
 ["vedana","Soft petals and sharp thorns evoke pleasant and painful feeling"],
 ["vicara","A man examining a carving symbolizes sustained consideration"],
 ["vitakka","A craftsman sighting along an arrow symbolizes directed thought"],
 ["viraga","A necklace set aside beside an empty box symbolizes fading desire"],
 ["viveka","A solitary monk sits near a secluded hillside hut"],
 ["vossagga","An open hand letting a bodhi leaf fall symbolizes relinquishment"]]);
export function conceptImage(path){
 const slug=path.match(/^\/study\/([a-z0-9-]+)\/(?:index\.html)?$/)?.[1];
 if(!conceptArt.has(slug))return null;
 const image=artwork('concepts/'+slug);
 image.alt=conceptArt.get(slug);
 image.width=540;
 image.height=360;
 image.style.maskImage='none';
 image.dataset.conceptArt=slug;
 return image;
}
function concept(){
 const rail=document.querySelector('.wrap .evidence-rail');
 if(!rail)return;
 const side=document.querySelector('.wrap>.sidebar')||rail.querySelector('.wl-context .sidebar');
 if(!rail.querySelector('.wl-context')){
  const top=make('div','wl-context');
  disclosure(top,side,'Article navigation',true);rail.prepend(top);
 }
 // The current article's contents and evidence come first. Move the original
 // related-concept links outside the navigation disclosure to the end of the rail.
 // Preserve a mobile Contents fallback for Focus mode, where the rail is hidden.
 const related=side?.querySelector(':scope > .other:has(nav.concept-nav)');
 if(related){
  const mobile=document.querySelector('.article-flow .mobile-toc');
  if(mobile&&!mobile.querySelector('.other'))mobile.append(related.cloneNode(true));
  related.classList.add('wl-related-concepts');
  rail.append(related);
 }
 // The reader owns its opening illustration. Keep this rail for navigation
 // and research only, including the independently composed editorial pilot.
}
// The public anthology is also the source of the homepage rotation.
// Keep a small fallback for offline visits and a failed anthology request.
const fallback=[
 ["Monks, in the Dhamma I have taught so well, made plain, open and manifest, free of patchwork, all those who have even a little faith and affection for me are destined for heaven.", "MN 22:47.2 · EBS translation", "https://suttacentral.net/mn22/pli/ms#47.2"],
 ["Faith, rapture, mind and mindfulness — none of these turn away from Gotama’s teaching. In whatever direction the one of vast wisdom goes, in that very direction I bow.", "Snp 5.19:13.1 · EBS translation", "https://suttacentral.net/snp5.19/pli/ms#13.1"],
 ["Whatever a mendicant repeatedly thinks about and considers, in that direction the mind inclines.", "MN 19:6.1 · EBS translation", "/texts/mn19.html#inclination"]
];
async function quotations(){
 const response=await fetch('/quotations.html',{signal:window.AbortSignal?.timeout?.(10000)});
 if(!response.ok)throw Error('Quotation list unavailable');
 const doc=new DOMParser().parseFromString(await response.text(),'text/html');
 const entries=[...doc.querySelectorAll('.quotes figure')].filter(item=>item.querySelector('figcaption a')?.textContent.includes('EBS translation'));
 if(!entries.length)throw Error('Empty quotation list');
 return entries.map(item=>{
  const a=item.querySelector('figcaption a');
  return [item.querySelector('blockquote').textContent,a.textContent,a.getAttribute('href')];
 });
}

function homeQuote(){
 const box=make('div','wl-quote'),button=make('button','wl-next-quote'),source=make('a');
 box.dataset.ebsQuoteLocalized='';
 box.setAttribute('data-no-pali-lookup','');
 button.type='button';
 button.title='Show next quotation';
 button.setAttribute('aria-describedby','wl-quote-action');
 const hint=make('span','wl-sr','Show next quotation');
 hint.id='wl-quote-action';
 const current=make('div');
 current.setAttribute('aria-live','polite');
 current.setAttribute('aria-atomic','true');
 current.append(button,source,hint);
 const browse=link('/quotations.html','Browse quotations');
 box.append(current,browse);
 // Draw uniformly from the remaining sources. New anthology entries join
 // the current round automatically, even if its display order changes.
 const key='ebs-sutta-quote-round-v2';
 let round={seen:[],last:null};
 let entries, selected, svStrings=null, svLoading=null;
 const norm=value=>value.replace(/\s+/gu,' ').trim();
 function language(){
  const active=document.documentElement.dataset.ebsReaderLanguage;
  if(active==='sv'||active==='en')return active;
  const requested=new URLSearchParams(location.search).get('lang');
  if(requested==='sv'||requested==='en')return requested;
  try{return localStorage.getItem('ebs.reader.language')==='sv'?'sv':'en'}catch{return 'en'}
 }
 function paint(){
  const swedish=language()==='sv';
  box.lang=swedish?'sv':'en';
  button.title=hint.textContent=swedish?'Visa nästa citat':'Show next quotation';
  browse.textContent=swedish?'Bläddra bland citaten':'Browse quotations';
  if(!selected)return;
  const [text,credit,url]=selected;
  const translated=swedish&&svStrings?.[norm(text)];
  button.lang=translated?'sv':'en';
  source.lang=translated?'sv':'en';
  button.textContent='“'+(translated||text)+'”';
  source.textContent=translated?(svStrings[norm(credit)]||credit.replace('EBS translation','EBS studieöversättning')):swedish?credit+' · Engelsk text':credit;
  source.href=url;
 }
 function updateLanguage(){
  paint();
  if(language()!=='sv'||svStrings||svLoading)return;
  svLoading=fetch('/assets/language/sv/quotations.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Swedish quotations unavailable');return response.json()}).then(pack=>{svStrings=pack.strings||{};paint()}).catch(()=>{svLoading=null;paint()});
 }
 document.addEventListener('ebs-reader-language',updateLanguage);
 // Support older cached shared-language shells that set the preference attribute without an event.
 new MutationObserver(updateLanguage).observe(document.documentElement,{attributes:true,attributeFilter:['data-ebs-reader-language']});
 function render(){
  try{
   const saved=JSON.parse(localStorage.getItem(key));
   if(Array.isArray(saved?.seen))round=saved;
  }catch{} // In private browsing the in-memory round still works.
  const seen=new Set(round.seen);
  let choices=entries.filter(([, ,url])=>!seen.has(url));
  if(!choices.length){
   // A failed request must not erase progress through the full anthology.
   if(entries!==fallback)round.seen=[];
   choices=entries;
  }
  if(choices.length>1)choices=choices.filter(([, ,url])=>url!==round.last);
  selected=choices[Math.floor(Math.random()*choices.length)];
  const url=selected[2];
  round.last=url;
  if(!round.seen.includes(url))round.seen.push(url);
  try{localStorage.setItem(key,JSON.stringify(round))}catch{}
  updateLanguage();
 }
 async function load(){
  button.disabled=true;
  try{entries=await quotations()}catch{entries=fallback}
  render();
  button.disabled=false;
 }
 button.addEventListener('click',()=>entries===fallback?load():render());
 updateLanguage();
 load();
 return box;
}
// Individual Textual Studies. Other text pages retain the grove.
const themeArt = new Map([
 ["/self-making-and-the-path-to-liberation.html","Symbolic sepia drawing of a quiet woodland path and a fallen leaf floating freely downstream."],
 ["/one-path-many-perspectives.html","Symbolic drawing of a mound of earth approached by four paths at a crossroads."],
 ["/speech-in-early-buddhism.html","Symbolic illustration of two cross-legged monastics in a grove, one speaking gently with an open hand and the other listening quietly."],
 ["/rethinking-the-threefold-training.html","A renunciant seated cross-legged beneath a mature tree beside a quiet path, in fine sepia ink and wash."],
 ["/ethical-purification-in-early-buddhism.html","Symbolic drawing of a seated man offering a bowl of water to a weary traveller beneath a broad, mature tree, while a deer drinks nearby."],
 ['/from-the-gross-to-the-subtle.html', 'A gold washer carefully separates stones and finer sediment from gold in a shallow pan beside a stream; inspired by AN 3.101'],
 ['/vinaya-ethical-purification.html', 'Two monks sit respectfully in conversation, symbolizing acknowledgment of a fault and guidance in continued training'],
 ['/hearing-dhamma-stream-entry.html', 'An illustration inspired by MN 56: Upāli sits respectfully before the Buddha, listening to the Dhamma'],
 ['/ethical-purification-to-jhana.html', 'A meditating monk and an opening lotus symbolize joy as ill will subsides'],
 ['/lay-teachings.html', 'Two lay practitioners offer food together'],
 ['/women-in-early-buddhism.html', 'A Buddhist nun teaches a laywoman'],
 ['/rejected-views.html', 'Two wandering teachers exchange views'],
 ['/faq.html', 'A layman asks an elder a question'],
 ['/buddhas-world.html', 'A ferry, a village and a bodhi tree evoke the landscape of the discourses']
]);
const suttaArt = new Map([
 ["mn25","Fine sepia linework of deer leaving a patch of grass in a quiet clearing."],
 ["dn13","Symbolic fine-line drawing of a conch trumpet, illustrating the simile of the sound reaching the four directions."],
 ["mn24","Fine sepia linework of an empty wooden relay chariot by a quiet path."],
 ["mn23","Fine sepia linework of a natural termite mound with sparse grass and open ground."],
 ["mn22","Fine sepia illustration of a simple raft of tied branches and grass left beside the river after crossing."],
 ["mn21","Fine sepia illustration of a tended sala grove: straight saplings, an earthenware watering vessel and a pruned branch."],
 ["mn18","Fine sepia drawing of a honeyed sweet and a broken piece on a shallow earthenware dish, evoking the honey-ball simile."],
 ["dn12","Symbolic fine-line drawing of two fields, one cultivated and one neglected, with a hoe."],
 ["dn11","Symbolic drawing of a shore-seeking bird returning to a sailing vessel."],
 ["mn17","Fine sepia drawing of a thatched woodland shelter with a bowl, folded cloth and a path, evoking the choice of a suitable residence."],
 ["mn16","Fine sepia drawing of a hen tending eggs and a chick emerging from its shell, illustrating the cultivation of conditions in MN 16."],
 ["mn15","Fine sepia drawing of a polished mirror and a bowl of clear water, evoking the simile of ethical self-examination."],
 ["mn13","Fine sepia drawing of the setting sun beside a rocky ridge with a long shadow, evoking the simile of remorse in MĀ 99 and T 53."],
 ["dn10","Symbolic drawing of a bird in flight carrying only its wings, representing contentment in the gradual training."],
 ["mn12","Fine sepia drawing of a clear lotus pond with trees and reeds, evoking the simile of release."],
 ["dn9","Symbolic drawing of a clay milk jug and four bowls, representing the progressive transformations in the milk simile."],
 ["mn11","Fine sepia drawing of a seated Asiatic lion with its mouth open, symbolizing the lion’s roar."],
 ["mn10","Fine sepia illustration of a two-mouthed grain bag and distinct kinds of grain, representing discernment of bodily parts."],
 ["mn9","Symbolic botanical drawing of a young plant with visible branching roots, representing the roots of skillful action."],
 ["dn8","Symbolic drawing of a resting lion in profile on open white paper, representing the lion’s roar."],
 ["dn7","Symbolic drawing of a simple wooden bowl and two empty woven reed mats."],
 ["mn8","Symbolic illustration of a smooth footpath passing beside a rough, stony route."],
 ["mn7","Symbolic illustration of stained and clean cloth beside a bowl of dye."],
 ["mn6","Symbolic illustration of a woven mat and folded ochre cloth beneath a tree beside a quiet pool."],
 ["mn5","Symbolic illustration of a dusty and a clean bronze vessel resting beside one another."],
 ["dn6","Symbolic drawing of an empty wooden seat beside a peaked-roof woodland hall beneath a mature tree."],
 ["mn4","Symbolic illustration of a quiet forest clearing, fallen twig and leaves, and an empty forest dwelling."],
 ["mn3","Symbolic drawing of a simple alms bowl, a folded robe and two separate paths on a forest floor, evoking the choice of Dhamma over material gain."],
 ["mn2","Symbolic White Lotus drawing of a folded robe, alms bowl, leaf shelter and simple medicine beneath a tree, representing the four monastic requisites."],
 ["mn1","Symbolic White Lotus drawing of an earthen bowl resting on an open palm beneath a mature sāla tree, suggesting knowing without grasping."],
 ["an6.62","Symbolic pen drawing of a fire fed with dry grass, glowing embers isolated on stone, and cold extinguished coals."],
 ["dn5","Symbolic White Lotus drawing of cattle and goats grazing freely in open grassland, recalling the release of the animals by Kūṭadanta."],
 ["sn46.6","Symbolic White Lotus drawing of a monk seated cross-legged beneath a mature leafy tree, reflecting in solitude."],

 ["mn52","Symbolic illustration of a dwelling with open doors, recalling the simile of escape from a burning house."],
 ["mn106","Symbolic illustration of a monk seated cross-legged beneath a mature tree beside a quiet river."],
 ["sn42.13","Symbolic illustration of a monk and a layman seated in conversation beneath a mature leafy tree."],
 ['dn4', 'Soṇadaṇḍa discusses ethics and wisdom with the seated Buddha beside Gaggarā Lotus Pond'],
 ['dn3', 'Pokkharasāti respectfully visits the seated Buddha in the forest near Icchānaṅgala'],
 ['dn2', 'King Ajātasattu respectfully visits the seated Buddha and mendicants in Jīvaka’s Mango Grove'],
 ['dn1', 'A fine-meshed net lies across a small pond with fish, illustrating the net of views in DN 1'],
 ['sn42.8', 'A man blows a conch shell across an open plain towards a village'],
 ['an10.219', 'A laywoman looks over a wide river valley, symbolising goodwill extending in every direction'],
 ['an3.100', 'A hand holds a lump of salt above a small cup beside the broad Ganges'],
 ['mn86', 'Aṅgulimāla kneels before the Buddha beside his discarded sword, bow and arrows'],
 ['sn55.21', 'Oil rising through water as the fragments of a broken clay jar sink'],
 ['an10.2', 'A boat and a distant shore symbolize the crossing'],
 ['an3.87', 'Three steps and an open gate symbolize the three trainings'],
 ['mn74', 'A palm fan rests at the entrance to a cave'],
 ['mn151', 'A monk walks on his alms round near a village'],
 ['an6.10', 'A seated layman and a garlanded deva on a cloud symbolize recollection of the devas'],
 ['mn113', 'Two matching bowls on a folded robe symbolize freedom from comparison'],
 ['mn14', 'Mahānāma asks the Buddha why desire still arises'],
 ['sn48.10', 'Ripening rice symbolizes the cultivation of the faculties'],
 ['mn19', 'A cowherd watches over two grazing cattle'],
 ['mn20', 'A wooden mallet and pegs illustrate the simile of replacing a peg'],
 ['mn39', 'Three lotus buds rise above ripples in a pond'],
 ['mn44', 'The nun Dhammadinnā explains the teaching to Visākha'],
 ['mn56', 'A householder spoons food into a monk’s bowl'],
 ['mn60', 'A thorny twig and a flowering sprig symbolize a choice between views'],
 ['mn78', 'A woodworking adze rests on a plank among curled shavings'],
 ['mn117', 'A wooden wheel with eight straight spokes symbolizes the noble eightfold path'],
 ['mn135', 'Two hands offer a bowl of rice'],
 ['mn137', 'A horse trainer leads a horse'],
 ['mn140', 'Earthenware vessels recall the setting in a potter’s workshop'],
 ['sn35.95', 'An elderly monk and a singing bird illustrate the experience of hearing'],
 ['sn36.7', 'A woven bed, a water jar and a cup evoke the sick ward'],
 ['sn47.10', 'Two nuns in conversation'],
 ['an3.65', 'The Buddha speaks to the Kālāmas'],
 ['an5.176', 'A bowl of rice, folded robes and a medicinal herb represent the householder’s gifts'],
 ['an5.57', 'A lotus bud, an open flower and a wilting bloom symbolize the changes of life'],
 ['an6.63', 'A butterfly approaches fragrant blossoms, a symbol of sensory attraction'],
 ['an9.41', 'A figure looks across a precipice, illustrating how renunciation can appear to Tapussa'],
 ['an11.12', 'A monk sews a robe beside a stack of folded cloth'],
]);
// One family layout for generated and hand-authored language pages. Active
// reading controls are moved, never cloned, so preferences and listeners survive.
function paliLanguageRail(path){
 const body=document.body,main=document.querySelector('main');
 if(!main)return;
 if(path==='/pali/study/'){
  document.querySelector('#rail-head')?.after(artwork('manuscript'));
  return; // the workspace owns its live right pane and mobile word sheet
 }
 const existing=body.querySelector(':scope > .wl-rail');
 if(existing){
  body.classList.add('pali-background-context');
  if(!existing.querySelector('.wl-art'))existing.prepend(artwork('manuscript'));
  return; // the two sourced background articles already have their own contents
 }
 const isFormula=path.startsWith('/pali/pericopes/')&&path!=='/pali/pericopes/';
 const kind=isFormula?'formula':({
  '/pali/':'overview','/pali/alphabet.html':'alphabet','/pali/inflections/':'inflections',
  '/pali/vocabulary/':'vocabulary','/pali/pericopes/':'formula-index'
 })[path];
 if(!kind)return;
 body.classList.add('wl-hub','pali-context-page');
 body.dataset.paliLayout=kind;
 const rail=make('aside','wl-rail pali-context-rail');
 rail.setAttribute('aria-label','Study resources');rail.setAttribute('data-no-pali-lookup','');
 rail.append(artwork('manuscript'));
 const targets=[];
 function target(selector,title,id){
  const element=main.querySelector(selector);
  if(!element)return;
  if(!element.id)element.id=id;
  targets.push(link('#'+element.id,title));
 }
 if(kind==='overview'){
  for(const s of main.querySelectorAll('section[id]')){
   const h=s.querySelector('h2');if(h)target('#'+s.id,h.textContent.trim(),s.id);
  }
 }else if(kind==='alphabet'){
  for(const [id,title] of [['alphabet','Alphabet at a glance'],['vowels','Vowels'],['consonants','Consonants'],['other','Other consonants'],['reading','Reading practice'],['sources','Sources and scope']])target('#'+id,title,id);
 }else if(kind==='inflections'){
  target('#settings-title','Choose what to practise','settings-title');
  target('#table-title','Inflection tables','table-title');
  target('#lifetime','Progress on this device','lifetime');
  target('#sources','Sources and limitations','sources');
 }else if(kind==='vocabulary'){
  target('#vocabApp','Vocabulary practice','vocabApp');
  target('#mnPanel','Sutta reading readiness','mnPanel');
  target('details:has(#search)','Browse vocabulary','pali-vocabulary-browse');
  target('details:has(#cloudStatus)','Backup and progress','pali-vocabulary-backup');
  target('#methodology','Study method and sources','methodology');
 }else if(isFormula){
  target('#passage','Read the passage','passage');
  target('.pc-vocabulary','Vocabulary','pali-formula-vocabulary');
  target('h2','Flashcards','pali-formula-flashcards');
 }else if(kind==='formula-index'){
  target('#pcOrder','Arrange pericopes','pcOrder');
 }
 if(targets.length)studyContents(rail,true,...targets);
 const contents=rail.querySelector('.wl-study-contents');
 if(contents)contents.classList.add('pali-local-contents');
 let contentsPlace;
 if(contents){
  contentsPlace=make('div','pali-contents-slot');
  const heading=main.querySelector('h1'),hero=heading?.closest('.vocab-hero,.concept-masthead');
  if(hero)hero.after(contentsPlace);
  else if(heading){
   const next=heading.nextElementSibling;
   (next?.tagName==='P'?next:heading).after(contentsPlace);
  }else main.prepend(contentsPlace);
 }
 const toolbar=isFormula?main.querySelector('.pc-reading-controls'):null;
 let toolbarPlace;
 if(toolbar){
  toolbarPlace=make('div','pali-reading-controls-slot');
  toolbar.before(toolbarPlace);
  rail.insertBefore(toolbar,contents||null);
 }
 const related=kind==='overview'?
  [['/pali/study/#course','Guided course'],['/pali/study/#studio','Sutta Reading'],['/pali/study/#home','My Pāli Studies']]:
  isFormula||kind==='formula-index'?
  [['/pali/pericopes/','All pericopes and formulas'],['/pali/study/#studio','Sutta Reading'],['/pali/vocabulary/','Vocabulary practice'],['/pali/','Pāli Language Studies']]:
  [['/pali/study/#course','Guided course'],['/pali/study/#studio','Sutta Reading'],['/pali/inflections/','Inflections'],['/pali/vocabulary/','Vocabulary'],['/pali/alphabet.html','Alphabet & pronunciation'],['/pali/','Pāli Language Studies']];
 group(rail,'Further study',...related.filter(([url])=>url!==path).map(([url,title])=>link(url,title)));
 body.append(rail);
 const wide=matchMedia('(min-width:1180px)');
 const place=()=>{
  const desktop=wide.matches&&!body.classList.contains('ps-focus');
  if(contents&&contentsPlace){
   const destination=desktop?rail:contentsPlace;
   if(contents.parentElement!==destination){
    if(desktop)rail.insertBefore(contents,rail.querySelector('.wl-group:not(.pali-local-contents)'));
    else destination.append(contents);
   }
  }
  if(toolbar&&toolbarPlace){
   const destination=desktop?rail:toolbarPlace;
   if(toolbar.parentElement!==destination){
    if(desktop)rail.insertBefore(toolbar,contents?.parentElement===rail?contents:rail.querySelector('.wl-group'));
    else destination.append(toolbar);
   }
  }
 };
 wide.addEventListener('change',place);
 new MutationObserver(place).observe(body,{attributes:true,attributeFilter:['class']});
 place();
 const reveal=()=>{
  const selected=document.getElementById(location.hash.slice(1));
  if(selected?.tagName==='DETAILS')selected.open=true;
  for(const a of targets){
   const el=document.getElementById(a.hash.slice(1));
   // A gated exercise/readiness panel is not a blank link while unavailable.
   const hidden=!!el?.closest('[hidden]');
   if(a.hidden!==hidden)a.hidden=hidden;
   if(a.hash===location.hash)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
  }
 };
 new MutationObserver(reveal).observe(main,{subtree:true,attributes:true,attributeFilter:['hidden']});
 window.addEventListener('hashchange',reveal);reveal();
}

export function decorate(path,language){
 const body=document.body,section=siteCurrent(path);
 const home=path==='/',study=section==='/concepts.html',text=path.startsWith('/texts/');
 body.dataset.branch ||= study?'bodhi':language||text||home||section==='/thematic-studies.html'?'lotus':'blossom';
 const art=home?'lotus':study?'bodhi':language||section==='/research.html'||section==='/texts/library.html'?'manuscript':'grove';
 const dhpOverview=path==='/dhammapada.html',dhpReader=path==='/dhammapada-study.html',dhpVocab=path==='/dhammapada-vocabulary.html';
 if(language&&path.startsWith('/pali/')){paliLanguageRail(path);return}
 const conceptLanding=study&&conceptArt.has(path.match(/^\/study\/([a-z0-9-]+)\/(?:index\.html)?$/)?.[1]);
 if(body.classList.contains('concept-article-page')){concept();return}
 if(language)body.classList.add('wl-hub');
 const rail=make('aside','wl-rail');rail.setAttribute('aria-label','Study resources');rail.setAttribute('data-no-pali-lookup','');
 // Dhammapada: consistent study rails, but do not compete with the live
 // verse settings. All controls remain the original DOM nodes.
 if(dhpOverview||dhpReader||dhpVocab){
  rail.classList.add('dhp-context-rail');
  rail.append(artwork('manuscript'));
  const vocabUrl='/dhammapada-vocabulary.html',readerUrl='/dhammapada-study.html';
  const chapterOrder=readerUrl+'#vagga-practice';
  if(dhpOverview){
   studyContents(rail,true,link('#study-and-memorization','Study & Memorization'),link('#chapter-register','Chapter register'),link('#study-project','About the study project'));
   group(rail,'Study tools',link(readerUrl+'#kap1','Read the first chapter'),link(vocabUrl,'Vocabulary practice'),link(chapterOrder,'Practice chapter order'));
  }else if(dhpReader){
   group(rail,'Study navigation',link('/dhammapada.html','Dhammapada overview'),link('#home','All chapters'),link(vocabUrl,'Vocabulary practice'),link('#vagga-practice','Practice chapter order'));
   const landingLinks=make('div','wl-group dhp-landing-links');
   landingLinks.append(make('div','ps-label','Study resources'),link('#dhp-chapter-list','Chapter list'),link('#dhp-study-guide','How to study'),link('#dhp-audio-library','Personal audio library'),link('#dhp-sources','Sources and attribution'));
   rail.append(landingLinks);
   const readingDetails=document.querySelector('#dhp-reading-settings>details');
   let chapterPicker;
   if(readingDetails){
    const navigation=make('div','dhp-chapter-navigation');
    const label=make('label','','Chapter');
    chapterPicker=make('select','');chapterPicker.id='dhp-chapter-picker';chapterPicker.setAttribute('aria-label','Choose a chapter');
    for(const a of document.querySelectorAll('#home nav a[href^="#kap"]')){
     const option=make('option','',a.textContent.trim().replace(a.querySelector('small')?.textContent||'','').trim());
     option.value=a.hash;chapterPicker.append(option);
    }
    chapterPicker.addEventListener('change',()=>{location.hash=chapterPicker.value});
    label.append(chapterPicker);
    navigation.append(label,link('#home','All chapters'),link(vocabUrl,'Vocabulary practice'),link('/dhammapada.html','Dhammapada overview'));
    readingDetails.append(navigation);
   }
   const showReaderRail=()=>{
    const chapter=!!document.querySelector('.chapter:target'),practice=!!document.querySelector('#vagga-practice:target');
    rail.hidden=chapter;
    landingLinks.hidden=chapter||practice;
    body.classList.toggle('wl-hub',!chapter);
    if(chapterPicker&&chapter)chapterPicker.value=location.hash;
    for(const a of rail.querySelectorAll('a[href^="#"]')){
     if(a.hash===(location.hash||'#home'))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    }
   };
   window.addEventListener('hashchange',showReaderRail);showReaderRail();
  }else{
   studyContents(rail,true,link('#dhp-flashcards','Flashcards'),link('#grammarPractice','Grammar practice'),link('#reverse','English → Pāli'),link('#cloze','Verse gap practice'),link('#dashboard','Learning statistics'));
   group(rail,'Dhammapada',link(readerUrl,'All chapters'),link(chapterOrder,'Practice chapter order'),link('/dhammapada.html','Overview'));
   const management=document.querySelector('#dhp-study-management');
   const main=document.querySelector('main');
   if(management&&main){
    const wide=matchMedia('(min-width:981px)');
    const place=()=>{const destination=wide.matches&&!body.classList.contains('ps-focus')?rail:main;if(management.parentElement!==destination)destination.append(management)};
    wide.addEventListener('change',place);
    new MutationObserver(place).observe(body,{attributes:true,attributeFilter:['class']});
    place();
   }
  }
  // Fragment links to study help or a practice disclosure should reveal it.
  const reveal=()=>{const target=document.getElementById(location.hash.slice(1));if(target?.tagName==='DETAILS')target.open=true};
  window.addEventListener('hashchange',reveal);reveal();
  group(rail,'Further study',link('/pali/study/#course','Guided course'),link('/pali/study/#studio','Sutta Reading'),link('https://dpdict.net/','Digital Pāḷi Dictionary'));
  body.append(rail);
  return;
 }
 const id=path.match(/^\/texts\/([a-z0-9._-]+)\.html$/)?.[1];
 const themePath=body.dataset.themeStudy||path;
 const thematic=themeArt.has(themePath);
 const historyFigure=(section==='/history/'||path.startsWith('/going-forth/'))&&document.querySelector('main .history-hero .history-illustration');
 const hero=thematic ? document.querySelector('main .ts-hero,main .faq-hero,.world-shell .world-hero')
   : suttaArt.has(id)&&document.querySelector('main .ts-hero');
 if(historyFigure){
  const historyHero=document.querySelector('main .history-hero');
  const narrow=matchMedia('(max-width:980px)');
  const placeHistoryArt=()=>{
   if(narrow.matches)historyHero.append(historyFigure);
   else rail.prepend(historyFigure);
  };
  narrow.addEventListener('change',placeHistoryArt);
  placeHistoryArt();
 }else if(hero){
  const illustration=artwork(thematic?'themes/'+themePath.slice(1,-5):'suttas/'+id);
  illustration.alt=thematic?themeArt.get(themePath):suttaArt.get(id);
  illustration.width=540;
  illustration.height=360;
  illustration.style.maskImage='none';
  const narrow=matchMedia('(max-width:980px)');
  const placeArt=()=>{
   if(narrow.matches)hero.append(illustration);
   else rail.prepend(illustration);
  };
  narrow.addEventListener('change',placeArt);
  placeArt();
 }else if(!conceptLanding&&!body.classList.contains('early-path-hub'))rail.append(artwork(art));
 // Discovery layouts (home and collection pages) supply a CSS chevron.
 const railArrow=''; // Navigation chevrons are supplied by the common CSS.
 const guide=link('/project-guide.html','Read the project guide'+railArrow);
 if(home){
  rail.append(homeQuote());
  group(rail,'New to EBS?',make('h3','','Where to begin'),make('p','','Find out how the studies connect and how to check the sources.'),guide);
  document.querySelector('.home-hero>p')?.after(artwork(art));
 }else{
  const links=new Map();
  const curated=document.querySelector('main .ts-reading-layout > .ts-rail');
  const archive=path==='/concepts-archive.html';
  if(text&&!curated)for(const a of document.querySelectorAll('main a[href*="suttacentral.net/"]')){
   const id=a.pathname.split('/')[1];if(!/^[a-z]+\d+[.\d-]*$/i.test(id)||links.has(id))continue;
   links.set(id,link('https://suttacentral.net/'+id,id.toUpperCase().replace(/^MA/,'MĀ').replace(/(\D)(\d)/,'$1 $2') + railArrow));
   if(links.size===5)break;
  }
  if(links.size)group(rail,'Source texts',...links.values());
  const expandableContents=section==='/texts/library.html'||section==='/texts/sutta-studies.html'||section==='/thematic-studies.html'||section==='/history/'||path.startsWith('/going-forth/')||thematic||body.classList.contains('sutta-study-page');
  const nav=document.querySelector('main .ts-reading-nav,main .history-contents nav');
  if(nav&&nav.querySelector('a'))studyContents(rail,expandableContents,...Array.from(nav.querySelectorAll('a'),a=>a.cloneNode(true)));
  else if(!archive){
   const items=[];
   for(const h of document.querySelectorAll('main h2,.guide-shell h2,.text-shell h2,.world-shell h2,.home-shell h2')){
    const id=h.id||h.closest('section[id]')?.id;
    if(id&&h.textContent.trim()&&!items.some(a=>a.hash==='#'+id))items.push(link('#'+id,h.textContent.trim()));
    if(items.length===8)break;
   }
   if(items.length)studyContents(rail,expandableContents,...items);
  }
  if(curated)rail.append(curated);
  if(!links.size&&!curated){
   const related=['/concepts.html','/texts/sutta-studies.html','/texts/dhamma-path.html'];
   const destinations=siteSections.flatMap(([, ...entries])=>entries)
     .filter(([url])=>related.includes(url)&&url!==path)
     .map(([url,label])=>link(url,label+railArrow));
   group(rail,'Further study',...destinations);
  }
  if(study){
   const legacy=document.querySelector('body>.wiki-sidebar');
   if(legacy||conceptLanding){
    const attach=()=>{if(body.classList.contains('concept-article-page')){rail.remove();concept();return true}};
    const observer=new MutationObserver(()=>{if(attach())observer.disconnect()});
    observer.observe(body,{attributes:true,attributeFilter:['class']});
    if(legacy&&(archive||path==='/study/vitakka-vicara/'||!/^\/study\/[^/]+\/$/.test(path)))collection(rail,legacy,archive?'Archive navigation':'Collection navigation');
   }
  }
 }
 if(!language)group(rail,'Study Pāli',link('/pali/study/#course','Guided course'+railArrow),link('/pali/study/#studio','Sutta Reading'+railArrow),link('/pali/vocabulary/','Flashcards'+railArrow));
 if(home){
  const narrow=matchMedia('(max-width:980px)');
  const place=()=>{
   const footer=document.querySelector('.home-footer');
   if(narrow.matches&&footer)footer.before(rail);
   else body.append(rail);
  };
  narrow.addEventListener('change',place);
  place();
 }else body.append(rail)
}

