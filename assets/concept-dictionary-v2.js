/* Compatibility entry point; the shared lookup handles both marked passages and prose. */
if(!window.wikiConceptDictionary)window.wikiConceptDictionary={scan:()=>{}};
import('/assets/pali-lookup.js?v=1').catch(console.warn);
