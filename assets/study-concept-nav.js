/* Approved saffron article layout for concept landing pages only. */
if (/^\/study\/[a-z0-9-]+\/(?:index\.html)?$/.test(location.pathname) && !document.body.classList.contains('concept-article-page')) {
  import('/assets/concept-article-layout.js?v=concept-magazine-2').catch(() => {});
}

/* Mount the shared navigation once; safe when another page script also requests it. */
import('/assets/site-navigation.js?v=concept-magazine-2').catch(()=>{});
