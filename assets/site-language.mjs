// One English/Swedish preference for EBS. Public reader only; no external translation API.
const KEY = 'ebs.reader.language';
const valid = value => value === 'en' || value === 'sv';
const currentPath = () => location.pathname.replace(/\/index\.html$/, '/');
function readPreference() {
  const requested = new URLSearchParams(location.search).get('lang');
  if (valid(requested)) { try { localStorage.setItem(KEY, requested); } catch {} return requested; }
  try { const saved = localStorage.getItem(KEY); if (valid(saved)) return saved; } catch {}
  return 'en';
}
const ui = {
  'Home':'Startsida','Dhamma Studies':'Dhammastudier','The Early Buddhist Path':'Den tidiga buddhistiska vägen',
  'Concept Studies':'Begreppsstudier','Textual Studies':'Textstudier','Thematic Studies':'Tematiska studier',
  'Research Findings':'Forskningsresultat','Dhamma Knowledge Map':'Dhammans kunskapskarta',
  'Texts & History':'Texter och historia','Early Buddhist Texts':'Tidiga buddhistiska texter',
  'History of Early Buddhism':'Den tidiga buddhismens historia','Comparative Studies':'Jämförande studier',
  'Reading & Inspiration':'Läsning och inspiration','Voices of Awakening':'Uppvaknandets röster',
  'Similes & Metaphors':'Liknelser och metaforer','Sutta Quotations':'Citat ur suttorna',
  'Pāli Language Studies':'Studier i pāli','Overview':'Översikt','Guided Course':'Guidad kurs',
  'Sutta Reading':'Läs suttor','About Pāli':'Om pāli','Project':'Projektet','Project Guide':'Projektguide',
  'About EBS':'Om EBS','Study resources':'Studieresurser','More Pāli tools':'Fler pāliverktyg',
  'My studies':'Mina studier','My Pāli Studies':'Mina pālistudier','My knowledge':'Mina kunskaper',
  'Reading readiness':'Läsberedskap','Texts':'Texter','Reading trainer':'Lästräning',
  'Pericopes & Formulas':'Textavsnitt och formler','Language':'Språk','Alphabet':'Alfabetet',
  'Personal vocabulary':'Personligt ordförråd','Grammar':'Grammatik','Inflections':'Böjningsformer',
  'Practice':'Övning','Flashcards':'Minneskort','Sentence builder':'Bygg meningar','Translation':'Översättning',
  'Listening':'Hörförståelse','Search EBS':'Sök i EBS','All EBS':'Hela EBS','This page':'Denna sida',
  'Search the site':'Sök på webbplatsen','Search':'Sök','Explore EBS':'Utforska EBS',
  'Main site navigation':'Huvudmeny','Search scope':'Sökområde','Study menu':'Studiemeny',
  'Close menu':'Stäng menyn','Focus mode':'Fokusläge','Study account':'Studiekonto',
  'Search Early Buddhism Studies':'Sök i Early Buddhism Studies',
  'AI-assisted · Not expert-reviewed · May contain errors':'AI-stött · Ej sakkunniggranskat · Kan innehålla fel',
  'AI-assisted research, not independently expert-reviewed; may contain errors. About our research.':'AI-stödd forskning, inte oberoende sakkunniggranskad; kan innehålla fel. Om vår forskning.',
  'Research documentation':'Forskningsdokumentation','Explore the source data':'Utforska källdata',
  'Original texts, registers and research limits.':'Originaltexter, register och forskningens begränsningar.',
  'Full definition catalogue':'Fullständig definitionskatalog','Original texts and aligned formulations':'Originaltexter och jämförda formuleringar',
  'Occurrence register':'Förekomstregister','Lexical analysis':'Lexikal analys','Comparative studies':'Jämförande studier',
  'Research coverage and limits':'Forskningens omfattning och begränsningar','Research materials':'Forskningsmaterial',
  'The article presents the current study. The linked registers and editorial records preserve the supporting evidence and indicate the scope and limits of the research.':'Artikeln presenterar den aktuella studien. De länkade registren och redaktionella anteckningarna bevarar textbeläggen och visar forskningens omfattning och begränsningar.',
  'Classification and source mapping for the definition and usage families.':'Klassificering och källhänvisningar för definitioner och användningsområden.',
  'Original wording, existing EBS working translations and editorial notes.':'Originalformuleringar, befintliga EBS-arbetsöversättningar och redaktionella anteckningar.',
  'Indexed textual occurrences and reference locations.':'Indexerade textförekomster och hänvisningar.',
  'Word forms, editions and terminology.':'Ordformer, textutgåvor och terminologi.',
  'Detailed parallel alignment and transmission evidence.':'Detaljerade parallelljämförelser och belägg för textöverföring.',
  'Search scope, verification methods, unresolved candidates and limits.':'Sökningens omfattning, verifieringsmetoder, olösta frågor och begränsningar.',
  'Open the original research archive':'Öppna det ursprungliga forskningsarkivet',
  'Open register':'Öppna registret','Supplementary evidence and review records':'Kompletterande textbelägg och granskningsmaterial',
  'Content updated':'Innehållet uppdaterat',
  'On this page':'På denna sida','Study contents':'Sidans innehåll','Study Pāli':'Studera pāli',
  'Guided course':'Guidad kurs','Skip to the reading':'Hoppa till läsningen',
  'Reading contents':'Läsningens innehåll','The narrative':'Berättelsen',
  'Going Forth chapters':'Kapitel i Att gå ut i hemlöshet','Continue the story':'Fortsätt berättelsen',
  'Choose the EBS study or the text on SuttaCentral':'Välj EBS-studien eller texten på SuttaCentral'
};
const norm = value => value.replace(/\s+/gu, ' ').trim();
const originalText = new Map(), originalAttrs = new Map();
const originalTitle = document.title, originalLang = document.documentElement.lang || 'en';
let lang = readPreference(), page = null, loading = null, pageLoaded = false, buttonGroup, statusNote;
const exclusions = 'script,style,svg,noscript,[data-ebs-research-note],[data-ebs-i18n-dynamic],[lang]:not([lang="en"]):not([lang="sv"]),[data-ebs-language-status],.wl-quote,.wl-rail,[data-ebs-content-date],.ebs-language-switch';
function translate(root, strings, seen, skip=exclusions) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest(skip)) continue;
    const source = originalText.get(node) ?? node.nodeValue, key = norm(source);
    if (!key) continue;
    seen?.add(key);
    if (Object.hasOwn(strings, key)) {
      if (!originalText.has(node)) originalText.set(node, source);
      const translated = source.replace(/\S(?:[\s\S]*\S)?/u, strings[key]);
      if (node.nodeValue !== translated) node.nodeValue = translated;
    }
  }
}
function attribute(element, name, strings=ui) {
  const key = originalAttrs.get(element)?.[name] ?? element.getAttribute(name);
  if (!key || !Object.hasOwn(strings, key)) return;
  if (!originalAttrs.has(element)) originalAttrs.set(element, {});
  const record = originalAttrs.get(element);
  if (!(name in record)) record[name] = key;
  if (element.getAttribute(name)!==strings[key]) element.setAttribute(name, strings[key]);
}
// Pāli lookup may have split the original text node before a language pack arrives.
 // Restore only the lookup-generated wrappers; keep native inline markup and links.
function prepareLocalizedReading(root) {
  setLocale(root,'sv');
  const saved=originalAttrs.get(root);
  if(!('data-ebs-language-reading' in saved)) saved['data-ebs-language-reading']=root.getAttribute('data-ebs-language-reading');
  root.setAttribute('data-ebs-language-reading','');
  const parents=new Set();
  for (const word of root.querySelectorAll('.ebs-pali-word[data-ebs-lookup],a[data-ebs-auto-reference]')) {
    if (word.closest('[lang]:not([lang="en"]):not([lang="sv"])')) continue;
    const parent=word.parentNode;
    parents.add(parent);
    word.replaceWith(document.createTextNode(word.textContent));
  }
  for(const parent of parents) parent.normalize();
}
let readingChromeObserver, observedReading;
function observeReadingChrome(content,pack) {
  if(observedReading===content) return;
  observedReading=content;
  readingChromeObserver?.disconnect();
  readingChromeObserver=new MutationObserver(records=>{
    if(lang!=='sv') return;
    if(records.some(r=>r.target.closest?.('[data-ebs-research-note]') ||
      [...r.addedNodes].some(n=>n.nodeType===1&&(n.matches('[data-ebs-research-note]')||n.querySelector('[data-ebs-research-note]')))))
      localizeReadingChrome(content,pack);
  });
  readingChromeObserver.observe(content,{childList:true,subtree:true});
}
function localizeReadingChrome(content, pack) {
  const strings={...ui,...pack.strings,...pack.attributes};
  const rail=document.querySelector('.wl-rail');
  // Rail presentation moves existing captions, contents and series links outside main.
  if(rail) {
    translate(rail,strings,null,exclusions.replace(',.wl-rail',''));
    for(const el of [rail,...rail.querySelectorAll('[aria-label],[alt],[title]')])
      for(const attr of ['aria-label','alt','title']) attribute(el,attr,strings);
  }
  const note=content.querySelector('[data-ebs-research-note]');
  if(note) {
    translate(note,ui,null,'script,style,svg,[data-ebs-content-date]');
    for(const el of note.querySelectorAll('[aria-label]')) attribute(el,'aria-label');
    const date=note.querySelector('[data-ebs-content-date]');
    if(date) {
      translate(date,ui,null,'script,style,svg,time');
      const time=date.querySelector('time[datetime]');
      if(time && time.firstChild?.nodeType===Node.TEXT_NODE) {
        const node=time.firstChild, parsed=new Date(time.getAttribute('datetime')+'T12:00:00Z');
        if(!isNaN(parsed)) {
          if(!originalText.has(node)) originalText.set(node,node.nodeValue);
          const localized=new Intl.DateTimeFormat('sv-SE',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(parsed);
          if(node.nodeValue!==localized) node.nodeValue=localized;
        }
      }
    }
  }
  for(const el of [content,...content.querySelectorAll('[aria-label],[alt],[title]')])
    for(const attr of ['aria-label','alt','title']) attribute(el,attr,strings);
  for(const skip of document.querySelectorAll('.history-skip')) translate(skip,ui);
}
function restoreEnglish() {
  for (const [node, value] of originalText) if (node.isConnected) node.nodeValue = value;
  originalText.clear();
  for (const [element, record] of originalAttrs) if (element.isConnected)
    for (const [name, value] of Object.entries(record)) {
      if (value === null) element.removeAttribute(name); else element.setAttribute(name, value);
    }
  originalAttrs.clear();
  document.title = originalTitle;
  document.documentElement.lang = originalLang;
}
function setLocale(root, value) {
  if (!root) return;
  if (!originalAttrs.has(root)) originalAttrs.set(root, {});
  const record = originalAttrs.get(root);
  if (!('lang' in record)) record.lang = root.getAttribute('lang');
  root.setAttribute('lang', value);
}
async function loadPage() {
  if (loading) return loading;
  loading = (async () => {
    try {
      const result = await fetch('/assets/language/manifest.json', {cache:'no-cache'});
      if (!result.ok) return null;
      const manifest = await result.json();
      const entry = manifest.pages?.[currentPath()];
      if (!entry?.sv) return null;
      const response = await fetch(entry.sv, {cache:'no-cache'});
      if (!response.ok) return null;
      return await response.json();
    } catch { return null; }
  })();
  return loading;
}
function makeSwitch() {
  const group = document.createElement('div');
  group.className = 'ebs-language-switch';
  group.setAttribute('role','group');
  group.setAttribute('data-no-pali-lookup','');
  for (const [value,label] of [['en','English'],['sv','Svenska']]) {
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.locale = value; button.lang = value;
    button.title = value === 'en' ? 'Read in English' : 'Läs på svenska';
    const emblem = document.createElement('span'); emblem.className = 'ebs-language-emblem';
    emblem.setAttribute('aria-hidden','true');
    const text = document.createElement('span'); text.textContent = label;
    button.append(emblem,text); button.addEventListener('click',()=>select(value));
    group.append(button);
  }
  return group;
}
function updateButtons() {
  buttonGroup?.setAttribute('aria-label',lang==='sv'?'Välj språk':'Choose language');
  for (const button of buttonGroup?.children || []) button.setAttribute('aria-pressed',String(button.dataset.locale === lang));
}
function mountNote(complete) {
  if (lang !== 'sv') { statusNote?.remove(); return; }
  // Place directly in the reading surface, not in the fixed masthead or a control.
  const surface = document.querySelector('body > main,body > .guide-shell,body > article,body > .wrap,body > .hub,body > .world-shell,body > .ts-shell,body > .site-shell,body > .shell,body > .concept-shell');
  const target = surface || document.querySelector('main') || document.body;
  if (!statusNote) {
    statusNote = document.createElement('p'); statusNote.className = 'ebs-language-status';
    statusNote.dataset.ebsLanguageStatus = ''; statusNote.lang='sv';
    statusNote.setAttribute('data-no-pali-lookup','');
  }
  const link = document.createElement('a'); link.href='/project-guide.html#site-languages';
  link.textContent='Om den svenska utgåvan';
  const message = complete ? 'EBS översätts stegvis till svenska. En del länkade texter finns ännu bara på engelska. ' :
    'Den här sidans svenska översättning är ännu inte färdig. Delar av eller hela texten visas därför på engelska. ';
  if (statusNote.dataset.complete !== String(complete) || !statusNote.isConnected) {
    statusNote.replaceChildren(document.createTextNode(message),link); statusNote.dataset.complete=String(complete);
  }
  // The Swedish introduction precedes the reading content, including the hero.
  if (target === document.body) {
    const header = document.querySelector('body > header');
    if (header && header.nextElementSibling !== statusNote) header.after(statusNote);
  } else if (target.firstElementChild !== statusNote) target.prepend(statusNote);
}
let announcedLang, announcedPage;
function announceLocale() {
  if (announcedLang === lang && announcedPage === page) return;
  announcedLang = lang; announcedPage = page;
  window.ebsReaderLocale = {lang, page:lang==='sv'?page:null};
  document.dispatchEvent(new CustomEvent('ebs-reader-language',{detail:window.ebsReaderLocale}));
}
function apply() {
  if (!document.body || location.pathname === '/owner-workspace.html') return;
  const header = document.querySelector('body > header.ps-head');
  if (!header) return;
  if (!buttonGroup) buttonGroup = makeSwitch();
  if (!header.contains(buttonGroup)) header.insertBefore(buttonGroup,header.querySelector('.ps-icons') || null);
  updateButtons();
  document.documentElement.dataset.ebsReaderLanguage=lang;
  if (lang === 'en') { const changed=announcedLang==='sv'; restoreEnglish(); mountNote(false); announceLocale(); if(changed && page?.prepare==='reading') { const root=document.querySelector('main'); window.EBSPaliLookup?.scan(root); window.EBSPathReferences?.scan(root); } return; }
  // Only the shared chrome; never change a Pāli exercise, displayed source quotation or user text.
  for (const root of document.querySelectorAll('#ps-nav,.ebs-global-nav,.ps-head .ebs-header-search')) {
    translate(root,ui); setLocale(root,'sv');
    for (const el of [root,...root.querySelectorAll('[aria-label],[placeholder],[title]')])
      for (const attr of ['aria-label','placeholder','title']) attribute(el,attr);
  }
  const seen = new Set();
  const content = page && document.querySelector(page.scope);
  if (content) { if(page.prepare==='reading') prepareLocalizedReading(content); translate(content,page.strings,seen); if(page.prepare==='reading') { localizeReadingChrome(content,page); observeReadingChrome(content,page); } }
  // Research controls are shared chrome, including on concept pages without a
  // completed Swedish article pack. Do not translate any preserved source notes.
  for (const root of document.querySelectorAll('[data-ebs-concept-doc-chrome]')) {
    translate(root,ui);
    for (const el of [root,...root.querySelectorAll('[aria-label]')]) attribute(el,'aria-label');
  }
  announceLocale();
  const complete = Boolean(content && !content.hasAttribute('data-ebs-i18n-partial') && page.status === 'complete' &&
    [...seen].every(key => Object.hasOwn(page.strings,key)) &&
    (page.mode === 'interactive' || Object.keys(page.strings).every(key => seen.has(key))));
  if (complete) {
    document.title=page.title || originalTitle;
    document.documentElement.lang='sv';
    for (const quote of document.querySelectorAll('.wl-quote:not([data-ebs-quote-localized])')) setLocale(quote,'en');
  } else document.documentElement.lang=originalLang;
  if(pageLoaded) mountNote(complete);
  announceLocale();
}
function select(value) {
  if (!valid(value)) return;
  lang=value;
  try { localStorage.setItem(KEY,value); } catch {}
  const url = new URL(location.href);
  url.searchParams.set('lang',value);
  history.replaceState(history.state,'',url);
  apply();
  if (value==='sv') loadPage().then(data=>{page=data;pageLoaded=true;if(lang==='sv')apply()});
}
function start() {
  if(location.pathname==='/owner-workspace.html') return;
  const style = document.createElement('link');style.rel='stylesheet';style.href='/assets/site-language.css?v=4';
  document.head.append(style);
  // Shell initialization and legacy header restoration may occur asynchronously.
  // Observe only the body/header structure, not the contents of readers or exercises.
  const observer = new MutationObserver(apply);
  observer.observe(document.body,{childList:true});
  const header=document.querySelector('body > header');if(header)observer.observe(header,{childList:true,attributes:true,attributeFilter:['class']});
  document.addEventListener('ebs-reader-content-updated',apply);
  apply();
  if(lang==='sv')loadPage().then(data=>{page=data;pageLoaded=true;if(lang==='sv')apply()});
}
if (!window.__ebsSiteLanguageStarted) {
  window.__ebsSiteLanguageStarted=true;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
}


