import {guidedReviewSummary,uniqueSkills} from './lesson-skill-map.js?v=course-foundations-2';
import {reviewDelayMinutes} from '../../assets/pali-learning.js?v=course-foundations-2';
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
const link=(text,href)=>Object.assign(el('a',text),{href});
const sourceLabel=ref=>ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · ');
function statusText(summary){
 return summary.mastered+' of '+summary.total+' skills currently mastered'+(summary.waiting?' · '+summary.waiting+' waiting for review':'')+(summary.paused?' · '+summary.paused+' paused':'');
}
const waitingText='Recent answers are waiting for spaced review. The first interval is '+reviewDelayMinutes('pass',1)+' minutes, with longer gaps after later correct answers. Continue another unit while you wait.';
export function createGuidedReviewPanel({items,status,deferred,onPractice}){
 const s=guidedReviewSummary(items,status,deferred);
 const panel=el('section','','ps-course-reviews');
 panel.append(el('h3','Your vocabulary and forms'),el('p','Words and forms from your started units, excluding skipped units. Review uses the same skill record as Vocabulary and Inflection Practice.'));
 if(!s.total){panel.append(el('p','Start a chapter to add its word bank to this review queue.','ps-lesson-meta'));return panel}
 const progress=el('progress');progress.max=s.total;progress.value=s.mastered;progress.setAttribute('aria-label',statusText(s));
 panel.append(el('p',statusText(s),'ps-lesson-saved'),progress);
 const actions=el('div','','ps-lesson-actions');
 if(s.review.length)actions.append(button('Review now · '+s.review.length,()=>onPractice(s.review),'primary'));
 if(s.fresh.length)actions.append(button('Learn words and forms · '+s.fresh.length,()=>onPractice(s.fresh),s.review.length?'':'primary'));
 if(s.waiting)panel.append(el('p',waitingText,'ps-lesson-meta'));
 else if(!s.available.length)panel.append(el('p',s.paused?'No unpaused practice due right now. Manage pauses in My knowledge.':'No practice is due right now. Return here to check your reviews after another unit.','ps-lesson-meta'));
 panel.append(actions);return panel;
}
export function createLessonWordBank({bank,status,statusLabel,deferred,onPractice,grammarLabel,isManual,onUnmark}){
 if(!bank?.rows.length)return null;
 const panel=el('section','','ps-chapter-section ps-lesson-wordbank');
 panel.append(el('h3','Word bank and forms'),el('p','Read the original forms in context. Practise their headwords and the relevant inflections here; your progress is shared with My Pāli Studies.'));
 const s=guidedReviewSummary(bank.items,status,deferred),actions=el('div','','ps-lesson-actions');
 panel.append(el('p',statusText(s),'ps-lesson-meta'));
 if(s.waiting)panel.append(el('p',waitingText,'ps-lesson-meta'));
 if(s.available.length)actions.append(button('Practise this word bank · '+s.available.length,()=>onPractice(s.available),'primary'));
 else if(bank.items.length)actions.append(button(s.paused?'Resume a word or form':'Practise again',()=>onPractice(bank.items,bank.items[0])));
 panel.append(actions);
 const table=el('table','','ps-lesson-comparison ps-wordbank-table'),caption=el('caption','Selected words in their source passages');
 table.append(caption);
 const headers=el('tr');for(const text of ['Pāli in context','Headword and meaning','Practice']){const th=el('th',text);th.scope='col';headers.append(th)}
 const thead=el('thead');thead.append(headers);table.append(thead);
 const body=el('tbody');
 for(const row of bank.rows){
  const tr=el('tr'),form=el('th');form.scope='row';const spelling=el('span',row.surface,'pi');spelling.lang='pi';form.append(spelling,el('br'),link(sourceLabel(row.ref),'https://suttacentral.net/'+row.ref.replace(':','/pli/ms#')));
  const meaning=el('td'),lemma=el('span',row.lemma,'pi');lemma.lang='pi';meaning.append(lemma,el('p',row.meaning));if(row.grammar)meaning.append(el('small',row.grammar));
  const controls=el('td');
  function practiceItem(item,label){
   controls.append(button(label+' · '+statusLabel(item),()=>onPractice([item],item),'ps-wordbank-action'));
   if(isManual?.(item))controls.append(button('Remove self-assessment',()=>onUnmark?.(item),'ps-wordbank-action'));
  }
  if(row.word)practiceItem(row.word,'Word');if(row.exact)practiceItem(row.exact,'Write form');
  if(!row.word&&!row.exact)controls.append(el('small','Read only'));
  tr.append(form,meaning,controls);body.append(tr);
 }
 table.append(body);
 const wrap=el('div','','ps-foundation-table-wrap');wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label','Vocabulary in context');wrap.append(table);panel.append(wrap);
 const paradigms=new Map();
 for(const row of bank.rows)if(row.table.length){
  const rank=row.table[0].r;
  if(!paradigms.has(rank))paradigms.set(rank,{table:row.table,lemma:row.word?.kind==='word'?row.word.text:row.lemma,examples:[]});
  paradigms.get(rank).examples.push(row);
 }
 if(paradigms.size){
  panel.append(el('h4','Inflection reference and writing practice'),el('p','Open a headword to see all cells available in the existing EBS inflection dataset. These are dictionary paradigms, not a claim that every listed spelling occurs in the discourses. The highlighted source examples above are attested.'));
  for(const {table:forms,lemma,examples} of paradigms.values()){
   const detail=el('details','','ps-paradigm-detail');
   const exampleIds=new Set(examples.map(x=>x.exact?.id).filter(Boolean));
   const one=el('summary',lemma+' · '+forms.length+' grammatical forms');detail.append(one);
   // Create long tables only when opened; avoid rendering hundreds of
   // unused cells each time the chapter or overview is re-rendered.
   detail.addEventListener('toggle',()=>{
    if(!detail.open||detail.dataset.ready)return;detail.dataset.ready='true';
    const stats=guidedReviewSummary(forms,status,deferred);
    const practise=stats.available.length?stats.available:forms;
    detail.append(el('p',statusText(stats),'ps-lesson-meta'),button('Practise listed forms',()=>onPractice(practise,stats.available.length?undefined:forms[0]),'primary'));
    if(stats.waiting)detail.append(el('p',waitingText,'ps-lesson-meta'));
    const table=el('table','','ps-lesson-comparison ps-wordbank-table'),head=el('thead'),row=el('tr'),body=el('tbody');
    for(const name of ['Grammatical form','Accepted spellings','Write']){const h=el('th',name);h.scope='col';row.append(h)}head.append(row);
    for(const item of forms){
     const tr=el('tr'),h=el('th',grammarLabel(item.tag));h.scope='row';
     const spell=el('td',item.variants.join(' / '),'pi');spell.lang='pi';
     if(exampleIds.has(item.id))h.append(el('p','Used in this chapter','ps-lesson-meta'));
     const c=el('td');c.append(button(statusLabel(item),()=>onPractice([item],item),'ps-wordbank-action'));if(isManual?.(item))c.append(button('Remove self-assessment',()=>onUnmark?.(item),'ps-wordbank-action'));tr.append(h,spell,c);body.append(tr);
    }
    table.append(head,body);const region=el('div','','ps-foundation-table-wrap');region.tabIndex=0;region.setAttribute('role','region');region.setAttribute('aria-label','Available paradigm for '+lemma);region.append(table);detail.append(region);
   });panel.append(detail);
  }
  panel.append(el('small','Paradigms: Digital Pāḷi Dictionary, adapted for EBS. '),link('Dataset and licence','/pali/inflections/DATA-LICENSE.txt'));
 }
 return panel;
}
