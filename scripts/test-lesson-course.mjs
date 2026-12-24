import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {lessonCourseProgress,recommendedLesson,followingLesson,skipLesson,restoreLesson} from '../pali/study/lesson-course.js';
import {startLessonSession,lessonQuestion,selectLessonAnswer,revealLessonHelp,submitLessonAnswer,continueLessonSession} from '../pali/study/lesson-session.js';

const NOW=1800000000000;
const aging=guidedLessons.find(lesson=>lesson.id==='an557-aging');
assert.ok(aging,'The first published lesson keeps its stable ID.');
const lessons=[aging,...Array.from({length:4},(_,i)=>({id:'next-lesson-'+i,version:1,steps:Array.from({length:2},(_,j)=>({id:`next-${i}-step-${j}`,choices:['Correct','Other'],answer:'Correct'}))}))];
const copy=value=>JSON.parse(JSON.stringify(value));
function freeze(value){
 if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value)}
 return value;
}
function answered(lesson,count=lesson.steps.length){
 let session=startLessonSession(lesson,NOW);
 for(let i=0;i<count;i++){
  session=submitLessonAnswer(lesson,lessonQuestion(session),lesson.steps[i].answer,NOW+i+1);
  session=continueLessonSession(lesson,session,NOW+i+2);
 }
 return session;
}

test('the published aging session continues unchanged when a course gains more lessons',()=>{
 // The literal saved shape and answers predate the multi-lesson course.
 const oldSession={version:1,phase:'question',step:2,answers:{
  'aging-meaning':{selected:'Old age',correct:true,assisted:false,at:NOW+1},
  'first-person':{selected:'I',correct:true,assisted:true,at:NOW+2}
 },selection:'I am already old.',assisted:false,startedAt:NOW,updatedAt:NOW+2};
 const stored=freeze({lessonId:'an557-aging',lessonSessions:{'an557-aging':oldSession},lessonHistory:{}});
 const before=copy(stored),progress=lessonCourseProgress(lessons,stored.lessonSessions,stored.lessonHistory);
 assert.deepEqual(progress[0].session,oldSession);
 assert.deepEqual({completed:progress[0].completed,submitted:progress[0].submitted,total:progress[0].total},{completed:false,submitted:2,total:6});
 assert.equal(recommendedLesson(lessons,stored.lessonSessions,stored.lessonHistory,stored.lessonId),aging);
 assert.ok(progress.slice(1).every(row=>row.session===null&&!row.completed&&row.submitted===0));
 // New introductory moments can precede aging without moving its saved answers.
 const migrated=lessonCourseProgress(guidedLessons,stored.lessonSessions,stored.lessonHistory).find(row=>row.lesson.id===aging.id);
 assert.deepEqual(migrated.session,oldSession);assert.equal(migrated.skipped,false);
 assert.equal(recommendedLesson(guidedLessons,stored.lessonSessions,stored.lessonHistory,stored.lessonId),aging);
 assert.deepEqual(stored,before);
});

test('each lesson uses only its own current and archived sessions',()=>{
 const completed=answered(lessons[1]);
 const sessions={[lessons[1].id]:completed};
 const history={[lessons[2].id]:[answered(lessons[2])],unrelated:[answered(aging)]};
 const progress=lessonCourseProgress(lessons,sessions,history);
 assert.deepEqual(progress.map(row=>row.completed),[false,true,true,false,false]);
 assert.deepEqual(progress.map(row=>row.submitted),[0,2,0,0,0]);
 assert.equal(recommendedLesson(lessons,sessions,history),aging);
 // A session filed under a different lesson cannot supply that lesson's answers.
 const misplaced=lessonCourseProgress(lessons,{[aging.id]:completed});
 assert.equal(misplaced[0].completed,false);assert.equal(misplaced[0].submitted,0);
});

test('recommendation resumes preferred started work, then other started work, then the first new lesson',()=>{
 const sessions={[lessons[2].id]:startLessonSession(lessons[2],NOW),[lessons[4].id]:answered(lessons[4],1)};
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[4].id),lessons[4]);
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[1].id),lessons[2]);
 assert.equal(recommendedLesson(lessons,sessions,{},'missing'),lessons[2]);
 assert.equal(recommendedLesson(lessons,{[aging.id]:answered(aging)},{}),lessons[1]);
});

test('following a lesson preserves the next lesson selection, answers and paused phase',()=>{
 const next=lessons[1];
 const partial=selectLessonAnswer(next,lessonQuestion(answered(next,1)),'Other');
 const sessions=freeze({[aging.id]:answered(aging),[next.id]:partial}),before=copy(sessions);
 const following=followingLesson(lessons,aging.id);
 assert.equal(following,next);
 assert.deepEqual(lessonCourseProgress(lessons,sessions)[1].session,partial);
 assert.equal(recommendedLesson(lessons,sessions,{},following.id),next);
 assert.deepEqual(sessions,before);
 assert.equal(followingLesson(lessons,lessons.at(-1).id),null);
 assert.equal(followingLesson(lessons,'missing'),null);
});

test('a replay retains archived completion while reporting the current attempt honestly',()=>{
 const completed=answered(aging),replay=answered(aging,1);
 const sessions=freeze({[aging.id]:replay}),history=freeze({[aging.id]:[completed]});
 const progress=lessonCourseProgress(lessons,sessions,history)[0];
 assert.equal(progress.completed,true);assert.equal(progress.submitted,1);assert.equal(progress.session.phase,'teach');
 assert.equal(recommendedLesson(lessons,sessions,history),aging);
 const archiveOnly=lessonCourseProgress(lessons,{},history)[0];
 assert.equal(archiveOnly.completed,true);assert.equal(archiveOnly.submitted,0);assert.equal(archiveOnly.session,null);
 assert.equal(recommendedLesson(lessons,{},history),lessons[1]);
 assert.deepEqual(sessions,{[aging.id]:replay});assert.deepEqual(history,{[aging.id]:[completed]});
});

test('stale versions and incomplete final feedback never count as completed lessons',()=>{
 const stale={...answered(aging),version:aging.version+1};
 const history={[aging.id]:[stale,{...answered(aging,1),phase:'complete'}]};
 const row=lessonCourseProgress(lessons,{[aging.id]:stale},history)[0];
 assert.equal(row.session,null);assert.equal(row.completed,false);assert.equal(row.submitted,0);
 assert.equal(recommendedLesson(lessons,{[aging.id]:stale},history),aging);
 const last=aging.steps.at(-1),beforeLast=answered(aging,aging.steps.length-1);
 const feedback=submitLessonAnswer(aging,lessonQuestion(beforeLast),last.answer,NOW+20);
 const pending=lessonCourseProgress(lessons,{[aging.id]:feedback})[0];
 assert.equal(pending.submitted,6);assert.equal(pending.completed,false);
 assert.equal(recommendedLesson(lessons,{[aging.id]:feedback}),aging);
});

test('all completed lessons use the valid preference or first lesson without creating attempts',()=>{
 const sessions=freeze(Object.fromEntries(lessons.map(lesson=>[lesson.id,answered(lesson)]))),before=copy(sessions);
 assert.ok(lessonCourseProgress(lessons,sessions).every(row=>row.completed));
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[3].id),lessons[3]);
 assert.equal(recommendedLesson(lessons,sessions,{},'missing'),aging);
 assert.equal(recommendedLesson(lessons,sessions),aging);
 assert.deepEqual(sessions,before);
 assert.deepEqual(lessonCourseProgress([]),[]);assert.equal(recommendedLesson([]),null);assert.equal(followingLesson([],'missing'),null);
});

test('malformed maps and history entries are ignored without leaking inherited state',()=>{
 const complete=answered(aging);
 for(const malformed of [undefined,null,false,42,'saved',[],[complete]]){
  const row=lessonCourseProgress(lessons,malformed,malformed)[0];
  assert.equal(row.session,null);assert.equal(row.completed,false);assert.equal(row.submitted,0);
 }
 for(const archived of [null,complete,42,'saved'])assert.equal(lessonCourseProgress(lessons,{}, {[aging.id]:archived})[0].completed,false);
 const noisy=freeze({[aging.id]:[null,false,[],{},42,'saved',{version:aging.version,phase:'complete'},complete]});
 assert.equal(lessonCourseProgress(lessons,{},noisy)[0].completed,true);
 const inherited=Object.create({[aging.id]:complete}),inheritedHistory=Object.create({[aging.id]:[complete]});
 assert.equal(lessonCourseProgress(lessons,inherited,inheritedHistory)[0].completed,false);
 const foreign=freeze({otherProfile:{[aging.id]:complete},[aging.id]:null});
 assert.equal(lessonCourseProgress(lessons,foreign,foreign)[0].completed,false);
});

test('skipping adds only a versioned marker and restoring removes only that marker',()=>{
 const previous=freeze({unrelated:{version:7,at:NOW-10}}),before=copy(previous);
 const skipped=skipLesson(lessons,previous,aging.id,NOW);
 assert.notEqual(skipped,previous);assert.deepEqual(skipped,{...before,[aging.id]:{version:1,at:NOW}});
 const row=lessonCourseProgress(lessons,{}, {},skipped)[0];
 assert.equal(row.skipped,true);assert.equal(row.completed,false);assert.equal(row.session,null);assert.equal(row.submitted,0);
 const restored=restoreLesson(freeze(skipped),aging.id);
 assert.notEqual(restored,skipped);assert.deepEqual(restored,before);assert.deepEqual(previous,before);
 for(const id of ['missing','',null,42,{},Symbol('id')]){
  const unchanged=skipLesson(lessons,previous,id,NOW);
  assert.notEqual(unchanged,previous);assert.deepEqual(unchanged,before);
  assert.deepEqual(restoreLesson(previous,id),before);
 }
 for(const at of [NaN,Infinity,-Infinity,-1,null,'1800000000000'])assert.deepEqual(skipLesson(lessons,previous,aging.id,at),before);
 assert.equal(lessonCourseProgress(lessons,{}, {},skipLesson(lessons,{},aging.id,0))[0].skipped,true);
});

test('skip then restore preserves selected answers, help and feedback across reload',()=>{
 let question=selectLessonAnswer(aging,lessonQuestion(answered(aging,2)),aging.steps[2].choices.at(-1));
 question=revealLessonHelp(question);
 const feedback=submitLessonAnswer(aging,question,question.selection,NOW+10);
 for(const session of [question,feedback]){
  const state=freeze({lessonSessions:{[aging.id]:session},lessonHistory:{[aging.id]:[answered(aging,1)]}}),before=copy(state);
  const skipped=copy(skipLesson(lessons,{[lessons[4].id]:{version:1,at:NOW-1}},aging.id,NOW));
  const paused=lessonCourseProgress(lessons,state.lessonSessions,state.lessonHistory,skipped)[0];
  assert.equal(paused.skipped,true);assert.equal(paused.completed,false);assert.deepEqual(paused.session,session);
  assert.equal(recommendedLesson(lessons,state.lessonSessions,state.lessonHistory,aging.id,skipped),lessons[1]);
  const restored=restoreLesson(skipped,aging.id);
  const resumed=lessonCourseProgress(lessons,state.lessonSessions,state.lessonHistory,restored)[0];
  assert.equal(resumed.skipped,false);assert.deepEqual(resumed.session,session);
  assert.equal(recommendedLesson(lessons,state.lessonSessions,state.lessonHistory,aging.id,restored),aging);
  assert.deepEqual(restored[lessons[4].id],skipped[lessons[4].id]);assert.deepEqual(state,before);
 }
});

test('recommendation excludes skipped work while retaining resume-first and new-first precedence',()=>{
 const sessions=freeze({[lessons[2].id]:answered(lessons[2],1),[lessons[4].id]:startLessonSession(lessons[4],NOW)});
 let skipped=skipLesson(lessons,{},lessons[4].id,NOW);
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[4].id,skipped),lessons[2]);
 skipped=skipLesson(lessons,skipped,lessons[2].id,NOW);
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[4].id,skipped),aging);
 skipped=skipLesson(lessons,skipped,aging.id,NOW);
 assert.equal(recommendedLesson(lessons,sessions,{},aging.id,skipped),lessons[1]);
 const otherProfile={};
 assert.equal(recommendedLesson(lessons,sessions,{},lessons[4].id,otherProfile),lessons[4]);
 assert.deepEqual(otherProfile,{});
});

test('following traverses multiple skipped moments and never wraps or restarts sessions',()=>{
 const sessions=freeze({[lessons[3].id]:answered(lessons[3],1)}),before=copy(sessions);
 let skipped=skipLesson(lessons,{},lessons[1].id,NOW);
 skipped=skipLesson(lessons,skipped,lessons[2].id,NOW);
 assert.equal(followingLesson(lessons,aging.id,skipped),lessons[3]);
 assert.equal(followingLesson(lessons,lessons[1].id,skipped),lessons[3]);
 assert.deepEqual(lessonCourseProgress(lessons,sessions,{},skipped)[3].session,sessions[lessons[3].id]);
 skipped=skipLesson(lessons,skipped,lessons[4].id,NOW);
 assert.equal(followingLesson(lessons,lessons[3].id,skipped),null);
 assert.equal(followingLesson(lessons,lessons[4].id,skipped),null);
 assert.equal(followingLesson(lessons,'missing',skipped),null);
 assert.equal(followingLesson(lessons,aging.id,{[lessons[1].id]:{version:2,at:NOW}}),lessons[1]);
 assert.deepEqual(sessions,before);
});

test('all skipped moments have no recommendation and remain distinct from completion',()=>{
 const sessions=freeze({[aging.id]:answered(aging,1)});
 const skipped=freeze(lessons.reduce((map,lesson)=>skipLesson(lessons,map,lesson.id,NOW),{}));
 const progress=lessonCourseProgress(lessons,sessions,{},skipped);
 assert.ok(progress.every(row=>row.skipped&&!row.completed));assert.equal(progress[0].submitted,1);
 assert.equal(recommendedLesson(lessons,sessions,{},aging.id,skipped),null);
 assert.equal(followingLesson(lessons,aging.id,skipped),null);
 assert.equal(recommendedLesson(lessons,sessions,{},aging.id,restoreLesson(skipped,lessons[3].id)),lessons[3]);
});

test('existing completion takes precedence over skip markers in current and archived sessions',()=>{
 const completed=answered(aging),skipped=lessons.reduce((map,lesson)=>skipLesson(lessons,map,lesson.id,NOW),{});
 for(const [sessions,history] of [[{[aging.id]:completed},{}],[{[aging.id]:answered(aging,1)},{[aging.id]:[completed]}]]){
  const row=lessonCourseProgress(lessons,sessions,history,skipped)[0];
  assert.equal(row.completed,true);assert.equal(row.skipped,false);
  assert.equal(recommendedLesson(lessons,sessions,history,lessons[4].id,skipped),aging);
 }
 const migrated=lessonCourseProgress(guidedLessons,{[aging.id]:completed},{},skipped).find(row=>row.lesson.id===aging.id);
 assert.equal(migrated.completed,true);assert.equal(migrated.skipped,false);assert.equal(migrated.submitted,6);
 const staleComplete={...completed,version:aging.version+1};
 const row=lessonCourseProgress(lessons,{[aging.id]:staleComplete},{[aging.id]:[staleComplete]},skipped)[0];
 assert.equal(row.completed,false);assert.equal(row.skipped,true);
});

test('only compatible own skip records with finite nonnegative timestamps affect navigation',()=>{
 const valid={version:aging.version,at:NOW};
 const malformed=[undefined,null,false,42,'skipped',[],{},
  {version:aging.version},{at:NOW},{version:aging.version+1,at:NOW},{version:String(aging.version),at:NOW},
  ...[NaN,Infinity,-Infinity,-1,null,'1800000000000'].map(at=>({version:aging.version,at})),
  Object.create(valid),Object.assign(Object.create({version:aging.version}),{at:NOW}),Object.assign(Object.create({at:NOW}),{version:aging.version})];
 for(const marker of malformed){
  const skipped={[aging.id]:marker};
  assert.equal(lessonCourseProgress(lessons,{}, {},skipped)[0].skipped,false);
  assert.equal(recommendedLesson(lessons,{}, {},undefined,skipped),aging);
  assert.equal(followingLesson([lessons[1],aging],lessons[1].id,skipped),aging);
 }
 for(const map of [undefined,null,false,42,'saved',[],Object.create({[aging.id]:valid})]){
  assert.equal(lessonCourseProgress(lessons,{}, {},map)[0].skipped,false);
  assert.deepEqual(restoreLesson(map,aging.id),{});
 }
 const own=Object.assign(Object.create(null),{[aging.id]:Object.assign(Object.create(null),valid)});
 assert.equal(lessonCourseProgress(lessons,{}, {},own)[0].skipped,true);
});

test('hostile map keys stay own data properties and do not alter prototypes',()=>{
 const skipped=freeze(JSON.parse('{"__proto__":{"polluted":true},"constructor":{"version":1,"at":123}}'));
 const added=skipLesson(lessons,skipped,aging.id,NOW);
 assert.equal(Object.getPrototypeOf(added),Object.prototype);assert.equal({}.polluted,undefined);
 assert.equal(Object.hasOwn(added,'__proto__'),true);assert.deepEqual(added.__proto__,{polluted:true});
 assert.deepEqual(restoreLesson(added,aging.id),skipped);
 const removed=restoreLesson(added,'__proto__');
 assert.equal(Object.hasOwn(removed,'__proto__'),false);assert.equal(Object.getPrototypeOf(removed),Object.prototype);
 assert.deepEqual(removed.constructor,skipped.constructor);
 const specialLesson={...aging,id:'__proto__'},special=skipLesson([specialLesson],{},specialLesson.id,NOW);
 assert.equal(Object.hasOwn(special,'__proto__'),true);assert.equal(Object.getPrototypeOf(special),Object.prototype);
 assert.equal(lessonCourseProgress([specialLesson],{}, {},special)[0].skipped,true);
});
