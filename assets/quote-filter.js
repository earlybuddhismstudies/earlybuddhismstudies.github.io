(() => {
  const phrase = document.querySelector('#phrase');
  const theme = document.querySelector('#theme');
  const matches = document.querySelector('#matches');
  const sections = [...document.querySelectorAll('.quotes section')];
  let locale = 'en';
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,'');
  const search = new Map();
  matches.dataset.ebsI18nDynamic = ''; theme.dataset.ebsI18nDynamic = '';
  const englishThemes = new Map(sections.map(s=>[s.id,s.querySelector('h2').textContent]));
  for (const section of sections) {
    theme.add(new Option(section.querySelector('h2').textContent, section.id));
    for (const item of section.querySelectorAll('figure')) search.set(item, normalize(item.textContent));
  }
  function filter() {
    const query = normalize(phrase.value);
    let count = 0;
    for (const [item,text] of search) {
      item.hidden = (theme.value && theme.value !== item.parentElement.id) || !text.includes(query) && !normalize(item.textContent).includes(query);
      if (!item.hidden) count++;
    }
    for (const section of sections) section.hidden = !section.querySelector('figure:not([hidden])');
    matches.textContent = locale==='sv' ? (count ? count + (count===1?' citat':' citat') : 'Inga träffar. Prova ett annat ord eller välj alla teman.') : (count ? count + (count === 1 ? ' passage' : ' passages') : 'No matches. Try another word or choose all themes.');
  }
  function reveal(target) {
    if (target?.closest('.quotes section')) {
      phrase.value = theme.value = '';
      filter();
    }
  }
  document.querySelector('.quotes .filter').hidden = false;
  phrase.addEventListener('input', filter);
  theme.addEventListener('change', filter);
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) reveal(document.getElementById(link.hash.slice(1)));
  });
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    reveal(target);
    target?.scrollIntoView();
  });
  function setLanguage({lang, page} = {}) {
    locale = lang==='sv' && page?.status==='complete' ? 'sv' : 'en';
    const strings = page?.strings || {};
    theme.options[0].textContent = locale==='sv' ? 'Alla teman' : 'All themes';
    for (const option of [...theme.options].slice(1)) {
      const en = englishThemes.get(option.value);
      option.textContent = locale==='sv' ? (strings[en] || en) : en;
    }
    phrase.placeholder = locale==='sv' ? 'Tro, glädje, MN 22…' : 'Faith, joy, MN 22…';
    for (const [item] of search) item.querySelector('blockquote').lang=locale;
    filter();
  }
  document.addEventListener('ebs-reader-language',event=>setLanguage(event.detail));
  if (window.ebsReaderLocale) setLanguage(window.ebsReaderLocale); else filter();
})();
