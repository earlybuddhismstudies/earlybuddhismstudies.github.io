// Unreviewed material is kept outside the signed-off register.
const slug=location.pathname.split('/')[2];
const host=document.getElementById('occurrence-register') ||
    (slug==='sanna' && location.pathname.endsWith('/occurrences.html') && document.querySelector('.concept-masthead'));
const base='/assets/phrase-register/50611511669/';
function node(name,text){
  const n=document.createElement(name);
  if(text!=null)n.textContent=text;
  return n;
}
async function read(path){
  const response=await fetch(base+path+'.json');
  if(!response.ok)throw Error('Missing register');
  return response.json();
}
function normalize(text){
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim();
}
function display(panel,data,supplementary){
  const modes=data.index[slug];
  const info=node('p','Unreviewed candidates · 20 December 2026. Word sequences are normalized. Open a reference to check the original wording, punctuation and context.');
  if(supplementary)info.append(' This search uses a word fragment or a separate two-word expression. Check each link to the concept.');
  const search=node('input');
  search.type='search';
  search.placeholder='Pāli words or reference, e.g. MN 18';
  search.setAttribute('aria-label','Filter by Pāli or source reference');
  const mode=node('select');
  mode.setAttribute('aria-label','Phrase length');
  for(const [key,name] of [['extended','Longer matches'],['anchors','Starting phrases']]){
    const option=node('option',name+' ('+modes[key].length+')');
    option.value=key;
    mode.append(option);
  }
  if(!modes.extended.length){
    mode.value='anchors';
    info.append(' No longer shared wording was found. The starting phrase remains available.');
  }
  const controls=node('div');
  controls.className='pr-controls';
  controls.append(mode,search);
  const status=node('p');
  status.setAttribute('role','status');
  const results=node('div');
  const more=node('button','Show more');
  more.type='button';
  const foot=node('p');
  const method=node('a','Method and coverage');
  method.href='/project-guide.html#extended-phrases';
  foot.append(method,' · Bilara Pāli, Mahāsaṅgīti edition · CC0');
  panel.append(info,controls,status,results,more,foot);
  let rows=[],shown=0;
  function page(){
    for(const id of rows.slice(shown,shown+8)){
      const [key,words,hits]=data.entries[id];
      const item=node('details');
      item.dataset.phrase=key;
      const title=node('summary');
      const pali=node('span',words);
      pali.lang='pi';
      const count=node('small',words.split(' ').length+' words · '+hits.length+' locations');
      title.append(pali,count);
      item.append(title);
      item.addEventListener('toggle',()=>{
        if(!item.open||item.childElementCount>1)return;
        const refs=node('div');
        refs.className='pr-links';
        for(const [idx,start] of hits){
          const ref=data.refs[idx];
          const [uid,segment]=ref.split(':');
          const label=uid.replace(/^([a-z]+)(\d)/,(_,a,n)=>a.toUpperCase()+' '+n);
          const link=node('a',label+':'+segment+' · word '+(start+1));
          link.href='https://suttacentral.net/'+encodeURIComponent(uid)+'/pli/ms#'+encodeURIComponent(segment);
          refs.append(link);
        }
        item.append(refs);
      });
      results.append(item);
      shown++;
    }
    status.textContent=rows.length?('Showing '+shown+' of '+rows.length+' phrases. Expand a phrase for sources.'):'No matching phrases in this list.';
    more.hidden=shown>=rows.length;
  }
  function filter(){
    const term=normalize(search.value);
    const ref=term.replace(/\s/g,'');
    rows=modes[mode.value].filter(id=>{
      if(!term)return true;
      const [,words,hits]=data.entries[id];
      return normalize(words).includes(term)||hits.some(([i])=>(data.refs[i]===ref || data.refs[i].startsWith(ref+':') || data.refs[i].startsWith(ref+'.') || /^[a-z]+$/.test(ref) && data.refs[i].startsWith(ref)));
    });
    results.replaceChildren();
    shown=0;
    page();
  }
  more.onclick=page;
  mode.onchange=filter;
  search.oninput=filter;
  filter();
}
if(host&&!document.getElementById('phrase-candidates')){
  const css=node('link');
  css.rel='stylesheet';
  css.href='/assets/concept-phrase-reader.css';
  document.head.append(css);
  const panel=node('details');
  panel.id='phrase-candidates';
  const title=node('summary','Repeated Pāli phrases · candidate register');
  panel.append(title);
  if(host.id==='occurrence-register')host.querySelector('h2')?.after(panel);
  else host.after(panel);
  let state='idle';
  panel.addEventListener('toggle',async()=>{
    if(!panel.open||state!=='idle')return;
    state='loading';
    panel.replaceChildren(title,node('p','Loading source references…'));
    try{
      const meta=await read('index');
      if(!Object.hasOwn(meta.shards,slug)){panel.remove();return}
      const data=await read(meta.shards[slug]);
      panel.replaceChildren(title);
      display(panel,data,meta.supplementary.includes(slug));
      state='ready';
    }catch{
      panel.replaceChildren(title,node('p','The candidate list could not load. Close and reopen to retry.'));
      state='idle';
    }
  });
  function reveal(){
    if(location.hash!=='#phrase-candidates')return;
    for(let n=panel;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;
    panel.scrollIntoView();
  }
  window.addEventListener('hashchange',reveal);
  reveal();
}