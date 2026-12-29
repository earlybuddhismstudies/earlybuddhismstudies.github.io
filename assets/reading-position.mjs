/* Keep the reading position on a real browser reload, not on normal
   navigation, Back/Forward, or a new fragment selection. Storage is tab-local. */
const key = 'ebs:reading-position:v1';
const url = location.pathname + location.search + location.hash;
const nav = performance.getEntriesByType('navigation')[0];
const reload = nav ? nav.type === 'reload' : performance.navigation?.type === 1;
let saved = null;
try {
  const previous = JSON.parse(sessionStorage.getItem(key) || 'null');
  if (reload && previous?.url === url && Number.isFinite(previous.y) && previous.y >= 0) saved = previous;
} catch {}
export const hasReloadPosition = !!saved && location.pathname !== '/owner-workspace.html';
let pending = hasReloadPosition;

function save() {
  // A second reload before the first restoration finishes must not save a
  // temporary layout offset. Never persist data from the private workspace.
  if (pending || location.pathname === '/owner-workspace.html') return;
  try {
    sessionStorage.setItem(key, JSON.stringify({
      url: location.pathname + location.search + location.hash,
      y: Math.max(0, window.scrollY)
    }));
  } catch {}
}
window.addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') save();
});

if (pending) {
  const root = document.documentElement;
  let observer, frame = 0, settleTimer, deadlineTimer, readyObserver;
  const oldAnchor = root.style.overflowAnchor;
  const interactions = ['wheel','touchstart','pointerdown','keydown','hashchange'];
  function finish(restored = false) {
    if (!pending) return;
    pending = false;
    observer?.disconnect();
    readyObserver?.disconnect();
    cancelAnimationFrame(frame);
    clearTimeout(settleTimer);
    clearTimeout(deadlineTimer);
    root.style.overflowAnchor = oldAnchor;
    for (const type of interactions) window.removeEventListener(type, cancel, true);
    if (restored) root.dataset.ebsScrollRestored = '1';
  }
  function cancel() { finish(); }
  for (const type of interactions) window.addEventListener(type, cancel, {capture:true, passive:true});
  // Let the browser perform its ordinary initial restoration. Only correct
  // the offset after the shared shell, article, and fonts have settled.
  function apply() {
    if (!pending) return;
    const scroller = document.scrollingElement || root;
    const y = Math.min(saved.y, Math.max(0, scroller.scrollHeight - scroller.clientHeight));
    if (Math.abs(window.scrollY - y) > 1) window.scrollTo({top:y, behavior:'instant'});
  }
  function settle() {
    if (!pending) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { apply(); finish(true); }, 700);
  }
  function schedule() {
    if (!pending || frame) return;
    frame = requestAnimationFrame(() => {frame = 0; apply(); settle();});
  }
  const loaded = document.readyState === 'complete' ? Promise.resolve() :
    new Promise(resolve => window.addEventListener('load', resolve, {once:true}));
  const layout = new Promise(resolve => {
    const ready = () => {
      if (root.dataset.ebsLayoutReady !== '1') return;
      if (document.body?.classList.contains('concept-article-page') &&
          root.dataset.ebsConceptMagazineReady !== '1') return;
      readyObserver?.disconnect();
      resolve();
    };
    readyObserver = new MutationObserver(ready);
    readyObserver.observe(root, {attributes:true, attributeFilter:['data-ebs-layout-ready','data-ebs-concept-magazine-ready']});
    ready();
  });
  const stable = Promise.all([loaded, layout]).then(() => document.fonts?.ready);
  Promise.race([stable, new Promise(resolve => setTimeout(resolve, 4500))]).then(() => {
    if (!pending) return;
    root.style.overflowAnchor = 'none';
    // Two frames allow native session-history restoration to complete.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!pending) return;
      apply();
      if ('ResizeObserver' in window && document.body) {
        observer = new ResizeObserver(schedule);
        observer.observe(document.body);
      }
      settle();
      // Bounded correction for late images; never fight the reader's input.
      deadlineTimer = setTimeout(() => {apply(); finish(true);}, 1500);
    }));
  });
}
