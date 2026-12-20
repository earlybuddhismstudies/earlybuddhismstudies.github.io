export const flower='<svg class="flower" viewBox="0 0 62 48" stroke-width="1.25" aria-hidden="true"><path d="M31 38Q12 26 31 3Q50 26 31 38Z M31 38Q10 38 9 12Q18 14 22 21 M31 38Q52 38 53 12Q44 14 40 21 M31 38Q13 45 2 24L12 26 M31 38Q49 45 60 24L50 26 M19 43Q31 46 43 43 M31 38V21"/></svg>';
export const siteSections=[
 ['', ['/','Home']],
 ['Study the Dhamma',['/texts/dhamma-path.html','The Early Buddhist Path','book'],['/texts/sutta-studies.html','Sutta Studies'],['/concepts.html','Pāli Concept Studies'],['/thematic-studies.html','Thematic Studies'],['/research.html','Research Findings']],
 ['Pāli Language Studies',['/pali/','Overview','alpha'],['/pali/study/#course','Guided Course'],['/pali/study/#studio','Sutta Reading']],
 ['Project',['/project-guide.html','Project Guide','pages'],['/about.html','About EBS']]
];
export function siteCurrent(p){
 if(p.startsWith('/pali/')||p.startsWith('/dhammapada'))return '/pali/';
 if(p.startsWith('/study/')||p==='/concepts-archive.html')return '/concepts.html';
 if(p.startsWith('/texts/') && p!=='/texts/dhamma-path.html')return '/texts/sutta-studies.html';
 if(/^\/(buddha|people|world-|rejected-|women-|lay-|faq)/.test(p))return '/thematic-studies.html';
 return p;
}
function make(tag,cls,txt){
 const el=document.createElement(tag);el.className=cls||'';if(txt)el.textContent=txt;return el;
}
function link(url,title){const a=make('a','',title);a.href=url;return a}
function artwork(name){
 const img=make('img','wl-art');img.alt='';img.src='/assets/lotus/'+name+'.webp'+(name.startsWith('suttas/')?'?v=open-2':'');return img
}
function group(parent,title,...items){
 const section=make('div','wl-group');section.append(make('div','ps-label',title),...items);parent.append(section);
}
function disclosure(parent,item,title){
 if(!item)return;
 const d=make('details','wl-details');d.append(make('summary','',title),item);parent.append(d)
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
function concept(){
 const rail=document.querySelector('.wrap .evidence-rail');
 if(!rail||rail.querySelector('.wl-art'))return;
 const side=document.querySelector('.wrap>.sidebar');
 const top=make('div','wl-context');top.append(artwork('bodhi'));
 disclosure(top,side,'Article navigation');rail.prepend(top);
}
// The public anthology is also the source of the homepage rotation.
// Keep a small fallback for offline visits and a failed anthology request.
const fallback=[
 ['In this teaching thus well-explained, those who have a degree of faith and love for me are all bound for heaven.','MN 22:47.2 · Bhikkhu Sujato','https://suttacentral.net/mn22/en/sujato#47.2'],
 ['My faith and joy and intent and mindfulness never stray from Gotama’s teaching. I bow to whatever direction the one of vast wisdom heads.','Snp 5.19:13.1 · Bhikkhu Sujato','https://suttacentral.net/snp5.19/en/sujato#13.1'],
 ['Whatever a mendicant repeatedly thinks about and considers, in that direction the mind inclines.','MN 19:6.1 · EBS','/texts/mn19.html#inclination']
];
async function quotations(){
 const response=await fetch('/quotations.html');
 if(!response.ok)throw Error('Quotation list unavailable');
 const doc=new DOMParser().parseFromString(await response.text(),'text/html');
 const entries=[...doc.querySelectorAll('.quotes figure[data-order]')].sort((a,b)=>a.dataset.order-b.dataset.order);
 if(!entries.length)throw Error('Empty quotation list');
 return entries.map(item=>{
  const a=item.querySelector('figcaption a');
  return [item.querySelector('blockquote').textContent,a.textContent,a.getAttribute('href')];
 });
}

function homeQuote(){
 const box=make('div','wl-quote'),button=make('button','wl-next-quote'),source=make('a');
 button.type='button';
 button.title='Show next quotation';
 button.setAttribute('aria-describedby','wl-quote-action');
 const hint=make('span','wl-sr','Show next quotation');
 hint.id='wl-quote-action';
 const current=make('div');
 current.setAttribute('aria-live','polite');
 current.setAttribute('aria-atomic','true');
 current.append(button,source,hint);
 box.append(current,link('/quotations.html','Browse quotations →'));
 const key='ebs-sutta-quote-v1';
 let index=0;
 try{index=Number(sessionStorage.getItem(key))}catch{index=Number(history.state?.ebsQuote)}
 if(!Number.isSafeInteger(index)||index<0)index=0;
 let entries=fallback;
 function render(){
  const [text,credit,url]=entries[index%entries.length];
  button.textContent='“'+text+'”';
  source.textContent=credit;
  source.href=url;
  try{sessionStorage.setItem(key,String(index+1))}
  catch{try{history.replaceState({...history.state,ebsQuote:index+1},'')}catch{}}
 }
 button.addEventListener('click',()=>{index++;render()});
 if(index===0)render();
 else button.disabled=true;
 quotations().then(list=>{entries=list}).catch(()=>{}).finally(()=>{
  button.disabled=false;
  render();
 });
 return box;
}
// Individual Sutta Studies. Other text pages retain the grove.
const suttaArt = new Map([
 ['mn86', 'Aṅgulimāla kneels before the Buddha with his weapons abandoned on the forest path'],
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
 ['an5.57', 'A lotus bud, an open flower and a wilting bloom symbolize the changes of life'],
 ['an6.63', 'A butterfly approaches fragrant blossoms, a symbol of sensory attraction'],
 ['an9.41', 'A figure looks across a precipice, illustrating how renunciation can appear to Tapussa'],
 ['an11.12', 'A monk sews a robe beside a stack of folded cloth'],
]);
export function decorate(path,language){
 const body=document.body,section=siteCurrent(path);
 const home=path==='/',study=section==='/concepts.html',text=path.startsWith('/texts/');
 body.dataset.branch ||= study?'bodhi':language||text||home||section==='/thematic-studies.html'?'lotus':'blossom';
 const art=home?'lotus':study?'bodhi':language||section==='/research.html'?'manuscript':'grove';
 if(language&&path!=='/pali/'){
   const head=document.querySelector('#rail-head');
   if(head)head.after(artwork(art));
   else document.querySelector('main h1,.hub h1')?.before(artwork(art));
   return;
 }
 if(body.classList.contains('concept-article-page')){concept();return}
 if(language)body.classList.add('wl-hub');
 const rail=make('aside','wl-rail');rail.setAttribute('aria-label','Study resources');rail.setAttribute('data-no-pali-lookup','');
 const id=path.match(/^\/texts\/([a-z0-9._-]+)\.html$/)?.[1];
 const hero=suttaArt.has(id)&&document.querySelector('main .ts-hero');
 if(hero){
  const illustration=artwork('suttas/'+id);
  illustration.alt=suttaArt.get(id);
  illustration.width=540;
  illustration.height=360;
  illustration.style.maskImage='none';
  const narrow=matchMedia('(max-width:980px)');
  const placeArt=()=>{
   illustration.style.maxWidth=narrow.matches?'215px':'';
   if(narrow.matches)hero.append(illustration);
   else rail.prepend(illustration);
  };
  narrow.addEventListener('change',placeArt);
  placeArt();
 }else rail.append(artwork(art));
 const guide=link('/project-guide.html','Read the project guide →');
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
   links.set(id,link('https://suttacentral.net/'+id,id.toUpperCase().replace(/^MA/,'MĀ').replace(/(\D)(\d)/,'$1 $2')+' →'));
   if(links.size===5)break;
  }
  if(links.size)group(rail,'Source texts',...links.values());
  const nav=document.querySelector('main .ts-reading-nav');
  if(nav&&nav.querySelector('a'))group(rail,'On this page',...Array.from(nav.querySelectorAll('a'),a=>a.cloneNode(true)));
  else if(!archive){
   const items=[];
   for(const h of document.querySelectorAll('main h2,.guide-shell h2,.text-shell h2,.world-shell h2,.home-shell h2')){
    const id=h.id||h.closest('section[id]')?.id;
    if(id&&h.textContent.trim()&&!items.some(a=>a.hash==='#'+id))items.push(link('#'+id,h.textContent.trim()));
    if(items.length===8)break;
   }
   if(items.length)group(rail,'On this page',...items);
  }
  if(curated)rail.append(curated);
  if(!links.size&&!curated){
   const related=['/concepts.html','/texts/sutta-studies.html','/texts/dhamma-path.html'];
   const destinations=siteSections.flatMap(([, ...entries])=>entries)
     .filter(([url])=>related.includes(url)&&url!==path)
     .map(([url,label])=>link(url,label+' →'));
   group(rail,'Further study',...destinations);
  }
  if(study){
   const legacy=document.querySelector('body>.wiki-sidebar');
   if(legacy){
    const attach=()=>{if(body.classList.contains('concept-article-page')){rail.remove();concept();return true}};
    const observer=new MutationObserver(()=>{if(attach())observer.disconnect()});
    observer.observe(body,{attributes:true,attributeFilter:['class']});
    if(archive||path==='/study/vitakka-vicara/'||!/^\/study\/[^/]+\/$/.test(path))collection(rail,legacy,archive?'Archive navigation':'Collection navigation');
   }
  }
 }
 if(!language)group(rail,'Study Pāli',link('/pali/study/#course','Guided course →'),link('/pali/study/#studio','Sutta Reading →'),link('/pali/vocabulary/','Flashcards →'));
 if(home){
  const narrow=matchMedia('(max-width:980px)');
  const place=()=>{
   const disclosure=document.querySelector('.discovery-disclosure');
   if(narrow.matches&&disclosure)disclosure.before(rail);
   else body.append(rail);
  };
  narrow.addEventListener('change',place);
  place();
 }else body.append(rail)
}
