/* Highlight the chapter currently being read without changing navigation or URL. */
(() => {
  const links = [...document.querySelectorAll('nav[aria-label="Article contents"] a[href^="#"]')];
  const targets = [...new Set(links.map(a => a.getAttribute('href')))]
    .map(href => ({href, node: document.getElementById(href.slice(1))}))
    .filter(x => x.node);
  let scheduled = false;
  function update() {
    scheduled = false;
    const readingLine = Math.min(150, window.innerHeight * .25);
    let current = targets[0]?.href;
    for (const target of targets) {
      if (target.node.getBoundingClientRect().top <= readingLine) current = target.href;
    }
    for (const link of links) {
      if (link.getAttribute('href') === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
  }
  function schedule() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule, {passive:true});
  window.addEventListener('hashchange', schedule);
  document.addEventListener('toggle', schedule, true);
  window.addEventListener('load', schedule, {once:true});
  schedule();
})();
