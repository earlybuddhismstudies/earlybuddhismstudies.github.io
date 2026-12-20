// Progressive enhancement: keep original URLs for copying, modified clicks and no-JS readers.
(() => {
  const page = document.querySelector('.path-synthesis-page main');
  if (!page || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  // References to texts discussed within another study. A link to a comparison
  // is labelled with its actual study ID, not presented as a standalone study.
  const companions = {
    'sn36.8':'sn36.7', 'ma102':'mn19', 'ma101':'mn20', 'ma182':'mn39',
    'ea49.8':'mn39', 'ma210':'mn44', 'ma133':'mn56', 'ma179':'mn78',
    'ma189':'mn117', 'ma163':'mn137', 'ma162':'mn140', 'sa615':'sn47.10',
    'sa933':'an11.12', 'sa1028':'sn36.7', 'sa1029':'sn36.7', 'ma43':'an10.2',
    'sa647':'sn48.10','ma100':'mn14'
  };
  const names = {ma:'MĀ',sa:'SĀ',ea:'EĀ',da:'DĀ'};
  const label = id => id.replace(/^[a-z]+/, code => (names[code] || code.toUpperCase())+' ');
  const studyPaths = new Map();
  const records = new WeakMap();
  const dialog = document.createElement('dialog');
  dialog.id = 'path-reference';
  dialog.setAttribute('aria-labelledby','path-reference-title');
  dialog.setAttribute('data-no-pali-lookup','');
  dialog.innerHTML = '<div><strong id="path-reference-title"></strong><button type="button" aria-label="Close" title="Close">×</button></div><nav aria-label="Reading options"></nav>';
  document.body.append(dialog);
  const title = dialog.querySelector('strong');
  const nav = dialog.querySelector('nav');
  let active;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target.closest('a') || (event.target === dialog &&
        (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom))) dialog.close();
  });
  dialog.addEventListener('close', () => {
    active?.setAttribute('aria-expanded','false');
    active?.focus({preventScroll:true});
  });
  window.addEventListener('pageshow', () => { if (dialog.open) dialog.close(); });

  function option(text, href) {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    nav.append(a);
  }

  function identify(a) {
    const url = new URL(a.href);
    const local = url.origin === location.origin && url.pathname.match(/^\/texts\/([a-z]+\d[\d.-]*)\.html$/);
    const sc = url.hostname === 'suttacentral.net';
    const dt = url.hostname === 'www.dhammatalks.org' && url.pathname.match(/\/([A-Z]+\d+(?:_\d+)*)\.html$/);
    const uid = local ? local[1] : sc ? url.pathname.split('/')[1] : dt ? dt[1].toLowerCase().replace('_','.') : '';
    if (!uid) return;
    const study = (local || studyPaths.has(uid)) ? uid : companions[uid];
    if (!local && !studyPaths.has(study)) return;
    const texts = new Set([uid]);
    if (local) {
      // Read the citation itself, never the description below a study card.
      const citation = (a.querySelector('.ts-kicker') || a.querySelector('h3') || a).textContent;
      for (const match of citation.matchAll(/\b(MĀ|SĀ|EĀ|DĀ)\s*(\d+(?:\.\d+)?)/gu)) {
        texts.add(match[1][0].toLowerCase()+'a'+match[2]);
      }
      if (/SĀ 785 and 789/.test(citation)) texts.add('sa789');
      if (/SĀ 1028[–-]1029/.test(citation)) texts.add('sa1029');
      if (/SN 36\.7[–-]8/.test(citation)) texts.add('sn36.8');
      if (/AN 11\.11[–-]12/.test(citation)) texts.add('an11.11');
    }
    return {study, href:local ? a.href : studyPaths.get(study), texts,
            source:sc ? a.href : null, extra:dt ? a.href : null};
  }

  function enable() {
    for (const a of page.querySelectorAll('a[href]')) {
      if (records.has(a)) continue;
      const record = identify(a);
      if (!record) continue;
      records.set(a,record);
      a.classList.add('path-choice');
      a.setAttribute('aria-haspopup','dialog');
      a.setAttribute('aria-expanded','false');
      a.setAttribute('aria-controls',dialog.id);
      a.title = 'Choose the EBS study or the text on SuttaCentral';
    }
  }

  page.addEventListener('click', event => {
    const a = event.target.closest('a.path-choice');
    const record = records.get(a);
    if (!record || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    active = a;
    title.textContent = label(record.texts.values().next().value);
    nav.replaceChildren();
    option('EBS · '+label(record.study)+' study',record.href);
    for (const id of record.texts) {
      option('SuttaCentral · '+label(id),record.source || 'https://suttacentral.net/'+id);
    }
    if (record.extra) option('Dhammatalks · Translation',record.extra);
    a.setAttribute('aria-expanded','true');
    dialog.showModal();
    nav.firstElementChild.focus({preventScroll:true});
  });

  enable();
  // Discover newly published studies without maintaining another directory.
  fetch('/texts/sutta-studies.html').then(response => {
    if (!response.ok) throw new Error('Study directory unavailable');
    return response.text();
  }).then(html => {
    const template = document.createElement('template');
    template.innerHTML = html;
    for (const a of template.content.querySelectorAll('a[data-discourse]')) {
      const id = a.dataset.discourse;
      const href = '/texts/'+id+'.html';
      if (/^[a-z]+\d[\d.-]*$/.test(id) && a.getAttribute('href') === href) studyPaths.set(id,href);
    }
    enable();
  }).catch(() => { /* Keep original external links if the directory is offline. */ });
})();