// Shared by the site navigation and Pāli shell. Original links work without JS.
(() => {
  if (!window.HTMLDialogElement?.prototype.showModal || document.getElementById('path-reference')) return;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/assets/path-references.css?v=site1';
  document.head.append(css);

  // The key is the text to read. The value is the study that discusses it.
  const companions = {
    da21:'dn1', t21:'dn1',
    da27:'dn2', t22:'dn2', 'ea43.7':'dn2',
    da20:'dn3', t20:'dn3',
    da22:'dn4',
    sa916:'sn42.8', 'sa-2.131':'sn42.8',
    ma15:'an10.219',
    ma11:'an3.100',
    sa1077:'mn86', 'sa-2.16':'mn86', 'ea38.6':'mn86', t118:'mn86', t119:'mn86',
    sa930:'sn55.21', 'sn55.22':'sn55.21',
    'sn36.8':'sn36.7', ma102:'mn19', ma101:'mn20', ma182:'mn39',
    'ea49.8':'mn39', ma210:'mn44', ma133:'mn56', ma179:'mn78',
    ma189:'mn117', ma163:'mn137', ma162:'mn140', sa615:'sn47.10',
    sa933:'an11.12', sa1028:'sn36.7', sa1029:'sn36.7', ma43:'an10.2',
    sa647:'sn48.10', ma100:'mn14', ma170:'mn135', sa312:'sn35.95',
    sa969:'mn74', sa236:'mn151', sa482:'an5.176', sa931:'an6.10', ma85:'mn113',
    'ea17.9':'mn113', ma16:'an3.65', ma117:'an5.57', sa820:'an3.87', sa821:'an3.87', sa822:'an3.87',
    'an11.16':'mn52', ma217:'mn52', t92:'mn52',
    'an11.11':'an11.12', ma111:'an6.63', 'an11.2':'an10.2'
  };
  const names = {ma:'MĀ',sa:'SĀ',ea:'EĀ',da:'DĀ',snp:'Snp',dhp:'Dhp',iti:'Iti',ud:'Ud'};
  const label = id => id === 'sa-2.16' ? 'SĀ² 16' : id.replace(/^[a-z]+/, code => (names[code] || code.toUpperCase())+' ');
  const studies = new Set();
  const editions = new Set(['cbetaonline.dila.edu.tw','deerpark.app','canon.dharmapearls.net',
    'bdkamerica.org','accesstoinsight.org','palikanon.com','buddha-vacana.org','bhantesuddhaso.com',
    'agama.buddhason.org','buddhaspace.org','zensoul.org','shidianguji.com']);
  const dialog = document.createElement('dialog');
  dialog.id = 'path-reference';
  dialog.setAttribute('aria-labelledby','path-reference-title');
  dialog.setAttribute('data-no-pali-lookup','');
  dialog.innerHTML = '<div><strong id="path-reference-title"></strong><button type="button" aria-label="Close" title="Close">×</button></div><nav aria-label="Reading options"></nav>';
  document.body.append(dialog);
  const title = dialog.querySelector('strong');
  const nav = dialog.querySelector('nav');
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') e.stopPropagation();
  });
  let active;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target.closest('a') || (event.target === dialog &&
        (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom))) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    active?.setAttribute('aria-expanded','false');
    active = null;
  });
  window.addEventListener('pageshow', () => { if (dialog.open) dialog.close(); });

  function option(text, href, original) {
    const a = document.createElement('a');
    a.textContent = text;
    a.href = href;
    if (original.target === '_blank') { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    nav.append(a);
  }

  // Match a whole discourse number, never a prefix (MN 19 vs MN 190).
  const citationPattern = /(?<![\p{L}\p{N}_])((?:MN|DN|AN|SN|MĀ|SĀ|EĀ|DĀ|Snp|Dhp|Iti|Ud))\s*(\d+(?:\.\d+)?)(?![\p{L}\p{N}_]|\.\d)(?::(\d+(?:\.\d+)?))?/giu;
  const citationId = m => m[1].toLowerCase().replace('ā','a')+m[2];
  const studyFor = id => studies.has(id) ? id : companions[id];
  const ignored = 'a,button,summary,select,textarea,script,style,noscript,svg,math,code,pre,template,[contenteditable],[role=button],[role=link],label[for],.home-hero,[data-no-sutta-menu],#path-reference';

  // Directory cards, menus and other destinations always follow their own href.
  // Use the same rule for new text, existing links and click handling.
  function inProse(el) {
    if (!el || el.closest('nav,header,footer,aside.wl-rail,.ts-rail,.evidence-rail,.ts-card,[data-discourse],.ts-grid,.ts-reading-nav,.pg-nav,.pg-source,.backlinks,.ts-status,.ts-kicker,.home-hero,.ebs-search-group,[role=navigation],[role=menu],[role=listbox],[data-no-sutta-menu],#path-reference,summary,button,h1,h2,h3,h4,h5,h6')) return false;
    return !!el.closest('p,blockquote,figcaption,dd,li');
  }

  function linkText(node) {
    const text = node.data;
    if (!studies.size || !/\d/.test(text) || node.parentElement?.closest('[data-ebs-language-reading]')) return;
    let end = 0, fragment;
    for (const match of text.matchAll(citationPattern)) {
      const id = citationId(match);
      if (!studies.has(studyFor(id))) continue;
      if (/https?:\/\/\S*$/i.test(text.slice(0,match.index))) continue;
      if (!fragment) {
        const parent = node.parentElement;
        if (!inProse(parent) || parent.closest(ignored) || parent.closest('label')?.control) return;
        fragment = document.createDocumentFragment();
      }
      fragment.append(text.slice(end,match.index));
      const a = document.createElement('a');
      a.textContent = match[0];
      a.dataset.ebsAutoReference = '';
      const segment = match[3] && /^(mn|dn|sn|an)/.test(id) ? '/en/sujato#'+match[3] : '';
      a.href = 'https://suttacentral.net/'+id+segment;
      fragment.append(a);
      end = match.index+match[0].length;
      // Preserve the second member of abbreviated pairs such as SN 36.7–8.
      const pair = text.slice(end).match(/^([–-])(\d+)(?!\d|\.\d)/);
      if (pair && !match[3]) {
        const second = id.replace(/\d+$/,pair[2]);
        if (studies.has(studyFor(second))) {
          const b = document.createElement('a');
          b.href = 'https://suttacentral.net/'+second;
          b.textContent = pair[2];
          b.dataset.ebsAutoReference = '';
          b.setAttribute('aria-label',label(second));
          fragment.append(pair[1],b);
          end += pair[0].length;
        }
      }
    }
    if (fragment) {
      fragment.append(text.slice(end));
      const links = [...fragment.querySelectorAll("a")];
      node.replaceWith(fragment);
      links.forEach(mark);
    }
  }

  function identify(a) {
    if (!(a instanceof HTMLAnchorElement) || !inProse(a) || a.closest('#path-reference,[data-no-sutta-menu],[contenteditable=true]') ||
        a.hasAttribute('download') || !a.getAttribute('href')) return;
    const fragment = a.getAttribute('href').trim().startsWith('#');
    if (fragment) return;
    let url;
    try { url = new URL(a.href); } catch { return; }
    if (!/^https?:$/.test(url.protocol)) return;
    const host = url.hostname.replace(/^www\./,'');
    const local = url.origin === location.origin && url.pathname.match(/^\/texts\/([a-z]+\d[\da-z.-]*)\.html$/i);
    if (local && url.pathname === location.pathname && url.hash && !a.textContent.match(citationPattern)) return;
    let uid = local?.[1], extra;
    if (host === 'suttacentral.net') uid = url.pathname.split('/')[1];
    if (host === 'dhammatalks.org') {
      uid = url.pathname.match(/\/([a-z]+\d+(?:_\d+)*)\.html$/i)?.[1].replace('_','.');
      extra = 'Dhammatalks';
    }
    if (host === 'canon.pragmaticdharma.org') {
      uid = url.pathname.match(/^\/t\/([^/]+)/)?.[1];
      extra = 'Pragmatic Dharma';
    }
    if (host === 'dhammatalks.net') {
      uid = url.pathname.match(/\/([a-z]+\d+(?:\.\d+)*)\.html$/i)?.[1];
      extra = 'Dhammatalks';
    }
    // A fascicle or PDF may contain many discourses. Only trust an explicit citation.
    const related = url.origin === location.origin && /^\/(study\/|research\.html)/.test(url.pathname)
      && !a.closest('nav,[role=navigation],.toc-body,.mobile-toc,summary') && !a.hasAttribute('role');
    if (!uid && (editions.has(host) || related)) {
      const match = Array.from(a.textContent.matchAll(citationPattern)).find(m=>studies.has(studyFor(citationId(m))));
      if (match) {
        uid = citationId(match);
        extra = related ? 'Original EBS link' : host;
      }
    }
    if (!uid) return;
    uid = uid.toLowerCase();
    const study = (local || studies.has(uid)) ? uid : companions[uid];
    if (!local && !studies.has(study)) return;
    return {uid, study, local, extra, related, source:host === 'suttacentral.net'};
  }

  function readingOptions(a, record) {
    const {uid,study,local,source,extra,related} = record;
    const texts = new Set([uid]);
    const citation = a.textContent;
    if (related) {
      for (const m of a.textContent.matchAll(citationPattern)) {
        const id = citationId(m);
        if (studies.has(studyFor(id))) texts.add(id);
      }
    }
    if (local || related) {
      for (const match of citation.matchAll(/\b(MĀ|SĀ|EĀ|DĀ)\s*(\d+(?:\.\d+)?)/gu)) {
        texts.add(match[1][0].toLowerCase()+'a'+match[2]);
      }
      if (/SĀ 785 and 789/.test(citation)) texts.add('sa789');
      if (/SĀ 1028[–-]1029/.test(citation)) texts.add('sa1029');
      if (/SN 36\.7[–-]8/.test(citation)) texts.add('sn36.8');
      if (/AN 11\.11[–-]12/.test(citation)) texts.add('an11.11');
    }
    title.textContent = label(uid);
    nav.replaceChildren();
    option('EBS · '+label(study)+' study',local ? a.href : '/texts/'+study+'.html',a);
    const offered = new Set([study]);
    for (const id of texts) {
      const other = studyFor(id);
      if (studies.has(other) && !offered.has(other)) {
        option('EBS · '+label(other)+' study','/texts/'+other+'.html',a);
        offered.add(other);
      }
      const segment = local && id === uid && citation.match(/:(\d+\.\d+)/)?.[1];
      const href = source ? a.href : 'https://suttacentral.net/'+id+(segment ? '/en/sujato#'+segment : '');
      option('SuttaCentral · '+label(id),href,a);
    }
    if (extra) option(related ? extra : extra+' · '+label(uid),a.href,a);
  }

  const original = new WeakMap();
  function mark(a) {
    if (identify(a)) {
      if (original.has(a)) return;
      original.set(a,['aria-haspopup','aria-expanded','aria-controls','title'].map(k=>[k,a.getAttribute(k)]));
      a.classList.add('path-choice');
      a.setAttribute('aria-haspopup','dialog');
      a.setAttribute('aria-expanded','false');
      a.setAttribute('aria-controls',dialog.id);
      if (!a.title) a.title = 'Choose the EBS study or the text on SuttaCentral';
    } else if (original.has(a)) {
      a.classList.remove('path-choice');
      for (const [k,v] of original.get(a)) {
        if (v === null) a.removeAttribute(k);
        else a.setAttribute(k,v);
      }
      original.delete(a);
    }
  }
  function scan(node) {
    if (dialog.contains(node)) return;
    if (node.nodeType === Node.TEXT_NODE) return linkText(node);
    if (node.nodeType !== 1) return;
    if (node.matches('a')) mark(node);
    node.querySelectorAll('a[href]').forEach(mark);
    if (!studies.size || node.closest(ignored)) return;
    const walker = document.createTreeWalker(node,NodeFilter.SHOW_TEXT);
    const pending = [];
    while (walker.nextNode()) {
      if (/\d/.test(walker.currentNode.data)) pending.push(walker.currentNode);
    }
    pending.forEach(linkText);
  }
  // Explicit links remain active in localized reading; auto-generated links can be rebuilt in English.
  window.EBSPathReferences={scan:root=>scan(root||document.body)};
  // Registers, quotations, study tools and search results can change after load.
  new MutationObserver(changes => {
    for (const change of changes) {
      const anchor = (change.target.parentElement && change.type === 'characterData' ? change.target.parentElement : change.target).closest?.('a');
      if (anchor) mark(anchor);
      else if (change.type === 'attributes') mark(change.target);
      else if (change.type === 'characterData') scan(change.target);
      else change.addedNodes.forEach(scan);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['href']});

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || dialog.open || dialog.contains(event.target)) return;
    const a = event.target.closest('a[href]');
    const record = identify(a);
    if (!record) return;
    event.preventDefault();
    active = a;
    readingOptions(a,record);
    a.setAttribute('aria-expanded','true');
    dialog.showModal();
    nav.firstElementChild.focus({preventScroll:true});
  });

  function register(root) {
    for (const a of root.querySelectorAll('a[data-discourse]')) {
      const id = a.dataset.discourse;
      if (/^[a-z]+\d[\da-z.-]*$/.test(id) && a.getAttribute('href') === '/texts/'+id+'.html') studies.add(id);
    }
    scan(document.body);
  }
  if (location.pathname === '/texts/sutta-studies.html') register(document);
  else {
    scan(document.body);
    fetch('/texts/sutta-studies.html').then(response => {
      if (!response.ok) throw new Error('Study directory unavailable');
      return response.text();
    }).then(html => {
      const template = document.createElement('template');
      template.innerHTML = html;
      register(template.content);
    }).catch(() => { /* Preserve source URLs when the directory is offline. */ });
  }
})();

