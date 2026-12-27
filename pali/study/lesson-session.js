import {normalizeExtended} from './lesson-extended.js?v=course-reviews-3';
import {normalizeLessonReview} from './lesson-mastery.js?v=course-reviews-3';
// A guided lesson is a local session, not evidence of global skill mastery.
const time=(value,fallback=0)=>Number.isFinite(value)&&value>=0?value:fallback;
const later=(session,now)=>Math.max(session.updatedAt,time(now,session.updatedAt));

export function normalizeLessonSession(lesson,raw){
 const steps=lesson?.steps;
 if(!Array.isArray(steps)||!steps.length||lesson.version==null||!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==lesson.version)return null;
 const startedAt=time(raw.startedAt),answers={};let count=0,updatedAt=Math.max(startedAt,time(raw.updatedAt,startedAt));
 // Only a valid consecutive prefix can advance the learner past a question.
 for(const step of steps){
  const entry=raw.answers?.[step.id];
  if(!entry||typeof entry.selected!=='string'||!step.choices.includes(entry.selected))break;
  const at=Math.max(startedAt,time(entry.at,startedAt));
  answers[step.id]={selected:entry.selected,correct:entry.selected===step.answer,assisted:entry.assisted===true,at};
  updatedAt=Math.max(updatedAt,at);count++;
 }
 let phase,step;
 if(count===steps.length){phase=raw.phase==='complete'?'complete':'feedback';step=steps.length-1}
 else if(raw.phase==='feedback'&&count){phase='feedback';step=count-1}
 else{step=count;phase=raw.phase==='question'&&raw.step===step?'question':'teach'}
 const current=steps[step],answer=answers[current.id];
 const selection=phase==='feedback'?answer.selected:phase==='question'&&current.choices.includes(raw.selection)?raw.selection:null;
 const assisted=phase==='feedback'?answer.assisted:phase==='question'&&raw.assisted===true;
 const session={version:lesson.version,phase,step,answers,selection,assisted,startedAt,updatedAt};
 if(phase==='complete'){
  session.completedAt=Math.max(updatedAt,time(raw.completedAt,updatedAt));
  const review=normalizeLessonReview(lesson,answers,raw.review);if(review)session.review=review;
  const extended=normalizeExtended(lesson,raw.extended);if(extended)session.extended=extended;
 }
 return session;
}

export function startLessonSession(lesson,now=Date.now()){
 const at=time(now);
 return {version:lesson.version,phase:'teach',step:0,answers:{},selection:null,assisted:false,startedAt:at,updatedAt:at};
}

export function lessonQuestion(session){
 if(session?.phase!=='teach')return session;
 return {...session,phase:'question',selection:null,assisted:false};
}

export function selectLessonAnswer(lesson,session,choice){
 const current=normalizeLessonSession(lesson,session);
 if(current?.phase!=='question'||!lesson.steps[current.step].choices.includes(choice))return session;
 return {...current,selection:choice};
}

export function revealLessonHelp(session){
 if(session?.phase!=='question'||session.assisted)return session;
 return {...session,assisted:true};
}

export function submitLessonAnswer(lesson,session,choice=session?.selection,now=Date.now()){
 const current=normalizeLessonSession(lesson,session);
 if(current?.phase!=='question')return session;
 const step=lesson.steps[current.step];
 if(!step.choices.includes(choice))return session;
 const at=later(current,now),answer={selected:choice,correct:choice===step.answer,assisted:current.assisted,at};
 return {...current,phase:'feedback',selection:choice,updatedAt:at,answers:{...current.answers,[step.id]:answer}};
}

export function continueLessonSession(lesson,session,now=Date.now()){
 const current=normalizeLessonSession(lesson,session);
 if(current?.phase!=='feedback')return session;
 const updatedAt=later(current,now);
 if(current.step===lesson.steps.length-1)return {...current,phase:'complete',selection:null,assisted:false,updatedAt,completedAt:updatedAt};
 return {...current,phase:'teach',step:current.step+1,selection:null,assisted:false,updatedAt};
}

export function lessonSessionSummary(lesson,session){
 const current=normalizeLessonSession(lesson,session),answers=current?.answers||{};
 const submitted=lesson.steps.filter(step=>answers[step.id]);
 return {completed:submitted.length,total:lesson.steps.length,
  correct:submitted.filter(step=>answers[step.id].correct).length,
  assisted:submitted.filter(step=>answers[step.id].assisted).length,
  needsPractice:submitted.filter(step=>!answers[step.id].correct||answers[step.id].assisted).map(step=>step.id)};
}
