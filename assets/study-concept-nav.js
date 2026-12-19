/* Keep the renamed section label consistent in study breadcrumbs. */
for (const link of document.querySelectorAll('.study-breadcrumb a[href="/concepts.html"]')) {
  if (link.textContent.trim().toLowerCase() === 'pāli concepts') link.textContent = 'Pāli Concept Studies';
}
for (const label of document.querySelectorAll('.concept-eyebrow')) {
  if (/^Pāli concepts\s*\//i.test(label.textContent)) label.textContent = label.textContent.replace(/^Pāli concepts/i, 'Pāli Concept Studies');
}

/* The concept index is the source of truth for every study sidebar.
 * Keep the static HTML as a fallback if the index cannot be loaded. */
(async function syncConceptSidebar() {
  const sidebar = document.querySelector('nav.concept-index');
  const current = location.pathname.match(/^\/study\/([a-z0-9-]+)(?:\/|$)/)?.[1];
  if (!sidebar || !current) return;
  try {
    const response = await fetch('/concepts.html', { cache: 'no-cache' });
    if (!response.ok) return;
    const index = new DOMParser().parseFromString(await response.text(), 'text/html');
    const cards = [...index.querySelectorAll('.study-index-grid > a.study-card')];
    const records = cards.map(card => ({
      href: card.getAttribute('href'),
      name: card.querySelector('.study-card-title')?.textContent.trim() || '',
      detail: card.querySelectorAll('.study-card-meta')[1]?.textContent.trim() || ''
    }));
    records.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
    const currentHref = '/study/' + current + '/index.html';
    if (!records.some(({ href }) => href === currentHref) ||
        records.some(({ href, name }) => !name || !/^\/study\/[a-z0-9-]+\/index\.html$/.test(href || '')) ||
        new Set(records.map(({ href }) => href)).size !== records.length) return;
    const focusedHref = sidebar.contains(document.activeElement)
      ? document.activeElement.getAttribute('href') : null;
    const updated = records.map(({ href, name, detail }) => {
      const link = document.createElement('a');
      link.className = 'concept';
      link.setAttribute('href', href);
      link.textContent = name;
      if (href === currentHref) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      }
      if (detail) {
        const label = document.createElement('span');
        label.textContent = detail;
        link.append(label);
      }
      return link;
    });
    sidebar.replaceChildren(...updated);
    const count = sidebar.previousElementSibling?.querySelector('span');
    if (count) count.textContent = String(records.length);
    if (focusedHref) updated.find(link => link.getAttribute('href') === focusedHref)?.focus();
  } catch {
    // Preserve the static links when offline or if the index cannot be parsed.
  }
})();

/* Approved saffron article layout for concept landing pages only. */
if (/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) && !document.body.classList.contains('concept-article-page')) {
  import('/assets/concept-article-layout.js?v=6').catch(() => {});
}

/* Mount the shared navigation once; safe when another page script also requests it. */
import('/assets/site-navigation.js?v=lotus1').catch(()=>{});
