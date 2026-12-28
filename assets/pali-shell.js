// Public pages mount the shared navigation and their editorial integrations.
// The encrypted private workspace imports only the layout module.
export {icon,action,focusMode} from './pali-shell-layout.js?v=participate-dismiss-18';

// The two entry points share one browser module instance.
import('/assets/path-references.js?v=dn4-study-1').catch(console.warn);

// Site-wide community contribution panel, shared across the shell and legacy readers.
import('/assets/research-feedback.mjs?v=participate-dismiss-18').catch(console.warn);


// One source-passage renderer across all editorial page families and dynamic fragments.
import('/assets/source-passages.js?v=1').catch(console.warn);
