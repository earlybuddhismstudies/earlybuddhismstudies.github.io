(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const TARGETS = [500, 1000, 2000, 3000, 4000, 5000, 6000];
  const INTERVALS = [1, 3, 7, 14, 30, 60, 120];
  const DAY = 86400000, GUEST = 'pali-frequency-v1-guest';
  const deck = []; let examples={}; let meta, state, key = GUEST, current = null, revealed = false, page = 0, searchIndex = [], saveHook = null, lock = false;
  const fresh = () => ({version:1, target:500, cards:{}, updated:0});
  const normal = s => String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const valid = input => {
    if (!input || input.version !== 1 || !TARGETS.includes(input.target) || !input.cards || typeof input.cards!=='object' || Array.isArray(input.cards)) throw Error('Not a valid vocabulary backup');
    const result = fresh(); result.target = input.target; result.updated = Number(input.updated)||0;
    for (const [id,x] of Object.entries(input.cards)) {
      const n=Number(id);
      if (!Number.isInteger(n) || String(n)!==id || n<0 || n>=6000 || !x || typeof x!=='object') throw Error('Invalid card index');
      if (typeof x.mastered!=='boolean' || !Number.isFinite(x.points) || x.points<0 || x.points>2 || !Number.isInteger(x.step) || x.step<0 || x.step>=INTERVALS.length || !Number.isFinite(x.due) || x.due<0 || !Number.isFinite(x.last) || x.last<0 || !Number.isInteger(x.attempts) || x.attempts<0) throw Error('Invalid card progress');
      result.cards[n]={mastered:x.mastered,points:x.points,step:x.step,due:x.due,last:x.last,attempts:x.attempts};
    }
    return result;
  };
  function read(k) {try{const raw=localStorage.getItem(k);return raw?valid(JSON.parse(raw)):null}catch{return null}}
  function save(notify=true) {
    try {localStorage.setItem(key, JSON.stringify(state));$('saveStatus').textContent='Saved on this device';}
    catch {$('saveStatus').textContent='Could not save locally — export a backup';}
    if(notify)saveHook?.(JSON.stringify(state));
  }
  function changed(){state.updated=Date.now();save()}
  function profile(next,raw){reviewStreak=0;readingGoal=null;key=next;try{state=raw?valid(typeof raw==='string'?JSON.parse(raw):raw):(read(key)||fresh())}catch{state=read(key)||fresh()}$('target').value=state.target;current=null;save(false);render();choose();}
  function dueCards(){const now=Date.now();return Object.entries(state.cards).filter(([,x])=>x.mastered&&x.due<=now).map(([i])=>+i).sort((a,b)=>state.cards[a].due-state.cards[b].due||a-b)}
  function rankNew(){for(let i=0;i<state.target;i++)if(!state.cards[i])return i;return -1}
  function pending(){return Object.entries(state.cards).filter(([i,x])=>!x.mastered && +i<state.target).map(([i])=>+i).sort((a,b)=>state.cards[a].last-state.cards[b].last||a-b)}
  function highlight(el, sentence, word){
    el.replaceChildren();const i=sentence.indexOf(word);
    if(i<0||!word){el.textContent=sentence;return}
    const strong=document.createElement('strong');strong.textContent=word;
    el.append(document.createTextNode(sentence.slice(0,i)),strong,document.createTextNode(sentence.slice(i+word.length)));
  }

  const morphNorm=s=>String(s).toLowerCase().normalize('NFC').replace(/ṁ/g,'ṃ');
  let morphData, wordDialog, lookupSerial=0;
  function loadMorph(){
    if(!morphData)morphData=fetch('/pali/inflections/meta.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(m=>Promise.all(Array.from({length:m.chunks},(_,i)=>fetch('/pali/inflections/data/words-'+String(i+1).padStart(2,'0')+'.json?v=2').then(r=>{if(!r.ok)throw Error();return r.json()})))).then(a=>a.flat()).catch(e=>{morphData=null;throw e});
    return morphData;
  }
  function node(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
  async function wordLookup(token,headword,ex,isTarget){
    const serial=++lookupSerial;
    if(!wordDialog){
      wordDialog=node('dialog');wordDialog.setAttribute('aria-label','Pāli word information');wordDialog.style.cssText='max-width:min(36rem,90vw);max-height:80vh;overflow:auto;padding:1.2rem;border:1px solid #999;border-radius:12px;background:Canvas;color:CanvasText';
      document.body.append(wordDialog);
      wordDialog.addEventListener('click',e=>{if(e.target===wordDialog)wordDialog.close()});
    }
    const close=node('button','Close ×');close.type='button';close.onclick=()=>wordDialog.close();
    const title=node('h2',token),body=node('div');wordDialog.replaceChildren(close,title,body);
    const q=morphNorm(token),matches=deck.filter(c=>morphNorm(c[0])===q||c[3].some(f=>morphNorm(f)===q));
    const selected=isTarget?deck.find(c=>c[0]===headword):null;
    if(isTarget&&ex.english)body.append(node('p','In this example: '+ex.english));
    for(const c of (selected?[selected]:matches.slice(0,12)))body.append(node('p',c[0]+' — '+c[2].map(x=>x.join(': ')).join('; ')));
    const link=node('a','Look up in Digital Pāḷi Dictionary');link.href='https://dpdict.net/?q='+encodeURIComponent(token);link.target='_blank';link.rel='noopener';body.append(link);
    const status=node('p','Loading grammatical forms…');body.append(status);
    if(!wordDialog.open)wordDialog.showModal();
    try{
      const data=await loadMorph();if(serial!==lookupSerial)return;
      const rows=data.filter(w=>isTarget?morphNorm(w[0])===morphNorm(headword):morphNorm(w[0])===q||w[6].some(([,fs])=>fs.some(f=>morphNorm(f)===q)));
      status.textContent=rows.length?'Possible grammatical analyses (context may disambiguate):':'No inflection table available in the current dataset. Use the dictionary link above.';
      for(const w of rows){
        body.append(node('h3',w[0]+' — '+w[3]));
        const table=node('table');table.style.cssText='width:100%;font-size:.9rem;border-collapse:collapse';
        for(const [label,forms] of w[6]){
          const tr=node('tr'),td=node('td');tr.append(node('th',label));
          forms.forEach((f,i)=>{if(i)td.append(document.createTextNode(' · '));const n=node(morphNorm(f)===q?'mark':'span',f);td.append(n)});
          tr.append(td);table.append(tr);
        }
        const possible=w[6].filter(([,fs])=>fs.some(f=>morphNorm(f)===q)).map(([label])=>label);
        if(possible.length)body.append(node('p','Matching form: '+possible.join(' / ')));
        const details=node('details');details.open=isTarget;details.append(node('summary','Full inflection table'),table);body.append(details);
      }
    }catch(e){if(serial===lookupSerial)status.textContent='Inflection data unavailable. Use the dictionary link above.'}
  }
  function renderExample(ex,c){
    const el=$('examplePi');el.replaceChildren();let pos=0;
    const targetStart=morphNorm(ex.pi).indexOf(morphNorm(ex.form)),targetEnd=targetStart+ex.form.length;
    for(const m of ex.pi.matchAll(/[\p{L}\p{M}]+/gu)){
      el.append(document.createTextNode(ex.pi.slice(pos,m.index)));
      const target=targetStart>=0&&m.index>=targetStart&&m.index<targetEnd;
      const b=node('button',m[0]);b.type='button';b.style.cssText='font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline dotted;cursor:pointer;'+(target?'font-weight:700;':'');
      b.setAttribute('aria-label','Word information: '+m[0]);b.onclick=e=>{e.stopPropagation();wordLookup(m[0],c[0],ex,target)};
      el.append(b);pos=m.index+m[0].length;
    }
    el.append(document.createTextNode(ex.pi.slice(pos)));
  }

  let requestedLemma=new URLSearchParams(location.search).get('practice');
  let reviewStreak=0;
  function pickCard(due,todo,n,streak){
    const learning=todo.length&&(todo.length>=5||n<0)?todo[0]:n>=0?n:todo.length?todo[0]:null;
    return due.length&&(streak<3||learning===null)?due[0]:learning;
  }

  let exampleIndex=0;
  function exampleList(c){const ex=examples[c[0]];return ex?[ex,...(ex.alternatives||[])]:[]}
  function activeExample(c){return exampleList(c)[exampleIndex]}
  function showExample(c){
    const list=exampleList(c),ex=list[exampleIndex];
    let nav=$('exampleNav');
    if(!nav){nav=document.createElement('div');nav.id='exampleNav';nav.style.cssText='display:flex;align-items:center;justify-content:center;gap:12px;font:12px system-ui;max-width:100%';$('exampleRef').after(nav)}
    nav.hidden=list.length<2;nav.replaceChildren();
    if(!ex)return;
    renderExample(ex,c);$('examplePi').hidden=false;$('exampleRef').textContent=ex.ref.toUpperCase();$('exampleRef').hidden=false;
    if(list.length>1){
      for(const delta of [-1,0,1]){
        if(!delta){nav.append(document.createTextNode((exampleIndex+1)+' / '+list.length));continue}
        const b=document.createElement('button');b.type='button';b.textContent=delta<0?'‹':'›';b.setAttribute('aria-label',delta<0?'Previous example':'Next example');b.style.cssText='min-height:32px;padding:2px 12px;font-size:20px';b.onclick=e=>{e.stopPropagation();exampleIndex=(exampleIndex+delta+list.length)%list.length;showExample(c);if(revealed){revealed=false;reveal()}};nav.append(b);
      }
    }
  }

  function choose(){
    if(lock)return;
    const due=dueCards();let todo=pending(),n=rankNew();
    if(readingGoal){const ids=mnData.find(d=>d.id===readingGoal).ranks.slice().sort((a,b)=>b[1]-a[1]||a[0]-b[0]).map(([r])=>r-1);todo=ids.filter(i=>state.cards[i]&&!state.cards[i].mastered).sort((a,b)=>state.cards[a].last-state.cards[b].last);n=ids.find(i=>!state.cards[i])??-1;}
    // Interleave three due reviews with one new or learning card.
    const requested=requestedLemma?deck.findIndex(c=>c[0]===requestedLemma):-1;
    current=requested>=0?requested:pickCard(due,todo,n,reviewStreak);
    exampleIndex=0;if($('exampleNav'))$('exampleNav').hidden=true;
    revealed=false;for(const id of ['examplePi','exampleEn','exampleRef'])$(id).hidden=true;$('answer').hidden=true;$('context').hidden=true;
    $('grades').querySelectorAll('button').forEach(b=>b.disabled=true);
    $('complete').hidden=current!==null;$('card').hidden=current===null;$('grades').hidden=current===null;
    $('nextStage').hidden=!!readingGoal||state.target===6000;
    if(current===null){$('rank').textContent='Stage complete';$('mode').textContent='';return}
    const c=deck[current],p=state.cards[current];
    $('rank').textContent='Rank #'+(current+1)+' · '+c[1].toLocaleString()+' recorded occurrences';
    $('mode').textContent=p?.mastered?'Due review':p?'Learning':'New word';
    showExample(c);
    $('word').textContent=c[0];$('hint').textContent='Tap to reveal · Space';
    $('card').setAttribute('aria-label','Reveal answer for '+c[0]);
  }
  function reveal(){
    if(current===null||revealed||lock)return;
    revealed=true;const c=deck[current];$('answer').replaceChildren();
    for(const [pos,g] of c[2]){const line=document.createElement('span'),small=document.createElement('small');small.textContent=pos+' · ';line.append(small,document.createTextNode(g));$('answer').append(line)}
    $('forms').textContent=c[3].join(' · ');$('exampleForm').textContent=c[5];
    $('source').textContent=c[4].toUpperCase();$('source').href='https://suttacentral.net/'+encodeURIComponent(c[4]);
    $('dictionary').href='https://dpdict.net/?q='+encodeURIComponent(c[0].replace(' (three)',''));
    $('definitionSource').textContent=c[6]==='DPD'?'Glosses: Digital Pāḷi Dictionary · selected senses':'Selected editorial learning gloss; see linked dictionary and source.';
    const ex=activeExample(c);if(ex){highlight($('exampleEn'),ex.en,ex.english);$('exampleEn').append(document.createTextNode(' — EBS translation'));$('exampleEn').hidden=false;$('source').textContent=ex.ref.toUpperCase();$('source').href='https://suttacentral.net/'+encodeURIComponent(ex.ref);$('exampleForm').textContent=ex.form;}
    let report=$('reportVocabularyIssue');
    if(!report){
      report=document.createElement('a');report.id='reportVocabularyIssue';report.target='_blank';report.rel='noopener noreferrer';report.textContent='Report an issue';
      const p=document.createElement('p');p.append(report,document.createTextNode(' · GitHub account required; reports are public.'));$('context').append(p);
    }
    const reportBody=['Please describe the error and suggested correction:','','','---','Headword: '+c[0],'Rank: '+(current+1),'Glosses: '+c[2].map(x=>x.join(': ')).join('; '),'Pāli: '+(ex?.pi||''),'English: '+(ex?.en||''),'Source: '+(ex?ex.ref+(ex.segment?':'+ex.segment:''):c[4]),'Page: https://earlybuddhismstudies.github.io/pali/vocabulary/'].join('\n');
    report.href='https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/new?'+new URLSearchParams({title:'[Vocabulary] '+c[0],body:reportBody}).toString();
    $('answer').hidden=false;$('context').hidden=false;$('hint').textContent='Rate your recall below';
    $('card').setAttribute('aria-label','Answer revealed for '+c[0]);
    $('grades').querySelectorAll('button').forEach(b=>b.disabled=false);
  }
  function grade(g){
    if(!revealed||current===null||lock||!['again','hard','good','easy'].includes(g))return;
    const now=Date.now(),i=current,old=state.cards[i]||{mastered:false,points:0,step:0,due:0,last:0,attempts:0};
    const x={...old,last:now,attempts:old.attempts+1};
    if(g==='again'){x.mastered=false;x.points=0;x.due=0;x.step=0;}
    else if(x.mastered){
      x.step= g==='hard'?Math.max(0,x.step-1):Math.min(INTERVALS.length-1,x.step+(g==='easy'?2:1));
      x.due=now+INTERVALS[x.step]*DAY;
    }else{
      x.points=Math.min(2,x.points+({hard:.5,good:1,easy:2})[g]);
      if(x.points>=2){x.mastered=true;x.step=0;x.due=now+DAY;}
    }
    reviewStreak=old.mastered?Math.min(3,reviewStreak+1):0;
    state.cards[i]=x;if(requestedLemma===deck[i][0]){requestedLemma=null;const u=new URL(location.href);u.searchParams.delete('practice');history.replaceState(null,'',u)}changed();
    $('message').textContent=g==='again'?'Keep practising '+deck[i][0]+'.':x.mastered?'Saved '+deck[i][0]+' · next review in '+INTERVALS[x.step]+' day'+(INTERVALS[x.step]===1?'':'s')+'.':'Saved '+deck[i][0]+' · '+x.points+' / 2 mastery points.';
    render();choose();
  }
  let mnData=[], readingGoal=null;
  function renderReading(){
    if(!mnData.length)return;
    const select=$('mnSelect'), selected=select.value;
    if(select.dataset.target!==String(state.target)){
      const sorted=mnData.slice().sort((a,b)=>b.coverage[String(state.target)]-a.coverage[String(state.target)]||Number(a.id.slice(2))-Number(b.id.slice(2)));
      select.replaceChildren();
      for(const d of sorted){const o=document.createElement('option');o.value=d.id;o.textContent=d.id.toUpperCase()+' · '+d.coverage[String(state.target)].toFixed(2)+'% with first '+state.target.toLocaleString('en-US');select.append(o)}
      if(sorted.some(d=>d.id===selected))select.value=selected;
      select.dataset.target=String(state.target);
    }
    const d=mnData.find(x=>x.id===$('mnSelect').value)||mnData[0];
    const known=d.ranks.reduce((n,[r,c])=>n+(state.cards[r-1]?.mastered?c:0),0);
    $('mnKnown').textContent=(100*known/d.tokens).toFixed(2)+'%';
    $('mnProgress').value=100*known/d.tokens;
    const projected=d.ranks.reduce((n,[r,c])=>n+(r<=state.target||state.cards[r-1]?.mastered?c:0),0);
    $('mnTargetCoverage').textContent=(100*projected/d.tokens).toFixed(2)+'%';
    $('mnDetails').textContent='First '+state.target.toLocaleString()+' words alone: '+d.coverage[String(state.target)]+'% · Maximum with this deck: '+d.coverage['6000']+'%';
    $('mnThreshold').textContent='90% coverage: '+(d.thresholds['90']?d.thresholds['90'].toLocaleString()+' frequency-ranked words':'Not reachable with this deck')+' · 95%: '+(d.thresholds['95']?d.thresholds['95'].toLocaleString()+' words':'Not reachable with this deck');
    $('mnLink').href='https://suttacentral.net/'+d.id+'/pli/ms';
    const missing=d.ranks.filter(([r])=>!state.cards[r-1]?.mastered).sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    let total=known,needed=0;for(const [,c] of missing){if(total>=.9*d.tokens)break;total+=c;needed++}
    $('mnMissing').textContent=total>=.9*d.tokens?needed+' additional targeted headwords to reach 90% estimated coverage.':'90% is not reachable with the current deck.';
    $('mnPractice').disabled=lock||!missing.length;
    $('mnPractice').textContent=readingGoal===d.id?'Return to frequency study':'Study vocabulary for this sutta';
  }
  async function loadReading(){try{const res=await fetch('/pali/vocabulary/mn-coverage.json');if(!res.ok)throw Error();mnData=await res.json();if(mnData.length!==152)throw Error();mnData.sort((a,b)=>b.coverage['1000']-a.coverage['1000']);for(const d of mnData){const o=document.createElement('option');o.value=d.id;o.textContent=d.id.toUpperCase()+' · '+d.coverage['1000']+'% with first 1,000';$('mnSelect').append(o)}$('mnSelect').addEventListener('change',()=>{readingGoal=null;renderReading();choose()});$('mnPractice').addEventListener('click',()=>{if(lock)return;readingGoal=readingGoal===$('mnSelect').value?null:$('mnSelect').value;renderReading();choose()});$('mnPanel').hidden=false;renderReading()}catch(e){console.error('MN coverage unavailable',e)}}
  function render(){
    const mastered=Object.entries(state.cards).filter(([,x])=>x.mastered).map(([i])=>+i);
    const learned=mastered.filter(i=>i<state.target).length;
    $('stageStats').textContent=learned.toLocaleString()+' / '+state.target.toLocaleString()+' ('+(100*learned/state.target).toFixed(1)+'%)';
    $('targetCoverage').textContent=meta.coverage[String(state.target)].toFixed(2)+'% at goal';
    const introduced=Object.keys(state.cards).filter(i=>+i<state.target).length;
    $('introducedStats').textContent=introduced.toLocaleString()+' studied · '+(introduced-learned).toLocaleString()+' still learning';
    $('progress').max=state.target;$('progress').value=learned;
    $('coverage').textContent=(100*mastered.reduce((s,i)=>s+deck[i][1],0)/meta.tokens).toFixed(2)+'%';
    $('due').textContent=dueCards().length.toLocaleString();const n=rankNew();
    $('nextRank').textContent=n>=0?'Next new word: #'+(n+1):'All words in this stage introduced';
    $('stageTable').replaceChildren();
    for(const target of TARGETS){const tr=document.createElement('tr');for(const val of [target.toLocaleString(),meta.coverage[String(target)].toFixed(2)+'%',mastered.filter(i=>i<target).length.toLocaleString()+' / '+target.toLocaleString()]){const td=document.createElement('td');td.textContent=val;tr.append(td)}$('stageTable').append(tr)}
    $('overallStats').textContent=mastered.length.toLocaleString()+' mastered · '+Object.keys(state.cards).length.toLocaleString()+' introduced · '+dueCards().length.toLocaleString()+' due for review.';
    renderList();renderReading();
  }
  function renderList(){
    const q=normal($('search').value.trim()),ids=q?searchIndex.reduce((a,s,i)=>{if(s.includes(q))a.push(i);return a},[]):deck.map((_,i)=>i);
    const pages=Math.max(1,Math.ceil(ids.length/25));page=Math.min(page,pages-1);$('results').replaceChildren();
    for(const i of ids.slice(page*25,page*25+25)){const c=deck[i],s=state.cards[i],r=document.createElement('tr');
      for(const v of [i+1,c[0],c[2].map(a=>a[1]).join(' · '),c[1].toLocaleString(),s?.mastered?'Mastered':s?'Learning':'New']){const td=document.createElement('td');td.textContent=v;r.append(td)}$('results').append(r)}
    $('resultCount').textContent=ids.length.toLocaleString()+' matching headwords';$('pageLabel').textContent='Page '+(page+1)+' of '+pages;$('prev').disabled=page===0;$('next').disabled=page===pages-1;
  }
  function initialize(){
    $('target').addEventListener('change',()=>{const n=+($('target').value);if(TARGETS.includes(n)){state.target=n;changed();render();choose()}});
    $('card').addEventListener('click',reveal);$('card').addEventListener('keydown',e=>{if(e.target===$('card')&&(e.key==='Enter'||e.code==='Space')){e.preventDefault();reveal()}});$('grades').addEventListener('click',e=>{const b=e.target.closest('[data-grade]');if(b)grade(b.dataset.grade)});
    $('nextStage').addEventListener('click',()=>{const n=TARGETS.find(x=>x>state.target);if(n){state.target=n;$('target').value=n;changed();render();choose()}});
    $('search').addEventListener('input',()=>{page=0;renderList()});$('prev').addEventListener('click',()=>{if(page>0)page--;renderList()});$('next').addEventListener('click',()=>{page++;renderList()});
    document.addEventListener('keydown',e=>{if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest('input,select,textarea,button,a,summary'))return;if(e.code==='Space'){e.preventDefault();reveal()}if(revealed&&['1','2','3','4'].includes(e.key)){e.preventDefault();grade(['again','hard','good','easy'][+e.key-1])}});
    $('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='pali-vocabulary-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('backupStatus').textContent='Backup prepared.'});
    $('import').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>3000000)throw Error('Backup is too large');const data=valid(JSON.parse(await file.text()));if(confirm('Replace the progress in your current profile with this backup?')){state=data;$('target').value=state.target;changed();render();choose();$('backupStatus').textContent='Progress restored.'}}catch(err){$('backupStatus').textContent=err.message}finally{e.target.value=''}});
    state=read(GUEST)||fresh();loadReading();$('target').value=state.target;$('loading').hidden=true;$('study').hidden=false;render();choose();
    window.paliVocabBridge={read:k=>read(k),fresh,valid,profile,snapshot:()=>JSON.stringify(state),setHook:fn=>saveHook=fn,setLock:v=>{lock=v;renderReading();$('target').disabled=v;$('card').disabled=v;$('import').disabled=v;$('nextStage').disabled=v;$('grades').querySelectorAll('button').forEach(b=>b.disabled=v||!revealed);if(!v)choose();}};
    window.dispatchEvent(new Event('pali-vocab-ready'));
    // A page left idle can acquire due reviews; refresh only between cards.
    window.addEventListener('focus',()=>{if(!revealed){render();choose()}});
  }
  async function load(){
    try{
      const root='/pali/vocabulary/',res=await fetch(root+'meta.json');
      if(!res.ok)throw Error('Metadata unavailable');meta=await res.json();
      const batches=await Promise.all(Array.from({length:24},(_,i)=>fetch(root+'data/cards-'+String(i+1).padStart(2,'0')+'.json').then(r=>{if(!r.ok)throw Error('Vocabulary data unavailable');return r.json()})));
      deck.push(...batches.flat());if(deck.length!==6000||new Set(deck.map(c=>c[0])).size!==6000||deck.some((c,i)=>!Array.isArray(c[2])||!c[2].length||(i&&c[1]>deck[i-1][1])))throw Error('Vocabulary integrity check failed');
      searchIndex=deck.map(c=>normal([c[0],c[2].flat().join(' '),c[3].join(' ')].join(' ')));
      try{const er=await fetch(root+'examples.json');if(er.ok)examples=await er.json()}catch(e){console.warn('Examples unavailable',e)}
      initialize();
    }catch(e){$('loading').textContent='Could not load the vocabulary. Please refresh and try again.';console.error(e)}
  }
  load();
})();
