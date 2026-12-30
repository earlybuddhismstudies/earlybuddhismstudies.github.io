// Classic script tags and module imports can share this entry point.
// The document guard also covers their separate JavaScript loading caches.
if (!window.__ebsSiteNavigationStarted) {
window.__ebsSiteNavigationStarted = true;
const ebsConceptPage = /^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) || /^\/study\/anapanasati\/(?:article|research|sources)\.html$/.test(location.pathname);
const ebsDeclaredTemplateVersion = document.querySelector('meta[name="ebs-template-version"]')?.content;
const ebsTemplateAssetVersion = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(ebsDeclaredTemplateVersion || '') ? ebsDeclaredTemplateVersion : 'concept-magazine-3';

const ebsPresentationVersion = fallback => ebsConceptPage ? ebsTemplateAssetVersion : fallback;

// The shared typography is part of editorial-theme.css. Older standalone readers
// that do not use style.css or that theme directly receive the same standard.
if (![...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>{
  try {return /^\/assets\/(?:style|editorial-theme)\.css$/.test(new URL(link.href,location.href).pathname)} catch {return false}
})) {
  const editorial=document.createElement('link');
  editorial.rel='stylesheet';
  editorial.href='/assets/editorial-theme.css?v=11';
  editorial.dataset.ebsEditorialTheme='';
  document.head.append(editorial);
}

// Several entry points can mount the shell. Load illustration styling once per document.
if (!document.querySelector('link[data-lotus-ink]')) {
  const ink = document.createElement('link');
  ink.rel = 'stylesheet';
  ink.href = '/assets/lotus-ink.css?v=' + ebsPresentationVersion('alpha-paper-3');
  ink.dataset.lotusInk = '';
  document.head.append(ink);
}
/* Illustrated prose: move the existing credit, not a copy, into the
   illustration column. Also covers legacy markup created by future pages or
   injected by article renderers. Only the dedicated component is affected. */
function ebsKeepIllustrationCaptions(root=document){
  const figures=[...(root.matches?.('figure.ebs-illustrated-passage')?[root]:[]),...(root.querySelectorAll?.('figure.ebs-illustrated-passage')||[])];
  // Explicit versioned component link prevents a cached parent stylesheet
  // from pairing old figure styles with current editorial markup.
  if((figures.length||root.matches?.('.ebs-prose-flow,.ana-prose-illustrated,.history-illustration')||root.querySelector?.('.ebs-prose-flow,.ana-prose-illustrated,.history-illustration'))&&!document.querySelector('link[data-ebs-illustrated-flow]')){
    const css=document.createElement('link');
    css.rel='stylesheet';
    css.href='/assets/illustrated-passage.css?v='+ebsPresentationVersion('flow-20261230')+'-sitewide-flow-2';
    css.dataset.ebsIllustratedFlow='';
    document.head.append(css);
  }
  for(const figure of figures){
    const body=figure.querySelector(':scope > .ebs-illustrated-passage__body');
    const caption=figure.querySelector(':scope > figcaption');
    const image=body?.querySelector(':scope > img.ebs-illustrated-passage__image');
    if(!body)continue;
    if(caption&&image){
      const media=document.createElement('figure');
      media.className='ebs-illustrated-passage__media';
      image.before(media);
      media.append(image,caption);
    }
    // Keep consecutive narrative paragraphs in the same float context.
    // On narrow layouts CSS restores their position after the image/caption.
    // Never cross headings, tables, quotations, or explicitly styled passages.
    if(!body.querySelector(':scope > .ebs-illustrated-passage__media')||
       figure.matches('.ebs-illustrated-passage--stacked,.ebs-illustrated-passage--standalone'))continue;
    while(figure.nextElementSibling?.matches('p:not([class],[lang],[role],[style],[hidden])')){
      const paragraph=figure.nextElementSibling;
      paragraph.classList.add('ebs-illustrated-passage__continuation');
      body.append(paragraph);
    }
  }
}
function ebsMountIllustrationCaptions(){
  ebsKeepIllustrationCaptions();
  new MutationObserver(records=>{
    for(const record of records){
      const parent=record.target.closest?.('figure.ebs-illustrated-passage');
      if(parent)ebsKeepIllustrationCaptions(parent);
      for(const node of record.addedNodes)if(node.nodeType===1){
        ebsKeepIllustrationCaptions(node);
        if(node.matches('p')){
          let previous=node.previousElementSibling;
          while(previous?.matches('p:not([class],[lang],[role],[style],[hidden])'))previous=previous.previousElementSibling;
          if(previous?.matches('figure.ebs-illustrated-passage'))ebsKeepIllustrationCaptions(previous);
        }
      }
    }
  }).observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ebsMountIllustrationCaptions,{once:true});else ebsMountIllustrationCaptions();

/* Common navigation, independent of account state; existing breadcrumbs and local TOCs remain. */
(()=>{'use strict';
  // One decorative navigation indicator; never rewrite arrows inside prose,
  // translation directions, diagrams, citations, or backward navigation.
  const automaticChevron='a.theme-entry,.atlas-links>a,.atlas-section>a.discovery-action,.wl-rail .wl-group a,#path-reference nav a,.concept-article-page .research-links a';
  const homeChevron='.home-shell a[href]:not(blockquote a),.wl-rail .wl-group a,.wl-quote a';
  const glyph=/^[→›➜⟶»❯]$/;
  const trailing=/\s*[→›➜⟶»❯]\s*$/;
  function decorateLinkChevron(a){
    if(!a.matches('a[href]'))return;
    const auto=a.matches(automaticChevron)||(document.body.classList.contains('discovery-home')&&a.matches(homeChevron));
    const marks=[...a.querySelectorAll('span[aria-hidden="true"],.link-chevron,.pl-chevron,.ebs-link-chevron')].filter(s=>glyph.test(s.textContent.trim())||s.classList.contains('ebs-link-chevron'));
    let marker=marks.shift();
    for(const duplicate of marks)duplicate.remove();
    if(marker){
      if(auto)marker.remove();
      else if(!marker.classList.contains('ebs-link-chevron')||marker.textContent){
        marker.classList.add('ebs-link-chevron');marker.setAttribute('aria-hidden','true');marker.textContent='';
      }
    }
    // A final arrow in a link label is a navigation affordance, not a
    // semantic arrow between terms. Find the final text node even in cards.
    const walker=document.createTreeWalker(a,NodeFilter.SHOW_TEXT,{
      acceptNode(n){return n.parentElement.closest('[aria-hidden="true"],svg,script,style')||!n.textContent.trim()?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;}
    });
    let last,node;while((node=walker.nextNode()))last=node;
    if(last&&trailing.test(last.textContent)&&a.textContent.trim().length>1){
      last.textContent=last.textContent.replace(trailing,'');
      if(!auto&&!marker){
        marker=document.createElement('span');marker.className='ebs-link-chevron';marker.setAttribute('aria-hidden','true');last.after(marker);
      }
    }
  }
  function decorateNavigationArrows(root){
    if(root.nodeType===Node.ELEMENT_NODE&&root.matches('a[href]'))decorateLinkChevron(root);
    for(const a of root.querySelectorAll?.('a[href]')||[])decorateLinkChevron(a);
  }
  function mount(){
    decorateNavigationArrows(document);
    const chevronObserver=new MutationObserver(records=>{
      const links=new Set();
      for(const r of records){
        const parent=r.target.nodeType===Node.ELEMENT_NODE?r.target:r.target.parentElement;
        const a=parent?.closest('a[href]');if(a)links.add(a);
        for(const node of r.addedNodes)if(node.nodeType===Node.ELEMENT_NODE)decorateNavigationArrows(node);
      }
      for(const a of links)if(a.isConnected)decorateLinkChevron(a);
    });
    chevronObserver.observe(document.body,{childList:true,subtree:true,characterData:true});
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
    import('/assets/white-lotus.js?v=' + ebsPresentationVersion('masthead-alphabet-9-translation-1') + '-path-menu-12-sv-quotes-1').then(({siteSections,siteCurrent})=>{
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
import('/assets/pali-shell.js?v=' + (ebsConceptPage ? ebsTemplateAssetVersion + '-workspace-shortcut-29' : 'workspace-shortcut-29')).catch(console.warn);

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
import('/assets/path-references.js?v=bilingual-reading-1').catch(console.warn);

}

// Always run even if an older cached navigation entrypoint already mounted the shell.
import('/assets/research-feedback.mjs?v=content-date-24').catch(console.warn);


// One source-passage renderer across all editorial page families and dynamic fragments.
import('/assets/source-passages.js?v=1').catch(console.warn);

// Ensure controls are mounted even if an older cached layout won the shared-shell race.
import('/assets/header-tools.mjs?v=workspace-shortcut-29').catch(console.warn);

// Public English/Swedish language preference and incremental locale registry.
import('/assets/site-language.mjs?v=9').catch(console.warn);

import('/assets/lotus-alpha.mjs?v=1').catch(console.warn);


