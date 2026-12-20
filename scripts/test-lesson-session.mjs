import assert from 'node:assert/strict';
import {test} from 'node:test';
import {normalizeLessonSession,startLessonSession,lessonQuestion,selectLessonAnswer,revealLessonHelp,submitLessonAnswer,continueLessonSession,lessonSessionSummary} from '../pali/study/lesson-session.js';

const NOW=1800000000000;
const lesson=Object.freeze({id:'an557-first-lesson',version:1,steps:Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({id:'step-'+i,choices:Object.freeze(['answer-'+i,'other-'+i]),answer:'answer-'+i})))});
const roundtrip=value=>JSON.parse(JSON.stringify(value));
function questionAt(index=0){
 let session=startLessonSession(lesson,NOW);
 for(let i=0;i<index;i++)session=continueLessonSession(lesson,submitLessonAnswer(lesson,lessonQuestion(session),lesson.steps[i].answer,NOW+i+1),NOW+i+1);
 return lessonQuestion(session);
}

test('all six questions require submission and the last feedback requires Continue',()=>{
 let session=startLessonSession(lesson,NOW);
 assert.deepEqual(lessonSessionSummary(lesson,session),{completed:0,total:6,correct:0,assisted:0,needsPractice:[]});
 for(let i=0;i<6;i++){
  assert.equal(session.phase,'teach');assert.equal(session.step,i);
  session=lessonQuestion(session);
  session=selectLessonAnswer(lesson,session,lesson.steps[i].answer);
  session=submitLessonAnswer(lesson,session,session.selection,NOW+i+1);
  assert.equal(session.phase,'feedback');
  assert.equal(session.completedAt,undefined);
  assert.equal(lessonSessionSummary(lesson,session).completed,i+1);
  session=continueLessonSession(lesson,session,NOW+i+2);
 }
 assert.equal(session.phase,'complete');assert.equal(session.step,5);
 assert.equal(session.completedAt,NOW+7);
 assert.deepEqual(lessonSessionSummary(lesson,session),{completed:6,total:6,correct:6,assisted:0,needsPractice:[]});
});

test('illegal transitions and duplicate submissions leave the original state unchanged',()=>{
 const teaching=startLessonSession(lesson,NOW);
 assert.equal(submitLessonAnswer(lesson,teaching,'answer-0',NOW+1),teaching);
 assert.equal(selectLessonAnswer(lesson,teaching,'answer-0'),teaching);
 assert.equal(continueLessonSession(lesson,teaching,NOW+1),teaching);
 assert.equal(revealLessonHelp(teaching),teaching);
 const question=lessonQuestion(teaching);
 assert.equal(continueLessonSession(lesson,question,NOW+1),question);
 assert.equal(submitLessonAnswer(lesson,question,null,NOW+1),question);
 assert.equal(selectLessonAnswer(lesson,question,'not an option'),question);
 const feedback=submitLessonAnswer(lesson,question,'other-0',NOW+1);
 assert.equal(submitLessonAnswer(lesson,feedback,'answer-0',NOW+2),feedback);
 assert.equal(selectLessonAnswer(lesson,feedback,'answer-0'),feedback);
 assert.equal(lessonQuestion(feedback),feedback);
 assert.equal(revealLessonHelp(feedback),feedback);
 assert.equal(feedback.answers['step-0'].selected,'other-0');
 assert.equal(feedback.answers['step-0'].correct,false);
});

test('question choices and feedback survive serialized pause and reload unchanged',()=>{
 let session=selectLessonAnswer(lesson,questionAt(2),'other-2');
 session=revealLessonHelp(session);
 assert.deepEqual(normalizeLessonSession(lesson,roundtrip(session)),session);
 const feedback=submitLessonAnswer(lesson,session,session.selection,NOW+10);
 const restored=normalizeLessonSession(lesson,roundtrip(feedback));
 assert.deepEqual(restored,feedback);
 assert.equal(restored.selection,'other-2');assert.equal(restored.assisted,true);
 assert.deepEqual(restored.answers['step-2'],{selected:'other-2',correct:false,assisted:true,at:NOW+10});
});

test('help remains associated with the submitted answer and resets for the next step',()=>{
 let session=revealLessonHelp(questionAt());
 assert.equal(revealLessonHelp(session),session);
 session=selectLessonAnswer(lesson,session,'other-0');
 session=selectLessonAnswer(lesson,session,'answer-0');
 session=submitLessonAnswer(lesson,session,session.selection,NOW+1);
 assert.deepEqual(lessonSessionSummary(lesson,session),{completed:1,total:6,correct:1,assisted:1,needsPractice:['step-0']});
 session=continueLessonSession(lesson,session,NOW+2);
 assert.equal(session.phase,'teach');assert.equal(session.assisted,false);assert.equal(session.selection,null);
 assert.equal(session.answers['step-0'].assisted,true);
});

test('summary includes wrong and assisted answers once each without claiming global mastery',()=>{
 let session=startLessonSession(lesson,NOW);
 for(let i=0;i<6;i++){
  session=lessonQuestion(session);
  if(i===1||i===2)session=revealLessonHelp(session);
  session=submitLessonAnswer(lesson,session,i===0||i===2?'other-'+i:'answer-'+i,NOW+i+1);
  session=continueLessonSession(lesson,session,NOW+i+2);
 }
 assert.deepEqual(lessonSessionSummary(lesson,session),{completed:6,total:6,correct:4,assisted:2,needsPractice:['step-0','step-1','step-2']});
 assert.deepEqual(normalizeLessonSession(lesson,roundtrip(session)),session);
 assert.equal(continueLessonSession(lesson,session,NOW+20),session);
 assert.equal(session.mastery,undefined);assert.equal(session.streak,undefined);
});

test('corrupt indexes and early completion cannot skip unanswered questions',()=>{
 const base=questionAt(2);
 for(const step of [-1,999,1.5,'2',null]){
  const restored=normalizeLessonSession(lesson,{...base,step,selection:'answer-5',completedAt:NOW});
  assert.equal(restored.step,2);assert.equal(restored.phase,'teach');
  assert.equal(restored.selection,null);assert.equal(restored.completedAt,undefined);
 }
 const early=normalizeLessonSession(lesson,{...base,phase:'complete',step:5,completedAt:NOW+20});
 assert.equal(early.phase,'teach');assert.equal(early.step,2);assert.equal(early.completedAt,undefined);
 const feedback=submitLessonAnswer(lesson,base,'answer-2',NOW+10);
 const restored=normalizeLessonSession(lesson,{...feedback,step:999});
 assert.equal(restored.phase,'feedback');assert.equal(restored.step,2);assert.equal(restored.selection,'answer-2');
});

test('invalid saved answers stop the prefix and correctness is recomputed from choices',()=>{
 const session=questionAt(3),raw=roundtrip(session);
 raw.answers['step-0'].correct=false;
 raw.answers['step-1'].selected='removed option';
 raw.answers['unrelated']={selected:'answer-0',correct:true};
 const restored=normalizeLessonSession(lesson,raw);
 assert.deepEqual(Object.keys(restored.answers),['step-0']);
 assert.equal(restored.answers['step-0'].correct,true);
 assert.equal(restored.step,1);assert.equal(restored.phase,'teach');
 const invalidSelection=normalizeLessonSession(lesson,{...questionAt(),selection:'removed option'});
 assert.equal(invalidSelection.selection,null);
});

test('absent and incompatible versions require explicit new-session creation',()=>{
 for(const raw of [null,undefined,[],{},false,'saved session',{...questionAt(),version:0}])assert.equal(normalizeLessonSession(lesson,raw),null);
 const current=questionAt();
 assert.equal(normalizeLessonSession({...lesson,version:2},current),null);
 assert.equal(selectLessonAnswer({...lesson,version:2},current,'answer-0'),current);
 assert.equal(submitLessonAnswer({...lesson,version:2},current,'answer-0',NOW),current);
});

test('transitions do not mutate their inputs and malformed timestamps are bounded',()=>{
 const session=questionAt(),snapshot=roundtrip(session);
 Object.freeze(session.answers);Object.freeze(session);
 const selected=selectLessonAnswer(lesson,session,'answer-0');
 const assisted=revealLessonHelp(selected);
 const feedback=submitLessonAnswer(lesson,assisted,assisted.selection,NOW-1000);
 continueLessonSession(lesson,feedback,NaN);
 assert.deepEqual(session,snapshot);assert.equal(feedback.updatedAt,NOW);
 const normalized=normalizeLessonSession(lesson,{...feedback,startedAt:Infinity,updatedAt:-10,answers:{'step-0':{selected:'answer-0',correct:true,assisted:true,at:NaN}}});
 assert.equal(normalized.startedAt,0);assert.equal(normalized.updatedAt,0);assert.equal(normalized.answers['step-0'].at,0);
});
