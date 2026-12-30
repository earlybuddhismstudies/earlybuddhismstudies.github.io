// Public pages mount the shared navigation and their editorial integrations.
// The encrypted private workspace imports only the layout module.
export {icon,action,focusMode} from './pali-shell-layout.js?v=workspace-shortcut-29';

// The two entry points share one browser module instance.
import('/assets/path-references.js?v=bilingual-reading-1').catch(console.warn);

// Site-wide community contribution panel, shared across the shell and legacy readers.
import('/assets/research-feedback.mjs?v=content-date-24').catch(console.warn);


// One source-passage renderer across all editorial page families and dynamic fragments.
import('/assets/source-passages.js?v=1').catch(console.warn);

// Public English/Swedish language preference and incremental locale registry.
import('/assets/site-language.mjs?v=2').catch(console.warn);

