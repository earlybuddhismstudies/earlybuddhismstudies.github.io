/* Stable links into folded evidence, including copied URLs and local search
   links. Native details remain fully usable without JavaScript. */
(() => {
  function reveal(hash) {
    if (!hash || hash === '#') return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch (_) { return; }
    const target = document.getElementById(id);
    if (!target || !target.closest('.ebs-thematic-reader')) return;
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName === 'DETAILS' && (node.classList.contains('ebs-research-detail') || node.classList.contains('pg-archive'))) node.open = true;
    }
  }
  reveal(location.hash);
  window.addEventListener('hashchange', () => reveal(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (link) reveal(link.getAttribute('href'));
  }, true);
})();
