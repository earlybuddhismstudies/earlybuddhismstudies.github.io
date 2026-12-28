/* One compact disclosure in the reading title area. The detailed explanation
   lives in Project Guide; no banner, popup, storage or tracking is involved. */
const label = 'AI-assisted · Not expert-reviewed · May contain errors';
const excluded = new Set(['/', '/account.html', '/search.html', '/project-guide.html', '/about.html']);
let waitingForConcept = false;
let contentIndex;

export function formatContentDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return '';
  return new Intl.DateTimeFormat('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}).format(date);
}

function mountContentDate(path, note) {
  // A published content date, not the browser time or document.lastModified.
  if (['/account.html', '/search.html', '/owner-workspace.html'].includes(path)) return;
  contentIndex ||= fetch('/assets/content-updates.json', {cache:'no-cache'})
    .then(response => response.ok ? response.json() : null)
    .catch(() => null);
  contentIndex.then(index => {
    const value = index?.schema === 1 ? index.pages?.[path] : null;
    const label = formatContentDate(value);
    if (!label || document.querySelector('[data-ebs-content-date]')) return;
    // Keep the approved research notice and its separator together; pages
    // without such a notice get one quiet footer line, not a new masthead.
    const host = note?.isConnected ? note : document.querySelector('p[data-ebs-research-note]');
    const footer = !host && document.querySelector('main footer, .home-footer, .guide-footer, body > footer, footer');
    const main = !host && !footer && document.querySelector('main');
    if (!host && !footer && !main) return;
    const item = document.createElement(host ? 'span' : 'p');
    item.className = 'ebs-content-date';
    item.setAttribute('data-ebs-content-date', '');
    item.setAttribute('data-no-pali-lookup', '');
    const time = document.createElement('time');
    time.dateTime = value;
    time.textContent = label;
    item.append('Content updated ', time);
    (host || footer || main).append(item);
  });
}

export function mountResearchDisclosure() {
  const path = location.pathname.replace(/index\.html$/, '');
  if (excluded.has(path) || /^\/pali\/(?:study|vocabulary|inflections)\//.test(path)) { mountContentDate(path, null); return null; }
  const existing = document.querySelector('[data-ebs-research-note]');

  // A preliminary concept may replace its original title during startup.
  // Observe only its readiness attribute, then disconnect immediately.
  if (/^\/study\/[a-z0-9-]+\/$/.test(path) && !document.documentElement.dataset.ebsConceptLayoutReady) {
    if (!waitingForConcept) {
      waitingForConcept = true;
      const observer = new MutationObserver(() => {
        if (!document.documentElement.dataset.ebsConceptLayoutReady) return;
        observer.disconnect();
        waitingForConcept = false;
        mountResearchDisclosure();
      });
      observer.observe(document.documentElement, {
        attributes: true, attributeFilter: ['data-ebs-concept-layout-ready']
      });
    }
    return null;
  }

  const heading = [...document.querySelectorAll('main h1, .home-shell h1, .world-shell h1, .text-shell h1, article h1')]
    .find(node => !node.closest('aside, nav, form, dialog, [hidden]'));
  if (!heading) { mountContentDate(path, null); return null; }
  const note = existing || document.createElement('p');
  if (!existing) {
  note.className = 'ebs-research-note';
  note.setAttribute('data-ebs-research-note', '');
  note.setAttribute('data-no-pali-lookup', '');
  note.setAttribute('role', 'note');
  const link = document.createElement('a');
  link.href = '/project-guide.html#ai';
  link.textContent = label;
  link.setAttribute('aria-label', 'AI-assisted research, not independently expert-reviewed; may contain errors. About our research.');
  note.append(link);
  }

  // The disclosure is part of the title, not a separate section after
  // navigation, status metadata or a hero illustration.
  const subtitleSelector = 'p:not([class],[id]), .ebs-page-subtitle, .subtitle, #subtitle, .article-subtitle, .guide-subtitle, .faq-subtitle, .ts-lead, .concept-description, .history-subtitle, .path-hub-lead, .voices-lead, .lead, .intro, .description, .legacy-description';
  const subtitle = heading.nextElementSibling;
  const anchor = subtitle?.matches(subtitleSelector) && subtitle.textContent.trim() ? subtitle : heading;
  if (anchor.nextElementSibling !== note) anchor.after(note);
  mountContentDate(path, note);
  return note;
}
