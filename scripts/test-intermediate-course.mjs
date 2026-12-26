import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {intermediateLessons,intermediateChapters,intermediateExercises} from '../pali/study/intermediate-course-data.js';
import {intermediateSources,sourceRevision} from '../pali/study/intermediate-source-excerpts.js';
import {courseStages,intermediateLessonIds,courseTracks,stageForLesson} from '../pali/study/course-outline.js';
import {activeTrack,selectCourseTrack,initializeCourseTrack,trackLessons} from '../pali/study/course-track.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {lessonCourseProgress,followingLesson,skipLesson} from '../pali/study/lesson-course.js';
import {startLessonSession} from '../pali/study/lesson-session.js';
import {readyToSubmit,normalizeTyped,gradeExercise,extendedProgress,nextExtended,selectExtended,submitExtended,advanceExtended,normalizeExtended} from '../pali/study/lesson-extended.js';
import {workshopChapters,workshopExercises} from '../pali/study/intermediate-workshops.js';
import {buildIntermediateBanks,intermediateWordAnchors,reviewedIntermediateTags} from '../pali/study/intermediate-word-banks.js';
const all=[...guidedLessons,...intermediateLessons];
const norm=x=>x.toLowerCase().normalize('NFC').replace(/[‘’“”]/g,"'");
test('foundation remains the same 27 units; intermediate is eight additional ordered units',()=>{
 assert.equal(guidedLessons.length,27);assert.equal(intermediateLessons.length,8);
 assert.deepEqual(intermediateLessons.map(l=>l.id),intermediateLessonIds);
 assert.equal(new Set(all.map(l=>l.id)).size,35);
 assert.deepEqual(trackLessons(all,courseTracks[0]),guidedLessons);
 assert.deepEqual(trackLessons(all,courseTracks[1]),intermediateLessons);
 assert.equal(followingLesson(guidedLessons,guidedLessons.at(-1).id),null);
 for(const l of intermediateLessons)assert.ok(stageForLesson(l.id));
});
test('switching level preserves prior preferences, sessions, skips and history',()=>{
 const f=guidedLessons[4],i=intermediateLessons[3],legacy={lessonId:f.id,lessonSessions:{[f.id]:startLessonSession(f,100)},lessonSkipped:skipLesson(guidedLessons,{},guidedLessons[5].id,120),lessonHistory:{}};
 const state=initializeCourseTrack(structuredClone(legacy));assert.equal(activeTrack(state).id,'foundation');
 selectCourseTrack(state,'intermediate');assert.equal(state.lessonId,null);
 state.lessonId=i.id;state.lessonSessions[i.id]=startLessonSession(i,200);
 selectCourseTrack(state,'foundation');assert.equal(state.lessonId,f.id);
 assert.deepEqual(state.lessonSessions[f.id],legacy.lessonSessions[f.id]);assert.deepEqual(state.lessonSkipped,legacy.lessonSkipped);
 selectCourseTrack(state,'intermediate');assert.equal(state.lessonId,i.id);
 assert.equal(lessonCourseProgress(trackLessons(all,activeTrack(state)),state.lessonSessions).length,8);
 assert.deepEqual(state.lessonSessions[i.id],startLessonSession(i,200));
 assert.equal(activeTrack({lessonId:i.id}).id,'intermediate');
});
test('all eight substantive chapters, 24 questions and 48 exercises cite attested source excerpts',()=>{
 assert.match(sourceRevision,/^[a-f0-9]{40}$/);const ids=new Set();
 for(const l of intermediateLessons){
  const c=intermediateChapters[l.id];assert.ok(c.paragraphs.join(' ').split(/\s+/).length>=120,l.id);
  assert.equal(l.pali,intermediateSources[l.sourceSegment].pi);assert.equal(l.translation,intermediateSources[l.sourceSegment].en);
  assert.ok(c.table[3].length>=6);
  for(const [form,,,ref] of c.table[3])assert.ok(norm(intermediateSources[ref].pi).includes(norm(form)),ref+' '+form);
  assert.equal(l.steps.length,3);
  for(const q of l.steps){assert.ok(q.choices.includes(q.answer));assert.ok(q.explanation&&q.teaching.length);assert.equal(q.prompt,intermediateSources[q.sourceSegment].pi);}
  const exercises=intermediateExercises[l.id];assert.equal(exercises.length,6);assert.deepEqual(exercisesFor(l).slice(0,6),exercises);
  assert.deepEqual([...new Set(exercises.map(x=>x.kind))].sort(),['build','compare','compose','match','type']);
  for(const e of exercises){
   assert.ok(!ids.has(e.id));ids.add(e.id);
   assert.ok(norm(intermediateSources[e.ref].pi).includes(norm(e.quote)),e.id);
   if(e.kind==='build'){assert.ok(readyToSubmit(e,e.blanks.map(b=>b.answer)));assert.equal(normalizeTyped(e.blanks.map(b=>b.answer).join(' ')),normalizeTyped(e.quote.replaceAll(',','')));}
   if(e.kind==='type')assert.ok(e.quote.includes(e.answers[0]));
   if(e.kind==='match'){assert.equal(new Set(e.pairs.map(p=>p[1])).size,e.pairs.length);for(const [f] of e.pairs)assert.ok(norm(e.quote).includes(norm(f)),e.id+' '+f)}
   if(e.kind==='compose'||e.kind==='compare')assert.ok(e.checks.length>=2);if(e.kind==='compare')assert.ok(e.model,e.id);
  }
 }
 assert.equal(ids.size,48);
});
test('expanded word banks use verified occurrences and explicitly reviewed paradigm cells',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));
 globalThis.fetch=async input=>new Response(await readFile(resolve(root,String(input).split('?')[0].replace(/^\//,''))));
 const {openStudy}=await import('../assets/pali-db.js');
 const {curriculum}=await import('../pali/study/curriculum.js');
 const db=await openStudy(),plan=await curriculum(db,db.lines),banks=buildIntermediateBanks(db,plan);
 assert.equal(banks.size,8);let linked=0,exact=0,rows=0;
 for(const [id,b] of banks){
  assert.equal(b.rows.length,intermediateWordAnchors[id].length,id);assert.deepEqual(b.missing,[],id);
  for(const row of b.rows){assert.ok(row.line.tokens.some(t=>t.text===row.surface));rows++;if(row.exact){exact++;const key=Object.keys(reviewedIntermediateTags).find(k=>norm(k)===norm(row.ref+'|'+row.surface));assert.equal(row.exact.tag,reviewedIntermediateTags[key]);assert.ok(plan.byId.has(row.exact.choiceId));assert.ok(row.exact.variants.some(v=>normalizeTyped(v)===normalizeTyped(row.surface)));}if(row.word){assert.ok(plan.byId.has(row.word.id));linked++}}
 }
 assert.equal(rows,88);assert.ok(linked>=65);assert.ok(exact>=40);console.log('Intermediate vocabulary links: '+linked+' / '+rows+'; exact form anchors: '+exact+'; distinct shared skills: '+new Set([...banks.values()].flatMap(b=>b.items.map(x=>x.id))).size);
});
test('eight morphology workshops add forty graded or self-reviewed source-grounded tasks',()=>{
 const ids=new Set();
 for(const l of intermediateLessons){
  const c=workshopChapters[l.id],tasks=workshopExercises[l.id];
  assert.ok(c.paragraphs.join(' ').split(/\s+/).length>=120,l.id);
  for(const [form,,,ref] of c.table[3])assert.ok(norm(intermediateSources[ref].pi).includes(norm(form)),ref+' '+form);
  assert.deepEqual(exercisesFor(l).slice(6),tasks);
  assert.equal(exercisesFor(l).length,11);
  assert.deepEqual(tasks.map(t=>t.kind),['cloze','match','order','type','compare']);
  for(const task of tasks){
   assert.ok(!ids.has(task.id));ids.add(task.id);
   assert.equal(task.ref,task.refs[0]);
   assert.ok(task.refs.every(ref=>intermediateSources[ref]?.pi),task.id);
   const full=task.refs.map(ref=>intermediateSources[ref].pi).join('\n');
   assert.ok(full.includes(task.quote),task.id);
   if(task.kind==='cloze'){
    let rebuilt=task.stimulus;
    for(const [i,b] of task.blanks.entries()){assert.ok(rebuilt.includes('['+(i+1)+']'));rebuilt=rebuilt.replaceAll('['+(i+1)+']',b.answer);}
    assert.equal(rebuilt,full);assert.equal(gradeExercise(task,task.blanks.map(b=>b.answer)),true);
    assert.equal(gradeExercise(task,task.blanks.map(()=> 'incorrect')),false);
   }else if(task.kind==='match'){
    assert.equal(new Set(task.pairs.map(p=>p[0])).size,task.pairs.length);assert.equal(new Set(task.pairs.map(p=>p[1])).size,task.pairs.length);
    for(const [f] of task.pairs)assert.ok(full.includes(f),f);
    assert.equal(gradeExercise(task,task.pairs.map((_,i)=>i)),true);
   }else if(task.kind==='order'){
    assert.equal(task.parts.join(' '),task.quote);
    assert.equal(gradeExercise(task,task.parts.map((_,i)=>i)),true);
    assert.equal(gradeExercise(task,task.parts.map((_,i)=>i).reverse()),false);
   }else if(task.kind==='type'){
    assert.ok(full.includes(task.stimulus));assert.ok(task.answers.length>1);assert.equal(gradeExercise(task,task.answers[0]),true);
   }else{
    assert.equal(task.model,task.refs.map(ref=>intermediateSources[ref].en).join('\n'));
    assert.ok(task.model.trim().length>40&&task.checks.length>=3,task.id);
    assert.equal(gradeExercise(task,'My independent translation'),null);
   }
  }
 }
 assert.equal(ids.size,40);
});
test('existing intermediate extended records retain exact IDs, answers and mastery when workshop tasks are appended',()=>{
 for(const lesson of intermediateLessons){
  const old=intermediateExercises[lesson.id];
  const response=e=>e.kind==='build'?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:e.kind==='match'?e.pairs.map((_,i)=>i):'My own translation';
  const results=Object.fromEntries(old.map(e=>[e.id,{response:response(e),correct:gradeExercise(e,response(e)),attempts:1,assisted:false,...(e.kind==='compare'||e.kind==='compose'?{reviewed:true}:{})}]));
  const raw={version:1,results,active:null};
  const normalized=normalizeExtended(lesson,raw);
  assert.deepEqual(normalized.results,results);
  let session={phase:'complete',extended:normalized};
  const progress=extendedProgress(lesson,session);
  assert.equal(progress.total,11);assert.equal(progress.remaining.length,5);
  assert.equal(progress.correct,3);assert.equal(progress.reviewed,3);
  assert.deepEqual(progress.remaining,workshopExercises[lesson.id].map(e=>e.id));
  session=nextExtended(lesson,session);
  const cloze=workshopExercises[lesson.id][0];assert.equal(session.extended.active.id,cloze.id);
  session=submitExtended(lesson,selectExtended(lesson,session,cloze.blanks.map(b=>b.answer)));
  assert.equal(session.extended.results[cloze.id].correct,true);
  session=advanceExtended(lesson,session);
  assert.equal(extendedProgress(lesson,session).remaining.length,4);
  for(const [id,r] of Object.entries(results))assert.deepEqual(session.extended.results[id],r);
 }
});
