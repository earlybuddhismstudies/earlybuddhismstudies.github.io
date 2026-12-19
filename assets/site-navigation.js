/* Common navigation, independent of account state; existing breadcrumbs and local TOCs remain. */
(()=>{'use strict';
  function mount(){
    for(const a of document.querySelectorAll('a[href="/pali/"],a[href="/pali/index.html"]')){
      if(a.textContent.trim()==='Pāli Language')a.textContent='Pāli Language Studies';
    }
    const existing=document.querySelector('body > .ebs-global-nav');
    if(existing){const a=existing.querySelector('a[href="/early-buddhist-texts.html"]');if(a)a.textContent='Text Studies';return;}
    const header=document.querySelector('body > header');if(!header)return;
    if(!document.querySelector('link[data-ebs-global-nav]')){const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/site-navigation.css?v=2';css.dataset.ebsGlobalNav='';document.head.append(css)}
    const path=location.pathname.replace(/index\.html$/,'');
    const atlas=/^\/(?:buddhas-world|buddha|people|world-[a-z-]+)\.html$/.test(path);
    const thematic=atlas||/^\/(?:thematic-studies|lay-teachings|women-in-early-buddhism|rejected-views|faq)\.html$/.test(path);
    const current=path.startsWith('/study/')||path.startsWith('/concepts')?'concepts':(path.startsWith('/pali/')||path.startsWith('/dhammapada'))?'language':(path.startsWith('/texts/')||path==='/early-buddhist-texts.html')?'texts':thematic?'themes':path==='/research.html'?'research':path==='/project-guide.html'?'guide':path==='/'?'home':'';
    const items=[['home','/','Home'],['concepts','/concepts.html','Pāli Concepts'],['texts','/early-buddhist-texts.html','Text Studies'],['language','/pali/','Pāli Language Studies'],['themes','/thematic-studies.html','Thematic Studies'],['research','/research.html','Research'],['guide','/project-guide.html','Project Guide']];
    const nav=document.createElement('nav');nav.className='ebs-global-nav';nav.setAttribute('aria-label','Main site navigation');
    const inner=document.createElement('div');inner.className='ebs-global-inner';
    const links=document.createElement('div');links.className='ebs-global-links';
    for(const [key,href,label] of items){const a=document.createElement('a');a.href=href;a.textContent=label;if(key===current)a.setAttribute('aria-current',path===href||path===href.replace(/index\.html$/,'')?'page':'location');links.append(a)}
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
import('/assets/pali-lookup.js?v=4').catch(console.warn);

/* Use the common reader on concept landing pages, preserving original registers. */
if (/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) && !document.body.classList.contains('concept-article-page') && !document.querySelector('script[src*="concept-article-layout.js"]')) {
  import('/assets/concept-article-layout.js?v=6').catch(console.warn);
}

// Load the language layout for legacy readers as well as dedicated learning pages.
if(/^\/(?:pali\/|dhammapada(?:-|\.))/.test(location.pathname))import('/assets/pali-shell.js?v=1').catch(console.warn);
