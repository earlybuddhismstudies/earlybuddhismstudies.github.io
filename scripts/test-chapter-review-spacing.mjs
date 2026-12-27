import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {reviewClock,normalizeReviewSpacing,migrateReviewSpacing,nextReviewSpacing,reviewReady,reviewRemainingExercises,reviewCalendarDue,reviewWaitText} from '../pali/study/review-spacing.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession,revealLessonHelp,migrateLessonSessionSpacing} from '../pali/study/lesson-session.js';
import {normalizeLessonReview,chapterPracticeProgress,nextChapterReview,selectChapterReview,assistChapterReview,submitChapterReview} from '../pali/study/lesson-mastery.js';
import {normalizeExtended,extendedProgress,nextExtended,chooseExtendedExercise,selectExtended,assistExtended,submitExtended,advanceExtended,pauseExtended,selfReviewedExercise,slottedExercise,gradeExercise} from '../pali/study/lesson-extended.js';

const day=86400000,origin=1000000,clock=(completed,now=origin)=>({now,completed});
const sourceLesson=guidedLessons[0],coreLesson=n=>({...sourceLesson,steps:sourceLesson.steps.slice(0,n)});
function firstRound(lesson,miss=new Set(),help=new Set()){
 let session=startLessonSession(lesson,origin);
 for(const [index,step] of lesson.steps.entries()){
  session=lessonQuestion(session);if(help.has(step.id))session=revealLessonHelp(session);
  session=submitLessonAnswer(lesson,session,miss.has(step.id)?step.choices.find(c=>c!==step.answer):step.answer,clock(index+1,origin+10*(index+1)));
  session=continueLessonSession(lesson,session,clock(index+1,origin+10*(index+1)+1));
 }
 return session;
}
const reload=(lesson,session)=>normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));
const response=e=>slottedExercise(e)?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:selfReviewedExercise(e)?'My own explanation':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
const legacyResults=(lesson,except=[])=>Object.fromEntries(exercisesFor(lesson).filter(e=>!except.includes(e.id)).map(e=>[e.id,{response:response(e),correct:selfReviewedExercise(e)?null:true,assisted:false,attempts:1,...(selfReviewedExercise(e)?{reviewed:true}:{})}]));
const legacyComplete=(lesson,except=[])=>({...firstRound(lesson),extended:{version:1,results:legacyResults(lesson,except),active:null}});

test('early review waits for 3, 8 and 20 other completions; a five-minute or overnight pause contributes none',()=>{
 let schedule=null,completed=7;
 for(const gap of [3,8,20]){
  schedule=nextReviewSpacing(schedule,{correct:true,now:clock(completed)});
  assert.equal(schedule.anchor,completed);assert.equal(schedule.after,completed+gap);assert.equal(schedule.due,undefined);
  assert.equal(reviewReady(schedule,clock(completed,origin+5*60000)),false);
  assert.equal(reviewReady(schedule,clock(completed,origin+3*day)),false);
  assert.equal(reviewRemainingExercises(schedule,clock(completed)),gap);
  assert.equal(reviewReady(schedule,clock(completed+gap-1)),false);
  assert.equal(reviewReady(schedule,clock(completed+gap)),true);
  assert.equal(reviewWaitText(schedule,clock(completed)),'after '+gap+' other exercises');
  completed+=gap+1;
 }
});

test('later reviews depend on 1, 3 and 7 days, regardless of the number of further exercises',()=>{
 let schedule={version:2,streak:3,at:0,anchor:0,after:20},at=origin;
 for(const [index,days] of [1,3,7,7].entries()){
  schedule=nextReviewSpacing(schedule,{correct:true,now:clock(100+index,at)});
  assert.equal(schedule.streak,Math.min(index+4,6));assert.equal(schedule.due,at+days*day);assert.equal(schedule.after,undefined);
  assert.equal(reviewCalendarDue(schedule),schedule.due);assert.equal(reviewRemainingExercises(schedule,clock(100000)),null);
  assert.equal(reviewReady(schedule,clock(100000,schedule.due-1)),false);
  assert.equal(reviewReady(schedule,clock(0,schedule.due)),true);
  assert.equal(reviewWaitText(schedule,clock(100,at)),'in about '+days+' day'+(days===1?'':'s'));
  at=schedule.due;
 }
});

test('wrong and helped answers reset even a mature review to two other exercises',()=>{
 const mature={version:2,streak:6,at:origin,due:origin+7*day};
 for(const outcome of [{correct:false},{correct:true,assisted:true}]){
  const reset=nextReviewSpacing(mature,{...outcome,now:clock(42,origin+7*day)});
  assert.deepEqual(reset,{version:2,streak:0,at:origin+7*day,anchor:42,after:44});
  assert.equal(reviewReady(reset,clock(43,origin+20*day)),false);assert.equal(reviewReady(reset,clock(44)),true);
 }
});

test('schedule metadata is validated and legacy minute schedules migrate once without changing day deadlines',()=>{
 assert.deepEqual(reviewClock({now:4,completed:3}),{now:4,completed:3});
 const count=nextReviewSpacing(null,{correct:true,now:clock(4)});
 for(const bad of [{...count,anchor:-1},{...count,after:count.after+1},{...count,streak:1.5},{...count,after:Infinity}])assert.equal(normalizeReviewSpacing(bad),null);
 const old={version:1,streak:4,at:origin,due:origin+120*60000};
 assert.equal(reviewReady(old,clock(1000,origin+20*day)),false,'old minutes cannot stand in for work before migration');
 const migrated=migrateReviewSpacing(old,clock(12));
 assert.deepEqual(migrated,{version:2,streak:3,at:origin,anchor:12,after:32});
 assert.deepEqual(migrateReviewSpacing(migrated,clock(100)),migrated,'reloading cannot keep moving the count target');
 for(const [streak,days] of [[5,1],[6,3],[7,7]]){
  const legacy={version:1,streak,at:origin,due:origin+days*day};
  assert.deepEqual(migrateReviewSpacing(legacy,clock(12)),{...legacy,version:2,streak:streak-1});
 }
 assert.equal(reviewWaitText(origin,clock(0)),'now');assert.equal(reviewWaitText(origin+day-1,clock(0)),'in less than a day');
});

test('first-pass core misses and helped answers wait for other work while historic completion remains intact',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,session=firstRound(lesson,new Set([a.id]),new Set([b.id]));
 const p=chapterPracticeProgress(lesson,session,clock(2,session.completedAt+5*60000));
 assert.deepEqual(p.remaining,[a.id,b.id]);assert.deepEqual(p.available,[]);assert.deepEqual(p.waiting,[a.id,b.id]);
 assert.equal(p.nextRequiredDue,null);assert.equal(p.nextExercises,1);
 assert.equal(nextChapterReview(lesson,session,clock(2)).review.active,null);
 const ready=nextChapterReview(lesson,session,clock(3));assert.equal(ready.review.active.id,a.id);
 assert.equal(ready.phase,'complete');assert.equal(ready.completedAt,session.completedAt);assert.deepEqual(ready.answers,session.answers);
});

test('a two-question core pool waits rather than cycling A, B, A, B',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,base=firstRound(lesson,new Set([a.id,b.id]));
 let session=nextChapterReview(lesson,base,clock(10));
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,a.choices.find(x=>x!==a.answer)),false,clock(11));
 const first=structuredClone(session.review.results[a.id]);
 session=nextChapterReview(lesson,reload(lesson,session),clock(11));assert.equal(session.review.active.id,b.id);
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,b.choices.find(x=>x!==b.answer)),false,clock(12));
 session=nextChapterReview(lesson,reload(lesson,session),clock(12,origin+5*60000));
 assert.equal(session.review.active,null);assert.deepEqual(chapterPracticeProgress(lesson,session,clock(12)).waiting,[a.id,b.id]);
 assert.deepEqual(session.review.results[a.id],first);
 assert.equal(nextChapterReview(lesson,session,clock(13)).review.active.id,a.id,'one further different exercise, after B, completes A’s gap');
 assert.deepEqual(session.answers,base.answers);
});

test('successful core answers gain optional growing reviews and a later error never reopens first-round completion',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0],base=firstRound(lesson);
 assert.deepEqual(chapterPracticeProgress(lesson,base,clock(3,origin+5*60000)).dueReview,[]);
 assert.deepEqual(chapterPracticeProgress(lesson,base,clock(4)).dueReview,[step.id]);
 assert.equal(nextChapterReview(lesson,base,clock(4)).review.active,null);
 let session=nextChapterReview(lesson,base,clock(4),{includePassed:true});
 session=reload(lesson,selectChapterReview(lesson,session,step.answer));assert.equal(session.review.active.spaced,true);
 session=submitChapterReview(lesson,session,false,clock(5));
 assert.equal(session.review.results[step.id].spacing.after,13);assert.equal(session.review.results[step.id].hadDifficulty,undefined);
 const feedback=reload(lesson,session);assert.equal(submitChapterReview(lesson,feedback,false,clock(6)),feedback);
 session=nextChapterReview(lesson,feedback,clock(13));
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,step.choices.find(x=>x!==step.answer)),false,clock(14));
 assert.deepEqual(chapterPracticeProgress(lesson,session,clock(14)).waiting,[step.id]);
 assert.equal(session.review.results[step.id].spacing.after,16);assert.equal(session.review.results[step.id].hadDifficulty,true);
 assert.equal(session.phase,'complete');assert.equal(session.completedAt,base.completedAt);assert.deepEqual(session.answers,base.answers);
});

test('legacy review results with no assessment date stay unchanged and never acquire an invented deadline',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,base=firstRound(lesson,new Set([a.id,b.id]));
 const raw={results:{[a.id]:{selected:a.answer,assisted:false,attempts:3},[b.id]:{selected:b.choices.find(x=>x!==b.answer),assisted:false,attempts:2}},active:null};
 assert.deepEqual(normalizeLessonReview(lesson,base.answers,raw),raw);
 const session=reload(lesson,{...base,review:raw}),p=chapterPracticeProgress(lesson,session,clock(2));
 assert.deepEqual(p.available,[b.id]);assert.deepEqual(p.waiting,[]);assert.deepEqual(p.dueReview,[]);assert.equal(p.nextDue,null);assert.equal(p.nextExercises,null);
 assert.deepEqual(migrateLessonSessionSpacing(lesson,session,clock(50)),session);
});

test('migration anchors legacy first answers and current dated review records once, preserving first answers and drafts',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0];let raw=firstRound(lesson,new Set([step.id]));
 delete raw.answers[step.id].spacing;raw.review={results:{[step.id]:{selected:step.answer,assisted:false,attempts:1,spacing:{version:1,streak:1,at:origin+100,due:origin+120100}}},active:{id:step.id,phase:'feedback',selection:step.answer,assisted:false}};
 const before=structuredClone(raw),migrated=migrateLessonSessionSpacing(lesson,raw,clock(40,origin+day));
 assert.deepEqual(raw,before);assert.equal(migrated.answers[step.id].spacing.after,42);assert.equal(migrated.review.results[step.id].spacing.after,43);
 assert.deepEqual(migrated.review.active,raw.review.active);assert.equal(migrated.completedAt,raw.completedAt);assert.equal(migrated.answers[step.id].at,raw.answers[step.id].at);
 assert.equal(migrateLessonSessionSpacing(lesson,migrated,clock(70)),migrated);
});

test('a saved core draft cannot bypass its count gap and saved feedback is read-only',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0],base=firstRound(lesson,new Set([step.id]));
 let session={...base,review:{results:{},active:{id:step.id,phase:'question',selection:step.answer,assisted:false}}};
 session=reload(lesson,session);assert.equal(submitChapterReview(lesson,session,false,clock(2,origin+5*60000)),session);
 session=assistChapterReview(lesson,session);session=submitChapterReview(lesson,session,false,clock(3));
 assert.equal(session.review.results[step.id].spacing.streak,0);assert.equal(session.review.results[step.id].spacing.after,5);
 const saved=reload(lesson,session);assert.deepEqual(saved.review,session.review);assert.equal(submitChapterReview(lesson,saved,false,clock(10)),saved);
});

test('varied mistakes wait without replacing saved drafts or other completed exercises',()=>{
 const lesson=sourceLesson,[a,b]=exercisesFor(lesson).filter(e=>e.kind==='type');
 let session=legacyComplete(lesson,[a.id,b.id]);const answers=structuredClone(session.answers),old=structuredClone(session.extended.results);
 session=nextExtended(lesson,session,clock(10));assert.equal(session.extended.active.id,a.id);
 session=reload(lesson,selectExtended(lesson,session,'draft'));assert.equal(session.extended.active.response,'draft');assert.equal(nextExtended(lesson,session,clock(10)),session);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),clock(11));
 session=advanceExtended(lesson,reload(lesson,session),clock(11));assert.equal(session.extended.active.id,b.id);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),clock(12));
 session=advanceExtended(lesson,reload(lesson,session),clock(12,origin+5*60000));assert.equal(session.extended.active,null);
 assert.deepEqual(extendedProgress(lesson,session,clock(12)).waiting,[a.id,b.id]);assert.equal(extendedProgress(lesson,session,clock(12)).nextExercises,1);
 for(const [id,result] of Object.entries(old))assert.deepEqual(session.extended.results[id],result);
 assert.deepEqual(session.answers,answers);assert.equal(nextExtended(lesson,session,clock(13)).extended.active.id,a.id);
});

test('new varied work remains available while an assessed answer is waiting for other completions',()=>{
 const lesson=sourceLesson;let session=nextExtended(lesson,firstRound(lesson),clock(10));const first=session.extended.active.id;
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),clock(11));session=advanceExtended(lesson,session,clock(11,origin+5*60000));
 assert.ok(session.extended.active);assert.notEqual(session.extended.active.id,first);
 assert.ok(extendedProgress(lesson,session,clock(11)).waiting.includes(first));
});

test('optional varied reviews grow, respect held drafts and expose errors without altering historical completion',()=>{
 const lesson=sourceLesson,task=exercisesFor(lesson).find(e=>e.kind==='type');let session=legacyComplete(lesson,[task.id]);const base=structuredClone(session);
 session=chooseExtendedExercise(lesson,session,task.id,clock(10));session=submitExtended(lesson,selectExtended(lesson,session,response(task)),clock(11));session=pauseExtended(session);
 assert.deepEqual(extendedProgress(lesson,session,clock(13,origin+5*60000)).dueReview,[]);
 session=chooseExtendedExercise(lesson,session,task.id,clock(14),{includePassed:true});session=reload(lesson,selectExtended(lesson,session,response(task)));
 const held={...session,extended:{...session.extended,results:{...session.extended.results,[task.id]:{...session.extended.results[task.id],spacing:nextReviewSpacing(null,{correct:true,now:clock(14)})}}}};
 assert.equal(submitExtended(lesson,held,clock(16)),held);
 session=submitExtended(lesson,session,clock(15));assert.equal(session.extended.results[task.id].spacing.after,23);assert.equal(session.extended.results[task.id].hadDifficulty,undefined);
 session=pauseExtended(session);session=chooseExtendedExercise(lesson,session,task.id,clock(23),{includePassed:true});session=assistExtended(lesson,selectExtended(lesson,session,response(task)));session=submitExtended(lesson,session,clock(24));
 assert.equal(session.extended.results[task.id].spacing.after,26);assert.deepEqual(extendedProgress(lesson,session,clock(24)).waiting,[task.id]);
 assert.equal(session.phase,base.phase);assert.equal(session.completedAt,base.completedAt);assert.deepEqual(session.answers,base.answers);
});

test('free responses stay ungraded and unscheduled, with explicit self-review and intact legacy completion',()=>{
 const lesson=guidedLessons.find(l=>exercisesFor(l).some(selfReviewedExercise)),task=exercisesFor(lesson).find(selfReviewedExercise);
 let session=legacyComplete(lesson,[task.id]);session=chooseExtendedExercise(lesson,session,task.id,clock(50));session=submitExtended(lesson,selectExtended(lesson,session,'My own reading'),clock(51));
 const record=session.extended.results[task.id];assert.equal(record.correct,null);assert.equal(record.reviewed,false);assert.equal(record.spacing,undefined);assert.equal(record.hadDifficulty,undefined);
 assert.equal(gradeExercise(task,'My own reading'),null);assert.deepEqual(normalizeExtended(lesson,session.extended),session.extended);
 session=advanceExtended(lesson,reload(lesson,session),clock(51));assert.equal(session.extended.results[task.id].reviewed,true);
 assert.equal(extendedProgress(lesson,session,clock(1000,origin+day)).dueReview.includes(task.id),false);
});

test('difficulty revision survives corrections without treating routine spaced successes as new weaknesses',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0];let session=firstRound(lesson);
 session=nextChapterReview(lesson,session,clock(4),{includePassed:true});session=submitChapterReview(lesson,selectChapterReview(lesson,session,step.choices.find(x=>x!==step.answer)),false,clock(5));
 const revision=session.review.results[step.id].difficultyAttempt;
 session=nextChapterReview(lesson,session,clock(7));session=submitChapterReview(lesson,selectChapterReview(lesson,session,step.answer),false,clock(8));
 assert.equal(session.review.results[step.id].difficultyAttempt,revision);assert.equal(session.review.results[step.id].hadDifficulty,true);
 session=nextChapterReview(lesson,session,clock(11));session=submitChapterReview(lesson,selectChapterReview(lesson,session,step.answer),false,clock(12));
 assert.equal(session.review.results[step.id].difficultyAttempt,revision);assert.equal(session.review.results[step.id].attempts,3);
});
