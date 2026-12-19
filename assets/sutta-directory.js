(() => {
  const host = document.getElementById('individual-study-list');
  const select = document.getElementById('study-order');
  const note = document.getElementById('study-order-note');
  if (!host || !select || !note) return;
  const themes = [
    ['view', 'Inquiry and right view'],
    ['action', 'Ethical conduct, action and reflection'],
    ['cultivation', 'Cultivating the mind and collectedness'],
    ['insight', 'Mindfulness, insight and release']
  ];
  const collections = [
    ['dn', 'Dīgha Nikāya'],
    ['mn', 'Majjhima Nikāya'],
    ['sn', 'Saṃyutta Nikāya'],
    ['an', 'Aṅguttara Nikāya'],
    ['kn', 'Khuddaka Nikāya']
  ];
  const collectionOf = el => el.dataset.discourse.slice(0, 2).toLowerCase();
  const canonical = [...host.querySelectorAll('[data-discourse]')].sort((a, b) => {
    const parse = el => { const ref = el.dataset.discourse; return [collections.findIndex(([key]) => key === collectionOf(el)), ...ref.slice(2).split('.').map(Number)]; };
    const x = parse(a), y = parse(b);
    return x[0]-y[0] || x[1]-y[1] || (x[2]||0)-(y[2]||0);
  });
  const render = () => {
    const grid = cards => { const div = document.createElement('div'); div.className = 'ts-grid'; div.append(...cards); return div; };
    const themed = select.value === 'theme';
    const groups = themed ? themes : collections;
    const keyOf = themed ? el => el.dataset.theme : collectionOf;
    const sections = groups.map(([key, title]) => [title, canonical.filter(el => keyOf(el) === key)]);
    const unmatched = canonical.filter(el => !groups.some(([key]) => key === keyOf(el)));
    if (unmatched.length) sections.push(['Other studies', unmatched]);
    host.replaceChildren(...sections.filter(([,cards]) => cards.length).map(([title,cards]) => {
      const section = document.createElement('section');
      section.className = themed ? 'ts-theme-group' : 'ts-nikaya-group';
      const heading = document.createElement('h3');
      heading.textContent = title;
      const header = document.createElement('div'); header.className = 'ts-theme-heading';
      const count = document.createElement('span'); count.className = 'ts-theme-count';
      count.textContent = `${cards.length} ${cards.length === 1 ? 'study' : 'studies'}`;
      header.append(heading, count);
      section.append(header, grid(cards)); return section;
    }));
    note.textContent = themed
      ? 'Grouped by a primary research theme; many discourses also contribute to other themes.'
      : 'Grouped by Nikāya and ordered by discourse number.';
    try { localStorage.setItem('ebs-sutta-study-order', select.value); } catch (_) {}
  };
  try { if (localStorage.getItem('ebs-sutta-study-order') === 'theme') select.value = 'theme'; } catch (_) {}
  select.addEventListener('change', render);
  select.parentElement.hidden = false;
  note.hidden = false;
  render();
})();
