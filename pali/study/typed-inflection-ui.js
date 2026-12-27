// Written production uses the existing typed inflection skill ID. Rendering
// does not update the learning record; only the checked attempt does.
import {acceptsInflection} from './lesson-skill-map.js?v=course-foundations-2';
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
export function createTypedInflectionExercise({item,explanation,onStudy,onSubmit,onContinue}){
 const section=el('section','','ps-course-task ps-typed-inflection'),form=el('form','','ps-extended-form'),controls=el('div','','ps-extended-controls');
 const input=el('input');input.type='text';input.id='typed-inflection';input.lang='pi';input.spellcheck=false;input.autocomplete='off';input.maxLength=200;
 const label=el('label','Write an accepted Pāli form');label.htmlFor=input.id;
 const keyboard=el('div','','ps-diacritic-keyboard');keyboard.setAttribute('aria-label','Pāli characters');
 let assisted=false,submitted=false;
 for(const c of ['ā','ī','ū','ṅ','ñ','ṭ','ḍ','ṇ','ḷ','ṁ']){
  const b=button(c,()=>{if(submitted)return;const a=input.selectionStart??input.value.length,z=input.selectionEnd??a;if(input.value.length-(z-a)>=input.maxLength)return;input.setRangeText(c,a,z,'end');input.focus();check.disabled=!input.value.trim()});b.setAttribute('aria-label','Insert '+c);keyboard.append(b);
 }
 controls.append(label,input,keyboard,el('p','Keep the diacritics. Both ṁ and ṃ are accepted.','ps-lesson-meta'));
 const check=button('Check answer',()=>{},'primary');check.type='submit';check.onclick=null;check.disabled=true;input.addEventListener('input',()=>{check.disabled=submitted||!input.value.trim()});
 form.append(controls,check);
 const feedback=el('div','','ps-course-feedback');feedback.hidden=true;
 const heading=el('h3','','ps-course-feedback-title');heading.tabIndex=-1;
 const message=el('p');message.setAttribute('role','status');feedback.append(heading,message);
 const help=el('details','','ps-course-help'),summary=el('summary','Need help? Show answer and explanation'),note=el('p','Showing the answer makes this a study round.','ps-lesson-meta');
 help.append(summary,note,explanation);
 function assist(){if(!submitted&&!assisted){assisted=true;onStudy?.()}}
 summary.addEventListener('click',()=>{if(!help.open)assist()});help.addEventListener('toggle',()=>{if(help.open)assist()});
 const next=button('Next exercise',()=>onContinue(),'primary');next.hidden=true;
 form.onsubmit=event=>{
  event.preventDefault();if(submitted||!input.value.trim())return;
  submitted=true;input.disabled=true;for(const b of keyboard.querySelectorAll('button'))b.disabled=true;check.hidden=true;
  const correct=acceptsInflection(item,input.value),withHelp=assisted||help.open,result=onSubmit({correct,assisted:withHelp})||{};
  feedback.dataset.tone=withHelp?'study':correct?'success':'review';
  heading.textContent=withHelp?'Study round complete':correct?'Correct — without help':'Not quite yet';
  message.textContent=result.message||'';feedback.hidden=false;
  summary.textContent='Answer and explanation';note.hidden=true;help.open=true;
  next.textContent=result.nextLabel||'Next exercise';next.hidden=false;heading.focus({preventScroll:true});
 };
 section.append(form,feedback,next,help);return section;
}
