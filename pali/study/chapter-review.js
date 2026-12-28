// A view over existing chapter records, not another progress ledger. New,
// untouched extra exercises stay in the unit; Review shows attempted work.
import {normalizeLessonSession} from './lesson-session.js?v=course-connections-1';
import {chapterPracticeProgress,nextChapterReview} from './lesson-mastery.js?v=course-activity-1';
import {extendedProgress,chooseExtendedExercise,selfReviewedExercise} from './lesson-extended.js?v=course-connections-1';
import {exercisesFor} from './lesson-exercise-bank.js?v=course-connections-1';
import {reviewClock,reviewWaitText} from './review-spacing.js?v=course-activity-1';

const unique=items=>[...new Set(items)];
const active=session=>!!(session?.review?.active||session?.extended?.active);
function reviewRow(row,now){
 if(!row?.lesson||row.skipped)return null;
 const session=normalizeLessonSession(row.lesson,row.session);
 if(session?.phase!=='complete')return null;
 const core=chapterPracticeProgress(row.lesson,session,now),varied=extendedProgress(row.lesson,session,now);
 const coreIds=unique([...(core.available||[]),...(core.dueReview||[])]);
 const assessed=new Set(exercisesFor(row.lesson).filter(exercise=>!selfReviewedExercise(exercise)).map(exercise=>exercise.id));
 const attempted=(varied.available||[]).filter(id=>assessed.has(id)&&Object.hasOwn(session.extended?.results||{},id));
 const extendedIds=unique([...attempted,...(varied.dueReview||[])]);
 const dates=[core.nextDue,varied.nextDue].filter(due=>Number.isFinite(due)&&due>reviewClock(now).now);
 const gaps=[core.nextExercises,varied.nextExercises].filter(Number.isFinite);
 return {lesson:row.lesson,session,coreIds,extendedIds,count:coreIds.length+extendedIds.length,
  waiting:(core.waiting?.length||0)+(varied.waiting?.length||0),nextDue:dates.length?Math.min(...dates):null,nextExercises:gaps.length?Math.min(...gaps):null,
  needsWork:!!(core.available?.length||attempted.length),resume:active(session)};
}
export function chapterReviewSummary(progress,now=Date.now()){
 const rows=progress.map(row=>reviewRow(row,now)).filter(Boolean);
 const ready=rows.filter(row=>row.count).sort((a,b)=>Number(b.needsWork)-Number(a.needsWork));
 const dates=rows.map(row=>row.nextDue).filter(Number.isFinite);
 const gaps=rows.map(row=>row.nextExercises).filter(Number.isFinite);
 return {rows,ready,count:ready.reduce((n,row)=>n+row.count,0),waiting:rows.reduce((n,row)=>n+row.waiting,0),nextDue:dates.length?Math.min(...dates):null,nextExercises:gaps.length?Math.min(...gaps):null};
}
export function openChapterReview(lesson,session,now=Date.now()){
 // A chosen answer or its feedback is never replaced by a scheduled task.
 if(active(session))return session;
 const row=reviewRow({lesson,session},now);
 if(!row)return session;
 if(row.coreIds.length)return nextChapterReview(lesson,row.session,now,{includePassed:true});
 if(row.extendedIds.length)return chooseExtendedExercise(lesson,row.session,row.extendedIds[0],now,{includePassed:true});
 return session;
}

const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,action,primary=false)=>{const b=el('button',text,primary?'primary':'');b.type='button';b.onclick=action;return b};
export function createChapterReviewPanel({progress,onReview,now=()=>Date.now()}){
 const panel=el('section','','ps-course-reviews ps-chapter-review');
 function paint(){
  const at=now(),summary=chapterReviewSummary(progress,at);
  panel.replaceChildren(el('h3','Chapter review'));
  if(!summary.rows.length){panel.append(el('p','Complete a chapter’s first practice round to add its questions to review.','ps-lesson-meta'));return;}
  if(summary.count){
   const next=summary.ready[0];
   panel.append(el('p',summary.count+' question'+(summary.count===1?' is':'s are')+' ready from this course level.'));
   panel.append(el('p',next.lesson.shortTitle||next.lesson.title,'ps-lesson-meta'));
   const actions=el('div','','ps-lesson-actions');
   actions.append(button(next.resume?'Continue saved chapter practice':'Review a ready question',()=>onReview(next.lesson.id),true));panel.append(actions);
  }else panel.append(el('p',Number.isFinite(summary.nextDue)||Number.isFinite(summary.nextExercises)?'No chapter reviews are ready yet. Continue another exercise or unit while these answers rest.':'Your chapter review queue is up to date.','ps-lesson-meta'));
  if(Number.isFinite(summary.nextExercises))panel.append(el('p','Next chapter review after '+summary.nextExercises+' other completed exercise'+(summary.nextExercises===1?'':'s')+'.','ps-lesson-meta'));
  if(Number.isFinite(summary.nextDue)){
   panel.append(el('p','Next chapter review '+reviewWaitText(summary.nextDue,at)+'.','ps-lesson-meta'));
  }
  if(Number.isFinite(summary.nextDue)||Number.isFinite(summary.nextExercises)){
   const actions=el('div','','ps-lesson-actions');actions.append(button('Check for ready chapter reviews',paint));panel.append(actions);
  }
  panel.append(el('p','Completed first rounds stay completed. Early reviews wait for other completed exercises; later reviews return after days. Free translations, analyses and compositions stay self-reviewed.','ps-lesson-meta'));
 }
 paint();return panel;
}
