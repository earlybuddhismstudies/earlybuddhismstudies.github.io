import {normalizeExtended} from './lesson-extended.js?v=course-connections-1';
import {normalizeLessonReview} from './lesson-mastery.js?v=course-activity-1';
import {reviewClock,normalizeReviewSpacing,migrateReviewSpacing,nextReviewSpacing} from './review-spacing.js?v=course-activity-1';
// A guided lesson is a local session, not evidence of global skill mastery.
const time=(value,fallback=0)=>Number.isFinite(value)&&value>=0?value:fallback;
const instant=value=>value&&typeof value==='object'?value.now:value;
const later=(session,now)=>Math.max(session.updatedAt,time(instant(now),session.updatedAt));

export function normalizeLessonSession(lesson,raw){
 const steps=lesson?.steps;
 if(!Array.isArray(steps)||!steps.length||lesson.version==null||!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==lesson.version)return null;
 const startedAt=time(raw.startedAt),answers={};let count=0,updatedAt=Math.max(startedAt,time(raw.updatedAt,startedAt));
 // Only a valid consecutive prefix can advance the learner past a question.
 for(const step of steps){
  const entry=raw.answers?.[step.id];
  if(!entry||typeof entry.selected!=='string'||!step.choices.includes(entry.selected))break;
  const at=Math.max(startedAt,time(entry.at,startedAt));
  const correct=entry.selected===step.answer,assisted=entry.assisted===true,candidate=normalizeReviewSpacing(entry.spacing);
  const spacing=candidate&&candidate.at===at&&candidate.streak===(correct&&!assisted?1:0)?candidate:null;
  answers[step.id]={selected:entry.selected,correct,assisted,at,...(spacing?{spacing}:{})};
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
 const at=time(instant(now));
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
 // Numeric legacy callers keep their historical first-pass shape. The course
 // passes a shared completion snapshot and anchors its new answer explicitly.
 if(now&&typeof now==='object')answer.spacing=nextReviewSpacing(null,{correct:answer.correct,assisted:answer.assisted,now:{...reviewClock(now),now:at}});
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

// Persist this once when a current profile is loaded. Archived sessions are not
// changed. Unknown legacy review dates remain unscheduled rather than guessed.
export function migrateLessonSessionSpacing(lesson,raw,context=Date.now()){
 const session=normalizeLessonSession(lesson,raw);if(!session)return raw;
 const clock=reviewClock(context);let next=raw;
 for(const [id,answer] of Object.entries(session.answers)){
  const spacing=answer.spacing?migrateReviewSpacing(answer.spacing,clock):nextReviewSpacing(null,{correct:answer.correct,assisted:answer.assisted,now:{now:answer.at,completed:clock.completed}});
  if(answer.spacing?.version===2)continue;
  if(next===raw)next={...raw};
  next.answers={...next.answers,[id]:{...next.answers[id],spacing}};
 }
 for(const key of ['review','extended'])for(const [id,result] of Object.entries(session[key]?.results||{})){
  if(result.spacing?.version!==1)continue;
  if(next===raw)next={...raw};
  next[key]={...next[key],results:{...next[key].results,[id]:{...next[key].results[id],spacing:migrateReviewSpacing(result.spacing,clock)}}};
 }
 return next;
}
