(() => {
'use strict';
const $=id=>document.getElementById(id), key='pali-inflections-v1';
const norm=s=>String(s).trim().toLowerCase().normalize('NFC').replace(/ṁ/g,'ṃ');
const plain=s=>norm(s).normalize('NFD').replace(/\p{M}/gu,'');
const labels={masc:'masculine',fem:'feminine',nt:'neuter',nom:'nominative',acc:'accusative',instr:'instrumental',dat:'dative',abl:'ablative',gen:'genitive',loc:'locative',voc:'vocative',pr:'present',imp:'imperative',opt:'optative',fut:'future',aor:'aorist (past)',cond:'conditional',imperf:'imperfect',perf:'perfect',sg:'singular',pl:'plural',reflx:'middle voice','1st':'1st person','2nd':'2nd person','3rd':'3rd person'};
const label=s=>s.split(' ').map(x=>labels[x]||x).join(' · ');
const category={verb:'Verb',noun:'Noun',adjective:'Adjective / participle',pronoun:'Pronoun / numeral'};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const unique=a=>[...new Set(a)];
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
let words=[],selected=new Set(),page=0,queue=[],pool=[],question=null,finished=false,attempts=0,correct=0,stats={attempts:0,correct:0,words:{}};
function read(){try{const s=JSON.parse(localStorage.getItem(key));if(s&&Number.isInteger(s.attempts)&&Number.isInteger(s.correct)&&s.words&&typeof s.words==='object')stats=s}catch{}}
function persist(){try{localStorage.setItem(key,JSON.stringify(stats));}catch{}renderStats()}
function renderStats(){ $('sessionStats').textContent=correct+' / '+attempts+' correct this session';$('lifetime').textContent=stats.correct.toLocaleString()+' correct of '+stats.attempts.toLocaleString()+' answers · '+Object.keys(stats.words).length+' words practised.';}
function match(){const q=plain($('search').value),c=$('category').value;return words.map((w,i)=>[w,i]).filter(([w])=>(c==='all'||w[1]===c)&&(!q||plain([w[0],w[3],w[4],...Object.keys(w[7])].join(' ')).includes(q)))}
function renderSelection(){
 const found=match(),pages=Math.max(1,Math.ceil(found.length/12));page=Math.min(page,pages-1);$('wordList').replaceChildren();
 const header=el('div');header.className='word-list-head';header.setAttribute('aria-hidden','true');
 for(const title of ['', 'Rank', 'Pāli', 'Word class', 'Meaning', ''])header.append(el('span',title));
 $('wordList').append(header);
 for(const [w,i] of found.slice(page*12,page*12+12)){
  const row=el('div'),labelEl=el('label'),check=el('input'),rank=el('span','#'+w[5]),name=el('strong',w[0]),kind=el('span',category[w[1]]),meaning=el('span',w[3]),only=el('button','Only');
  row.className='word-row';labelEl.className='word-row-label';rank.className='word-rank';name.className='word-name';kind.className='word-kind';meaning.className='word-meaning';name.lang='pi-Latn';
  check.type='checkbox';check.checked=selected.has(i);check.setAttribute('aria-label','Select '+w[0]+' '+category[w[1]]);
  row.classList.toggle('is-selected',check.checked);
  check.addEventListener('change',()=>{check.checked?selected.add(i):selected.delete(i);row.classList.toggle('is-selected',check.checked);updateCount()});
  labelEl.append(check,rank,name,kind,meaning);only.type='button';only.setAttribute('aria-label','Practise only '+w[0]+' '+category[w[1]]);only.onclick=()=>{selected=new Set([i]);$('lookup').value=i;renderTable();renderSelection();};row.append(labelEl,only);$('wordList').append(row);
 }
 $('listCount').textContent=found.length+' matching entries';$('listPage').textContent='Page '+(page+1)+' of '+pages;$('prevList').disabled=page===0;$('nextList').disabled=page>=pages-1;updateCount()
}
function updateCount(){$('selectedCount').textContent='· '+selected.size+' selected';$('start').disabled=!selected.size}
function cellAllowed(w,title){const s=$('scope').value;const present=/(^| )pr /.test(title);return s==='all'||s==='core'&&(w[1]!=='verb'||present&&!title.startsWith('reflx '))||s==='present'&&w[1]==='verb'&&present||s==='other'&&w[1]==='verb'&&!present||s==='cases'&&w[1]!=='verb'}
function buildPool(){
 const observed=$('coverage').value==='observed',mode=$('mode').value,items=[];
 for(const i of selected){const w=words[i];const seenForms=new Set();
  for(const [title,forms] of w[6]){
   if(!cellAllowed(w,title))continue;
   const fs=observed?forms.filter(f=>Object.hasOwn(w[7],f)):forms;
   if(!fs.length)continue;
   if(mode==='identify'){
    for(const form of fs){if(seenForms.has(form))continue;seenForms.add(form);items.push({i,title,form,mode,observed})}
   }else items.push({i,title,form:null,mode,observed});
  }
 }
 return items
}
function start(){
 pool=buildPool();if(!pool.length){$('settingsMessage').textContent='No matching forms. Change the grammar focus or word selection.';return}
 queue=shuffle(pool);attempts=0;correct=0;question=null;finished=false;$('settingsMessage').textContent=selected.size+' entries selected · '+pool.length+' possible questions. ';$('selection').open=false;$('practice').hidden=false;next();$('practice').scrollIntoView?.({block:'start',behavior:'smooth'});
}
function next(){
 if(!queue.length)queue=shuffle(pool);if(!queue.length)return;
 // Avoid immediate repeats when an alternative is available.
 if(question&&queue.length>1&&queue[0].i===question.i&&queue[0].title===question.title&&queue[0].form===question.form)queue.push(queue.shift());
 question=queue.shift();finished=false;const w=words[question.i],all=w[6],cell=all.find(c=>c[0]===question.title),mode=question.mode;
 $('headword').textContent=w[0];$('gloss').textContent=category[w[1]]+' · '+w[3];$('questionForm').textContent='';$('prompt').textContent='';$('prompt').hidden=true;$('feedback').hidden=true;$('next').hidden=true;$('show').disabled=false;$('typed').value='';$('typed').disabled=false;$('check').disabled=false;$('choices').replaceChildren();$('typeForm').hidden=true;
 let options=[];
 if(mode==='identify'){
  question.answers=all.filter(([,fs])=>fs.includes(question.form)).map(([t])=>t);
  $('questionType').textContent='Recognise the form';$('prompt').hidden=false;$('prompt').textContent='Which grammatical description is possible for this form?';$('questionForm').textContent=question.form;
  const distractors=unique(all.map(([t])=>t).filter(t=>!question.answers.includes(t)));
  options=shuffle([question.title,...shuffle(distractors).slice(0,3)]);
 }else{
  question.answers=cell[1];$('questionType').textContent=mode==='type'?'Produce the form':'Choose the form';$('questionForm').textContent=label(question.title);
  const preferred=question.observed?question.answers.filter(f=>Object.hasOwn(w[7],f)):question.answers;
  const distractors=unique(all.flatMap(([,fs])=>fs).filter(f=>!question.answers.includes(f)));
  options=shuffle([shuffle(preferred)[0],...shuffle(distractors).slice(0,3)]);
 }
 if(mode==='type'){$('typeForm').hidden=false;$('typed').focus()}
 else if(options.length<2){$('questionType').textContent='Recall and reveal';$('prompt').hidden=false;$('prompt').textContent='Recall it before revealing the answer.'}
 else for(const val of options){const b=el('button',mode==='identify'?label(val):val);b.type='button';b.dataset.answer=val;b.onclick=()=>answer(val);$('choices').append(b)}
 renderStats()
}
function answer(value){
 if(!question||finished)return;finished=true;const w=words[question.i],isId=question.mode==='identify',right=value!==null&&question.answers.includes(isId?value:norm(value));
 const learner=window.ebsLearningProfile||'guest';
 const tag=isId&&right?value:question.title;
 import('/assets/pali-learning.js').then(m=>{
   const mode=isId?'identify':value===null?'choose':exerciseMode;
   const event=value===null?'study':right?'pass':'miss';
   m.record(learner,m.formId(w[5],tag,mode),event,'Inflection practice');
   if(mode==='type'&&right)m.record(learner,m.formId(w[5],tag),'pass','Typed inflection');
 }).catch(()=>{});
 const exerciseMode=question.mode;
 attempts++;stats.attempts++;if(right){correct++;stats.correct++}else{queue.splice(Math.min(3,queue.length),0,{i:question.i,title:question.title,form:question.form,mode:question.mode,observed:question.observed})}
 const id=w[0]+'|'+w[1];stats.words[id]=(Number(stats.words[id])||0)+1;persist();
 for(const b of $('choices').children){b.disabled=true;if(question.answers.includes(b.dataset.answer))b.classList.add('correct');else if(b.dataset.answer===value)b.classList.add('wrong')}
 $('typed').disabled=true;$('check').disabled=true;$('show').disabled=true;$('next').hidden=false;
 const feed=$('feedback');feed.replaceChildren(el('strong',right?'Correct!':value===null?'Answer revealed':'Not quite'));
 if(value!==null&&!right)feed.append(el('p','Your answer: '+(isId?label(value):value)));
 const answerText=question.answers.map(a=>isId?label(a):a).join(' / ');
 feed.append(el('p',(isId?'Possible grammatical roles: ':'Accepted forms: ')+answerText));
 if(!isId){const attested=question.answers.filter(f=>Object.hasOwn(w[7],f));if(attested.length){const p=el('p','Recorded spelling: ');for(const f of attested){const a=el('a',f+' ('+w[7][f].toUpperCase()+')');a.href='https://suttacentral.net/'+encodeURIComponent(w[7][f]);a.target='_blank';a.rel='noopener';p.append(a,document.createTextNode(' · '))}feed.append(p)}}
 else if(Object.hasOwn(w[7],question.form)){const p=el('p','Example spelling in '),a=el('a',w[7][question.form].toUpperCase());a.href='https://suttacentral.net/'+encodeURIComponent(w[7][question.form]);a.target='_blank';a.rel='noopener';p.append(a);feed.append(p)}
 const other=!isId&&value&&right? w[6].filter(([t,fs])=>t!==question.title&&fs.includes(norm(value))).map(([t])=>label(t)):[];
 if(other.length)feed.append(el('p','This spelling can also be: '+other.join(' / ')));
 if(!right)feed.append(el('p','This question will return after a few others.'));feed.hidden=false;$('next').focus()
}
function renderTable(){
 const w=words[+$('lookup').value];if(!w)return;$('tableGloss').textContent=category[w[1]]+' · '+w[3]+' · Pattern: '+w[4];$('paradigm').replaceChildren();
 for(const [title,forms] of w[6]){const tr=el('tr'),td=el('td');tr.append(el('td',label(title)));forms.forEach((f,i)=>{if(i)td.append(document.createTextNode(' · '));if(Object.hasOwn(w[7],f)){const a=el('a',f);a.href='https://suttacentral.net/'+encodeURIComponent(w[7][f]);a.title='Spelling found in '+w[7][f].toUpperCase();a.target='_blank';a.rel='noopener';const b=el('strong');b.append(a);td.append(b)}else{const span=el('span',f);span.className='unseen';td.append(span)}});tr.append(td);$('paradigm').append(tr)}
 const a=el('a','Digital Pāḷi Dictionary: '+w[8]);a.href='https://dpdict.net/?q='+encodeURIComponent(w[0]);a.target='_blank';a.rel='noopener';$('dictionary').replaceChildren(a)
}
function init(){
 selected=new Set(words.slice(0,10).map((_,i)=>i));read();renderStats();
 $('search').oninput=()=>{page=0;renderSelection()};$('category').onchange=()=>{page=0;renderSelection()};$('prevList').onclick=()=>{page--;renderSelection()};$('nextList').onclick=()=>{page++;renderSelection()};
 for(const [id,n] of [['top10',10],['top25',25],['selectAll',Infinity]])$(id).onclick=()=>{selected=new Set(match().slice(0,n).map(([,i])=>i));renderSelection()};$('clear').onclick=()=>{selected.clear();renderSelection()};
 $('start').onclick=start;$('next').onclick=next;$('show').onclick=()=>answer(null);$('typeForm').onsubmit=e=>{e.preventDefault();if(norm($('typed').value))answer(norm($('typed').value))};
 for(const ch of 'āīūṅñṭḍṇḷṃ'){const b=el('button',ch);b.type='button';b.onclick=()=>{const input=$('typed');if(input.disabled)return;const a=input.selectionStart,z=input.selectionEnd;input.setRangeText(ch,a,z,'end');input.focus()};$('diacritics').append(b)}
 words.forEach((w,i)=>{const o=el('option','#'+w[5]+' '+w[0]+' — '+category[w[1]]);o.value=i;$('lookup').append(o)});$('lookup').onchange=renderTable;$('viewTable').onclick=()=>{$('lookup').value=question.i;renderTable();$('table-title').scrollIntoView?.({behavior:'smooth',block:'start'})};
 renderSelection();renderTable();$('loading').hidden=true;$('trainer').hidden=false
}
async function load(){try{const res=await fetch('meta.json?v=2');if(!res.ok)throw Error('Metadata unavailable');const meta=await res.json();const chunks=await (await import('/assets/pali-db.js')).batches(meta.chunks,-1);words=chunks.flat();if(words.length!==meta.count||words.some(w=>!w[6]?.length))throw Error('Invalid data');init()}catch(e){$('loading').textContent='Could not load the inflection data. Refresh to try again.';console.error(e)}}
load();
})();
