import {grammarProgress,recommendGrammar,normalizeAdaptive,startAdaptive,selectAdaptive,assistAdaptive,submitAdaptive,nextAdaptive,adaptiveTask,adaptiveChoiceOrder} from './adaptive-grammar.js?v=course-foundations-2';
import {exerciseSourceUrl} from './lesson-exercise-bank.js?v=course-foundations-2';
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
const label=ref=>ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · ');
function answerBlock(task){
 const box=el('div','','ps-extended-solution');
 box.append(el('p',task.answer,'ps-extended-answer'),el('p',task.note));
 const quote=el('p',task.quote,'pi ps-chapter-example');quote.lang='pi';
 const source=el('a',label(task.ref));source.href=exerciseSourceUrl(task.ref);
 box.append(quote,source);return box;
}
export function createAdaptiveGrammarPanel({evidence,raw,onChange,now=()=>Date.now()}){
 let state=normalizeAdaptive(raw);
 const panel=el('details','','ps-adaptive-grammar ps-course-stage');
 const summary=el('summary','Grammar review · adaptive practice');
 const content=el('section','','ps-adaptive-content');
 panel.append(summary,content);
 const update=next=>{state=next;onChange(state)};
 const refresh=(focus=false)=>{
  const progress=grammarProgress(evidence,state,now()),recommended=recommendGrammar(evidence,state,now()),a=state.active;
  summary.textContent='Adaptive grammar practice'+(a?' · In progress':recommended?' · '+progress.filter(t=>t.need||t.due).length+' areas to review':'');
  content.replaceChildren();
  if(!a){
   const headline=el('h3',recommended?'Your next grammar practice':'Practise a grammar topic');content.append(headline);
   if(recommended){
    const reason=recommended.weak.length?recommended.weak.length+' targeted course answers indicated difficulty.':recommended.due?'Your successful examples are due for a spaced review.':'Your earlier transfer practice needs another unaided example.';
    content.append(el('p',recommended.title+' · '+reason),button('Start recommended practice',()=>{update(startAdaptive(evidence,state,recommended.id,now()));refresh(true)},'primary'));
   }else content.append(el('p','There is no targeted review due. Choose any grammar topic below to practise with authentic early-discourse examples.'));
   const related=progress.filter(t=>t.need||t.due).sort((a,b)=>b.priority-a.priority).slice(0,4);
   if(related.length>1){
    const list=el('ul','','ps-adaptive-topics');for(const t of related)list.append(el('li',t.title+' — '+(t.need?'needs more examples':'review due')));content.append(list);
   }
   const form=el('form','','ps-adaptive-picker'),select=el('select');select.id='adaptive-topic-choice';
   const field=el('label','Choose another topic');field.htmlFor=select.id;
   for(const t of progress){
    const status=t.need?' — needs practice':t.due?' — review due':t.demonstrated?' — transfer check passed':'';
    const option=el('option',t.title+status);option.value=t.id;select.append(option);
   }
   if(recommended)select.value=recommended.id;
   const start=button('Practise this topic',()=>{},'');start.type='submit';start.onclick=null;
   form.onsubmit=e=>{e.preventDefault();update(startAdaptive(evidence,state,select.value,now()));refresh(true)};
   form.append(field,select,start);content.append(form);
   content.append(el('p','Your chapter and vocabulary records stay unchanged. Two unaided answers from different discourses, including written Pāli, with no unresolved mistakes, pass a transfer check. Passed areas return for review after three days. This is not a certificate of general mastery.','ps-lesson-meta'));
   if(focus){headline.tabIndex=-1;headline.focus({preventScroll:true})}return;
  }
  const task=adaptiveTask(a.id),topic=progress.find(t=>t.id===task.topic),record=state.results[task.id];
  content.append(el('p',topic.title+' · '+topic.sources.length+' distinct discourses passed in this check','ps-course-label'));
  const question=el('h3',a.phase==='feedback'?'Review your answer':task.prompt);
  question.tabIndex=-1;content.append(question);
  if(a.phase==='feedback'){
   const status=record.assisted?'Study round — try again without help':record.correct?'Correct — without help':'Not quite yet';
   const feedback=el('div','','ps-extended-feedback');feedback.setAttribute('role','status');
   feedback.append(el('h4',status,record.correct&&!record.assisted?'ps-extended-pass':'ps-extended-review'),el('p','Your answer: '+record.response),answerBlock(task));
   if(topic.demonstrated)feedback.append(el('p','Transfer check passed for this topic. The next spaced review is due '+new Date(topic.nextDue).toLocaleDateString(undefined,{month:'short',day:'numeric'})+'.','ps-lesson-result'));
   else feedback.append(el('p','Keep practising with another example; assisted or incorrect answers must be resolved.','ps-lesson-meta'));
   content.append(feedback);
   const actions=el('div','','ps-lesson-actions');
   actions.append(button(topic.demonstrated?'Back to topics':'Another example',()=>{update(nextAdaptive(state));if(!topic.demonstrated)update(startAdaptive(evidence,state,topic.id,now()));refresh(true)},'primary'));
   if(!topic.demonstrated)actions.append(button('Back to topics',()=>{update(nextAdaptive(state));refresh(true)}));content.append(actions);
  }else{
   const quote=el('p',task.stimulus,'pi ps-chapter-example');quote.lang='pi';content.append(quote);
   const form=el('form','','ps-extended-form'),controls=el('div','','ps-extended-controls');
   const submit=button('Check answer',()=>{},'primary');submit.type='submit';submit.onclick=null;submit.disabled=!a.response.trim();
   const change=value=>{update(selectAdaptive(state,value));submit.disabled=!state.active.response.trim()};
   if(task.kind==='choice'){
    const choices=el('fieldset','','ps-adaptive-choices'),legend=el('legend','Select one answer');choices.append(legend);
    for(const [index,value] of adaptiveChoiceOrder(task,record?.attempts||0).entries()){
     const item=el('label','','ps-adaptive-choice'),input=el('input');input.type='radio';input.name='adaptive-answer';input.id='adaptive-answer-'+index;input.value=value;input.checked=a.response===value;input.onchange=()=>change(value);
     item.append(input,el('span',value));choices.append(item);
    }
    controls.append(choices);
   }else{
    const field=el('label','Write the attested Pāli form');field.htmlFor='adaptive-answer';
    const input=el('input');input.id=field.htmlFor;input.type='text';input.lang='pi';input.autocomplete='off';input.spellcheck=false;input.maxLength=200;input.value=a.response;input.oninput=()=>change(input.value);
    const keyboard=el('div','','ps-diacritic-keyboard');keyboard.setAttribute('aria-label','Pāli characters');
    for(const c of ['ā','ī','ū','ṅ','ñ','ṭ','ḍ','ṇ','ḷ','ṁ']){
     const key=button(c,()=>{const from=input.selectionStart??input.value.length,to=input.selectionEnd??from;if(input.value.length-(to-from)>=input.maxLength)return;input.setRangeText(c,from,to,'end');change(input.value);input.focus()});key.setAttribute('aria-label','Insert '+c);keyboard.append(key);
    }
    controls.append(field,input,keyboard,el('p','Preserve long vowels and consonant diacritics. ṁ and ṃ are accepted.','ps-lesson-meta'));
   }
   form.onsubmit=e=>{e.preventDefault();update(submitAdaptive(state,now()));refresh(true)};
   form.append(controls,submit);content.append(form);
   if(a.assisted)content.append(el('p','Answer revealed. This round is recorded as practice with help.','ps-lesson-meta'),answerBlock(task));
   else content.append(button('Show answer and explanation',()=>{update(assistAdaptive(state));refresh(true)}));
   const actions=el('div','','ps-lesson-actions');actions.append(button('Save and return later',()=>{panel.open=false;summary.focus()}),button('Choose another topic',()=>{update({...normalizeAdaptive(state),active:null});refresh(true)}));content.append(actions);
  }
  if(focus)question.focus({preventScroll:true});
 };
 refresh();panel.open=!!state.active||!!recommendGrammar(evidence,state,now());return panel;
}
