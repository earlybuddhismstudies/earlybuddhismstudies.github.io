/* Central adapter for explicitly identified editorial original/translation pairs.
   Keep the existing text, nodes, IDs, citations, listeners and passage attributes.
   Never guess that free-running commentary is a translation. */
if (!window.__ebsSourcePassages) {
window.__ebsSourcePassages = true;
const css=document.createElement("link");css.rel="stylesheet";css.href="/assets/source-passages.css?v=1";css.dataset.ebsSourcePassages="";document.head.append(css);
const containerSelector = 'figure,blockquote,.source-passage,.source-pair,.quote-pair,.ebs-source-passage,.ts-source-quote,.ts-quote,.research-quotation,.lay-quote,.w-quote';
const originalSelector = ':is(blockquote,p,div)[lang|="pi"],:is(blockquote,p,div)[lang|="pli"]';
const explicitTranslation = ':is(blockquote,p,div)[lang|="en"],.english-quotation,.translation-quotation,.translation,.source-translation,.ts-source-translation';
const creditSelector = 'figcaption,cite,footer,small,.ts-status,.ts-source-label,.source-credit';
const excluded = '.aligned-reader,.ts-aligned,.parallel,[data-reader],[data-pali-align],table,.vocab,.vocabulary,.vocab-table,[data-practice],.ps-exercise,.discovery-home';
const creditText = /\b(?:translation|rendering|translated|english|literal gloss|glosses)\b/i;
const sourceURL = 'a[href*="suttacentral.net/"],a[href*="dhammatalks.org/"],a[href*="dhammatalks.net/"]';
const children = el => Array.from(el.children);
const plainParagraph = el => el?.matches('p:not([lang]),blockquote:not([lang])') && !el.matches(creditSelector) && !el.matches('.ts-source-label');
const isExplicit = el => el?.matches(explicitTranslation) && !el.matches(creditSelector);
const hasCredit = el => el && creditText.test(el.textContent) && (el.matches(creditSelector) || el.querySelector(sourceURL));
function mark(container, original, translation, credits = []) {
  container.classList.add('ebs-bilingual-quote');
  original.classList.add('ebs-quote-original');
  // Training quotations can contain a separate source label inside their translation wrapper.
  if (translation.matches('.ts-source-translation')) {
    const paragraphs = children(translation).filter(el => el.matches('p,blockquote') && !el.matches(creditSelector));
    if (paragraphs.length === 1) translation = paragraphs[0];
    else if (paragraphs.length > 1) {
      // Mark the wrapper once, rather than relabelling every paragraph.
      translation.classList.add('ebs-quote-translation');
      for (const p of paragraphs) if (!p.hasAttribute('lang')) p.lang = 'en';
    }
  }
  translation.classList.add('ebs-quote-translation');
  if (!translation.hasAttribute('lang')) translation.lang='en';
  credits.forEach(el=>el.classList.add('ebs-quote-credit'));
}
function existing(container) {
  if (container.closest(excluded) || container.classList.contains('ebs-bilingual-quote') || container.parentElement?.closest('.ebs-bilingual-quote')) return;
  const items = children(container);
  const original = items.find(el => el.matches(originalSelector));
  if (!original) return;
  const following = items[items.indexOf(original)+1];
  if (!following) return;
  const credits = items.filter(el=>el.matches(creditSelector));
  // An explicitly bilingual quotation container with both text and a source credit
  // is the established legacy markup; prose outside it is not assumed to be translation.
  const recognised = container.matches('.ebs-source-passage,.ts-quote,.ts-source-quote,.research-quotation,.lay-quote,.w-quote,.source-passage,.source-pair,.quote-pair');
  if (isExplicit(following) || (recognised && plainParagraph(following) && credits.length && (credits.some(hasCredit) || following.matches('blockquote') || credits.some(el=>el.querySelector(sourceURL))))) {
    mark(container,original,following,credits);
  }
}
function adjacent(original) {
  if (original.closest(excluded) || original.closest('.ebs-bilingual-quote') || original.parentElement?.matches(containerSelector)) return;
  const translation=original.nextElementSibling;
  const credit=translation?.nextElementSibling;
  if (!translation || !(isExplicit(translation) || (plainParagraph(translation) && hasCredit(credit)))) return;
  // Only an attributed standalone quote or explicitly marked translation; never an ordinary Pāli paragraph.
  if (!original.matches('blockquote,.ts-quote,.source-original')) return;
  if (!isExplicit(translation) && !credit?.matches(creditSelector)) return;
  const group=document.createElement('figure');
  group.className='ebs-source-passage';
  original.before(group);
  group.append(original,translation);
  const credits=[];
  if (credit?.matches(creditSelector) && hasCredit(credit)) {group.append(credit);credits.push(credit)}
  mark(group,original,translation,credits);
}
// Observe new article fragments only; never repeatedly rescan on Pāli lookup span creation.
function scan(root) {
  if (!root.querySelectorAll) return;
  const containers = new Set(root.matches?.(containerSelector) ? [root] : []);
  root.querySelectorAll(containerSelector).forEach(el=>containers.add(el));
  const nearest=root.closest?.(containerSelector);
  if(nearest)containers.add(nearest);
  containers.forEach(existing);
  const originals=new Set(root.matches?.(originalSelector)?[root]:[]);
  root.querySelectorAll(originalSelector).forEach(el=>originals.add(el));
  originals.forEach(adjacent);
}
function start() {
  scan(document);
  const observer=new MutationObserver(records=>{
    const candidates=new Set();
    for(const record of records)for(const node of record.addedNodes) {
      if(node.nodeType!==1 || node.closest(excluded))continue;
      if(node.matches(containerSelector+',p[lang],blockquote,p.ts-status,.ts-source-translation') || node.querySelector(containerSelector+','+originalSelector)) candidates.add(node.parentElement||node);
    }
    for(const root of candidates)scan(root);
  });
  observer.observe(document.body,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}
