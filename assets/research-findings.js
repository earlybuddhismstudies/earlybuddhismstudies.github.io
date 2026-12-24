(()=>{'use strict';
const panel=document.getElementById('research-controls'),input=document.getElementById('research-search'),select=document.getElementById('research-status'),counter=document.getElementById('research-count'),empty=document.getElementById('research-empty');
const items=[...document.querySelectorAll('.thesis')],groups=[...document.querySelectorAll('.faq-group')],topics=[...document.querySelectorAll('.faq-topics a')];
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
const index=items.map(x=>norm(x.textContent));
function filter(){const query=norm(input.value),words=query.split(' ').filter(Boolean);let n=0;
items.forEach((item,i)=>{item.hidden=(!!select.value&&item.dataset.status!==select.value)||!words.every(word=>index[i].includes(word));if(!item.hidden)n++});
groups.forEach(group=>{group.hidden=![...group.querySelectorAll('.thesis')].some(i=>!i.hidden)});
topics.forEach(a=>{const group=document.getElementById(a.hash.slice(1));a.hidden=!!group?.hidden});
counter.textContent=(n===items.length?n:n+' of '+items.length)+' theses';empty.hidden=n!==0;}
input.addEventListener('input',filter);select.addEventListener('change',filter);
document.getElementById('research-clear').addEventListener('click',()=>{input.value='';select.value='';filter();input.focus()});
document.getElementById('research-expand').addEventListener('click',()=>{items.filter(x=>!x.hidden).forEach(x=>x.open=true)});
document.getElementById('research-collapse').addEventListener('click',()=>{items.filter(x=>!x.hidden).forEach(x=>x.open=false)});
function reveal(){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{return}const target=document.getElementById(id),item=target?.closest('.thesis');if(!item)return;if(item.hidden){input.value='';select.value='';filter()}item.open=true;const hash=location.hash;
  const align=()=>{if(hash===location.hash && item.open && !item.hidden)
    target.scrollIntoView({block:'start',behavior:'instant'})};
  requestAnimationFrame(align);
  if(document.readyState!=='complete'){
    const stop=new AbortController();
    const layout=new ResizeObserver(align);
    layout.observe(document.querySelector('main'));
    const cancel=()=>{layout.disconnect();stop.abort()};
    for(const ev of ['touchstart','wheel','keydown','pointerdown','hashchange'])
      window.addEventListener(ev,cancel,{once:true,passive:true,signal:stop.signal});
    window.addEventListener('load',async()=>{
      await document.fonts.ready;
      requestAnimationFrame(()=>{if(!stop.signal.aborted)align();setTimeout(cancel,4000)});
    },{once:true,signal:stop.signal});
  }}
window.addEventListener('hashchange',reveal);panel.hidden=false;filter();reveal();
})();