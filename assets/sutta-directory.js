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
  const canonical = [...host.querySelectorAll('[data-discourse]')].sort((a, b) => {
    const parse = el => { const ref = el.dataset.discourse; return [['dn','mn','sn','an','kn'].indexOf(ref.slice(0,2)), ...ref.slice(2).split('.').map(Number)]; };
    const x = parse(a), y = parse(b);
    return x[0]-y[0] || x[1]-y[1] || (x[2]||0)-(y[2]||0);
  });
  const render = () => {
    const grid = cards => { const div = document.createElement('div'); div.className = 'ts-grid'; div.append(...cards); return div; };
    if (select.value === 'theme') {
      const sections = themes.map(([key, title]) => [title, canonical.filter(el => el.dataset.theme === key)]);
      const unmatched = canonical.filter(el => !themes.some(([key]) => key === el.dataset.theme));
      if (unmatched.length) sections.push(['Other studies', unmatched]);
      host.replaceChildren(...sections.filter(([,cards]) => cards.length).map(([title,cards]) => {
        const section = document.createElement('section'); section.className = 'ts-theme-group';
        const heading = document.createElement('h3'); heading.textContent = title;
        const header = document.createElement('div'); header.className = 'ts-theme-heading';
        const count = document.createElement('span'); count.className = 'ts-theme-count';
        count.textContent = `${cards.length} ${cards.length === 1 ? 'study' : 'studies'}`;
        header.append(heading, count);
        section.append(header, grid(cards)); return section;
      }));
      note.textContent = 'Grouped by a primary research theme; many discourses also contribute to other themes.';
    } else {
      host.replaceChildren(grid(canonical));
      note.textContent = 'Ordered by collection and discourse number.';
    }
    try { localStorage.setItem('ebs-sutta-study-order', select.value); } catch (_) {}
  };
  try { if (localStorage.getItem('ebs-sutta-study-order') === 'theme') select.value = 'theme'; } catch (_) {}
  select.addEventListener('change', render);
  select.parentElement.hidden = false;
  note.hidden = false;
  render();
})();
