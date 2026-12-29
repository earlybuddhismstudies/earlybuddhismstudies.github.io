import {hasReloadPosition} from './reading-position.mjs?v=1';
/* Shared concept-reading layout. Original registers and source HTML remain authoritative.
   Only landing pages are enhanced; collection pages, archive and language tools are unchanged. */
const declaredTemplateVersion = document.querySelector('meta[name="ebs-template-version"]')?.content;
const templateAssetVersion = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(declaredTemplateVersion || '') ? declaredTemplateVersion : 'concept-magazine-3';
const conceptNames = {"dukkha":"Dukkha","anusaya":"Anusaya","nivarana":"Nīvaraṇa","sammavayama":"Sammāvāyāma","upekkha":"Upekkhā","viraga":"Virāga","anatta":"Anattā","anicca":"Anicca","anupubbikatha":"Anupubbikathā","anussati":"Anussati","appamada":"Appamāda","avijja":"Avijjā","ayatana":"Āyatana","bhava":"Bhava","bhavana":"Bhāvanā","bojjhanga":"Bojjhaṅga","dhammavicaya":"Dhammavicaya","brahmavihara":"Brahmavihāra","caga":"Cāga & Dāna","cetana":"Cetanā","cittekaggata":"Cittekaggatā","indriya":"Indriya","jhana":"Jhāna","sammasamadhi":"Sammāsamādhi","kaya":"Kāya","ajjhatta-bahiddha":"Ajjhatta & Bahiddhā","manasikara":"Manasikāra","moha":"Moha","nibbana":"Nibbāna","nimitta":"Nimitta","nirodha":"Nirodha","panna":"Paññā","paritta":"Paritta","phassa":"Phassa","rakkha":"Rakkhā","samadhi":"Samādhi","sammaditthi":"Sammādiṭṭhi","sankhara":"Saṅkhāra","sanna":"Saññā","sati":"Sati","satipatthana":"Satipaṭṭhāna","sila":"Sīla","sotapatti":"Sotāpatti","tanha":"Taṇhā","upadana":"Upādāna","vedana":"Vedanā","vicara":"Vicāra","vitakka":"Vitakka","viveka":"Viveka"};
const el = (tag, cls, txt) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (txt != null) node.textContent = txt;
  return node;
};
const link = (url, label, cls) => {
  const a = el('a', cls, label); a.href = url; return a;
};
const arrow = () => { const node = el('span','link-chevron','›'); node.setAttribute('aria-hidden','true'); return node; };
const fragment = id => '#' + encodeURIComponent(id);
const titleOf = section => section.querySelector('h2,h3')?.textContent.trim() || '';
const clean = s => (s || '').replace(/\s+/g,' ').trim();
const cardGroup = (label, rows) => {
  if (!rows.length) return null;
  const group = el('div','evidence-group');
  group.append(el('h3',null,label));
  const ul = el('ul');
  for (const row of rows) {
    const li = el('li');
    const a = link(row.href, null, row.source ? 'register-row' : '');
    const label = el('span','entry-name');
    if (row.source) {
      label.append(el('span','entry-title',row.label), el('small','entry-source',row.source));
    } else label.textContent = row.label;
    a.append(label);
    if (row.count) {
      const c = el('span','entry-count',row.count);
      if (/^\d+$/.test(row.count)) c.setAttribute('aria-label',row.count + ' register entries');
      a.append(c);
    }
    li.append(a); ul.append(li);
  }
  group.append(ul); return group;
};
function revealHash(scroll=false) {
  const hash=location.hash;
  if (!hash) return;
  let id;
  try { id=decodeURIComponent(hash.slice(1)); } catch { return; }
  const target=document.getElementById(id);
  if (!target) return;
  for (let p=target; p; p=p.parentElement) if (p.tagName==='DETAILS') p.open=true;
  if (scroll) requestAnimationFrame(()=>{
    // A newer navigation may have replaced this fragment while layout settled.
    if (location.hash===hash) target.scrollIntoView({block:'start'});
  });
}
function makeNav(items) {
  const nav=el('nav'); nav.setAttribute('aria-label','Article contents');
  const ol=el('ol','toc');
  for (const item of items) {
    const li=el('li');li.append(link(fragment(item.id),item.label));ol.append(li);
  }
  nav.append(ol); return nav;
}
function enhance() {
  if (document.body.classList.contains('concept-article-page')) return;
  const slug=location.pathname.match(/^\/study\/([a-z0-9-]+)\/(?:index\.html)?$/)?.[1];
  if (!slug) return;
  const main=document.querySelector('body > main'), header=document.querySelector('body > header');
  const old=document.querySelector('body > aside.wiki-sidebar'), view=main?.querySelector('.concept-view.study-view');
  const mast=view?.querySelector(':scope > .concept-masthead'), heading=mast?.querySelector('h1');
  const reading=view?.querySelector(':scope > .reader-article-source');
  if (!main || !header || !old || !view || !heading || (!conceptNames[slug] && !reading)) return;
  const name=reading?.dataset.readerTitle || heading.textContent.trim();
  const direct=[...view.children];
  const gridSection=direct.find(n=>n.querySelector(':scope > .study-grid'));
  const gridCards=gridSection ? [...gridSection.querySelectorAll('.study-card')] : [];
  const overview=direct.find(n=>n.tagName==='SECTION' && /overview$/i.test(n.id));
  const synthesis=direct.filter(n=>n.tagName==='SECTION' && /(?:synthesis|overall)(?:-|$)/i.test(n.id) && n!==overview);
  const entries=direct.filter(n=>n.tagName==='ARTICLE' && n.id);
  const evidence=direct.find(n=>n.tagName==='SECTION' && n.id==='evidence');
  const evidenceId=evidence?.id || entries[0]?.id;
  const meta=mast.querySelector('.concept-meta');
  const status=clean(meta?.querySelector('strong')?.textContent);
  const countText=clean(meta?.querySelector('span')?.textContent);
  const count=countText.match(/([\d,]+)\s+(?:register\s+)?entries?\b/i)?.[1] || null;
  const quick=[...mast.querySelectorAll('.concept-quick a')];
  const complete=quick.find(a=>/complete contents/i.test(a.textContent));
  const primarySynth=synthesis[0] || (overview && /synthesis/i.test(titleOf(overview)) ? overview : null);
  const researchHref=document.body.dataset.sharedRegister || (complete && !complete.getAttribute('href').startsWith('#') ? complete.getAttribute('href') : (evidenceId ? fragment(evidenceId) : (gridSection?.id ? fragment(gridSection.id) : null)));
  const synthesisHref=document.body.dataset.sharedSynthesis || (primarySynth ? fragment(primarySynth.id) : null);
  // Derive collection names/counts from the existing source page. Do not infer attestation counts.
  const collections={pali:[],chinese:[],other:[],analysis:[]};
  for (const card of gridCards) {
    const href=card.getAttribute('href');
    const label=clean(card.querySelector('.study-card-title')?.textContent);
    const raw=clean(card.querySelector('.study-card-meta')?.textContent).replace(/\s*→\s*$/,'');
    if (!href || !label) continue;
    const count=raw.match(/^([\d,]+)\s+(?:register\s+)?entries?$/i)?.[1] ||
      (/not yet surveyed/i.test(raw) ? 'Not surveyed' : /analysis|documentation/i.test(raw) ? 'Notes' : raw);
    const file=href.split('/').pop().split('#')[0];
    const kind=/^(dn|mn|sn|an|kn)\.html$/.test(file)?'pali':/^(da|ma|sa|ea)\.html$/.test(file)?'chinese':/^(vinaya|sanskrit|tibetan|gandhari|comparative)\.html$/.test(file)?'other':'analysis';
    collections[kind].push({href,label,count});
  }
  const extra=[];
  const taken=new Set([...gridCards.map(a=>a.getAttribute('href')),researchHref]);
  for (const a of quick) {
    const href=a.getAttribute('href'), label=clean(a.textContent);
    if (!href || taken.has(href) || /^overview$/i.test(label) || (synthesisHref && href===synthesisHref)) continue;
    if (href.startsWith('#') && !document.getElementById(decodeURIComponent(href.slice(1)))) continue;
    taken.add(href); extra.push({href,label});
  }
  const collectionGroups=[['Pāli Nikāyas',collections.pali],['Chinese Āgamas',collections.chinese],['Other textual witnesses',collections.other],['Research & analysis',collections.analysis]];
  if (entries.length && !gridCards.length) {
    collectionGroups.push(['Textual register',entries.map(a=>({href:fragment(a.id),label:clean(a.querySelector('h2,h3')?.textContent)||a.id,source:clean(a.querySelector('small')?.textContent)||a.id}))]);
  } else if (entries.length && evidenceId) {
    extra.unshift({href:fragment(evidenceId),label:'Individual textual entries'});
  }
  collectionGroups.push(['Further study',extra]);
  const rail=el('aside','evidence-rail');
  // This stable ID was used by the old sidebar.
  rail.id='page-links'; rail.setAttribute('aria-labelledby','evidence-title');
  const railHead=el('div','evidence-header');
  railHead.append(el('p','evidence-kicker','Textual evidence & research'));
  const railTitle=el('h2',null); railTitle.id='evidence-title';
  if (count) railTitle.append(el('span','evidence-number',count),el('span',null,'register entries'));
  else railTitle.textContent='Research register';
  railHead.append(railTitle,el('p','evidence-caption',document.body.dataset.sharedRegister ? 'Shared Avijjā–Moha research register, not a separate Moha survey. Entries are not independent witnesses.' : 'Counts refer to register entries, not independent textual witnesses. Comparative entries may overlap.'));
  if (researchHref) {
    const a=link(researchHref, entries.length && researchHref.startsWith('#') ? 'Open the textual register' : 'Complete research register','evidence-button');
    const glyph=el('span',null,'→');glyph.setAttribute('aria-hidden','true');a.append(glyph);railHead.append(a);
  }
  if (synthesisHref) {
    const synthesisLabel = primarySynth && /core findings/i.test(titleOf(primarySynth)) ? 'Read the core findings' : 'Read the full synthesis';
    const a=link(synthesisHref,synthesisLabel,'synthesis-link');
    a.append(el('span',null,'→'));railHead.append(a);
  }
  if (status) railHead.append(el('p','evidence-status',status));
  rail.append(railHead);
  function addGroups(nav) {
    nav.setAttribute('aria-label','Browse research by collection and topic');
    for (const [label, rows] of collectionGroups) {
      const group=cardGroup(label,rows); if (group) nav.append(group);
    }
  }
  const desktop=el('nav','rail-desktop');addGroups(desktop);rail.append(desktop);
  const mobile=el('details','rail-mobile'),mobileNav=el('nav');
  mobile.append(el('summary',null,'Browse collections & research topics'));addGroups(mobileNav);mobile.append(mobileNav);rail.append(mobile);

  // Related concepts come only from actual links in the study's own overview/synthesis.
  const related=new Map();
  const relatedSources=[reading,overview,...synthesis].filter(Boolean);
  for (const section of relatedSources) for (const a of section.querySelectorAll('a[href^="/study/"]')) {
    const href=a.getAttribute('href');
    const other=href.match(/^\/study\/([a-z0-9-]+)\/index\.html(?:#.*)?$/)?.[1];
    if (!other || other===slug || !conceptNames[other] || related.has(other)) continue;
    related.set(other,{label:conceptNames[other],href:'/study/'+other+'/index.html'});
  }
  const side=el('aside','sidebar');side.setAttribute('aria-label','Article navigation');
  side.append(el('p','label','On this page'));
  // Stable IDs for existing headings are kept. Add IDs only when none existed.
  const toc=[];
  let serial=0;
  const addToc=(n,label) => {
    if (!n.id) {
      let id; do{id='reading-section-'+(++serial)}while(document.getElementById(id));n.id=id;
    }
    if (!toc.some(t=>t.id===n.id)) toc.push({id:n.id,label});
  };
  const frontSynthesis=synthesis.filter(n=>entries.length && entries[0].compareDocumentPosition(n)&Node.DOCUMENT_POSITION_FOLLOWING);
  // Move the existing synthesis in front of the evidence register; no text is regenerated.
  if (frontSynthesis.length) {
    const anchor=evidence || entries[0];
    for (const section of frontSynthesis) view.insertBefore(section,anchor);
  }
  if (reading) {
    for (const node of reading.querySelectorAll(':scope > article > section[id]')) {
      const label=titleOf(node); if (label) addToc(node,label);
    }
    for (const node of direct.filter(n=>n.tagName==='SECTION' && /^(attention-nourishment|nourishment-satipatthana|four-contemplations-functions)$/.test(n.id))) { const label=titleOf(node); if(label) { addToc(node,label); reading.querySelector(':scope > article')?.append(node); } }
    toc.push({id:'original-study',label:'Full research materials'});
  } else {
    for (const node of [...view.children]) {
      if (node===gridSection || node===mast || node.tagName!=='SECTION') continue;
      const label=titleOf(node);
      if (!label) continue;
      addToc(node,label);
      if (synthesis.includes(node)) {
        for (const h of node.querySelectorAll(':scope > h3[id]')) addToc(h,clean(h.textContent));
      }
    }
    if (!evidence && entries.length) addToc(entries[0],'Textual register');
  }
  side.append(makeNav(toc));
  if (related.size) {
    const other=el('div','other');other.append(el('p','label','Related concepts'));
    const rnav=el('nav','concept-nav');rnav.setAttribute('aria-label','Related concepts');
    for (const item of [...related.values()].slice(0,5)) {
      const a=link(item.href,null,'concept-link');a.append(el('span',null,item.label),arrow());rnav.append(a);
    }
    other.append(rnav);side.append(other);
  }
  const articleHeader=el('div','article-heading');
  const crumb=el('p','crumb');crumb.append(link('/','Home'),document.createTextNode(' / '),link('/concepts.html','Concept Studies'),document.createTextNode(' / '+name));articleHeader.append(crumb,el('p','eyebrow','Concept Studies'));
  // Move the real heading and descriptions (including markup) instead of synthesising new text.
  const descriptions=[...mast.querySelectorAll('.concept-description')];
  articleHeader.append(heading);
  if (reading) {
    heading.textContent=name;
    if (reading.dataset.readerSubtitle) articleHeader.append(el('p','subtitle',reading.dataset.readerSubtitle));
  } else for (const p of descriptions) {p.classList.add('legacy-description');articleHeader.append(p);}
  const body=el('div',reading?'article-flow reader-article':'article-flow');
  const mtoc=el('details','mobile-toc');mtoc.append(el('summary',null,'Contents'),makeNav(toc));
  const relatedNav=side.querySelector('.other');if (relatedNav) mtoc.append(relatedNav.cloneNode(true));
  body.append(mtoc);
  // Keep the original browse section, but move it behind a labelled disclosure.
  if (gridSection) {
    const oldIndex=el('details','research-disclosure');
    oldIndex.append(el('summary',null,'Research sections — complete collection index'));
    gridSection.classList.add('legacy-research-section');oldIndex.append(gridSection);
    const foot=view.querySelector(':scope > footer');view.insertBefore(oldIndex,foot||null);
  }
  const bc=view.querySelector(':scope > .study-breadcrumb');bc?.remove();
  mast.remove();
  if (reading) {
    reading.remove();
    // Preserve all earlier definitions, sections, syntheses and individual records.
    // The complete research view remains in the DOM and hash links reveal its disclosure.
    if (descriptions.length) {
      const originalIntro=el('div','legacy-research-description');
      for (const p of descriptions) originalIntro.append(p);
      view.prepend(originalIntro);
    }
    const article=reading.querySelector(':scope > article');
    if (article) reading.insertBefore(mtoc,article);
    const full=el('details','research-disclosure original-research');full.id='original-study';
    full.append(el('summary',null,'Full research materials — original studies, syntheses and register'),view);
    body.append(reading,full);
    const end=el('footer','article-end');
    end.append(el('p',null,'Early Buddhism Studies · Concept Studies · This article summarizes the linked early textual research and remains open to revision.'),link('#top','Back to top ↑'),document.createTextNode(' · '),link('/concepts.html','Concept Studies'));
    body.append(end);
  } else body.append(view);
  old.remove();
  header.replaceChildren();
  const bar=el('div','bar');bar.append(link('/','Early Buddhism Studies','brand'));
  const nav=el('nav','headnav');nav.setAttribute('aria-label','Site navigation');
  nav.append(link('/concepts.html','Concept Studies'),link('/research.html','Research Findings'));bar.append(nav);header.append(bar);
  const wrap=el('div','wrap');main.before(wrap);
  wrap.append(side,main);main.replaceChildren(articleHeader,rail,body);
  document.body.classList.add('concept-article-page');
  revealHash(!hasReloadPosition);
}
function adaptPreliminaryConcept() {
  const main=document.querySelector('body > main.text-studies-shell');
  const hero=main?.querySelector(':scope > .ts-hero');
  const content=main?.querySelector(':scope > .ts-section');
  if(!hero||!content||!content.querySelector('#unique-formulations'))return;
  const view=el('div','concept-view study-view');
  const mast=el('div','concept-masthead');
  const h=hero.querySelector('h1'), lead=hero.querySelector('.ts-lead');
  if(!h)return;
  mast.append(h);
  if(lead){lead.className='concept-description';mast.append(lead);}
  const reading=el('div','reader-article-source');
  reading.dataset.readerTitle=h.textContent.trim();
  reading.dataset.readerSubtitle=lead?.textContent.trim()||'';
  const article=el('article');
  article.append(...content.childNodes);
  reading.append(article);view.append(mast,reading);
  const old=el('aside','wiki-sidebar');main.before(old);
  main.classList.remove('text-studies-shell');main.replaceChildren(view);
}
function start() {
  if (document.documentElement.dataset.ebsConceptLayout) return;
  document.documentElement.dataset.ebsConceptLayout='1';
  const ready=()=>{
    document.documentElement.dataset.ebsConceptLayoutReady='1';
    // Apply source-backed definition categories before magazine navigation
    // and fragment alignment. Derived article/research views share this hook.
    import('/assets/definition-groups.js?v=' + templateAssetVersion)
      .then(({enhanceDefinitionGroups})=>enhanceDefinitionGroups())
      .catch(error=>console.error('Definition groups:',error))
      .then(()=>import('/assets/concept-magazine.js?v=' + templateAssetVersion))
      .then(({enhanceConceptMagazine})=>enhanceConceptMagazine())
      .then(()=>{if(/\/(?:article|research)\.html$/.test(location.pathname))revealHash(!hasReloadPosition);})
      .catch(error=>console.error('Concept magazine:',error));
  };
  if (document.body.classList.contains('concept-article-page')) { revealHash(!hasReloadPosition); ready(); return; }
  if (!/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname)) { ready(); return; }
  try {
    adaptPreliminaryConcept();
    if (!document.querySelector('body > main .concept-masthead')) { ready(); return; }
    const css=el('link');css.rel='stylesheet';css.href=`/assets/concept-article.css?v=${templateAssetVersion}`;
    css.addEventListener('load',()=>{try{enhance()}catch(e){console.error('Concept reading layout:',e)}finally{ready()}},{once:true});
    css.addEventListener('error',ready,{once:true});
    document.head.append(css);
  } catch(e) { console.error('Concept reading layout:',e); ready(); }
}
if (!document.documentElement.dataset.ebsConceptHashListeners) {
  document.documentElement.dataset.ebsConceptHashListeners='1';
  window.addEventListener('hashchange',()=>revealHash(true));
  document.addEventListener('click',event=>{const a=event.target.closest('a[href^="#"]');if(!a)return;try{const target=document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));if(target)for(let p=target;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;}catch{}});
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
