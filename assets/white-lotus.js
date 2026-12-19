export const flower='<svg class="flower" viewBox="0 0 62 48" stroke-width="1.25" aria-hidden="true"><path d="M31 38Q12 26 31 3Q50 26 31 38Z M31 38Q10 38 9 12Q18 14 22 21 M31 38Q52 38 53 12Q44 14 40 21 M31 38Q13 45 2 24L12 26 M31 38Q49 45 60 24L50 26 M19 43Q31 46 43 43 M31 38V21"/></svg>';
export const siteSections=[
 ['Explore',['/','Home','book'],['/concepts.html','Pāli Concepts'],['/texts/sutta-studies.html','Sutta Studies'],['/texts/dhamma-path.html','The Dhamma Path']],
 ['Research',['/thematic-studies.html','Thematic Studies','layers'],['/research.html','Research Findings'],['/early-buddhist-texts.html','Early Buddhist Texts']],
 ['Language',['/pali/','Pāli Studies','alpha'],['/pali/study/#studio','Sutta Studio']],
 ['Project',['/project-guide.html','Project Guide','pages'],['/about.html','About EBS']]
];
export function siteCurrent(p){
 if(p.startsWith('/study/')||p==='/concepts-archive.html')return '/concepts.html';
 if(/^\/texts\/(?:mn|sn|an|dn|snp|dhp|ud|iti)\d/.test(p))return '/texts/sutta-studies.html';
 if(/^\/(buddha|people|world-|rejected-|women-|lay-|faq)/.test(p))return '/thematic-studies.html';
 return p;
}
function make(tag,cls,txt){
 const el=document.createElement(tag);el.className=cls||'';if(txt)el.textContent=txt;return el;
}
function link(url,title){const a=make('a','',title);a.href=url;return a}
function artwork(name){
 const img=make('img','wl-art');img.alt='';img.src='/assets/lotus/'+name+'.webp';return img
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
export function decorate(path,language){
 const body=document.body,section=siteCurrent(path);
 const home=path==='/',study=section==='/concepts.html',text=path.startsWith('/texts/');
 const art=home?'lotus':study?'bodhi':language||section==='/early-buddhist-texts.html'||section==='/research.html'?'manuscript':'grove';
 if(language&&path!=='/pali/'){
   const head=document.querySelector('#rail-head');
   if(head)head.after(artwork(art));
   else document.querySelector('main h1,.hub h1')?.before(artwork(art));
   return;
 }
 if(body.classList.contains('concept-article-page')){concept();return}
 if(language)body.classList.add('wl-hub');
 const rail=make('aside','wl-rail');rail.setAttribute('aria-label','Study resources');rail.setAttribute('data-no-pali-lookup','');
 rail.append(artwork(art));
 const guide=link('/project-guide.html','Read the project guide →');
 if(home){
  const quote=make('div','wl-quote','“Whatever a mendicant repeatedly thinks about and considers, in that direction the mind inclines.”');
  quote.append(link('/texts/mn19.html','MN 19 · Two Kinds of Thought'));rail.append(quote);
  group(rail,'New to EBS?',make('h3','','Where to begin'),make('p','','Find out how the studies connect and how to check the sources.'),guide);
  const intro=document.querySelector('.home-intro'),bridge=document.querySelector('.discovery-bridge');
  document.querySelector('.home-hero>p')?.after(artwork(art));
  const secondary=document.querySelector('.discovery-secondary');
  if(secondary&&intro&&bridge)secondary.append(intro,bridge);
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
  if(!links.size&&!curated)group(rail,'Further study',link('/concepts.html','Pāli Concept Studies →'),link('/texts/sutta-studies.html','Sutta Studies →'),link('/texts/dhamma-path.html','The Dhamma Path →'));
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
 group(rail,'Study Pāli',link('/pali/study/#course','Guided course →'),link('/pali/study/#studio','Sutta Studio →'),link('/pali/vocabulary/','Flashcards →'));
 body.append(rail)
}
