import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {guidedLessons,reflectionLessons} from '../pali/study/guided-lessons.js';
import {courseStages,courseLessonIds,stageForLesson} from '../pali/study/course-outline.js';
import {lessonQuestion,startLessonSession,submitLessonAnswer,continueLessonSession,lessonSessionSummary,normalizeLessonSession} from '../pali/study/lesson-session.js';
import {lessonCourseProgress,skipLesson,recommendedLesson,followingLesson,restoreLesson} from '../pali/study/lesson-course.js';

const retiredIds=new Set(['pali-background','pali-language-history','pali-transmission']);
const published14=JSON.parse(readFileSync(new URL('./fixtures/guided-course-20261224.json',import.meta.url)));
const published30=JSON.parse(readFileSync(new URL('./fixtures/guided-course-30-unit-history.json',import.meta.url)));
const copy=value=>JSON.parse(JSON.stringify(value));
function freeze(value){
 if(value&&typeof value==='object'){Object.values(value).forEach(freeze);Object.freeze(value)}
 return value;
}

test('the language course starts with sounds and word forms before progressing to deeper reading',()=>{
 assert.deepEqual(guidedLessons.slice(0,2).map(lesson=>lesson.id),['pali-sounds','pali-language-map']);
 assert.deepEqual(courseStages.map(stage=>stage.id),['sounds','sentences','roles','forms','joins','reading','deeper','independent']);
 assert.deepEqual(courseStages[0].lessonIds,['pali-sounds','pali-language-map']);
 assert.equal(guidedLessons.length,27);
 assert.equal(guidedLessons.reduce((total,lesson)=>total+lesson.steps.length,0),118);
 assert.equal(new Set(courseLessonIds).size,guidedLessons.length);
 assert.deepEqual(guidedLessons.map(lesson=>lesson.id),courseLessonIds);
 assert.ok(courseLessonIds.indexOf('pali-noun-roles')<courseLessonIds.indexOf('an557-aging'));
 assert.ok(courseLessonIds.indexOf('an557-deeds')<courseLessonIds.indexOf('pali-relative-clauses'));
 assert.ok(courseLessonIds.indexOf('pali-agreement')<courseLessonIds.indexOf('pali-instrumental'));
 assert.ok(courseLessonIds.indexOf('pali-participles')<courseLessonIds.indexOf('pali-absolutives'));
 assert.equal(courseLessonIds.at(-1),'pali-reading-checkpoint');
 assert.deepEqual(courseStages.find(stage=>stage.id==='reading').lessonIds,reflectionLessons.map(lesson=>lesson.id));
 for(const lesson of guidedLessons)assert.ok(stageForLesson(lesson.id));
 for(const id of retiredIds){assert.ok(!courseLessonIds.includes(id));assert.equal(stageForLesson(id),null)}
 assert.equal(stageForLesson('missing'),null);
});

test('language units complete only after their own last feedback',()=>{
 for(const lesson of guidedLessons){
  let session=startLessonSession(lesson,100);
  for(const [index,step] of lesson.steps.entries()){
   assert.equal(session.phase,'teach',lesson.id);
   assert.equal(session.step,index,lesson.id);
   session=submitLessonAnswer(lesson,lessonQuestion(session),step.answer,101+index);
   assert.equal(session.phase,'feedback',lesson.id);
   assert.equal(session.completedAt,undefined,lesson.id);
   session=continueLessonSession(lesson,session,102+index);
  }
  assert.equal(session.phase,'complete',lesson.id);
  assert.equal(lessonSessionSummary(lesson,session).correct,lesson.steps.length,lesson.id);
 }
});

test('skipping familiar sounds starts at word forms without inventing completion',()=>{
 const skipped=skipLesson(guidedLessons,{},'pali-sounds',100);
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped).id,'pali-language-map');
 assert.equal(followingLesson(guidedLessons,'pali-sounds',skipped).id,'pali-language-map');
 assert.equal(followingLesson(guidedLessons,'pali-language-map',skipped).id,'pali-sentence');
 const row=lessonCourseProgress(guidedLessons,{}, {},skipped).find(row=>row.lesson.id==='pali-sounds');
 assert.equal(row.skipped,true);assert.equal(row.completed,false);assert.equal(row.submitted,0);
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,restoreLesson(skipped,'pali-sounds')).id,'pali-sounds');
});

test('all units may be skipped and any one can be included again',()=>{
 const skipped=guidedLessons.reduce((map,lesson)=>skipLesson(guidedLessons,map,lesson.id,100),{});
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped),null);
 const restored=restoreLesson(skipped,'pali-relative-clauses');
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,restored).id,'pali-relative-clauses');
 assert.equal(lessonCourseProgress(guidedLessons,{}, {},restored).filter(row=>row.completed).length,0);
});

for(const {published,total,active,nextUnfinished} of [
 {published:published14,total:14,active:12,nextUnfinished:'pali-language-map'},
 {published:published30,total:30,active:27,nextUnfinished:null}
]){
 test('the published '+total+'-unit course retains saved attempts and history while counting only active language units',()=>{
  assert.equal(published.lessons.length,total);
  const stored=freeze({
   lessonSessions:Object.fromEntries(published.lessons.map(lesson=>[lesson.id,lesson.paused])),
   lessonHistory:Object.fromEntries(published.lessons.map(lesson=>[lesson.id,[lesson.completed]])),
   lessonSkipped:Object.fromEntries(published.lessons.map(lesson=>[lesson.id,lesson.skipped]))
  }),before=copy(stored);
  for(const saved of published.lessons){
   const lesson=guidedLessons.find(item=>item.id===saved.id);
   if(retiredIds.has(saved.id)){assert.equal(lesson,undefined,saved.id);continue}
   assert.ok(lesson,saved.id);assert.equal(lesson.version,saved.version,saved.id);
   assert.deepEqual(lesson.steps.map(step=>step.id),saved.stepIds||saved.steps.map(step=>step.id),saved.id);
   if(saved.steps)assert.deepEqual(lesson.steps.map(({id,question,choices,answer})=>({id,question,choices,answer})),saved.steps,saved.id+' published questions');
   assert.deepEqual(normalizeLessonSession(lesson,saved.paused),saved.paused,saved.id+' paused');
   assert.deepEqual(normalizeLessonSession(lesson,saved.completed),saved.completed,saved.id+' completed');
   if(saved.feedback)assert.deepEqual(normalizeLessonSession(lesson,saved.feedback),saved.feedback,saved.id+' feedback');
  }
  const progress=lessonCourseProgress(guidedLessons,{},stored.lessonHistory);
  assert.equal(progress.length,27);
  assert.equal(progress.filter(row=>row.completed).length,active);
  assert.ok(progress.every(row=>!retiredIds.has(row.lesson.id)));
  assert.equal(recommendedLesson(guidedLessons,{},stored.lessonHistory,'pali-background').id,nextUnfinished||'pali-sounds');
  assert.deepEqual(stored,before,'routing preserves even the retired records');
 });

 test('skips from the published '+total+'-unit course stay stored and apply only to active units',()=>{
  const skipped=freeze(Object.fromEntries(published.lessons.map(lesson=>[lesson.id,lesson.skipped]))),before=copy(skipped);
  const progress=lessonCourseProgress(guidedLessons,{}, {},skipped);
  assert.equal(progress.filter(row=>row.skipped).length,active);
  assert.equal(progress.filter(row=>row.completed).length,0);
  assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped)?.id||null,nextUnfinished);
  for(const saved of published.lessons){
   const sessions=freeze({[saved.id]:saved.paused});
   if(retiredIds.has(saved.id)){
    assert.equal(recommendedLesson(guidedLessons,sessions,{},saved.id,skipped)?.id||null,nextUnfinished);
    assert.equal(followingLesson(guidedLessons,saved.id,skipped),null);
    continue;
   }
   const restored=restoreLesson(skipped,saved.id);
   assert.equal(recommendedLesson(guidedLessons,sessions,{},saved.id,restored).id,saved.id);
   assert.deepEqual(lessonCourseProgress(guidedLessons,sessions,{},restored).find(row=>row.lesson.id===saved.id).session,saved.paused);
  }
  assert.deepEqual(skipped,before);
 });
}

test('a saved historical lesson preference cannot resume questions or count toward course progress',()=>{
 const retired=published30.lessons.filter(lesson=>retiredIds.has(lesson.id));
 assert.equal(retired.length,3);
 const stored=freeze({
  lessonSessions:Object.fromEntries(retired.map(lesson=>[lesson.id,lesson.paused])),
  lessonHistory:Object.fromEntries(retired.map(lesson=>[lesson.id,[lesson.completed]])),
  lessonSkipped:Object.fromEntries(retired.map(lesson=>[lesson.id,lesson.skipped]))
 }),before=copy(stored);
 const progress=lessonCourseProgress(guidedLessons,stored.lessonSessions,stored.lessonHistory,stored.lessonSkipped);
 assert.equal(progress.length,27);
 assert.ok(progress.every(row=>!row.completed&&!row.skipped&&row.submitted===0&&row.session===null));
 const activePaused=published30.lessons.find(lesson=>lesson.id==='pali-sentence');
 const mixedSessions={...stored.lessonSessions,[activePaused.id]:activePaused.paused};
 const allSkipped=guidedLessons.reduce((map,lesson)=>skipLesson(guidedLessons,map,lesson.id,100),stored.lessonSkipped);
 for(const id of retiredIds){
  assert.equal(recommendedLesson(guidedLessons,stored.lessonSessions,stored.lessonHistory,id,stored.lessonSkipped).id,'pali-sounds');
  assert.equal(recommendedLesson(guidedLessons,mixedSessions,stored.lessonHistory,id,stored.lessonSkipped).id,activePaused.id);
  assert.equal(recommendedLesson(guidedLessons,stored.lessonSessions,stored.lessonHistory,id,allSkipped),null);
  assert.equal(followingLesson(guidedLessons,id,stored.lessonSkipped),null);
  assert.deepEqual(skipLesson(guidedLessons,stored.lessonSkipped,id,200),stored.lessonSkipped);
 }
 assert.deepEqual(stored,before);
});

test('optional depth has readable notes, sourced examples and compact comparable tables',()=>{
 let enriched=0;
 for(const lesson of guidedLessons)for(const step of lesson.steps){
  if(!(step.studyNotes?.length||step.examples?.length||step.table))continue;
  enriched++;
  assert.ok(step.sources?.length||lesson.sources?.length,lesson.id+' '+step.id);
  for(const note of step.studyNotes||[])assert.ok(typeof note==='string'&&note.trim());
  for(const example of step.examples||[]){
   assert.ok(typeof example.pali==='string'&&example.pali.trim());
   assert.ok(typeof example.meaning==='string'&&example.meaning.trim());
  }
  if(step.table){
   const {caption,columns,rows,paliColumns=[]}=step.table;
   assert.ok(caption&&columns.length>=2&&columns.length<=3&&rows.length);
   for(const row of rows){assert.equal(row.length,columns.length);assert.ok(row.every(cell=>typeof cell==='string'&&cell.trim()))}
   assert.ok(paliColumns.every(index=>Number.isInteger(index)&&index>=0&&index<columns.length));
  }
 }
 assert.ok(enriched>=16,'each new unit should contribute optional depth');
});
