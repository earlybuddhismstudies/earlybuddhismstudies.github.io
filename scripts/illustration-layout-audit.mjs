/* Shared, read-only browser assertions for editorial illustrations.
   The browser function is self-contained so both existing CDP runners can use it.
   Geometry is measured after fonts/images settle; no screenshots or AI scoring. */
import { readdir, readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const execute = promisify(execFile);
export const repositoryRoot = fileURLToPath(new URL('../', import.meta.url));

export async function auditIllustrationLayout(options = {}) {
  const scope = options.selector ? document.querySelector(options.selector) : document;
  const result = { width: innerWidth, checked: 0, compact: 0, floats: 0, errors: [], figures: [] };
  if (!scope) { result.errors.push('Illustration audit scope is missing'); return result; }
  await document.fonts.ready;
  const figures = [...scope.querySelectorAll('figure.ebs-illustrated-passage')];
  const flows = [...scope.querySelectorAll('.ana-prose-illustrated, .ebs-prose-illustrated')];
  const legacyFlows = [];
  const editorialImages = [...scope.querySelectorAll(
    '#ana-main-article img, .concept-magazine-article img, .reader-article-source article img, .ts-section img'
  )].filter(img => /\/assets\/lotus\//.test(img.getAttribute('src') || '') &&
    !img.closest('.evidence-rail, .wl-rail, .article-heading, .ts-hero, .concept-magazine-illustration'));
  if (options.strict !== false) {
    for (const img of editorialImages) {
      if (!img.getClientRects().length || getComputedStyle(img).visibility === 'hidden') continue;
      if (!img.closest('figure.ebs-illustrated-passage, .ana-prose-illustrated, .ebs-prose-illustrated')) {
        const figure = img.closest('figure') || img, parent = figure.parentElement;
        const imageRect = img.getBoundingClientRect();
        const adjacentProse = [...parent.querySelectorAll(':scope > p, :scope > div > p')];
        const beside = adjacentProse.some(p => {
          const r = p.getBoundingClientRect();
          return r.top < imageRect.bottom && r.bottom > imageRect.top &&
            (r.right <= imageRect.left + 2 || r.left >= imageRect.right - 2);
        });
        const floating = [img, figure].some(node => {
          const value = getComputedStyle(node).getPropertyValue('float');
          return value === 'left' || value === 'right';
        });
        if (floating || beside) {
          // Existing semantic prose floats can be checked without converting
          // their pages. Recognize only a simple figure in its own flow-root,
          // followed by consecutive narrative paragraphs. A cleared credit or
          // later topic must not conceal a vacant region beside the figure.
          const paragraphs = [];
          for (let next = figure.nextElementSibling; next?.tagName === 'P'; next = next.nextElementSibling) {
            if (!['', 'none'].includes(getComputedStyle(next).getPropertyValue('clear'))) break;
            if (next.textContent.trim()) paragraphs.push(next);
          }
          const simpleFigure = figure.tagName === 'FIGURE' && img.parentElement === figure &&
            figure.querySelectorAll('img').length === 1 &&
            [...figure.children].every(child => child === img || child.tagName === 'FIGCAPTION');
          const contained = getComputedStyle(parent).display === 'flow-root' &&
            ['left', 'right'].includes(getComputedStyle(figure).getPropertyValue('float'));
          if (simpleFigure && contained && paragraphs.length) {
            legacyFlows.push({ flow: parent, figure, paragraphs, mode: 'contained figure float' });
          } else result.errors.push('Unmanaged side-by-side article illustration: ' +
            img.getAttribute('src') + '. Use a supported illustrated-passage or contained prose-float pattern.');
        }
      }
    }
  }
  const images = [...new Set([...figures, ...flows, ...legacyFlows.map(item => item.figure)]
    .flatMap(node => [...node.querySelectorAll('img')]))];
  for (const img of images) img.loading = 'eager';
  await Promise.all(images.map(async img => {
    // The alpha artwork manifest may replace the original src asynchronously
    // while decode() is pending. A rejected decode of the superseded source
    // is not a failed decode of the image now displayed. Retry only on a
    // source change; a stable-source failure must still fail the audit.
    for (let attempt = 0; attempt < 3; attempt++) {
      const source = img.getAttribute('src');
      let decoded = false;
      try { await img.decode(); decoded = true; } catch {}
      await new Promise(resolve => requestAnimationFrame(resolve));
      if (img.getAttribute('src') !== source) continue;
      if (decoded && img.naturalWidth > 0) return;
      result.errors.push('Illustration failed to decode: ' + source);
      return;
    }
    result.errors.push('Illustration source did not stabilize: ' + img.getAttribute('src'));
  }));
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const rect = node => node.getBoundingClientRect();
  const shown = node => node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
  const label = node => node.id || node.closest('.ana-subtopic')?.querySelector('h3[id]')?.id ||
    node.querySelector('h3[id]')?.id || node.closest('[id]')?.id ||
    node.querySelector('img')?.getAttribute('src') || 'illustration';
  const error = (node, message) => result.errors.push(label(node) + ': ' + message);
  const fits = node => {
    const r = rect(node);
    return r.width > 0 && r.left >= -2 && r.right <= innerWidth + 2 &&
      node.scrollWidth <= node.clientWidth + 2;
  };
  // Paragraph boxes extend behind a float. Measure actual text lines instead.
  const lines = paragraphs => paragraphs.flatMap(paragraph => {
    const values = [], walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      values.push(...[...range.getClientRects()].filter(r => r.width > 0 && r.height > 0));
    }
    return values;
  });
  const balance = (owner, illustration, paragraphs, mode) => {
    const ink = lines(paragraphs);
    if (!ink.length) { error(owner, 'Illustrated explanation has no visible prose'); return; }
    const imageRect = rect(illustration), bottom = Math.max(...ink.map(r => r.bottom));
    const lineHeight = parseFloat(getComputedStyle(paragraphs[0]).lineHeight) || 30;
    const gap = Math.max(0, imageRect.bottom - bottom);
    const limit = Math.max(96, 3 * lineHeight);
    const metric = { id: label(owner), mode, readingWidth: Math.round(rect(owner).width),
      illustrationWidth: Math.round(imageRect.width), illustrationHeight: Math.round(imageRect.height), emptyBelowProse: Math.round(gap),
      allowedGap: Math.round(limit) };
    result.figures.push(metric);
    // Both an absolute and proportional excess must be present. Small natural
    // differences are allowed; a tall caption beside a short paragraph is not.
    if (gap > limit && gap > imageRect.height * .25) {
      error(owner, 'Unbalanced ' + mode + ': ' + Math.round(gap) +
        'px empty below the prose beside a ' + Math.round(imageRect.height) +
        'px illustration at ' + metric.readingWidth +
        'px reading width. Use a compact illustration or stacked variant.');
    }
  };
  for (const figure of figures) {
    const bodies = figure.querySelectorAll(':scope > .ebs-illustrated-passage__body');
    const body = bodies[0];
    const media = body?.querySelector(':scope > figure.ebs-illustrated-passage__media');
    const captions = media?.querySelectorAll(':scope > figcaption') || [];
    const caption = captions[0];
    const imgs = media?.querySelectorAll(':scope > img.ebs-illustrated-passage__image') || [];
    const paragraphs = [...(body?.querySelectorAll(':scope > p') || [])];
    if (bodies.length !== 1 || captions.length !== 1 || imgs.length !== 1 ||
        !paragraphs.length || !caption?.textContent.trim() ||
        imgs[0]?.nextElementSibling !== caption || figure.querySelectorAll('img').length !== 1) {
      error(figure, 'Expected one body containing prose and a media figure with its image immediately followed by its caption');
      continue;
    }
    if (!shown(figure)) continue;
    const img = imgs[0], imageRect = rect(img), bodyRect = rect(body), captionRect = rect(caption);
    result.checked++; result.compact++;
    if (![figure, body, media, img, caption].every(fits) || !img.naturalWidth) {
      error(figure, 'Illustration, prose or caption overflows its reading width or is not visible');
    }
    if (img.naturalWidth && Math.abs(imageRect.height - imageRect.width * img.naturalHeight / img.naturalWidth) > 2) {
      error(figure, 'Illustration must retain its intrinsic proportions');
    }
    const captionGap = captionRect.top - imageRect.bottom;
    if (captionGap < -2 || captionGap > 12 ||
        Math.abs(captionRect.width - imageRect.width) > 3 ||
        Math.abs(captionRect.left - imageRect.left) > 3) {
      error(figure, 'Caption must stay directly below and aligned with its own image (gap: ' + Math.round(captionGap) + 'px)');
    }
    if (bodyRect.bottom < captionRect.bottom - 2) error(figure, 'Caption escapes into the following article content');
    if (imageRect.right > bodyRect.right + 2 || imageRect.left < bodyRect.left - 2) {
      error(figure, 'Image escapes the illustrated passage');
    }
    const floated = ['left', 'right'].includes(getComputedStyle(media).getPropertyValue('float'));
    const stacked = figure.classList.contains('ebs-illustrated-passage--stacked');
    if (bodyRect.width >= 562 && !stacked && !floated) {
      error(figure, 'Shared wide-column illustration layout did not activate');
    }
    if (bodyRect.width < 558 && floated) error(figure, 'Narrow reading column must stack the illustration');
    const continuation = paragraphs.filter(p=>p.classList.contains('ebs-illustrated-passage__continuation'));
    const introduction = paragraphs.filter(p=>!continuation.includes(p));
    if (!floated && introduction.length && imageRect.top < Math.max(...introduction.map(p => rect(p).bottom)) - 2) {
      error(figure, 'Stacked illustrations must follow their related prose');
    }
    if (!floated && continuation.some(p=>rect(p).top < captionRect.bottom-2)) {
      error(figure, 'Stacked continuation must follow the image caption');
    }
    if (floated) {
      const readingLine = parseFloat(getComputedStyle(paragraphs[0]).lineHeight) || 30;
      for(let j=1;j<paragraphs.length;j++){
        const prev=lines([paragraphs[j-1]]),next=lines([paragraphs[j]]);
        if(prev.length&&next.length&&Math.min(...next.map(r=>r.top))-Math.max(...prev.map(r=>r.bottom))>readingLine*1.35)
          error(figure,'Excessive gap between adjacent illustrated prose paragraphs');
      }
      const next=figure.nextElementSibling;
      if(next?.matches('p:not([class],[lang],[role],[style],[hidden])')&&!figure.matches('.ebs-illustrated-passage--standalone')){
        const before=lines(paragraphs),after=lines([next]);
        if(before.length&&after.length&&Math.min(...after.map(r=>r.top))-Math.max(...before.map(r=>r.bottom))>readingLine*1.35)
          error(figure,'Following prose unnecessarily clears the illustration; continue within the shared flow');
      }
      balance(figure, img, paragraphs, 'image/prose row');
    }
    else result.figures.push({ id: label(figure), mode: 'stacked', readingWidth: Math.round(bodyRect.width) });
  }
  const proseFloats = flows.map(flow => ({ flow, figure: flow.querySelector(':scope > figure'),
    paragraphs: [...flow.querySelectorAll(':scope > p')], mode: 'whole-figure float' })).concat(legacyFlows);
  for (const { flow, figure, paragraphs, mode } of proseFloats) {
    if (!figure?.querySelector('img') || !paragraphs.length) {
      error(flow, 'A prose float needs its own figure and adjacent paragraphs');
      continue;
    }
    if (!shown(flow)) continue;
    result.checked++; result.floats++;
    if (![flow, figure, ...figure.querySelectorAll('img, figcaption')].every(fits)) {
      error(flow, 'Floated illustration or caption overflows its reading width');
    }
    if (['left', 'right'].includes(getComputedStyle(figure).getPropertyValue('float'))) {
      balance(flow, figure, paragraphs, mode);
      if (rect(flow).bottom < rect(figure).bottom - 2) error(flow, 'Float escapes into the following topic');
    } else result.figures.push({ id: label(flow), mode: 'stacked', readingWidth: Math.round(rect(flow).width) });
  }
  if (document.documentElement.scrollWidth > innerWidth + 2) {
    result.errors.push('Illustrated page has horizontal viewport overflow');
  }
  return result;
}

export const illustrationAuditExpression = options =>
  '(' + auditIllustrationLayout.toString() + ')(' + JSON.stringify(options || {}) + ')';

/* Restrict extra browser visits to changed illustrated articles. Shared asset
   changes and unavailable bases conservatively check the small illustration
   inventory; no corpus retrieval or all-page browser sweep is involved. */
export async function illustratedArticlePaths(root = repositoryRoot) {
  const candidates = [];
  async function inventory(directory = '') {
    for (const entry of await readdir(join(root, directory), { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name.startsWith('_') ||
          ['assets', 'scripts', 'node_modules'].includes(entry.name)) continue;
      const path = directory ? directory + '/' + entry.name : entry.name;
      if (entry.isDirectory()) await inventory(path);
      else if (entry.isFile() && entry.name.endsWith('.html')) candidates.push(path);
    }
  }
  await inventory();
  let changes;
  const before = process.env.EBS_ILLUSTRATION_BASE;
  if (/^[0-9a-f]{40}$/.test(before || '') && before !== '0'.repeat(40)) {
    try {
      const diff = await execute('git', ['diff', '--name-only', '--diff-filter=AMR', before, 'HEAD'], { cwd: root });
      changes = diff.stdout.trim().split('\n').filter(Boolean);
    } catch { /* Missing shallow base: the bounded inventory remains the fallback. */ }
  }
  const shared = !changes || changes.some(path => /^assets\/.*\.(?:css|js|mjs)$/.test(path) ||
    /(?:illustration-layout|test_back_to_top_browser|template-sync)/.test(path));
  const pages = [];
  for (const path of candidates.sort()) {
    if (!shared && !changes.includes(path)) continue;
    let source;
    try { source = await readFile(join(root, path), 'utf8'); }
    catch (error) { if (error.code === 'ENOENT') continue; throw error; }
    if (!/<(?:article|section)\b/.test(source)) continue;
    if (/ebs-illustrated-passage|ana-prose-illustrated/.test(source) ||
        /<img\b[^>]*src=["'][^"']*\/assets\/lotus\//.test(source) &&
        /ana-main-article|reader-article-source|ts-section/.test(source)) pages.push('/' + path);
  }
  return pages;
}
