(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const grid = document.querySelector('.wiki-directory .study-index-grid');
  if (!grid) return;
  const compact=$('concept-compact');
  if(compact)grid.classList.add('has-alphabet-margin');
  const normalize = value => String(value).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
  const collator = new Intl.Collator('en',{sensitivity:'base',numeric:true});
  const entries = [...grid.querySelectorAll('a.study-card')].map(node => {
    const name = node.querySelector('.study-card-title')?.textContent.trim() || node.textContent.trim();
    const meaning = node.querySelector('.study-card-meaning')?.textContent.trim() || '';
    const gloss = node.dataset.compactMeaning || meaning;
    const compactMeaning = document.createElement('span');
    compactMeaning.className = 'study-card-compact-meaning';
    compactMeaning.textContent = gloss;
    node.append(compactMeaning);
    const marker=compact?document.createElement('span'):null;
    if(marker){marker.className='study-card-letter';marker.setAttribute('aria-hidden','true');marker.hidden=true;node.append(marker)}
    return {node,name,marker,key:normalize(name),search:normalize([name,meaning,gloss,node.dataset.aliases].join(" ")),themes:(node.dataset.themes||"").split("|").filter(Boolean)};
  }).sort((a,b)=>collator.compare(a.name,b.name));
  entries.forEach(entry=>grid.append(entry.node));
  const count = document.querySelector('.directory-meta strong');
  if(count)count.textContent=entries.length+' concepts';
  const totals=entries.map(e=>e.node.querySelector('.study-card-meta')?.textContent.match(/([0-9,]+)\s+entries?\b/i));
  const total=document.querySelector('.directory-meta span');
  if(total&&totals.every(Boolean))total.textContent=totals.reduce((sum,m)=>sum+Number(m[1].replace(/,/g,'')),0).toLocaleString('en')+' register entries';
  const letters = [...new Set(entries.map(e=>e.key.charAt(0).toUpperCase()).filter(Boolean))].sort();
  const size=25;let active='All',activeTheme='All themes',page=0;
  let preferences;const pending=new Map();
  function remember(key,value){
    if(preferences)preferences.set(key,value);
    else {pending.set(key,value);try{if(key==='concept.compact')localStorage.setItem('ebs-concept-study-compact',String(value))}catch(_){}}
  }
  if(compact){
    try{compact.checked=localStorage.getItem('ebs-concept-study-compact')==='true'}catch(_){}
    grid.classList.toggle('is-compact',compact.checked);
    compact.addEventListener('change',()=>{
      grid.classList.toggle('is-compact',compact.checked);
      remember('concept.compact',compact.checked)
      page=0;render();
    });
  }
  const themeBox=$('directory-themes');
  const themeNames=['All themes','Ethics & conduct','Mind & meditation','Wisdom & understanding','Dependent arising & experience','Liberation','The gradual path','Protection & recollection'];
  // A native select keeps large registers quiet and keyboard/touch friendly.
  // Existing directory templates with button filters remain supported.
  const letterBox=$('directory-letters');
  function mountFilter(box,values,dataKey,selected,onChange){
    if(!box)return;
    if(box.tagName==='SELECT'){
      for(const value of values){const option=document.createElement('option');option.value=value;option.textContent=value==='All'?'All letters':value;box.append(option)}
      box.value=selected;
      box.addEventListener('change',()=>onChange(box.value));
    }else{
      for(const value of values){const button=document.createElement('button');button.type='button';button.textContent=value;button.dataset[dataKey]=value;button.setAttribute('aria-pressed',String(value===selected));button.addEventListener('click',()=>onChange(value));box.append(button)}
    }
  }
  function syncFilter(box,dataKey,selected){
    if(!box)return;
    if(box.tagName==='SELECT')box.value=selected;
    else for(const button of box.children)button.setAttribute('aria-pressed',String(button.dataset[dataKey]===selected));
  }
  mountFilter(themeBox,themeNames,'theme',activeTheme,value=>{activeTheme=value;remember('concept.theme',activeTheme);page=0;render()});
  mountFilter(letterBox,['All',...letters],'letter',active,value=>{active=value;remember('concept.letter',active);page=0;render()});
  function render() {
    const query=normalize($('directory-query').value);
    const matches=entries.filter(e=>(active==='All'||e.key.charAt(0).toUpperCase()===active)&&(activeTheme==='All themes'||e.themes.includes(activeTheme))&&(!query||query.split(/\s+/).every(word=>e.search.includes(word))));
    // Compact mode is a single, scannable list of all matching concepts.
    const pageSize=compact?.checked?Math.max(1,matches.length):size;
    const pages=Math.max(1,Math.ceil(matches.length/pageSize));
    page=Math.max(0,Math.min(page,pages-1));
    const visible=new Set(matches.slice(page*pageSize,(page+1)*pageSize).map(e=>e.node));
    let previousLetter='';
    for(const e of entries){
      const shown=visible.has(e.node);e.node.hidden=!shown;
      if(e.marker){
        const initial=e.key.charAt(0).toUpperCase();
        const first=shown&&initial!==previousLetter;
        e.marker.hidden=!first;e.marker.textContent=first?initial:'';
        if(shown)previousLetter=initial;
      }
    }
    grid.hidden=!matches.length;
    $('directory-empty').hidden=!!matches.length;
    $('directory-clear').hidden=!query&&active==='All'&&activeTheme==='All themes';
    $('directory-results').textContent=matches.length===entries.length?(pages>1?'Showing '+(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,matches.length)+' of '+entries.length+' concepts':'') :matches.length+' of '+entries.length+' concepts';
    $('directory-pagination').hidden=pages<=1;
    $('directory-page').textContent='Page '+(page+1)+' of '+pages;
    $('directory-prev').disabled=page===0;
    $('directory-next').disabled=page>=pages-1;
    syncFilter(letterBox,'letter',active);
    syncFilter(themeBox,'theme',activeTheme);
  }
  $('directory-query').addEventListener('input',()=>{page=0;render()});
  $('directory-clear').addEventListener('click',()=>{$('directory-query').value='';active='All';activeTheme='All themes';remember('concept.letter',active);remember('concept.theme',activeTheme);page=0;render();$('directory-query').focus()});
  $('directory-prev').addEventListener('click',()=>{page--;render();$('directory-results').scrollIntoView({block:'nearest'})});
  $('directory-next').addEventListener('click',()=>{page++;render();$('directory-results').scrollIntoView({block:'nearest'})});
  $('directory-controls').hidden=false;render();
  import('/assets/view-preferences.mjs?v=1').then(m=>{
    preferences=m.preferences;for(const [key,value] of pending)preferences.set(key,value);pending.clear();
    if(compact)preferences.subscribe('concept.compact',value=>{
      if(compact.checked===value)return;compact.checked=value;grid.classList.toggle('is-compact',value);page=0;render();
    });
    preferences.subscribe('concept.letter',value=>{const next=letters.includes(value)?value:'All';if(active!==next){active=next;page=0;render()}});
    preferences.subscribe('concept.theme',value=>{if(activeTheme!==value){activeTheme=value;page=0;render()}});
  }).catch(()=>{});
})();
