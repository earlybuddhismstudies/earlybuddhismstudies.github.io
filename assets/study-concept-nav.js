/* Approved saffron article layout for concept landing pages only. */
(() => {
const declared = document.querySelector('meta[name="ebs-template-version"]')?.content;
const version = /^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(declared || '') ? declared : 'concept-magazine-2';
if (/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) && !document.body.classList.contains('concept-article-page')) {
  import('/assets/concept-article-layout.js?v=' + version).catch(() => {});
}

/* Mount the shared navigation once; safe when another page script also requests it. */
import('/assets/site-navigation.js?v=' + version + '-participate-13').catch(()=>{});
})();
