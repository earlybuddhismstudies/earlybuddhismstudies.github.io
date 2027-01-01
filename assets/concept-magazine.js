import {hasReloadPosition} from './reading-position.mjs?v=1';
/* Present existing Concept Studies with the approved magazine reading rhythm.
   This module moves existing DOM nodes only. Research text, source pairs,
   stable IDs, review records and the full research disclosure stay intact. */
const declaredTemplateVersion = document.querySelector('meta[name="ebs-template-version"]')?.content;
const templateAssetVersion = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(declaredTemplateVersion || '') ? declaredTemplateVersion : 'concept-magazine-3';

const {conceptImage} = await import('/assets/white-lotus.js?v=' + templateAssetVersion);

const sourcePassages = '.ebs-source-passage, .ts-source-quote, .ts-quote, .source-passage, .source-original, .source-translation';
const words = node => (node?.textContent.trim().match(/\S+/gu) || []).length;
let enhancement;

function readerLayout() {
  if (!document.body?.classList.contains('concept-article-page')) return null;
  const article = document.querySelector('.article-flow .reader-article-source > article, .article-flow > article');
  const masthead = document.querySelector('main .article-heading');
  return article && masthead ? {article, masthead} : null;
}

function readerLayoutReady() {
  const current = readerLayout();
  if (current) return Promise.resolve(current);
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      const current = readerLayout();
      if (!current) return;
      observer.disconnect();
      resolve(current);
    });
    observer.observe(document.documentElement, {
      childList:true, subtree:true, attributes:true, attributeFilter:['class']
    });
  });
}

function readerShellReady() {
  const root = document.documentElement;
  if (root.dataset.ebsLayoutReady === '1') return Promise.resolve();
  return new Promise(resolve => {
    const observer = new MutationObserver(() => {
      if (root.dataset.ebsLayoutReady !== '1') return;
      observer.disconnect();
      resolve();
    });
    observer.observe(root, {attributes:true, attributeFilter:['data-ebs-layout-ready']});
  });
}

function preserveArtworkPlacement(image, figure = null) {
  image.dataset.conceptOpeningArt = figure ? 'shared' : 'custom';
  image.loading = 'eager';
  image.decoding = 'async';
  const place = () => {
    if (figure?.isConnected) {
      image.classList.remove('wl-art');
      image.classList.add('concept-magazine-art');
      image.style.maxWidth = '';
      if (image.parentElement !== figure) figure.append(image);
    }
    // Older cached shells may have made a second registry image. Preserve the
    // authored opening and discard only shell-owned rail/title illustrations.
    for (const duplicate of document.querySelectorAll(
      '.evidence-rail .wl-context > img, .article-heading > img[data-concept-art], body > .wl-rail img[data-concept-art]'
    )) if (duplicate !== image) duplicate.remove();
  };
  // Cached shell versions may still have an older synchronous image handler.
  // Reassert ownership after every handler has run, using the same image node.
  matchMedia('(max-width:980px)').addEventListener('change', () => requestAnimationFrame(place));
  place();
}

function openingImage(overview) {
  return overview?.querySelector('img[data-concept-opening-art], .concept-magazine-illustration img, figure img, img[src*="/assets/lotus/"]');
}

function stylesheet() {
  let link = document.querySelector('link[data-concept-magazine-style], link[href^="/assets/concept-magazine.css"]');
  if (link?.sheet) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const fresh = !link;
    if (fresh) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `/assets/concept-magazine.css?v=${templateAssetVersion}`;
      link.dataset.conceptMagazineStyle = '';
    }
    link.addEventListener('load', resolve, {once:true});
    link.addEventListener('error', () => reject(new Error('Concept magazine stylesheet unavailable')), {once:true});
    if (fresh) document.head.append(link);
    else if (document.readyState === 'complete' && !link.sheet) reject(new Error('Concept magazine stylesheet did not load'));
  });
}

// Reuse plain editorial paragraphs; never move source passages, diagrams,
// custom compositions or a heading into the float group.
const openingProse = node => node?.matches('p:not([lang], .reader-scope, .scope-note, .meta, .kicker)') && words(node) > 0;
function sizeOpeningFlow(group) {
  const count = [...group.children].filter(openingProse).reduce((total, p) => total + words(p), 0);
  group.classList.toggle('ebs-prose-flow--opening', count >= 85 && !group.classList.contains('ebs-prose-flow--stacked'));
}
function integrateOpeningArtwork(overview, figure) {
  if (!figure || document.body.classList.contains('ana-editorial-pilot')) return;
  const existingFlow = figure.closest('.ebs-prose-flow');
  if (existingFlow?.parentElement === overview) {
    sizeOpeningFlow(existingFlow);
    return;
  }
  if (figure.closest('.ebs-prose-illustrated, .ebs-illustrated-passage, .ana-prose-illustrated')) return;
  if (figure.querySelector('figcaption') && words(figure.querySelector('figcaption')) > 20) return;
  // A cached magazine module may have created the former two-column grid.
  const legacy = figure.parentElement;
  if (legacy.matches('.concept-magazine-opening') && legacy.parentElement === overview &&
      [...legacy.children].every(node => node === figure || openingProse(node))) {
    legacy.before(...legacy.childNodes);
    legacy.remove();
  }
  const previous = figure.previousElementSibling;
  if (figure.parentElement === overview && openingProse(previous)) previous.before(figure);
  if (figure.parentElement !== overview || !openingProse(figure.nextElementSibling)) return;
  const group = document.createElement('div');
  group.className = 'ebs-prose-illustrated ebs-prose-flow';
  let end = figure.nextElementSibling;
  let count = 0;
  while (openingProse(end)) { count += words(end); end = end.nextElementSibling; }
  if (count < 35) group.classList.add('ebs-prose-flow--stacked');
  figure.before(group);
  for (let node = figure; node && node !== end;) {
    const next = node.nextSibling;
    group.append(node);
    node = next;
  }
  sizeOpeningFlow(group);
}
function paragraphsBesideArtwork(article, overview) {
  if (!overview) return;
  const existing = openingImage(overview);
  if (existing) {
    // Preserve authored custom arrangements and reuse simple opening figures.
    const figure = existing.closest('.concept-magazine-illustration');
    preserveArtworkPlacement(existing, figure);
    integrateOpeningArtwork(overview, figure);
    return;
  }
  const lead = [...overview.children].find(node => openingProse(node) && words(node) >= 20);
  lead?.classList.add('concept-magazine-lead');
  const image = document.querySelector(
    '.article-heading img[data-concept-art], .evidence-rail img[data-concept-art], body > .wl-rail img[data-concept-art]'
  ) || conceptImage(location.pathname);
  if (!image) return;
  const figure = document.createElement('figure');
  figure.className = 'concept-magazine-illustration';
  figure.append(image);
  if (lead) lead.before(figure);
  else {
    const start = overview.querySelector(':scope > h2');
    if (start) start.after(figure);
    else overview.prepend(figure);
  }
  preserveArtworkPlacement(image, figure);
  integrateOpeningArtwork(overview, figure);
}

// Reader chapters and research documentation have different roles. Adapt the
// existing DOM, not the source archive: all IDs, links and source text remain
// available to fragment navigation and the research registers.
const researchSections = new Set([
  'unique-formulations', 'occurrence-register', 'complete-occurrence-register',
  'comparative-studies', 'research-findings', 'definition-catalogue',
  'definition-coverage', 'research-coverage'
]);
const researchLinks = new Set(['reader-research', 'explore-research', 'ss-explore']);
const referenceSections = new Set(['reader-references', 'article-references',
  'references', 'reader-further-study', 'article-related', ...researchLinks]);
function organizeReader(article) {
  const overview = article.querySelector(':scope > section#concept-overview, :scope > section#overview');
  const definitions = article.querySelector(':scope > section#definitions');
  const terminology = article.querySelector(':scope > section#lexical-analysis');
  // Canonical source headings and their order remain unchanged in the HTML.
  // Reader navigation follows the actual reading order and display headings.
  if (overview && definitions && terminology &&
      (definitions.compareDocumentPosition(terminology) & Node.DOCUMENT_POSITION_FOLLOWING))
    definitions.before(terminology);

  // Later research propagation may append a new substantive chapter after
  // a summary or reference list. Keep the teaching continuous and collect
  // the existing end matter at the end of the visible reader, without
  // altering any article source or the order within each reference list.
  const direct = [...article.children];
  const endMatter = direct.filter(node => node.tagName === 'SECTION' &&
    (referenceSections.has(node.id) || node.id === 'related-concepts' ||
      /(?:^|-)summary$/.test(node.id)));
  const endRank = node => researchLinks.has(node.id) ? 4 :
    /(?:^|-)summary$/.test(node.id) ? 0 :
    /references$/.test(node.id) || node.id === 'references' ? 3 :
    node.id === 'related-concepts' || node.id === 'article-related' ? 1 : 2;
  for (const section of endMatter.sort((a,b) => endRank(a)-endRank(b))) article.append(section);
  const archival = direct.filter(node => node.tagName === 'SECTION' && researchSections.has(node.id));
  const links = direct.find(node => node.tagName === 'SECTION' && researchLinks.has(node.id));
  if (archival.length && !article.querySelector(':scope > details[data-concept-research]')) {
    const disclosure = document.createElement('details');
    disclosure.className = 'research-disclosure concept-reader-documentation';
    disclosure.dataset.conceptResearch = '';
    disclosure.id = 'concept-reader-documentation';
    if (document.getElementById(disclosure.id)) return;
    const summary = document.createElement('summary');
    summary.textContent = 'Full research materials';
    disclosure.append(summary);
    // Keep reader-level related concepts and summaries visible before research.
    article.append(disclosure);
    for (const section of archival) disclosure.append(section);
    if (links) disclosure.before(links);
    else {
      const section = document.createElement('section');
      section.id = 'concept-explore-research';
      section.className = 'concept-magazine-reference';
      const heading = document.createElement('h2');
      heading.textContent = 'Explore the research';
      const list = document.createElement('ul');
      for (const source of archival) {
        const title = source.querySelector(':scope > h2');
        if (!title) continue;
        const row = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#' + encodeURIComponent(source.id);
        a.textContent = title.textContent.trim();
        row.append(a); list.append(row);
      }
      section.append(heading,list);
      disclosure.before(section);
    }
    // A linked source must still be reachable on initial page load, even
    // though the base shell resolved its fragment before this enhancement.
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch {}
    if (target && disclosure.contains(target)) disclosure.open = true;
  }
  for (const [section, old, label] of [
    [overview, 'overview', 'Introduction'],
    [terminology, 'lexical analysis', 'Meaning and terminology']
  ]) {
    const h = section?.querySelector(':scope > h2');
    if (!h || h.textContent.trim().toLowerCase() !== old || h.children.length) continue;
    h.textContent = label;
    for (const a of document.querySelectorAll('nav[aria-label="Article contents"] a')) {
      try {
        if (a.hash && decodeURIComponent(a.hash.slice(1)) === section.id) a.textContent = label;
      } catch { /* malformed legacy fragment */ }
    }
  }
}

function chapters(article) {
  const sections = [...article.children].filter(node => node.tagName === 'SECTION' && node.querySelector(':scope > h2'));
  let number = 0;
  for (const [index, section] of sections.entries()) {
    section.classList.add('concept-magazine-chapter');
    const overview = index === 0;
    const compact = !overview && (referenceSections.has(section.id) ||
      section.id === 'concept-explore-research');
    section.classList.toggle('concept-magazine-reference', compact);
    if (compact) section.style.removeProperty('--concept-chapter-folio');
    else section.style.setProperty('--concept-chapter-folio', '"' + String(++number).padStart(2, '0') + '"');
    if (overview) section.classList.add('concept-magazine-overview');
  }
  paragraphsBesideArtwork(article, sections[0]);
  return sections;
}

function quotations(article) {
  let count = 0;
  const used = new Set();
  for (const quote of article.querySelectorAll('blockquote')) {
    if (count === 3) break;
    const section = quote.closest('.concept-magazine-chapter');
    if (!section || used.has(section) || quote.closest(sourcePassages) ||
        quote.matches('[lang]:not([lang|="en"])') || quote.querySelector('[lang]:not([lang|="en"])') ||
        words(quote) < 15 || words(quote) > 85) continue;
    const figure = quote.closest('figure');
    if (figure && (figure.querySelectorAll('blockquote').length !== 1 || figure.querySelector('[lang]:not([lang|="en"])'))) continue;
    const attributed = quote.hasAttribute('cite') || quote.querySelector('cite a[href], footer a[href], small a[href]') ||
      figure?.querySelector('figcaption a[href]');
    if (!attributed) continue;
    (figure || quote).classList.add('concept-magazine-pullquote');
    used.add(section);
    count++;
  }
}

function tables(article) {
  for (const table of article.querySelectorAll('table')) {
    if (table.closest(sourcePassages) || table.closest('.vocabulary, .aligned-reader, [data-reader], [data-pali-align]') ||
        table.querySelector('input, select, textarea')) continue;
    let wrap = table.parentElement;
    if (!wrap.matches('.table-wrap, .table-scroll, .ebs-editorial-table-wrap, .concept-magazine-table-scroll')) {
      wrap = document.createElement('div');
      table.before(wrap);
      wrap.append(table);
    }
    wrap.classList.add('concept-magazine-table-scroll');
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    const label = table.caption?.textContent.trim() || table.closest('section')?.querySelector('h2,h3')?.textContent.trim();
    if (!wrap.hasAttribute('aria-label') && !wrap.hasAttribute('aria-labelledby')) wrap.setAttribute('aria-label', label ? label + ' — table' : 'Study table');
    // Keep semantic status backgrounds and specialist data controls untouched.
    if (!table.querySelector('[data-status], [class*="status"], [style*="background"], .verified, .pending, .provisional, .warning')) {
      table.classList.add('concept-magazine-table');
    }
  }
}

function contents(article, sections) {
  const navs = [...document.querySelectorAll('nav[aria-label="Article contents"]')];
  const targets = [];
  const primary = new Map();
  const targetOf = link => {
    try { return link?.hash ? document.getElementById(decodeURIComponent(link.hash.slice(1))) : null; }
    catch { return null; }
  };
  // A remodeled reader adds real direct subject sections without rewriting
  // the original source navigation. Index those sections on both navigation
  // surfaces, preserving the original research rows and their nested links.
  const additions = [...article.querySelectorAll(':scope > section[id]')];
  if (additions.length) {
    for (const nav of navs) {
      const list = nav.querySelector('.toc');
      if (!list) continue;
      for (const section of additions) {
        const heading = section.querySelector(':scope > h2');
        if (!heading?.textContent.trim() ||
            [...list.querySelectorAll(':scope > li > a')].some(link => targetOf(link) === section)) continue;
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = '#' + encodeURIComponent(section.id);
        link.textContent = heading.textContent.trim();
        row.append(link);
        list.append(row);
      }
      // Move, rather than replace, existing rows. This preserves their
      // research destinations and any already-enhanced subnavigation.
      const rows = [...list.children].map(row => ({
        row, target: targetOf(row.querySelector(':scope > a'))
      })).filter(item => item.target && (article.contains(item.target) || item.target.id === 'original-study'));
      rows.sort((a, b) => a.target === b.target ? 0 :
        a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
      for (const {row} of rows) list.append(row);
    }
  }
  // Some existing studies navigate by subject sections inside Research Findings.
  // Keep that useful structure instead of replacing it with the outer scaffold.
  for (const link of navs[0]?.querySelectorAll('.toc > li > a') || []) {
    const node = targetOf(link);
    if (node && (article.contains(node) || node.id === 'original-study')) primary.set(node.id, node);
  }
  const ordered = [...primary.values()].sort((a, b) =>
    a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  let serial = 0;
  for (const section of ordered) {
    const subs = [];
    // Individual formulation entries have their own source navigation. Preserve
    // that register instead of placing hundreds of witness titles in the TOC.
    if (article.contains(section) && !['unique-formulations', 'occurrence-register'].includes(section.id)) {
      const container = section.matches('h2,h3') ? section.parentElement : section;
      for (const heading of container.querySelectorAll(':scope > h3, :scope > section > h3')) {
        if (heading.closest(sourcePassages) || !heading.textContent.trim()) continue;
        if (heading === section || primary.has(heading.id) ||
            [...primary.values()].some(node => node !== section && node.contains(heading))) continue;
        if (!heading.id) {
          let id;
          do { id = 'concept-reading-heading-' + (++serial); } while (document.getElementById(id));
          heading.id = id;
        }
        subs.push({node:heading, href:'#' + encodeURIComponent(heading.id)});
      }
    }
    const rows = [];
    for (const nav of navs) {
      const link = [...nav.querySelectorAll('.toc > li > a')].find(a => targetOf(a) === section);
      if (!link) continue;
      const row = link.parentElement;
      row.classList.add('concept-magazine-nav-item');
      let list = row.querySelector(':scope > .concept-magazine-subtoc');
      if (subs.length && !list) {
        list = document.createElement('ul');
        list.className = 'concept-magazine-subtoc';
        list.hidden = true;
        for (const sub of subs) {
          const item = document.createElement('li');
          const a = document.createElement('a');
          a.href = sub.href;
          a.textContent = sub.node.textContent.trim();
          item.append(a);
          list.append(item);
        }
        row.append(list);
      }
      rows.push({link, list});
    }
    targets.push({node:section, rows, subs});
  }
  if (!targets.length) return;
  let queued = false;
  function update() {
    queued = false;
    // Follow the same reading edge as native anchor navigation. A fixed line
    // farther down the screen can skip over a short reference section.
    const line = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 2;
    // Closed research disclosures have descendants with empty rectangles;
    // those must not steal the active indicator from a visible chapter.
    const visible = node => node.getClientRects().length > 0;
    let active = targets.find(target => visible(target.node)) || targets[0];
    for (const target of targets) if (visible(target.node) && target.node.getBoundingClientRect().top <= line) active = target;
    let sub;
    for (const item of active.subs) if (visible(item.node) && item.node.getBoundingClientRect().top <= line) sub = item;
    for (const target of targets) for (const row of target.rows) {
      const current = target === active;
      if (current) row.link.setAttribute('aria-current', 'location');
      else row.link.removeAttribute('aria-current');
      if (row.list) {
        row.list.hidden = !current;
        for (const link of row.list.querySelectorAll('a')) {
          if (current && link.getAttribute('href') === sub?.href) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    }
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  window.addEventListener('hashchange', schedule);
  document.addEventListener('toggle', schedule, true);
  window.addEventListener('load', schedule, {once:true});
  schedule();
}

async function enhance() {
  const root = document.documentElement;
  if (!/^\/study\/[a-z0-9-]+\/(?:index\.html|article\.html)?$/.test(location.pathname)) {
    root.dataset.ebsConceptMagazineReady = 'not-applicable';
    return;
  }
  // Start independently of which version built the base reader. An early call
  // waits for the real DOM instead of permanently caching "not applicable".
  const {article, masthead} = await readerLayoutReady();
  if (document.body.classList.contains('ana-editorial-pilot')) {
    const overview = [...article.children].find(node => node.tagName === 'SECTION');
    paragraphsBesideArtwork(article, overview);
    root.dataset.ebsConceptMagazineMode = 'pilot';
    root.dataset.ebsConceptMagazineReady = '1';
    return;
  }
  await stylesheet();
  document.body.classList.add('concept-magazine-page');
  article.classList.add('concept-magazine-article');
  masthead.classList.add('concept-magazine-masthead');
  for (const toc of document.querySelectorAll('details.mobile-toc')) toc.open = false;
  // A split concept's canonical index is its research archive. Do not
  // rearrange that archive when visitors explicitly request it or follow a
  // legacy deep link. Its separate article receives the shared reader style.
  if (!document.querySelector('script[data-ebs-concept-entry]')) organizeReader(article);
  const sections = chapters(article);
  quotations(article);
  tables(article);
  contents(article, sections);
  const hash = location.hash;
  if (hash) {
    // The shell can still change the reading width after the article exists.
    // Align deep links only after that width and its fonts have settled.
    await readerShellReady();
    await document.fonts?.ready;
  }
  await new Promise(resolve => requestAnimationFrame(() => {
    if (!hasReloadPosition && hash && location.hash === hash) {
      let target;
      try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch {}
      target?.scrollIntoView({block:'start', behavior:'instant'});
    }
    resolve();
  }));
  root.dataset.ebsConceptMagazineReady = '1';
  root.dataset.ebsConceptMagazineMode = 'shared';
}

export function enhanceConceptMagazine() {
  return enhancement ||= enhance();
}
