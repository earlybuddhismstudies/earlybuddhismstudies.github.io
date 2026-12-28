// Classic script tags and module imports can share this entry point.
// The document guard also covers their separate JavaScript loading caches.
if (!window.__ebsSiteNavigationStarted) {
window.__ebsSiteNavigationStarted = true;
const ebsConceptPage = /^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) || /^\/study\/anapanasati\/(?:article|research|sources)\.html$/.test(location.pathname);
const ebsDeclaredTemplateVersion = document.querySelector('meta[name="ebs-template-version"]')?.content;
const ebsTemplateAssetVersion = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(ebsDeclaredTemplateVersion || '') ? ebsDeclaredTemplateVersion : 'concept-magazine-3';

const ebsPresentationVersion = fallback => ebsConceptPage ? ebsTemplateAssetVersion : fallback;

// Several entry points can mount the shell. Load illustration styling once per document.
if (!document.querySelector('link[data-lotus-ink]')) {
  const ink = document.createElement('link');
  ink.rel = 'stylesheet';
  ink.href = '/assets/lotus-ink.css?v=' + ebsPresentationVersion('mobile-art-2');
  ink.dataset.lotusInk = '';
  document.head.append(ink);
}
/* Common navigation, independent of account state; existing breadcrumbs and local TOCs remain. */
(()=>{'use strict';
  // Normalize only decorative, explicitly hidden arrow glyphs inside links,
  // and trailing arrows on identified editorial navigation actions.
  // Leave source text, diagrams, back arrows and ordinary prose untouched.
  const navigationAction='a.discovery-action,a.path-hub-action,a.voice-feature-link,a.evidence-button,a.pl-action,.wl-rail .wl-group a,a.theme-entry,.atlas-links>a';
  const automaticChevron='a.theme-entry,.atlas-links>a,.atlas-section>a.discovery-action,.wl-rail .wl-group a';
  function decorateLinkChevron(a){
    if(!a.matches('a[href]'))return;
    const auto=a.matches(automaticChevron)||(document.body.classList.contains('discovery-home')&&!!a.closest('.home-shell,.wl-rail,.wl-quote'));
    const marks=[...a.querySelectorAll('span[aria-hidden="true"]')].filter(s=>s.textContent.trim()==='→'||s.classList.contains('ebs-link-chevron'));
    if(auto){for(const s of marks)s.remove();}
    else if(marks.length){const [first,...rest]=marks;first.classList.add('ebs-link-chevron');first.textContent='';for(const s of rest)s.remove();}
    if(a.matches(navigationAction)){
      const last=a.lastChild;
      if(last?.nodeType===Node.TEXT_NODE&&/\s*→\s*$/.test(last.textContent)){
        last.textContent=last.textContent.replace(/\s*→\s*$/,'');
        if(!auto&&!a.querySelector('.ebs-link-chevron')){const span=document.createElement('span');span.className='ebs-link-chevron';span.setAttribute('aria-hidden','true');a.append(span);}
      }
    }
  }
  function decorateNavigationArrows(root){
    if(root.nodeType===Node.ELEMENT_NODE&&root.matches('a[href]'))decorateLinkChevron(root);
    for(const a of root.querySelectorAll?.('a[href]:has(span[aria-hidden="true"]),'+navigationAction)||[])decorateLinkChevron(a);
  }
  function mount(){
    decorateNavigationArrows(document);
    const chevronObserver=new MutationObserver(records=>{for(const r of records){for(const node of r.addedNodes){if(node.nodeType===Node.ELEMENT_NODE)decorateNavigationArrows(node);}if(r.target.nodeType===Node.ELEMENT_NODE&&r.target.matches('a[href]'))decorateLinkChevron(r.target);}});
    chevronObserver.observe(document.body,{childList:true,subtree:true});
    for(const a of document.querySelectorAll('a[href="/pali/"],a[href="/pali/index.html"]')){
      if(a.textContent.trim()==='Pāli Language')a.textContent='Pāli Language Studies';
    }
    // Factory thematic chapters may contain plain semantic tables. Reuse the
    // editorial scroll region so an intrinsic table width cannot enlarge the
    // phone viewport. Leave existing table wrappers and other readers alone.
    for(const table of document.querySelectorAll('body[data-page-factory-kind="thematic"] .ts-section > table')){
      const section=table.parentElement;
      const title=section.querySelector(':scope > h2')?.textContent.trim() || 'Study';
      const wrapper=document.createElement('div');
      wrapper.className='ebs-editorial-table-wrap';
      wrapper.tabIndex=0;
      wrapper.setAttribute('role','region');
      wrapper.setAttribute('aria-label',title+' — table');
      table.before(wrapper);
      wrapper.append(table);
    }
    const existing=document.querySelector('body > .ebs-global-nav');
    if(existing)return;
    const header=document.querySelector('body > header');if(!header)return;
    if(!document.querySelector('link[data-ebs-global-nav]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/site-navigation.css?v=' + ebsPresentationVersion('2');css.dataset.ebsGlobalNav='';document.head.append(css)}
    const path=location.pathname.replace(/index\.html$/,'');
    const atlas=/^\/(?:buddhas-world|buddha|people|world-[a-z-]+)\.html$/.test(path);
    const thematic=atlas||/^\/(?:thematic-studies|lay-teachings|women-in-early-buddhism|rejected-views|faq)\.html$/.test(path);
    const nav=document.createElement('nav');nav.className='ebs-global-nav';nav.setAttribute('aria-label','Main site navigation');
    const inner=document.createElement('div');inner.className='ebs-global-inner';
    const links=document.createElement('div');links.className='ebs-global-links';
    // Keep the search panel and the main menu in the same order.
    import('/assets/white-lotus.js?v=' + ebsPresentationVersion('nav-chevron-3')).then(({siteSections,siteCurrent})=>{
      for(const [, ...entries] of siteSections)for(const [href,label] of entries){
        const a=document.createElement('a');a.href=href;a.textContent=href==='/pali/'?'Pāli Language Studies':label;
        links.append(a);
      }
      function highlight(){
        const current=(path==='/pali/study/'&&['#studio','#course'].includes(location.hash)||path==='/pali/'&&location.hash==='#background-reading')?path+location.hash:siteCurrent(path);
        for(const a of links.children){
          if(a.getAttribute('href')===current)a.setAttribute('aria-current',path===a.pathname?'page':'location');
          else a.removeAttribute('aria-current');
        }
      }
      highlight();
      window.addEventListener('hashchange',highlight);
    }).catch(console.warn);
    const form=document.createElement('form');form.className='ebs-global-search';form.action='/search.html';form.method='get';form.setAttribute('role','search');form.setAttribute('aria-label','Search Early Buddhism Studies');
    const input=document.createElement('input');input.type='search';input.name='q';input.placeholder='Search the site';input.setAttribute('aria-label','Search concepts, suttas and Pāli words');input.autocomplete='off';input.maxLength=150;if(path==='/search.html')input.value=new URLSearchParams(location.search).get('q')||'';
    const button=document.createElement('button');button.type='submit';button.textContent='Search';
    form.append(input,button);inner.append(links,form);nav.append(inner);header.insertAdjacentElement('afterend',nav);
    // A parent link for thematic leaf studies, without changing their research markup.
    const parent=atlas?'/buddhas-world.html':'/thematic-studies.html';
    if(thematic&&path!=='/thematic-studies.html'&&path!=='/buddhas-world.html'){
      const container=document.querySelector('.world-shell,.lay-shell,.women-shell,.views-shell,.faq-shell');const back=container?.querySelector('a[href="/"],a[href="index.html"]');
      if(back&&/home/i.test(back.textContent)){back.href=parent;back.textContent=atlas?'← The Buddha’s World':'← Thematic Studies'}
    }else if(path==='/buddhas-world.html'){const back=document.querySelector('.world-back');if(back){back.href='/thematic-studies.html';back.textContent='← Thematic Studies'}}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
/* The common lookup is independent of authentication and of local reader tools. */
import('/assets/pali-lookup.js?v=5').catch(console.warn);

/* One template entry point for register, preliminary, prebuilt and pilot readers.
   GitHub derives this version from the shared assets; content is not regenerated. */
if (ebsConceptPage) {
  import('/assets/concept-article-layout.js?v=' + ebsTemplateAssetVersion).catch(console.warn);
  // Both entry points use the same module and its existing promise guard.
  // This also completes presentation when an older cached reader built the base.
  import('/assets/concept-magazine.js?v=' + ebsTemplateAssetVersion)
    .then(({enhanceConceptMagazine})=>enhanceConceptMagazine())
    .catch(error=>console.error('Concept magazine:',error));
}

// Shared across research pages, collections and the language studio.
import('/assets/pali-shell.js?v=' + (ebsConceptPage ? ebsTemplateAssetVersion + '-nav-chevron-3' : 'nav-chevron-3')).catch(console.warn);

/* Source quotations: keep citation and translation credit together below the text. */
function ebsSourceQuoteFooters(){
 document.querySelectorAll('.ts-source-quote').forEach(figure=>{
  const top=figure.querySelector('figcaption.ts-source-label');
  const link=top?.querySelector('a');
  const credit=figure.querySelector('.ts-source-translation .ts-source-label');
  if(!link||!credit||credit.querySelector('a'))return;
  const separator=document.createElement('span');separator.textContent=' • ';separator.setAttribute('aria-hidden','true');
  credit.prepend(link,separator);credit.style.display='block';
  top.style.justifyContent='flex-end';
 });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ebsSourceQuoteFooters,{once:true});else ebsSourceQuoteFooters();

// Candidate register, loaded only on concept pages with a research register.
if (/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) && document.getElementById('occurrence-register')) {
  import('/assets/concept-phrase-reader.js').catch(console.warn);
}

// The two entry points share one browser module instance.
import('/assets/path-references.js?v=dn4-study-1').catch(console.warn);

// Site-wide community contribution panel, shared across the shell and legacy readers.
import('/assets/research-feedback.mjs?v=3').catch(console.warn);

}


// One source-passage renderer across all editorial page families and dynamic fragments.
import('/assets/source-passages.js?v=1').catch(console.warn);

// Ensure controls are mounted even if an older cached layout won the shared-shell race.
import('/assets/header-tools.mjs?v=night-art-3').catch(console.warn);
