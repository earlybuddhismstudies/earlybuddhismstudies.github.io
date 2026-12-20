// Choice interaction only. Skill IDs, scheduling and storage stay in study.js.
const el=(tag,text='',className='')=>{
 const node=document.createElement(tag);node.textContent=text;node.className=className;return node;
};

export function createAnswerExercise({choices,answer,explanation,onStudy,onSubmit,onContinue,answerLanguage,initialChoice,initialAssisted=false,initialAttempt,initialFeedback,onSelect}){
 const fragment=document.createDocumentFragment();
 const form=el('form','','ps-course-form'),answers=el('fieldset','','ps-course-answers');
 const studyOnly=choices.length===1;
 const legend=el('legend',studyOnly?'Study the answer':'Choose one answer');
 const instruction=el('p',studyOnly?'Review this answer to continue.':'Select an option, then check your answer.','ps-course-choice-help');
 instruction.id='course-choice-help';answers.setAttribute('aria-describedby',instruction.id);
 answers.append(legend,instruction);
 const actions=el('div','','ps-course-actions');
 const check=el('button',studyOnly?'Review answer':'Check answer','primary');check.type='submit';check.disabled=!studyOnly;
 actions.append(check);form.append(answers,actions);
 const feedback=el('section','','ps-course-feedback');feedback.hidden=true;
 const heading=el('h3','','ps-course-feedback-title');heading.tabIndex=-1;
 const message=el('p');message.setAttribute('role','status');message.setAttribute('aria-live','polite');
 feedback.append(heading,message);
 const help=el('details','','ps-course-help');
 const summary=el('summary','Need help? Show answer and explanation');
 const helpNote=el('p','Opening this reveals the answer and makes this a study round.','ps-course-choice-help');
 help.append(summary,helpNote,explanation);
 const navigation=el('div','','ps-course-next');navigation.hidden=true;
 const next=el('button','Next exercise','primary');next.type='button';next.onclick=()=>onContinue();
 navigation.append(next);
 const validChoice=value=>typeof value==='string'&&choices.includes(value);
 const restoredAttempt=validChoice(initialAttempt?.selected)?initialAttempt:null;
 let selected=restoredAttempt?restoredAttempt.selected:validChoice(initialChoice)?initialChoice:studyOnly?answer:null;
 let submitted=!!restoredAttempt,assisted=initialAssisted===true||restoredAttempt?.assisted===true;
 check.disabled=selected===null;
 const options=[];
 for(const [index,value] of choices.entries()){
  const option=el('label','','ps-course-option');
  const input=el('input');input.type='radio';input.name='course-answer';input.value=value;input.id='course-answer-'+index;
  const text=el('span',value,'ps-course-option-text');if(answerLanguage)text.lang=answerLanguage;
  const state=el('small','','ps-course-option-state');state.hidden=true;
  option.append(input,text,state);answers.append(option);options.push({option,input,state,value});
  input.checked=value===selected;option.classList.toggle('is-selected',input.checked);
  input.onchange=()=>{
   if(submitted||!input.checked)return;
   selected=value;check.disabled=false;
   for(const item of options)item.option.classList.toggle('is-selected',item.input.checked);
   onSelect?.(value);
  };
 }
 function revealHelp(){
  if(submitted||assisted)return;
  assisted=true;onStudy?.();
 }
 // Capture the user's opening action before a later close can coalesce toggle events.
 summary.addEventListener('click',()=>{if(!help.open)revealHelp()});
 help.addEventListener('toggle',()=>{if(help.open)revealHelp()});
 function renderResult(correct,withHelp,result={},moveFocus=false){
  for(const item of options){
   const chosen=item.value===selected,right=item.value===answer;
   item.input.checked=chosen;
   item.input.disabled=true;
   item.option.classList.toggle('is-selected',chosen);
   item.option.classList.toggle('is-correct',right);
   item.option.classList.toggle('is-incorrect',chosen&&!right);
   item.state.textContent=chosen&&right?'Your answer · Correct':right?'Correct answer':chosen?'Your answer':'';
   item.state.hidden=!chosen&&!right;
  }
  actions.hidden=true;
  feedback.dataset.tone=withHelp?'study':correct?'success':'review';
  heading.textContent=withHelp?'Study round complete':correct?'Correct':'Not quite';
  message.textContent=result.message||(withHelp?'Recorded as study. Practise again without help to build mastery.':correct?'Your unaided answer has been recorded.':'The correct answer is marked above. Review the explanation below.');
  feedback.hidden=false;
  helpNote.hidden=true;summary.textContent='Answer and explanation';help.open=true;
  next.textContent=result.nextLabel||'Next exercise';navigation.hidden=false;
  if(moveFocus){heading.focus({preventScroll:true});feedback.scrollIntoView?.({block:'nearest'})}
 }
 form.onsubmit=event=>{
  event.preventDefault();
  if(submitted||selected===null)return;
  submitted=true;
  const correct=selected===answer,withHelp=assisted||help.open||studyOnly;
  const result=onSubmit({correct,assisted:withHelp})||{};
  renderResult(correct,withHelp,result,true);
 };
 fragment.append(form,feedback,help,navigation);
 // Reconstruct saved feedback without replaying assessment, help or focus effects.
 if(restoredAttempt)renderResult(selected===answer,assisted||studyOnly,initialFeedback||{});
 return fragment;
}
