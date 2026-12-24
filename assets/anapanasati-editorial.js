/* Highlight the active chapter and expand only its nested table of contents.
   No article text is loaded or hidden by this script. */
(() => {
  const navs = [...document.querySelectorAll('nav[aria-label="Article contents"]')];
  const chapters = [...(navs[0]?.querySelectorAll('.ana-chapter-item > a') || [])]
    .map(a => ({href:a.getAttribute('href'), node:document.getElementById(a.hash.slice(1)),
      subs:[...a.parentElement.querySelectorAll('.ana-subtoc a')].map(b => ({
        href:b.getAttribute('href'),node:document.getElementById(b.hash.slice(1))
      })).filter(b=>b.node)}))
    .filter(x=>x.node);
  // Keep the original, hash-verified HTML headings unmodified in the source;
  // their new enclosing chapter sets the deeper semantic heading level at runtime.
  for(const heading of document.querySelectorAll('.ana-subtopic > h3')) {
    heading.setAttribute('aria-level','4');
    heading.setAttribute('role','heading');
  }
  let scheduled=false, selectedChapter=null, selectedSub=null;
  function update() {
    scheduled=false;
    const line=Math.min(240,window.innerHeight*.30);
    let chapter=chapters[0];
    for(const c of chapters) if(c.node.getBoundingClientRect().top<=line) chapter=c;
    if(!chapter)return;
    let sub=null;
    for(const s of chapter.subs) if(s.node.getBoundingClientRect().top<=line) sub=s;
    if(selectedChapter===chapter.href && selectedSub===sub?.href)return;
    selectedChapter=chapter.href; selectedSub=sub?.href;
    for(const nav of navs) {
      for(const row of nav.querySelectorAll('.ana-chapter-item')) {
        const a=row.querySelector(':scope > a'), list=row.querySelector(':scope > .ana-subtoc');
        const active=a.getAttribute('href')===selectedChapter;
        if(active)a.setAttribute('aria-current','location');
        else a.removeAttribute('aria-current');
        if(list) {
          list.hidden=!active;
          for(const link of list.querySelectorAll('a')) {
            if(active && link.getAttribute('href')===selectedSub)link.setAttribute('aria-current','location');
            else link.removeAttribute('aria-current');
          }
        }
      }
    }
  }
  function schedule(){ if(!scheduled){scheduled=true;requestAnimationFrame(update)} }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('hashchange',schedule);
  document.addEventListener('toggle',schedule,true);
  window.addEventListener('load',schedule,{once:true});
  schedule();
})();
