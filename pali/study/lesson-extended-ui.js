import {normalizeExerciseResponse,readyToSubmit,exerciseOrder,normalizeTyped,selfReviewedExercise,slottedExercise} from './lesson-extended.js?v=course-connections-1';
import {exerciseSourceUrl} from './lesson-exercise-bank.js?v=course-connections-1';
import {reviewWaitText} from './review-spacing.js?v=course-activity-1';
import {setTranslationSource} from './lesson-material.js?v=course-connections-1';
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;return n};
const button=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
const sourceLabel=ref=>ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · ');
function answerValue(e,r){
 if(e.kind==='build')return r.join(' ');
 if(e.kind==='cloze')return r.map((v,i)=>(i+1)+'. '+v).join('\n');
 if(e.kind==='order')return r.map(i=>e.parts[i]).join(' ');
 if(e.kind==='match')return r.map((i,j)=>e.pairs[j][0]+' — '+(i===null?'—':e.pairs[i][1])).join('\n');
 return r;
}
function solution(e){
 if(e.kind==='compare'||e.kind==='analysis')return e.model;
 if(e.kind==='compose')return e.quote;
 if(slottedExercise(e))return e.blanks.map((b,i)=>(i+1)+'. '+b.answer+' — '+b.cue).join('\n');
 if(e.kind==='order')return e.parts.join(' ');
 if(e.kind==='match')return e.pairs.map(row=>row.join(' — ')).join('\n');
 return e.answers.join(' / ');
}
function solutionBlock(e){
 const block=el('div','','ps-extended-solution');
 const answer=el('p',solution(e),'ps-extended-answer'+(e.kind==='compose'?' pi':''));if(e.kind==='compose')answer.lang='pi';
 if(e.kind==='compare'&&e.modelCredit==='EBS study translation'){
  answer.lang='en';setTranslationSource(answer,e);
 }
 block.append(el('h3',e.kind==='analysis'?'Study grammatical analysis':e.kind==='compare'?'Study translation':e.kind==='compose'?'An attested Pāli model':e.kind==='build'?'Expected forms for this pattern':'Expected answer'),answer);
 if(selfReviewedExercise(e)){
  block.append(el('p',e.kind==='analysis'?'EBS grammatical analysis · compare your argument and evidence, not just the wording.':e.kind==='compare'?(e.modelCredit||'EBS study rendering')+'; other translations may express the same meaning.':'The cited passage is one model, not the only possible grammatical Pāli expression.','ps-lesson-meta'));
  const list=el('ul');for(const check of e.checks)list.append(el('li',check));block.append(list);
 }else if(e.kind==='type'&&e.language==='en'){
  block.append(el('p','This short-answer exercise checks the listed glosses only; another wording may also be valid.','ps-lesson-meta'));
 }
 block.append(el('p',e.note));
 if(e.kind!=='compose'){const excerpt=el('p',e.quote,'pi ps-chapter-example');excerpt.lang='pi';block.append(excerpt);}
 const citations=el('div','','ps-exercise-sources');
 for(const ref of e.refs||[e.ref]){const a=el('a',sourceLabel(ref));a.href=exerciseSourceUrl(ref);a.target='_blank';a.rel='noopener';citations.append(a)}
 block.append(citations);
 return block;
}
export function createExtendedExercise({exercise:e,active,record,progress,seed=0,onChange,onAssist,onSubmit,onContinue,onRevise,now=()=>Date.now()}){
 const section=el('section','','ps-course-task ps-extended-task');
 section.setAttribute('data-no-pali-lookup','');
 const title=el('h2',active.phase==='feedback'?'Review your answer':e.prompt,'ps-course-question');title.id='course-question';title.tabIndex=-1;
 section.append(el('p',e.label,'ps-course-label'),title);
 if(e.stimulus){const lang=e.stimulusLanguage||'pi',stimulus=el('p',e.stimulus,(lang==='pi'?'pi ':'')+'ps-course-stimulus');stimulus.lang=lang;if(e.refs?.length>1)stimulus.classList.add('ps-passage-practice');section.append(stimulus);}
 if(active.phase==='question'&&e.support?.length){
  const optional=e.stage==='full-reading',aids=el(optional?'details':'div','','ps-production-aids');aids.append(el(optional?'summary':'p',optional?'Optional reading cues':'Headword cues','ps-lesson-meta'));const list=el('ul');for(const cue of e.support)list.append(el('li',cue));aids.append(list);if(optional)aids.addEventListener('toggle',()=>{if(aids.open)onAssist()});section.append(aids);
 }
 if(active.phase==='feedback'){
  const feedback=el('div','','ps-extended-feedback');feedback.setAttribute('role','status');
  const self=selfReviewedExercise(e),pass=record.correct===true&&!record.assisted;
  feedback.append(el('h3',self?'Self-review':pass?'Correct — without help':record.assisted?'Studied with help':'Not quite yet',pass?'ps-extended-pass':'ps-extended-review'));
  const actions=el('div','','ps-lesson-actions');
  if(self&&onRevise)actions.append(button('Revise my answer',onRevise));
  const ready=progress.available?.length??progress.remaining.length;
  actions.append(button(self?'Reviewed — continue':ready||active.spaced&&progress.dueReview?.length?'Continue practice':'See practice results',onContinue,'primary'));
  if(self)feedback.append(el('p','Read the comparison below, then choose “Reviewed — continue” when you are ready.','ps-lesson-meta'));
  feedback.append(actions);
  if(!self&&record.spacing)feedback.append(el('p','Next review '+reviewWaitText(record.spacing,now())+'. You can work on other exercises in the meantime.','ps-lesson-meta'));
  const yours=el('p',answerValue(e,record.response),'ps-extended-answer');if(e.language==='pi')yours.lang='pi';feedback.append(el('h4','Your answer'),yours);
  if(slottedExercise(e)){
   const list=el('ul','','ps-cloze-feedback');for(const [i,b] of e.blanks.entries()){
    const correct=normalizeTyped(record.response[i])===normalizeTyped(b.answer);
    list.append(el('li',(i+1)+'. '+(correct?'Correct':'Review')+' — '+b.cue,correct?'ps-extended-pass':'ps-extended-review'));
   }feedback.append(list);
  }
  feedback.append(solutionBlock(e),el('p',self?'Compare your response with the points above. It is recorded as reviewed, not marked right or wrong.':pass?'This exercise is now passed.':e.kind==='build'?'Review the expected forms for this specific pattern. This bounded exercise will return until all slots are correct without help.':'This exercise will return in a later round until you answer correctly without help.','ps-lesson-meta'));
  section.append(feedback);
  return section;
 }
 let response=normalizeExerciseResponse(e,active.response);
 const form=el('form','','ps-extended-form'),controls=el('div','','ps-extended-controls');
 const check=button(e.kind==='analysis'?'Compare my analysis':e.kind==='compare'?'Compare my translation':e.kind==='compose'?'Compare with source':'Check answer',()=>{},'primary');check.type='submit';check.disabled=!readyToSubmit(e,response);check.onclick=null;
 function change(value){response=normalizeExerciseResponse(e,value);onChange(response);check.disabled=!readyToSubmit(e,response)}
 function diacriticKeyboard(getInput){
  const keyboard=el('div','','ps-diacritic-keyboard');keyboard.setAttribute('aria-label','Pāli characters');
  for(const c of ['ā','ī','ū','ṅ','ñ','ṭ','ḍ','ṇ','ḷ','ṁ']){
   const b=button(c,()=>{const input=getInput();if(!input)return;const a=input.selectionStart??input.value.length,z=input.selectionEnd??a;const value=input.value.slice(0,a)+c+input.value.slice(z);if(value.length>input.maxLength)return;input.value=value;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();input.setSelectionRange(a+c.length,a+c.length)});
   b.setAttribute('aria-label','Insert '+c);keyboard.append(b);
  }return keyboard;
 }
 if(slottedExercise(e)){
  const production=e.kind==='build';
  const group=el('fieldset','','ps-cloze-fields');group.append(el('legend',production?'Write each part of the sentence.':'Complete every numbered blank.'));
  let target=null;
  const preview=el('p','','pi ps-production-preview');preview.lang='pi';
  const paintPreview=()=>{preview.textContent=response.map(v=>v.trim()||'…').join(' ')};
  if(production)paintPreview();
  for(const [i,blank] of e.blanks.entries()){
   const row=el('div','','ps-cloze-row'),id='extended-blank-'+i,label=el('label',(i+1)+'. '+blank.cue);label.htmlFor=id;
   const input=el('input');input.id=id;input.name=id;input.type='text';input.value=response[i];input.maxLength=2000;input.autocomplete='off';input.spellcheck=false;input.lang='pi';
   if(target===null)target=input;
   input.addEventListener('focus',()=>{target=input});
   input.addEventListener('input',()=>{const next=[...response];next[i]=input.value;change(next);if(production)paintPreview()});
   row.append(label,input);group.append(row);
  }
  controls.append(group);
  if(production)controls.append(el('p','Your assembled sentence','ps-lesson-meta'),preview,el('p','Use the grammatical pattern shown for this exercise. Other Pāli word orders may be valid.','ps-lesson-meta'));
  controls.append(el('p','Select a field before using the Pāli keyboard. Every form must be correct in the same attempt.','ps-lesson-meta'),diacriticKeyboard(()=>target));
 }else if(e.kind==='type'||selfReviewedExercise(e)){
  const id='extended-answer',label=el('label',e.kind==='analysis'?'Your grammatical analysis':e.kind==='compare'?'Your English translation':e.kind==='compose'?'Your Pāli sentence':e.language==='pi'?'Your Pāli answer':'Your English gloss');label.htmlFor=id;
  const input=el(selfReviewedExercise(e)?'textarea':'input');input.id=id;input.name='extended-answer';input.value=response;input.maxLength=2000;input.autocomplete='off';input.spellcheck=e.language!=='pi';if(selfReviewedExercise(e))input.rows=e.kind==='compose'?5:e.refs?.length>1?9:4;
  if(e.kind==='type')input.type='text';
  input.addEventListener('input',()=>change(input.value));
  controls.append(label,input);
  if(e.language==='pi'){
   controls.append(diacriticKeyboard(()=>input),el('p','Long vowels and other diacritics matter. Both ṁ and ṃ are accepted.','ps-lesson-meta'));
  }
  if(selfReviewedExercise(e))controls.append(el('p',e.kind==='compose'?'Write your own Pāli first. Compare with the source model, then revise if you want to. No automatic correctness score is assigned.':'No exact wording is required. Compare your reading with the model rather than guessing a single answer.','ps-lesson-meta'));
 }else if(e.kind==='order'){
  const available=el('div','','ps-token-row'),chosen=el('div','','ps-token-row ps-token-selected');
  const pool=exerciseOrder(e.parts.length,seed);
  function paint(){
   available.replaceChildren();chosen.replaceChildren();
   for(const i of pool)if(!response.includes(i)){const b=button(e.parts[i],()=>{change([...response,i]);paint()},'ps-token');b.lang='pi';b.setAttribute('aria-label','Add '+e.parts[i]);available.append(b);}
   if(!response.length)chosen.append(el('span','Choose pieces from below.','ps-lesson-meta'));
   for(const [j,i] of response.entries()){const b=button(e.parts[i],()=>{change(response.filter((_,k)=>k!==j));paint()},'ps-token');b.lang='pi';b.setAttribute('aria-label','Remove '+e.parts[i]+' at position '+(j+1));chosen.append(b);}
  }
  paint();controls.append(el('p','Your sentence (tap a piece to remove it)'),chosen,el('p','Available pieces'),available,button('Clear sentence',()=>{change([]);paint()}));
 }else if(e.kind==='match'){
  const pool=exerciseOrder(e.pairs.length,seed);
  for(const [index,row] of e.pairs.entries()){
   const line=el('div','','ps-match-row'),label=el('label',row[0],'pi');label.lang='pi';label.htmlFor='extended-match-'+index;
   const select=el('select');select.id=label.htmlFor;const first=el('option','Choose a role…');first.value='';select.append(first);
   for(const i of pool){const opt=el('option',e.pairs[i][1]);opt.value=String(i);select.append(opt);}
   select.value=response[index]===null?'':String(response[index]);
   select.onchange=()=>{const next=[...response];next[index]=select.value===''?null:Number(select.value);change(next)};
   line.append(label,select);controls.append(line);
  }
  controls.append(el('p','Use each role once.','ps-lesson-meta'));
 }
 form.append(controls,check);
 form.onsubmit=event=>{event.preventDefault();if(readyToSubmit(e,response))onSubmit()};
 section.append(form);
 const help=el('details','','ps-extended-help');help.append(el('summary',e.kind==='analysis'?'Show study analysis':e.kind==='compare'?'Show study rendering':e.kind==='compose'?'Show source model':'Show answer and explanation'),el('p','Opening this counts as using help for this attempt.','ps-lesson-meta'),solutionBlock(e));
 const assist=()=>{if(help.open)onAssist()};
 help.querySelector('summary').addEventListener('click',()=>{if(!help.open)onAssist()});help.addEventListener('toggle',assist);
 section.append(help);return section;
}
