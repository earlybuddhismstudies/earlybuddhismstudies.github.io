import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {foundationChapters} from '../pali/study/lesson-chapter-foundations.js';
import {exerciseBank,exercisesFor,exerciseSourceUrl} from '../pali/study/lesson-exercise-bank.js';
import {normalizeTyped,normalizeExerciseResponse,readyToSubmit,gradeExercise,normalizeExtended,extendedProgress,nextExtended,selectExtended,assistExtended,submitExtended,advanceExtended,pauseExtended,exerciseOrder} from '../pali/study/lesson-extended.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession} from '../pali/study/lesson-session.js';
import {recommendedLesson} from '../pali/study/lesson-course.js';
import {notes} from '../pali/study/reading-notes.js';

const lesson=id=>guidedLessons.find(l=>l.id===id);
const complete=l=>l.steps.reduce((s,q)=>continueLessonSession(l,submitLessonAnswer(l,lessonQuestion(s),q.answer,20),30),startLessonSession(l,10));
const reload=(l,s)=>normalizeLessonSession(l,JSON.parse(JSON.stringify(s)));
const response=e=>e.kind==='type'?e.answers[0]:e.kind==='compare'?'My independently written attempt':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
const normalizeQuote=s=>s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}]+/gu,' ').trim();
function findSource(ref){
 const exact=notes[ref.replace('–','-')];if(exact?.pi)return exact.pi;
 const [id,part]=ref.split(':'),[startRef,endRef=startRef]=part.split('–'),[chapter,start]=startRef.split('.'),end=endRef.split('.').at(-1);
 // A reviewed reader entry can join adjacent canonical segments.
 function n(s){return Number(s.split('.').at(-1))}
 const entries=Object.entries(notes).filter(([key])=>key.startsWith(id+':'+chapter+'.')).filter(([key])=>{
  const r=key.split(':')[1];const [a,b]=r.split('-');
  const lo=n(a),hi=b?n(b):lo;
  return Number.isFinite(lo)&&Number.isFinite(hi)&&lo<=n(end)&&hi>=n(start);
 });
 return entries.map(([,entry])=>entry.pi).join(' ');
}
test('all 27 units have stable varied exercises with source references and valid answer keys',()=>{
 assert.deepEqual(Object.keys(exerciseBank).sort(),guidedLessons.map(l=>l.id).sort());
 const ids=new Set(),kinds=new Set();
 for(const l of guidedLessons){
  assert.ok(exercisesFor(l).length>=3,l.id);
  for(const e of exercisesFor(l)){
   assert.ok(!ids.has(e.id),e.id);ids.add(e.id);kinds.add(e.kind);
   assert.match(e.ref,/^(mn19|an5\.57):\d+\.\d+(–\d+\.\d+)?$/);
   assert.ok(e.note&&e.prompt&&e.quote);
   assert.match(exerciseSourceUrl(e.ref),/^https:\/\/suttacentral\.net\/(mn19|an5\.57)\/pli\/ms#/);
   assert.ok(readyToSubmit(e,response(e)),e.id);
   assert.equal(gradeExercise(e,response(e)),e.kind==='compare'?null:true,e.id);
   if(e.kind==='type'&&e.language==='pi')assert.ok(normalizeQuote(e.quote).includes(normalizeQuote(e.answers[0])),e.id);
   if(e.kind==='order')assert.equal(normalizeQuote(e.parts.join(' ')),normalizeQuote(e.quote),e.id);
   if(e.kind==='match'){assert.equal(new Set(e.pairs.map(row=>row[1])).size,e.pairs.length,e.id)}
  }
 }
 assert.equal(ids.size,102);assert.deepEqual([...kinds].sort(),['compare','match','order','type']);
});
test('fourteen foundational supplements use cited attested examples, checked against reviewed source notes',()=>{
 assert.equal(Object.keys(foundationChapters).length,14);
 for(const [id,c] of Object.entries(foundationChapters)){
  assert.ok(lesson(id));assert.ok(c.paragraphs.join(' ').split(/\s+/).length>130,id);
  for(const row of c.table[3])assert.ok(normalizeQuote(findSource(row[3])).includes(normalizeQuote(row[0])),id+' '+row[0]+' '+row[3]);
 }
 for(const es of Object.values(exerciseBank))for(const e of es){
  assert.ok(normalizeQuote(findSource(e.ref)).includes(normalizeQuote(e.quote)),e.id+' '+e.ref);
 }
});
test('typed Pāli accepts nasal-sign equivalence and NFC but retains meaningful diacritics',()=>{
 const e=exercisesFor(lesson('pali-sounds')).find(x=>x.id==='sounds-double');
 assert.equal(gradeExercise(e,' KAMMAṂ. '),true);
 assert.equal(gradeExercise(e,'kamaṁ'),false);
 const a=exercisesFor(lesson('pali-sounds'))[0];
 assert.equal(gradeExercise(a,'bhagava'),false);
 assert.equal(gradeExercise(a,'bhagava\u0304'),true);
 assert.equal(normalizeTyped('  Old   age. ','en'),'old age');
});
test('order and matching validate full answers, tolerate interchange of identical pieces, reject invalid values',()=>{
 const o=exercisesFor(lesson('pali-connectives')).find(x=>x.kind==='order');
 assert.equal(gradeExercise(o,[2,1,0,3]),true); // identical repeated yo ca
 assert.equal(gradeExercise(o,[0,3,2,1]),false);
 assert.equal(readyToSubmit(o,[0,0,1,2]),false);
 const m=exercisesFor(lesson('pali-agreement'))[0];
 assert.equal(gradeExercise(m,[0,1,2]),true);
 assert.equal(gradeExercise(m,[1,0,2]),false);
 assert.equal(readyToSubmit(m,[0,0,2]),false);
 assert.deepEqual(normalizeExerciseResponse(m,{0:0,1:1,2:2}),[null,null,null]);
 for(const n of [2,3,4,5])for(let i=0;i<8;i++){
  const order=exerciseOrder(n,i);assert.equal(new Set(order).size,n);assert.notDeepEqual(order,[...order].sort((a,b)=>a-b));
 }
});
test('old completed sessions remain unchanged, additional answers persist across reload, and gaps alone repeat',()=>{
 const l=lesson('pali-sounds'),initial=complete(l),core=structuredClone(initial.answers);
 assert.deepEqual(reload(l,initial),initial);
 let s=nextExtended(l,initial);const a=exercisesFor(l)[0];
 s=selectExtended(l,s,'bhagava');s=reload(l,s);
 assert.equal(s.extended.active.response,'bhagava');
 s=submitExtended(l,s);assert.equal(s.extended.results[a.id].correct,false);
 s=advanceExtended(l,reload(l,s));
 assert.notEqual(s.extended.active.id,a.id);
 const b=exercisesFor(l).find(e=>e.id===s.extended.active.id);
 s=assistExtended(l,selectExtended(l,s,response(b)));s=submitExtended(l,reload(l,s));
 assert.equal(s.extended.results[b.id].assisted,true);
 assert.equal(extendedProgress(l,s).correct,0);
 s=advanceExtended(l,s);
 let limit=20;
 while(s.extended.active&&limit--){const e=exercisesFor(l).find(x=>x.id===s.extended.active.id);s=submitExtended(l,selectExtended(l,s,response(e)));s=advanceExtended(l,reload(l,s));}
 assert.ok(limit>0);assert.equal(extendedProgress(l,s).remaining.length,0);
 assert.deepEqual(s.answers,core);assert.equal(s.extended.results[a.id].attempts,2);assert.equal(s.extended.results[b.id].attempts,2);
});
test('free translation is self-reviewed only after explicit comparison confirmation, never scored',()=>{
 const l=lesson('pali-sentence');let s=nextExtended(l,complete(l));
 while(s.extended.active&&exercisesFor(l).find(e=>e.id===s.extended.active.id).kind!=='compare'){
  const e=exercisesFor(l).find(x=>x.id===s.extended.active.id);s=advanceExtended(l,submitExtended(l,selectExtended(l,s,response(e))));
 }
 const e=exercisesFor(l).find(x=>x.id===s.extended.active.id);assert.equal(e.kind,'compare');
 s=submitExtended(l,selectExtended(l,s,'Another legitimate wording'));
 assert.equal(s.extended.results[e.id].correct,null);
 assert.equal(extendedProgress(l,s).reviewed,0);
 s=reload(l,s);assert.equal(s.extended.active.phase,'feedback');
 s=advanceExtended(l,s);assert.equal(extendedProgress(l,s).reviewed,1);
 assert.equal(extendedProgress(l,s).correct,exercisesFor(l).length-1);
});
test('resuming a paused active exercise does not invalidate historic completion; moving on clears only the active item',()=>{
 const l=guidedLessons[0],s=nextExtended(l,complete(l));
 assert.equal(recommendedLesson(guidedLessons,{[l.id]:reload(l,s)}, {},l.id).id,l.id);
 const paused=pauseExtended(s);assert.deepEqual(paused.answers,s.answers);assert.deepEqual(paused.extended.results,s.extended.results);
 assert.notEqual(recommendedLesson(guidedLessons,{[l.id]:paused},{},l.id).id,l.id);
 const forged=normalizeExtended(l,{version:1,results:{[exercisesFor(l)[0].id]:{response:'wrong',correct:true,attempts:1,assisted:false}},active:{id:'unknown',phase:'question'}});
 assert.equal(Object.values(forged.results)[0].correct,false);assert.equal(forged.active,null);
 assert.equal(normalizeExtended(l,{version:100}),null);
});
