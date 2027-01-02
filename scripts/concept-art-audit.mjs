/* One shared browser check for the concept-article artwork contract.
   Checks placement and responsive geometry; it does not judge drawing style. */
import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const execute = promisify(execFile);
const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));

export async function auditConceptArtwork(options = {}) {
  const result = { width: innerWidth, errors: [], opening: null };
  const article = document.querySelector('#ana-main-article, .concept-magazine-article');
  if (!article) { result.errors.push('Concept reader article is missing'); return result; }

  // Verify the visible reader, not the legacy source HTML or the intentionally
  // separate archival view used by the definition-group testing path.
  const archiveView=/^\/study\/(?:anapanasati|uposatha)\//.test(location.pathname) &&
    new URLSearchParams(location.search).get('view')==='research';
  if (!archiveView) {
    const expected=['definition-catalogue','unique-formulations','occurrence-register','lexical-analysis','comparative-studies','research-coverage'];
    const names=['Full definition catalogue','Original texts and aligned formulations','Occurrence register','Lexical analysis','Comparative studies','Research coverage and limits'];
    const docs=[...article.querySelectorAll(':scope > section[id]')].find(section=>
      section.querySelector(':scope > h2')?.textContent.trim()==='Research documentation');
    const rail=document.querySelector('.wrap .evidence-rail');
    const header=rail?.querySelector(':scope > .evidence-header');
    const cta=header?.querySelector('.evidence-button');
    const details=[...docs?.querySelectorAll(':scope > details')||[]];
    const dest=(a,index)=>{
      if(!a)return false;
      const href=a.getAttribute('href');
      const id=expected[index];
      if(href==='sources.html#'+id)return true;
      return (href==='#'+id || (id==='occurrence-register' && href==='#complete-occurrence-register')) &&
        !!document.getElementById(href.slice(1));
    };
    result.documentation={chapter:docs?.id,railTitle:header?.querySelector('h2')?.textContent,
      groups:details.length, desktopLinks:rail?.querySelectorAll(':scope > .rail-desktop a').length,
      mobileLinks:rail?.querySelectorAll(':scope > .rail-mobile a').length};
    const chapters=[...article.querySelectorAll(':scope > section[id]')];
    const headings=chapters.map(section=>section.querySelector(':scope > h2')?.textContent.trim()||'');
    const technical=['Meaning and terminology','Definitions in the early Buddhist texts','Differences between textual traditions','Questions of interpretation','Research documentation'];
    const order=technical.map(heading=>headings.indexOf(heading));
    if (!docs || docs!==chapters.at(-1))
      result.errors.push('Research documentation must be the final reader chapter');
    if (!headings[0]?.startsWith('What is ') ||
        !['Why is it cultivated?','Why does it matter?'].includes(headings[1]) ||
        !['What does the practice involve?','What does understanding it involve?'].includes(headings[2]) ||
        order[0]<4 || order.some((index,i)=>index<0 || (i>0 && index<=order[i-1])))
      result.errors.push('The rendered chapter order must match the approved practice-first reader model');
    if (header?.querySelector('h2')?.textContent.trim()!=='Research documentation' ||
        cta?.textContent.trim()!=='Explore the source data' || cta?.getAttribute('href')!=='#'+docs?.id ||
        header?.querySelectorAll('a').length!==1)
      result.errors.push('Primary research rail must use the approved documentation navigation');
    for (const selector of [':scope > .rail-desktop',':scope > .rail-mobile']) {
      const links=[...rail?.querySelector(selector)?.querySelectorAll('a')||[]];
      if(links.length!==6 || links.some((a,i)=>a.textContent.trim()!==names[i] || !dest(a,i)))
        result.errors.push('Research rail must link to the six source categories: '+selector);
    }
    if(details.length<6 || names.some((name,i)=>details[i]?.querySelector(':scope > summary')?.textContent.trim()!==name ||
        !dest(details[i]?.querySelector(':scope > p > a'),i)))
      result.errors.push('Documentation must provide the six corresponding source disclosures');
    if(!location.hash && details.some(detail=>detail.open))
      result.errors.push('Research disclosures must be closed initially');
    if(docs?.dataset.ebsResearchDocumentation==='1' &&
        document.querySelector('nav[aria-label="Article contents"] .toc > li > a[href="#original-study"]'))
      result.errors.push('The original research archive must not compete with the main reader in its contents');
  }

  const overview = article.querySelector(':scope > section');
  const marked = [...document.querySelectorAll('img[data-concept-opening-art]')];
  result.markedImages = marked.length;
  const misplaced = [...document.querySelectorAll('.evidence-rail img, .wl-rail img, .article-heading img')]
    .filter(img => img.matches('[data-concept-art], [data-concept-opening-art]') ||
      /\/assets\/lotus\//.test(img.getAttribute('src') || ''));
  result.railOrHeadingImages = misplaced.map(img => img.getAttribute('src'));
  if (misplaced.length) result.errors.push('Concept artwork must not be in the rail or title heading');
  if (marked.length !== 1) {
    result.errors.push('Expected exactly one opening illustration, found ' + marked.length);
    return result;
  }
  const image = marked[0];
  if (!overview?.contains(image)) result.errors.push('Opening illustration must be in the first article section');
  if (overview?.querySelector('img') !== image) result.errors.push('Opening illustration must be the first image in the overview');
  if (!image.alt.trim()) result.errors.push('Opening illustration needs descriptive alternative text');
  image.loading = 'eager';
  await Promise.all([document.fonts.ready, image.decode().catch(() => {
    result.errors.push('Opening illustration failed to decode');
  })]);
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const rect = image.getBoundingClientRect(), column = article.getBoundingClientRect();
  const source = new URL(image.getAttribute('src'), location.href).pathname;
  result.opening = { source, mode: image.dataset.conceptOpeningArt,
    width: Math.round(rect.width), height: Math.round(rect.height),
    naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight };
  if (!(rect.width > 0 && rect.height > 0) || getComputedStyle(image).visibility !== 'visible') {
    result.errors.push('Opening illustration is hidden');
  }
  if (rect.left < Math.max(-2, column.left - 2) || rect.right > Math.min(innerWidth + 2, column.right + 2)) {
    result.errors.push('Opening illustration escapes the reading column');
  }
  if (image.naturalHeight && Math.abs(rect.width / rect.height - image.naturalWidth / image.naturalHeight) > 0.02) {
    result.errors.push('Opening illustration is stretched');
  }
  const group = image.closest('.ebs-prose-flow');
  if (group) {
    const figure = image.closest('figure');
    const floated = ['left', 'right'].includes(getComputedStyle(figure).float);
    const groupRect = group.getBoundingClientRect();
    const expectedFloat = innerWidth > 740 && group.clientWidth >= 560 && !group.classList.contains('ebs-prose-flow--stacked');
    const paragraphs = [...group.querySelectorAll(':scope > p')];
    const large = group.classList.contains('ebs-prose-flow--opening');
    result.opening.flow = { readingWidth: Math.round(groupRect.width), floated, expectedFloat, large };
    if (large && innerWidth > 740 && group.clientWidth >= 640) {
      const expectedWidth = Math.min(group.clientWidth * .46, 29 * parseFloat(getComputedStyle(document.documentElement).fontSize));
      if (Math.abs(rect.width - expectedWidth) > 3) result.errors.push('Substantial opening art must use the larger responsive illustration measure');
      if (paragraphs[0] && Math.abs(figure.getBoundingClientRect().top - paragraphs[0].getBoundingClientRect().top) > 12)
        result.errors.push('Opening image and first paragraph must start at the same reading edge');
      if (paragraphs.length > 1 && paragraphs[1].getBoundingClientRect().top - paragraphs[0].getBoundingClientRect().bottom > 30)
        result.errors.push('Second paragraph must continue without an image-height blank row');
    }
    if (floated !== expectedFloat) result.errors.push('Opening illustration must float only at a suitable reading width');
    if (!paragraphs.length || groupRect.bottom < figure.getBoundingClientRect().bottom - 2)
      result.errors.push('Opening figure must be contained with its prose');
    if (floated) {
      const art = figure.getBoundingClientRect();
      const lines = paragraphs.flatMap(p => {
        const range = document.createRange();
        range.selectNodeContents(p);
        return [...range.getClientRects()];
      });
      const beside = lines.some(r => r.width > 0 && r.top < art.bottom && r.bottom > art.top &&
        (r.right <= art.left + 2 || r.left >= art.right - 2));
      if (!beside) result.errors.push('Opening illustration has no actual text wrapping beside it');
    }
  }
  const duplicates = [...document.querySelectorAll('img[src]')].filter(img =>
    new URL(img.getAttribute('src'), location.href).pathname === source);
  if (duplicates.length !== 1) result.errors.push('Opening artwork is duplicated elsewhere on the page');
  const registryImages = [...document.querySelectorAll('img[data-concept-art]')];
  if (registryImages.some(img => img !== image)) result.errors.push('A second registered concept illustration remains');
  if (options.expectedSource && source !== options.expectedSource) {
    // The alpha artwork is a size-optimised derivative of the same original,
    // not a different opening image. Verify its exact manifest mapping and mode.
    let matched = false;
    try {
      const response = await fetch('/assets/lotus/alpha/manifest.json');
      if (response.ok) {
        const manifest = await response.json();
        const mode = document.documentElement.hasAttribute('data-ebs-night') ? 'night' : 'day';
        const variant = manifest.images?.[options.expectedSource]?.[mode];
        matched = Boolean(variant && image.dataset.lotusAlpha === mode &&
          new URL(variant, location.href).pathname === source);
      }
    } catch { /* Missing/unreadable manifest is not proof of artwork identity. */ }
    if (!matched) result.errors.push('Existing opening artwork was not preserved: expected ' + options.expectedSource);
  }
  if (document.documentElement.scrollWidth > innerWidth + 2) result.errors.push('Concept article overflows the viewport');
  return result;
}

export const conceptArtAuditExpression = options =>
  '(' + auditConceptArtwork.toString() + ')(' + JSON.stringify(options || {}) + ')';

/* Shared presentation changes check the complete indexed concept inventory.
   An article-only update checks only changed concepts. Missing/shallow bases
   conservatively use the full inventory; no corpus or model calls are needed. */
export async function conceptArticlePaths(root = repositoryRoot) {
  const directory = await readFile(join(root, 'concepts.html'), 'utf8');
  const paths = [...new Set([...directory.matchAll(/<a\b[^>]*>/gi)].flatMap(match => {
    const tag = match[0];
    if (!/\bclass=["'][^"']*\bstudy-card\b/.test(tag)) return [];
    const href = tag.match(/\bhref=["'](\/study\/[a-z0-9-]+\/index\.html)["']/);
    return href ? [href[1]] : [];
  }))].sort();
  if (!paths.length) throw Error('Concept directory contains no study-card landing pages');
  const before = process.env.EBS_ILLUSTRATION_BASE;
  let changes;
  if (/^[0-9a-f]{40}$/.test(before || '') && before !== '0'.repeat(40)) {
    try {
      changes = (await execute('git', ['diff', '--name-only', '--diff-filter=AMR', before, 'HEAD'],
        { cwd: root })).stdout.trim().split('\n').filter(Boolean);
    } catch { /* Missing base means a full concept placement check. */ }
  }
  const shared = !changes || changes.some(path => path === 'concepts.html' ||
    /^assets\/.*\.(?:css|js|mjs)$/.test(path) ||
    /(?:concept-art-audit|test_back_to_top_browser|template-sync)/.test(path));
  return shared ? paths : paths.filter(path => changes.includes(path.slice(1)) ||
    changes.includes('assets/lotus/concepts/' + path.split('/')[2] + '.webp') ||
    changes.some(changed => changed.startsWith('assets/lotus/' + path.split('/')[2] + '/')));
}
