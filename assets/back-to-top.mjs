/* Site-wide return-to-top control. Uses the document scroll, not sidebar scroll. */
export function mountBackToTop() {
  if (document.getElementById('ebs-back-to-top')) return;

  const style = document.createElement('style');
  style.textContent = `
#ebs-back-to-top {
  position: fixed;
  inset: auto max(1rem,env(safe-area-inset-right)) calc(max(1rem,env(safe-area-inset-bottom)) + 3.25rem) auto;
  z-index: 8999;
  box-sizing: border-box;
  width: 46px; height: 46px; min-width: 46px; min-height: 46px;
  padding: 0; margin: 0;
  display: grid; place-items: center;
  background: var(--ebs-paper,#fffdf8);
  color: var(--ebs-ochre,#85512c);
  border: 1px solid var(--ebs-edge,#cfb99a);
  border-radius: 50%;
  font: 400 25px/1 system-ui,sans-serif;
  text-transform: none;
  box-shadow: 0 2px 9px #43372520;
  cursor: pointer;
}
#ebs-back-to-top[hidden] {display: none !important}
#ebs-back-to-top:hover {background: var(--ebs-soft,#f6ecde)}
#ebs-back-to-top:focus-visible {outline: 2px solid var(--ebs-focus,#aa763e); outline-offset: 3px}
@media (max-width:600px) {
  #ebs-back-to-top {
    inset: auto max(.65rem,env(safe-area-inset-right)) calc(max(.65rem,env(safe-area-inset-bottom)) + 3.25rem) auto;
  }
}
`;
  document.head.append(style);
  const button = document.createElement('button');
  button.id = 'ebs-back-to-top';
  button.type = 'button';
  button.hidden = true;
  button.title = 'Back to top';
  button.setAttribute('aria-label','Back to top');
  button.dataset.noPaliLookup = '';
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden','true');
  arrow.textContent = '↑';
  button.append(arrow);
  document.body.append(button);

  const update = () => {
    const nearTop = window.scrollY < 240;
    button.hidden = nearTop && document.activeElement !== button;
  };
  window.addEventListener('scroll', update, {passive:true});
  window.addEventListener('pageshow', update);
  button.addEventListener('blur', update);
  button.addEventListener('click', () => {
    // Restore keyboard focus to the start of the reading area without changing the URL.
    const target = document.querySelector('main h1, main, body > header, h1');
    const destination = target || document.body;
    const addedTabIndex = !destination.hasAttribute('tabindex');
    if (addedTabIndex) {
      destination.setAttribute('tabindex','-1');
      destination.addEventListener('blur', () => destination.removeAttribute('tabindex'), {once:true});
    }
    destination.focus({preventScroll:true});
    window.scrollTo({top:0, behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  update();
}
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mountBackToTop,{once:true});
  else mountBackToTop();
}
