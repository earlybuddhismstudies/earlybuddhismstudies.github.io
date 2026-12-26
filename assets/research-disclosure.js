/* One compact disclosure in the reading title area. The detailed explanation
   lives in Project Guide; no banner, popup, storage or tracking is involved. */
const label = 'AI-assisted · Not expert-reviewed · May contain errors';
const excluded = new Set(['/', '/account.html', '/search.html', '/project-guide.html', '/about.html']);
let waitingForConcept = false;

export function mountResearchDisclosure() {
  const path = location.pathname.replace(/index\.html$/, '');
  if (excluded.has(path) || /^\/pali\/(?:study|vocabulary|inflections)\//.test(path)) return null;
  const existing = document.querySelector('[data-ebs-research-note]');
  if (existing) return existing;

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
  if (!heading) return null;
  const note = document.createElement('p');
  note.className = 'ebs-research-note';
  note.setAttribute('data-ebs-research-note', '');
  note.setAttribute('data-no-pali-lookup', '');
  note.setAttribute('role', 'note');
  const link = document.createElement('a');
  link.href = '/project-guide.html#ai';
  link.textContent = label;
  link.setAttribute('aria-label', 'AI-assisted research, not independently expert-reviewed; may contain errors. About our research.');
  note.append(link);

  const titleArea = heading.closest('.article-heading, .ts-hero, .history-hero, .concept-masthead, .world-hero, .faq-hero, .path-hub-intro, .page-hero, .page-header, header');
  if (titleArea && !titleArea.matches('body > header')) {
    const illustration = titleArea.querySelector(':scope > figure, :scope > img');
    if (illustration) illustration.before(note);
    else titleArea.append(note);
  } else {
    let last = heading;
    while (last.nextElementSibling?.matches('p.subtitle, p.lead, p.intro, p.description, p.meta, p.status, p.ts-lead, p.ts-status')) {
      last = last.nextElementSibling;
    }
    last.after(note);
  }
  return note;
}
