import assert from 'node:assert/strict';
import {test} from 'node:test';
import {foundationPractice} from '../pali/study/lesson-foundation-practice.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {notes} from '../pali/study/reading-notes.js';
import {gradeExercise,readyToSubmit,selfReviewedExercise,slottedExercise,normalizeExtended,extendedProgress,chooseExtendedExercise,selectExtended,submitExtended,advanceExtended} from '../pali/study/lesson-extended.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession} from '../pali/study/lesson-session.js';
import {recommendedLesson} from '../pali/study/lesson-course.js';

const lessons=guidedLessons.slice(0,6);
const clean=s=>s.normalize('NFC').toLowerCase().replace(/ṃ/g,'ṁ').replace(/[^\p{L}\p{M}]+/gu,' ').trim();
function source(ref){
 const exact=notes[ref.replace('–','-')];if(exact)return exact.pi;
 const [id,part]=ref.split(':'),[first,last=first]=part.split(/[-–]/),[chapter,start]=first.split('.').map(Number),end=Number(last.split('.').at(-1));
 return Object.entries(notes).filter(([key])=>key.startsWith(id+':'+chapter+'.')).filter(([key])=>{
  const [a,b=a]=key.split(':')[1].split('-');
  return Number(a.split('.').at(-1))<=end&&Number(b.split('.').at(-1))>=start;
 }).map(([,entry])=>entry.pi).join(' ');
}
const answer=e=>slottedExercise(e)?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:selfReviewedExercise(e)?'My own reading':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
const complete=l=>l.steps.reduce((s,q)=>continueLessonSession(l,submitLessonAnswer(l,lessonQuestion(s),q.answer,20),30),startLessonSession(l,10));
const reload=(l,s)=>normalizeLessonSession(l,JSON.parse(JSON.stringify(s)));

test('24 transfer exercises append to the six existing units without replacing their earlier tasks',()=>{
 assert.deepEqual(Object.keys(foundationPractice),lessons.map(l=>l.id));
 const previousCounts=[5,5,6,7,6,7],ids=new Set();
 for(const [i,l] of lessons.entries()){
  const added=foundationPractice[l.id],all=exercisesFor(l);
  assert.equal(added.length,4);assert.equal(all.length,previousCounts[i]+4);
  assert.deepEqual(all.slice(-4),added);
  assert.ok(all.slice(0,-4).every(e=>!e.id.startsWith('foundation-')));
  for(const e of added){
   assert.ok(!ids.has(e.id),e.id);ids.add(e.id);
   assert.ok(readyToSubmit(e,answer(e)),e.id);
   assert.equal(gradeExercise(e,answer(e)),selfReviewedExercise(e)?null:true,e.id);
  }
 }
 assert.equal(ids.size,24);
});

test('every exercise quotation is attested, including every separately cited comparison excerpt',()=>{
 for(const e of Object.values(foundationPractice).flat()){
  assert.ok(clean(source(e.ref)).includes(clean(e.quote)),e.id+' anchor');
  for(const p of e.passages||[]){
   assert.ok(clean(source(p.ref)).includes(clean(p.quote)),e.id+' '+p.ref);
   assert.ok(e.refs.includes(p.ref),e.id+' citation');
  }
  if(e.passages){
   assert.equal(e.stimulus,e.passages.map((p,i)=>(i+1)+'. '+p.quote).join('\n\n'));
   assert.equal(e.quote,e.passages[0].quote);
  }
 }
});

test('all cloze targets are hidden, including repeated particles, and restore the exact source text',()=>{
 for(const e of Object.values(foundationPractice).flat().filter(e=>e.kind==='cloze')){
  let restored=e.stimulus;
  const visible=clean(e.stimulus).split(' ');
  for(const [i,b] of e.blanks.entries()){
   assert.equal(e.stimulus.split('['+(i+1)+']').length-1,1,e.id+' placeholder');
   assert.ok(!visible.includes(clean(b.answer)),e.id+' exposed target '+b.answer);
   restored=restored.replace('['+(i+1)+']',b.answer);
  }
  assert.equal(restored,e.quote,e.id);
  assert.equal(readyToSubmit(e,e.blanks.map(()=>'')),false,e.id);
  const wrong=answer(e);wrong[wrong.length-1]='different';
  assert.equal(gradeExercise(e,wrong),false,e.id);
 }
});

test('spelling repairs retain consonant identity and vowel length while accepting the alternate nasal sign',()=>{
 const es=foundationPractice['pali-sounds'],death=es.find(e=>e.id==='foundation-sounds-repair'),plural=es.find(e=>e.id==='foundation-sounds-long-u');
 assert.equal(gradeExercise(death,'maraṇaṃ'),true);
 assert.equal(gradeExercise(death,'maraṇaṁ'),true);
 assert.equal(gradeExercise(death,'maranaṁ'),false);
 assert.equal(gradeExercise(death,'maraṇam'),false);
 assert.equal(gradeExercise(plural,'bhikkhū'),true);
 assert.equal(gradeExercise(plural,'bhikkhu'),false);
 assert.equal(gradeExercise(plural,'bhikhū'),false);
});

test('new analysis records require explicit self-review and never mark an open response automatically correct',()=>{
 const l=lessons[3],e=foundationPractice[l.id].find(e=>e.kind==='analysis'),base=complete(l);
 let s=chooseExtendedExercise(l,base,e.id);
 s=submitExtended(l,selectExtended(l,s,'The final nasal makes every occurrence an object.'));
 assert.equal(s.extended.results[e.id].correct,null);
 assert.equal(s.extended.results[e.id].reviewed,false);
 s=reload(l,s);assert.equal(s.extended.active.phase,'feedback');
 assert.ok(extendedProgress(l,s).remaining.includes(e.id));
 s=advanceExtended(l,s);
 assert.equal(s.extended.results[e.id].reviewed,true);
 assert.equal(s.extended.results[e.id].correct,null);
 assert.deepEqual(s.answers,base.answers);
 for(const task of Object.values(foundationPractice).flat().filter(selfReviewedExercise)){
  assert.equal(gradeExercise(task,task.model),null,task.id);
  assert.equal(gradeExercise(task,'A different wording'),null,task.id);
 }
});

test('completed historical practice survives the expansion and only the four new tasks remain',()=>{
 for(const l of lessons){
  const base=complete(l),old=exercisesFor(l).filter(e=>!e.id.startsWith('foundation-'));
  const results=Object.fromEntries(old.map(e=>[e.id,{response:answer(e),correct:selfReviewedExercise(e)?null:true,assisted:false,attempts:2,...(selfReviewedExercise(e)?{reviewed:true}:{})}]));
  const historical={...base,extended:{version:1,results,active:null}},restored=reload(l,historical);
  assert.deepEqual(restored.answers,base.answers,l.id);
  assert.deepEqual(normalizeExtended(l,restored.extended).results,results,l.id);
  assert.equal(restored.phase,'complete',l.id);
  assert.deepEqual(extendedProgress(l,restored).remaining,foundationPractice[l.id].map(e=>e.id));
  assert.notEqual(recommendedLesson(guidedLessons,{[l.id]:restored},{},l.id)?.id,l.id);
 }
});
