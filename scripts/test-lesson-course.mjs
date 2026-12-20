import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {lessonCourseProgress,recommendedLesson,followingLesson} from '../pali/study/lesson-course.js';
import {startLessonSession,lessonQuestion,selectLessonAnswer,submitLessonAnswer,continueLessonSession} from '../pali/study/lesson-session.js';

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
