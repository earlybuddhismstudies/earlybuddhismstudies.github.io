import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {guidedLessons,reflectionLessons} from '../pali/study/guided-lessons.js';
import {courseStages,courseLessonIds,stageForLesson} from '../pali/study/course-outline.js';
import {lessonQuestion,startLessonSession,submitLessonAnswer,continueLessonSession,lessonSessionSummary,normalizeLessonSession} from '../pali/study/lesson-session.js';
import {lessonCourseProgress,skipLesson,recommendedLesson,followingLesson,restoreLesson} from '../pali/study/lesson-course.js';

test('the course starts with language background and progresses from foundations to deeper reading',()=>{
 assert.equal(guidedLessons[0].id,'pali-background');
 assert.deepEqual(courseStages.map(stage=>stage.id),['introduction','sounds','sentences','roles','forms','joins','reading','deeper','independent']);
 assert.equal(guidedLessons.length,30);
 assert.equal(guidedLessons.reduce((total,lesson)=>total+lesson.steps.length,0),129);
 assert.equal(new Set(courseLessonIds).size,guidedLessons.length);
 assert.deepEqual(guidedLessons.map(lesson=>lesson.id),courseLessonIds);
 assert.ok(courseLessonIds.indexOf('pali-noun-roles')<courseLessonIds.indexOf('an557-aging'));
 assert.ok(courseLessonIds.indexOf('an557-deeds')<courseLessonIds.indexOf('pali-relative-clauses'));
 assert.ok(courseLessonIds.indexOf('pali-agreement')<courseLessonIds.indexOf('pali-instrumental'));
 assert.ok(courseLessonIds.indexOf('pali-participles')<courseLessonIds.indexOf('pali-absolutives'));
 assert.equal(courseLessonIds.at(-1),'pali-reading-checkpoint');
 assert.deepEqual(courseStages.find(stage=>stage.id==='reading').lessonIds,reflectionLessons.map(lesson=>lesson.id));
 for(const lesson of guidedLessons)assert.ok(stageForLesson(lesson.id));
 assert.equal(stageForLesson('missing'),null);
});

test('short introductory and grammar units complete only after their own last feedback',()=>{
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

test('skipping the familiar sounds stage changes routing without inventing completion',()=>{
 const skipped=skipLesson(guidedLessons,{},'pali-sounds',100);
 assert.equal(followingLesson(guidedLessons,'pali-language-map',skipped).id,'pali-sentence');
 const row=lessonCourseProgress(guidedLessons,{}, {},skipped).find(row=>row.lesson.id==='pali-sounds');
 assert.equal(row.skipped,true);assert.equal(row.completed,false);assert.equal(row.submitted,0);
 assert.equal(followingLesson(guidedLessons,'pali-language-map',restoreLesson(skipped,'pali-sounds')).id,'pali-sounds');
});

test('all units may be skipped and any one can be included again',()=>{
 const skipped=guidedLessons.reduce((map,lesson)=>skipLesson(guidedLessons,map,lesson.id,100),{});
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped),null);
 const restored=restoreLesson(skipped,'pali-relative-clauses');
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,restored).id,'pali-relative-clauses');
 assert.equal(lessonCourseProgress(guidedLessons,{}, {},restored).filter(row=>row.completed).length,0);
});

const published=JSON.parse(readFileSync(new URL('./fixtures/guided-course-20261224.json',import.meta.url)));
test('all fourteen published units retain their saved attempts and completion history',()=>{
 assert.equal(published.lessons.length,14);
 const history={};
 for(const saved of published.lessons){
  const lesson=guidedLessons.find(item=>item.id===saved.id);
  assert.ok(lesson,saved.id);assert.equal(lesson.version,saved.version,saved.id);
  assert.deepEqual(lesson.steps.map(step=>step.id),saved.stepIds,saved.id);
  assert.deepEqual(normalizeLessonSession(lesson,saved.paused),saved.paused,saved.id+' paused');
  assert.deepEqual(normalizeLessonSession(lesson,saved.completed),saved.completed,saved.id+' completed');
  history[saved.id]=[saved.completed];
 }
 const progress=lessonCourseProgress(guidedLessons,{},history);
 assert.equal(progress.filter(row=>row.completed).length,14);
 assert.equal(recommendedLesson(guidedLessons,{},history).id,'pali-language-history');
 assert.deepEqual(Object.keys(history),published.lessons.map(lesson=>lesson.id));
});

test('existing skipped units stay skipped and new units remain available',()=>{
 const skipped=Object.fromEntries(published.lessons.map(lesson=>[lesson.id,lesson.skipped]));
 const progress=lessonCourseProgress(guidedLessons,{}, {},skipped);
 assert.equal(progress.filter(row=>row.skipped).length,14);
 assert.equal(progress.filter(row=>row.completed).length,0);
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped).id,'pali-language-history');
 for(const saved of published.lessons){
  const sessions={[saved.id]:saved.paused};
  const restored=restoreLesson(skipped,saved.id);
  assert.equal(recommendedLesson(guidedLessons,sessions,{},saved.id,restored).id,saved.id);
  assert.deepEqual(lessonCourseProgress(guidedLessons,sessions,{},restored).find(row=>row.lesson.id===saved.id).session,saved.paused);
 }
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
