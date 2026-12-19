(() => {
  const phrase = document.querySelector('#phrase');
  const theme = document.querySelector('#theme');
  const matches = document.querySelector('#matches');
  const sections = [...document.querySelectorAll('.quotes section')];
  const normalize = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,'');
  const search = new Map();
  for (const section of sections) {
    theme.add(new Option(section.querySelector('h2').textContent, section.id));
    for (const item of section.querySelectorAll('figure')) search.set(item, normalize(item.textContent));
  }
  function filter() {
    const query = normalize(phrase.value);
    let count = 0;
    for (const [item,text] of search) {
      item.hidden = (theme.value && theme.value !== item.parentElement.id) || !text.includes(query);
      if (!item.hidden) count++;
    }
    for (const section of sections) section.hidden = !section.querySelector('figure:not([hidden])');
    matches.textContent = count ? count + (count === 1 ? ' passage' : ' passages') : 'No matches. Try another word or choose all themes.';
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
  filter();
})();
