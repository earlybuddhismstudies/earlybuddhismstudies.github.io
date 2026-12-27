import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {chapterText} from '../pali/study/lesson-chapter-text.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession,revealLessonHelp} from '../pali/study/lesson-session.js';
import {chapterPracticeProgress,nextChapterReview,selectChapterReview,assistChapterReview,submitChapterReview} from '../pali/study/lesson-mastery.js';

function firstRound(lesson,miss=new Set(),help=new Set()){
 let session=startLessonSession(lesson,100);
 for(const step of lesson.steps){
  session=lessonQuestion(session);
  if(help.has(step.id))session=revealLessonHelp(session);
  session=submitLessonAnswer(lesson,session,miss.has(step.id)?step.choices.find(c=>c!==step.answer):step.answer,{now:200,completed:0});
  session=continueLessonSession(lesson,session,300);
 }
 return session;
}
const reload=(lesson,session)=>normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));
const lesson=guidedLessons[0], [a,b]=lesson.steps;

test('all active course units have substantive connective prose in addition to original source-based teaching',()=>{
 assert.deepEqual(Object.keys(chapterText).sort(),guidedLessons.map(l=>l.id).sort());
 for(const l of guidedLessons){
  assert.ok(chapterText[l.id].length>=3,l.id);
  assert.ok(chapterText[l.id].join(' ').split(/\s+/).length>=120,l.id);
  assert.ok(l.steps.every(s=>s.teaching.length&&s.explanation&&(s.sources?.length||l.sources?.length||l.sourceUrl)),l.id);
 }
});
test('correct unaided initial questions require no repeat; wrong and assisted questions recur after other work',()=>{
 let session=firstRound(lesson,new Set([a.id]),new Set([b.id]));
 let completed=10;const now=()=>({now:1000000,completed});
 const first=structuredClone(session.answers);
 assert.deepEqual(chapterPracticeProgress(lesson,session).remaining,[a.id,b.id]);
 session=nextChapterReview(lesson,session,now());assert.equal(session.review.active.id,a.id);
 session=assistChapterReview(lesson,selectChapterReview(lesson,session,a.answer));
 session=submitChapterReview(lesson,reload(lesson,session),false,now());assert.equal(session.review.active.phase,'feedback');
 assert.deepEqual(chapterPracticeProgress(lesson,session).remaining,[a.id,b.id]);
 session=nextChapterReview(lesson,reload(lesson,session),now());assert.equal(session.review.active.id,b.id);
 completed++;session=submitChapterReview(lesson,selectChapterReview(lesson,session,b.answer),false,now());
 assert.deepEqual(chapterPracticeProgress(lesson,session).remaining,[a.id]);
 session=nextChapterReview(lesson,session,now());assert.equal(session.review.active,null);
 assert.deepEqual(chapterPracticeProgress(lesson,session,now()).waiting,[a.id]);
 completed=session.review.results[a.id].spacing.after;
 session=nextChapterReview(lesson,reload(lesson,session),now());assert.equal(session.review.active.id,a.id);
 completed++;session=submitChapterReview(lesson,selectChapterReview(lesson,session,a.answer),false,now());
 assert.deepEqual(chapterPracticeProgress(lesson,session).remaining,[]);
 session=nextChapterReview(lesson,reload(lesson,session),now());assert.equal(session.review.active,null);
 assert.deepEqual(session.answers,first);assert.equal(session.review.results[a.id].attempts,2);
});
test('review does not overwrite previously completed session shape or certify unsubmitted questions',()=>{
 const session=firstRound(lesson);
 assert.deepEqual(reload(lesson,session),session);
 assert.equal(chapterPracticeProgress(lesson,session).passed,lesson.steps.length);
 assert.equal(chapterPracticeProgress(lesson,startLessonSession(lesson)).passed,0);
 const old=firstRound(lesson,new Set([a.id]));
 assert.equal(reload(lesson,{...old,review:{results:{[a.id]:{selected:'made up',attempts:1}},active:{id:'unknown',phase:'question'}}}).review.active,null);
 assert.deepEqual(chapterPracticeProgress(lesson,old).remaining,[a.id]);
});
