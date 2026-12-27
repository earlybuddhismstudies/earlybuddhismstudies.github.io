import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {reviewDelayMinutes} from '../assets/pali-learning.js';
import {normalizeReviewSpacing,nextReviewSpacing,reviewReady,reviewWaitText} from '../pali/study/review-spacing.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession,revealLessonHelp} from '../pali/study/lesson-session.js';
import {normalizeLessonReview,chapterPracticeProgress,nextChapterReview,selectChapterReview,assistChapterReview,submitChapterReview} from '../pali/study/lesson-mastery.js';
import {normalizeExtended,extendedProgress,nextExtended,chooseExtendedExercise,selectExtended,assistExtended,submitExtended,advanceExtended,pauseExtended,selfReviewedExercise,slottedExercise,gradeExercise} from '../pali/study/lesson-extended.js';

const minute=60000,origin=1000000;
const sourceLesson=guidedLessons[0];
const coreLesson=n=>({...sourceLesson,steps:sourceLesson.steps.slice(0,n)});
function firstRound(lesson,miss=new Set(),help=new Set()){
 let session=startLessonSession(lesson,origin);
 for(const [index,step] of lesson.steps.entries()){
  session=lessonQuestion(session);if(help.has(step.id))session=revealLessonHelp(session);
  session=submitLessonAnswer(lesson,session,miss.has(step.id)?step.choices.find(c=>c!==step.answer):step.answer,origin+10*(index+1));
  session=continueLessonSession(lesson,session,origin+10*(index+1)+1);
 }
 return session;
}
const reload=(lesson,session)=>normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));
const response=e=>slottedExercise(e)?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:selfReviewedExercise(e)?'My own explanation':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
function legacyResults(lesson,except=[]){
 return Object.fromEntries(exercisesFor(lesson).filter(e=>!except.includes(e.id)).map(e=>[e.id,{response:response(e),correct:selfReviewedExercise(e)?null:true,assisted:false,attempts:1,...(selfReviewedExercise(e)?{reviewed:true}:{})}]));
}
const legacyComplete=(lesson,except=[])=>({...firstRound(lesson),extended:{version:1,results:legacyResults(lesson,except),active:null}});

test('one shared schedule lengthens unaided success intervals, resets errors/help and validates metadata',()=>{
 let schedule=null,at=origin;
 for(let attempt=1;attempt<=9;attempt++){
  schedule=nextReviewSpacing(schedule,{correct:true,now:at});
  assert.equal(schedule.streak,Math.min(attempt,7));
  assert.equal(schedule.due-at,reviewDelayMinutes('pass',attempt)*minute);
  assert.deepEqual(normalizeReviewSpacing(schedule),schedule);
  assert.equal(reviewReady(schedule,schedule.due-1),false);
  assert.equal(reviewReady(schedule,schedule.due),true);
  at=schedule.due;
 }
 for(const outcome of [{correct:false},{correct:true,assisted:true}]){
  const reset=nextReviewSpacing(schedule,{...outcome,now:at});
  assert.equal(reset.streak,0);assert.equal(reset.due,at+2*minute);
 }
 assert.equal(normalizeReviewSpacing({...schedule,at:-1}),null);
 assert.equal(normalizeReviewSpacing({...schedule,due:Infinity}),null);
 assert.equal(normalizeReviewSpacing({...schedule,streak:1.5}),null);
 assert.equal(normalizeReviewSpacing({...schedule,streak:8}),null);
 assert.equal(normalizeReviewSpacing({...schedule,due:schedule.due+1}),null);
 assert.equal(normalizeReviewSpacing({version:2,streak:1,at:0,due:2*minute}),null);
 assert.equal(nextReviewSpacing(null,{correct:true,now:0}).due,2*minute);
 assert.equal(reviewWaitText(origin+2*minute,origin),'in about 2 minutes');
 assert.equal(reviewWaitText(origin,origin),'now');
});

test('recent first-pass core misses and assisted answers wait while chapter completion remains intact',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,session=firstRound(lesson,new Set([a.id]),new Set([b.id]));
 const progress=chapterPracticeProgress(lesson,session,session.completedAt);
 assert.deepEqual(progress.remaining,[a.id,b.id]);assert.deepEqual(progress.available,[]);assert.deepEqual(progress.waiting,[a.id,b.id]);
 assert.equal(progress.nextRequiredDue,session.answers[a.id].at+2*minute);
 assert.equal(nextChapterReview(lesson,session,session.completedAt).review.active,null);
 const ready=nextChapterReview(lesson,session,progress.nextRequiredDue);
 assert.equal(ready.review.active.id,a.id);
 assert.equal(ready.phase,'complete');assert.equal(ready.completedAt,session.completedAt);
 assert.deepEqual(ready.answers,session.answers);
});

test('a two-question core pool waits rather than cycling A, B, A, B',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,base=firstRound(lesson,new Set([a.id,b.id]));
 const at=base.completedAt+2*minute;
 let session=nextChapterReview(lesson,base,at);
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,a.choices.find(x=>x!==a.answer)),false,at);
 const first=structuredClone(session.review.results[a.id]);
 session=nextChapterReview(lesson,reload(lesson,session),at+1);assert.equal(session.review.active.id,b.id);
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,b.choices.find(x=>x!==b.answer)),false,at+1);
 session=nextChapterReview(lesson,reload(lesson,session),at+2);
 assert.equal(session.review.active,null);
 assert.deepEqual(chapterPracticeProgress(lesson,session,at+2).waiting,[a.id,b.id]);
 assert.deepEqual(session.review.results[a.id],first);
 assert.equal(nextChapterReview(lesson,session,at+2*minute-1).review.active,null);
 assert.equal(nextChapterReview(lesson,session,at+2*minute).review.active.id,a.id);
 assert.deepEqual(session.answers,base.answers);
});

test('core successes have optional due reviews with growing intervals and wrong reviews remain visible',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0],base=firstRound(lesson),due=base.answers[step.id].at+2*minute;
 assert.deepEqual(chapterPracticeProgress(lesson,base,due).remaining,[]);
 assert.deepEqual(chapterPracticeProgress(lesson,base,due).dueReview,[step.id]);
 assert.equal(nextChapterReview(lesson,base,due).review.active,null);
 assert.equal(nextChapterReview(lesson,base,due-1,{includePassed:true}).review.active,null);
 let session=nextChapterReview(lesson,base,due,{includePassed:true});
 assert.equal(session.review.active.spaced,true);
 session=reload(lesson,selectChapterReview(lesson,session,step.answer));
 assert.equal(session.review.active.selection,step.answer);assert.equal(session.review.active.spaced,true);
 session=submitChapterReview(lesson,session,false,due);
 assert.equal(session.review.results[step.id].spacing.streak,2);
 assert.equal(session.review.results[step.id].hadDifficulty,undefined);
 assert.equal(session.review.results[step.id].spacing.due,due+8*minute);
 const feedback=reload(lesson,session);
 assert.equal(feedback.review.active.phase,'feedback');assert.deepEqual(feedback.review.results,session.review.results);
 assert.equal(submitChapterReview(lesson,feedback,false,due+1),feedback);
 session=nextChapterReview(lesson,feedback,due+8*minute);
 assert.equal(session.review.active.spaced,true);
 session=submitChapterReview(lesson,selectChapterReview(lesson,session,step.choices.find(x=>x!==step.answer)),false,due+8*minute);
 const progress=chapterPracticeProgress(lesson,session,due+8*minute);
 assert.deepEqual(progress.remaining,[step.id]);assert.deepEqual(progress.waiting,[step.id]);
 assert.equal(session.review.results[step.id].spacing.streak,0);
 assert.equal(session.review.results[step.id].hadDifficulty,true);
 assert.equal(session.review.results[step.id].spacing.due,due+10*minute);
 assert.equal(session.phase,'complete');assert.equal(session.completedAt,base.completedAt);assert.deepEqual(session.answers,base.answers);
 session=nextChapterReview(lesson,session,due+10*minute,{includePassed:false});
 assert.equal(session.review.active.id,step.id);
 assert.equal(session.review.active.spaced,undefined);
});

test('legacy core review results retain their serialization and missing review timestamps are never guessed',()=>{
 const lesson=coreLesson(2),[a,b]=lesson.steps,base=firstRound(lesson,new Set([a.id,b.id]));
 const raw={results:{[a.id]:{selected:a.answer,assisted:false,attempts:3},[b.id]:{selected:b.choices.find(x=>x!==b.answer),assisted:false,attempts:2}},active:null};
 assert.deepEqual(normalizeLessonReview(lesson,base.answers,raw),raw);
 const session=reload(lesson,{...base,review:raw}),p=chapterPracticeProgress(lesson,session,base.completedAt);
 assert.deepEqual(p.available,[b.id]);assert.deepEqual(p.waiting,[]);assert.deepEqual(p.dueReview,[]);
 assert.equal(p.nextDue,null);assert.deepEqual(session.review,raw);
 assert.equal(chapterPracticeProgress(lesson,startLessonSession(lesson),origin).passed,0);
 const incomplete={...base,answers:{}};
 assert.equal(normalizeLessonReview(lesson,incomplete.answers,{results:raw.results,active:{id:a.id,phase:'feedback'}}).active,null);
});

test('a submitted core review remains readable without replay and selecting next cannot overwrite a draft',()=>{
 const lesson=coreLesson(1),step=lesson.steps[0],base=firstRound(lesson,new Set([step.id])),at=base.completedAt+2*minute;
 let session=nextChapterReview(lesson,base,at);
 session=selectChapterReview(lesson,session,step.answer);
 assert.equal(nextChapterReview(lesson,session,at+1,{includePassed:true}),session);
 session=assistChapterReview(lesson,session);
 session=submitChapterReview(lesson,session,false,at);
 assert.equal(session.review.results[step.id].spacing.streak,0);
 const saved=reload(lesson,session);assert.deepEqual(saved.review,session.review);
 assert.equal(submitChapterReview(lesson,saved,false,at+1),saved);
 assert.equal(nextChapterReview(lesson,saved,at+1).review.active,null);
});

test('two failed varied tasks wait while preserving the original completed exercises and partial drafts',()=>{
 const lesson=sourceLesson,[a,b]=exercisesFor(lesson).filter(e=>e.kind==='type');
 let session=legacyComplete(lesson,[a.id,b.id]);const original=structuredClone(session.answers),old=structuredClone(session.extended.results);
 session=nextExtended(lesson,session,origin);assert.equal(session.extended.active.id,a.id);
 session=selectExtended(lesson,session,'draft');session=reload(lesson,session);
 assert.equal(session.extended.active.response,'draft');assert.equal(nextExtended(lesson,session,origin+1),session);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),origin);
 session=advanceExtended(lesson,reload(lesson,session),origin+1);assert.equal(session.extended.active.id,b.id);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),origin+1);
 session=advanceExtended(lesson,reload(lesson,session),origin+2);assert.equal(session.extended.active,null);
 const p=extendedProgress(lesson,session,origin+2);
 assert.deepEqual(p.waiting,[a.id,b.id]);assert.deepEqual(p.available,[]);assert.equal(p.nextRequiredDue,origin+2*minute);
 assert.equal(chooseExtendedExercise(lesson,session,a.id,origin+2),session);
 assert.equal(nextExtended(lesson,session,origin+2*minute-1).extended.active,null);
 session=nextExtended(lesson,session,origin+2*minute);assert.equal(session.extended.active.id,a.id);
 for(const [id,value] of Object.entries(old))assert.deepEqual(session.extended.results[id],value);
 assert.deepEqual(session.answers,original);
});

test('other new varied exercises remain available while an assessed answer is cooling down',()=>{
 const lesson=sourceLesson,base=firstRound(lesson),first=exercisesFor(lesson)[0];
 let session=nextExtended(lesson,base,origin);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),origin);
 session=advanceExtended(lesson,session,origin+1);
 assert.notEqual(session.extended.active.id,first.id);
 assert.ok(extendedProgress(lesson,session,origin+1).waiting.includes(first.id));
 assert.ok(extendedProgress(lesson,session,origin+1).available.includes(session.extended.active.id));
});

test('successful varied work stays complete until an optional due review and uses growing intervals',()=>{
 const lesson=sourceLesson,e=exercisesFor(lesson).find(x=>x.kind==='type');
 let session=chooseExtendedExercise(lesson,legacyComplete(lesson,[e.id]),e.id,origin);
 session=submitExtended(lesson,selectExtended(lesson,session,response(e)),origin);
 assert.equal(session.extended.results[e.id].spacing.due,origin+2*minute);
 session=advanceExtended(lesson,reload(lesson,session),origin+1);
 assert.equal(session.extended.active,null);assert.deepEqual(extendedProgress(lesson,session,origin+1).remaining,[]);
 assert.equal(chooseExtendedExercise(lesson,session,e.id,origin+2*minute-1,{includePassed:true}),session);
 assert.equal(chooseExtendedExercise(lesson,session,e.id,origin+2*minute),session);
 session=chooseExtendedExercise(lesson,session,e.id,origin+2*minute,{includePassed:true});
 assert.equal(session.extended.active.spaced,true);session=reload(lesson,session);
 assert.equal(session.extended.active.id,e.id);
 session=submitExtended(lesson,selectExtended(lesson,session,response(e)),origin+2*minute);
 assert.equal(session.extended.results[e.id].spacing.streak,2);
 assert.equal(session.extended.results[e.id].hadDifficulty,undefined);
 assert.equal(session.extended.results[e.id].spacing.due,origin+10*minute);
 session=advanceExtended(lesson,session,origin+10*minute);
 assert.equal(session.extended.active.id,e.id);assert.equal(session.extended.active.spaced,true);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),origin+10*minute);
 assert.deepEqual(extendedProgress(lesson,session,origin+10*minute).waiting,[e.id]);
 assert.equal(session.extended.results[e.id].spacing.due,origin+12*minute);
 assert.equal(session.extended.results[e.id].hadDifficulty,true);
 assert.equal(session.phase,'complete');
});

test('legacy completed varied records gain no guessed dates or mandatory work; open responses stay unscored and unscheduled',()=>{
 const lesson=guidedLessons.find(x=>x.id==='pali-language-map'),free=exercisesFor(lesson).find(selfReviewedExercise),base=legacyComplete(lesson,[free.id]);
 assert.deepEqual(normalizeExtended(lesson,base.extended),base.extended);
 assert.deepEqual(extendedProgress(lesson,base,origin).dueReview,[]);
 let session=chooseExtendedExercise(lesson,base,free.id,origin,{includePassed:true});
 assert.equal(session.extended.active.spaced,undefined);
 session=submitExtended(lesson,selectExtended(lesson,session,'My own different wording'),origin);
 assert.equal(session.extended.results[free.id].correct,null);assert.equal(session.extended.results[free.id].spacing,undefined);
 assert.equal(session.extended.results[free.id].reviewed,false);assert.equal(gradeExercise(free,free.model),null);
 session=advanceExtended(lesson,reload(lesson,session),origin+1);
 assert.equal(session.extended.results[free.id].reviewed,true);assert.equal(session.extended.active,null);
 assert.equal(chooseExtendedExercise(lesson,session,free.id,origin+10000000,{includePassed:true}),session);
 assert.deepEqual(extendedProgress(lesson,session,origin+10000000).remaining,[]);
});

test('choosing a review cannot overwrite saved varied feedback and assisted production schedules a retry',()=>{
 const lesson=sourceLesson,[a,b]=exercisesFor(lesson).filter(e=>e.kind==='type');
 let session=chooseExtendedExercise(lesson,legacyComplete(lesson,[a.id,b.id]),a.id,origin);
 session=submitExtended(lesson,assistExtended(lesson,selectExtended(lesson,session,response(a))),origin);
 assert.equal(session.extended.results[a.id].spacing.streak,0);
 assert.equal(session.extended.results[a.id].spacing.due,origin+2*minute);
 assert.equal(chooseExtendedExercise(lesson,session,b.id,origin+1,{includePassed:true}),session);
 assert.equal(submitExtended(lesson,session,origin+1),session);
 const restored=reload(lesson,session);assert.deepEqual(restored.extended,session.extended);
 const paused=pauseExtended(restored);assert.deepEqual(paused.extended.results,restored.extended.results);
 assert.deepEqual(extendedProgress(lesson,paused,origin+1).waiting,[a.id]);
 assert.equal(chooseExtendedExercise(lesson,paused,b.id,origin+1).extended.active.id,b.id);
});

test('assessed difficulty survives correction while routine correct spaced repetitions are not inferred as weaknesses',()=>{
 const lesson=sourceLesson,e=exercisesFor(lesson).find(x=>x.kind==='type');
 let session=chooseExtendedExercise(lesson,legacyComplete(lesson,[e.id]),e.id,origin);
 session=submitExtended(lesson,selectExtended(lesson,session,'wrong'),origin);
 session=advanceExtended(lesson,session,origin+2*minute);
 session=submitExtended(lesson,selectExtended(lesson,session,response(e)),origin+2*minute);
 assert.equal(session.extended.results[e.id].hadDifficulty,true);
 assert.equal(session.extended.results[e.id].difficultyAttempt,1);
 assert.equal(session.extended.results[e.id].spacing.streak,1);
 session=advanceExtended(lesson,session,origin+2*minute+1);
 session=chooseExtendedExercise(lesson,session,e.id,origin+4*minute,{includePassed:true});
 session=submitExtended(lesson,selectExtended(lesson,session,response(e)),origin+4*minute);
 assert.equal(session.extended.results[e.id].attempts,3);
 assert.equal(session.extended.results[e.id].difficultyAttempt,1);
 const old=legacyComplete(lesson);old.extended.results[e.id].attempts=2;
 old.extended.results[e.id].response='wrong';old.extended.results[e.id].correct=false;
 let migrated=chooseExtendedExercise(lesson,old,e.id,origin);
 migrated=submitExtended(lesson,selectExtended(lesson,migrated,response(e)),origin);
 assert.equal(migrated.extended.results[e.id].hadDifficulty,true);
 assert.equal(migrated.extended.results[e.id].difficultyAttempt,2);
 assert.equal(migrated.extended.results[e.id].attempts,3);
 const single=coreLesson(1),step=single.steps[0],base=firstRound(single),due=base.answers[step.id].at+2*minute;
 let core=nextChapterReview(single,base,due,{includePassed:true});
 core=submitChapterReview(single,selectChapterReview(single,core,step.choices.find(x=>x!==step.answer)),false,due);
 core=nextChapterReview(single,core,due+2*minute);
 core=submitChapterReview(single,selectChapterReview(single,core,step.answer),false,due+2*minute);
 assert.equal(core.review.results[step.id].hadDifficulty,true);
 assert.equal(core.review.results[step.id].difficultyAttempt,1);
 assert.equal(core.review.results[step.id].spacing.streak,1);
 const initialMiss=firstRound(single,new Set([step.id]));
 let correction=nextChapterReview(single,initialMiss,due);
 correction=submitChapterReview(single,selectChapterReview(single,correction,step.answer),false,due);
 assert.equal(correction.review.results[step.id].hadDifficulty,true);
 assert.equal(correction.review.results[step.id].difficultyAttempt,0);
});
