import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons,reflectionLessons} from '../pali/study/guided-lessons.js';
import {courseStages,courseLessonIds,stageForLesson} from '../pali/study/course-outline.js';
import {lessonQuestion,startLessonSession,submitLessonAnswer,continueLessonSession,lessonSessionSummary} from '../pali/study/lesson-session.js';
import {lessonCourseProgress,skipLesson,recommendedLesson,followingLesson,restoreLesson} from '../pali/study/lesson-course.js';

test('the course starts with language background and progresses from foundations to deeper reading',()=>{
 assert.equal(guidedLessons[0].id,'pali-background');
 assert.deepEqual(courseStages.map(stage=>stage.id),['introduction','sounds','sentences','forms','reading','deeper']);
 assert.equal(guidedLessons.length,14);
 assert.equal(new Set(courseLessonIds).size,guidedLessons.length);
 assert.deepEqual(guidedLessons.map(lesson=>lesson.id),courseLessonIds);
 assert.ok(courseLessonIds.indexOf('pali-noun-roles')<courseLessonIds.indexOf('an557-aging'));
 assert.ok(courseLessonIds.indexOf('an557-deeds')<courseLessonIds.indexOf('pali-relative-clauses'));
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
 assert.equal(followingLesson(guidedLessons,'pali-transmission',skipped).id,'pali-sentence');
 const row=lessonCourseProgress(guidedLessons,{}, {},skipped).find(row=>row.lesson.id==='pali-sounds');
 assert.equal(row.skipped,true);assert.equal(row.completed,false);assert.equal(row.submitted,0);
 assert.equal(followingLesson(guidedLessons,'pali-transmission',restoreLesson(skipped,'pali-sounds')).id,'pali-sounds');
});

test('all units may be skipped and any one can be included again',()=>{
 const skipped=guidedLessons.reduce((map,lesson)=>skipLesson(guidedLessons,map,lesson.id,100),{});
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,skipped),null);
 const restored=restoreLesson(skipped,'pali-relative-clauses');
 assert.equal(recommendedLesson(guidedLessons,{}, {},undefined,restored).id,'pali-relative-clauses');
 assert.equal(lessonCourseProgress(guidedLessons,{}, {},restored).filter(row=>row.completed).length,0);
});
