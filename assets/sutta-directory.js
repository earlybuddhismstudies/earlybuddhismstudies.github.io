(() => {
  const host = document.getElementById('individual-study-list');
  const select = document.getElementById('study-order');
  const note = document.getElementById('study-order-note');
  const compact = document.getElementById('study-compact');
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
  const find = document.getElementById('sutta-find');
  const input = document.getElementById('study-query');
  const clear = document.getElementById('study-reset');
  const options = document.getElementById('study-suggestions');
  const normalize = value => value.toLowerCase().normalize('NFD')
    .replace(/\p{M}/gu, '').replace(/karma/g, 'kamma')
    .replace(/\b(mn|an|sn|dn|ma|sa|ea|da)\s+(?=\d)/g, '$1')
    .replace(/[^a-z0-9.]+/g, ' ').trim();
  const index = canonical.map(card => {
    const ref = card.dataset.discourse;
    const kicker = card.querySelector('.ts-kicker')?.textContent || ref;
    const heading = card.querySelector('h3')?.textContent || '';
    const words = card.dataset.search || '';
    // Prefer the actual canonical title, not a thematic study heading or an
    // Āgama parallel in its kicker. Legacy entries already store Pāli names.
    const name = card.dataset.suttaTitle ||
      kicker.split(' · ').slice(1).find(part => /sutta$/iu.test(part.trim())) ||
      words.split(/\s+/).find(part => /sutta$/iu.test(part)) || heading;
    const label = kicker.split(' · ')[0].trim();
    const reference = /^[A-Z]{2} \d+(?:[.\d]*)(?:[–-]\d+(?:[.\d]*))?$/.test(label)
      ? label : ref.toUpperCase().replace(/^(\D+)/, '$1 ');
    const compactLabel = document.createElement('span');
    compactLabel.className = 'ts-compact-label';
    const number = document.createElement('span');
    number.className = 'ts-compact-ref';
    number.textContent = reference;
    const title = document.createElement('span');
    title.className = 'ts-compact-title';
    title.textContent = name;
    compactLabel.append(number, title);
    card.append(compactLabel);
    const description = card.querySelector('p')?.textContent || '';
    const collection = collections.find(([key]) => key === collectionOf(card))?.[1] || '';
    return {card, ref, name, heading, title: normalize(name),
      text: normalize([ref, kicker, name, words, heading, description, collection].join(' '))};
  });
  let active = -1;
  function closeOptions() {
    active = -1;
    options.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    options.replaceChildren();
  }
  function suggest(matches, q) {
    closeOptions();
    if (!q || document.activeElement !== input) return;
    const score = item => item.ref === q ? 0 : item.title.startsWith(q) ? 1 :
      item.ref.startsWith(q) ? 2 : item.title.includes(q) ? 3 : 4;
    for (const item of [...matches].sort((a,b) => score(a)-score(b)).slice(0,4)) {
      const row = document.createElement('a');
      row.href = item.card.getAttribute('href');
      row.id = 'suggest-' + options.childElementCount;
      row.tabIndex = -1;
      row.setAttribute('role','option');
      row.setAttribute('aria-selected','false');
      const code = document.createElement('span');
      code.textContent = item.ref.toUpperCase().replace(/^(\D+)/,'$1 ');
      const title = document.createElement('span');
      title.textContent = item.name;
      row.append(code, title);
      options.append(row);
    }
    options.hidden = !options.childElementCount;
    input.setAttribute('aria-expanded', String(!options.hidden));
  }
  const render = () => {
    const q = normalize(input.value);
    const terms = q.split(' ');
    const matches = index.filter(entry => terms.every(term => entry.text.includes(term)));
    const filtered = matches.map(entry => entry.card);
    clear.hidden = !input.value;
    suggest(matches,q);
    const grid = cards => { const div = document.createElement('div'); div.className = 'ts-grid'; div.append(...cards); return div; };
    const themed = select.value === 'theme';
    const groups = themed ? themes : collections;
    const keyOf = themed ? el => el.dataset.theme : collectionOf;
    const sections = groups.map(([key, title]) => [title, filtered.filter(el => keyOf(el) === key)]);
    const unmatched = filtered.filter(el => !groups.some(([key]) => key === keyOf(el)));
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
    note.textContent = q ? (filtered.length ? filtered.length + ' of ' + canonical.length + ' studies' :
      'No matching studies. Try a name, MN 86 or kamma.') : themed
      ? 'Grouped by a primary research theme; many discourses also contribute to other themes.'
      : 'Grouped by Nikāya and ordered by discourse number.';

  };
  try { if (localStorage.getItem('ebs-sutta-study-order') === 'theme') select.value = 'theme'; } catch (_) {}
  let preferences;const pending=new Map();
  function remember(key,value){
    if(preferences)preferences.set(key,value);
    else {pending.set(key,value);try{localStorage.setItem(key==='textual.order'?'ebs-sutta-study-order':'ebs-sutta-study-compact',String(value))}catch(_){}}
  }
  const setCompact = () => {host.classList.toggle('is-compact', !!compact?.checked);};
  if (compact) {
    try { compact.checked = localStorage.getItem('ebs-sutta-study-compact') === 'true'; } catch (_) {}
    compact.addEventListener('change',()=>{setCompact();remember('textual.compact',compact.checked)});
    setCompact();
  }
  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' || e.key === 'Enter') {
      e.preventDefault();
      if (e.key === 'Enter' && active >= 0) options.children[active].click();
      else closeOptions();
    } else if (['ArrowDown','ArrowUp'].includes(e.key)) {
      if (options.hidden) render();
      const rows = [...options.children];
      if (!rows.length) return;
      e.preventDefault();
      active = e.key === 'ArrowDown' ? (active+1)%rows.length : active <= 0 ? rows.length-1 : active-1;
      rows.forEach((row,i) => row.setAttribute('aria-selected', String(i===active)));
      input.setAttribute('aria-activedescendant', rows[active].id);
      rows[active].scrollIntoView({block:'nearest'});
    }
  });
  find.addEventListener('focusout', e => {
    if (!find.contains(e.relatedTarget)) closeOptions();
  });
  options.addEventListener('mousedown', e => e.preventDefault());
  clear.addEventListener('click', () => { input.value = ''; input.focus(); render(); });
  find.hidden = false;
  select.addEventListener('change',()=>{render();remember('textual.order',select.value)});
  select.parentElement.hidden = false;
  note.hidden = false;
  render();
  import('/assets/view-preferences.mjs?v=1').then(m=>{
    preferences=m.preferences;for(const [key,value] of pending)preferences.set(key,value);pending.clear();
    preferences.subscribe('textual.order',value=>{if(select.value!==value){select.value=value;render()}});
    if(compact)preferences.subscribe('textual.compact',value=>{if(compact.checked!==value){compact.checked=value;setCompact()}});
  }).catch(()=>{});
})();
