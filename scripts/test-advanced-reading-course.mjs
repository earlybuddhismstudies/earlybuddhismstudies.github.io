import assert from 'node:assert/strict';
import {test} from 'node:test';
import {resolve} from 'node:path';import {readFile} from 'node:fs/promises';import {fileURLToPath} from 'node:url';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {intermediateLessons} from '../pali/study/intermediate-course-data.js';
import {fullReadingLessons,fullReadingChapters,advancedReadingExercises,advancedWordAnchors} from '../pali/study/advanced-course-data.js';
import {advancedSourceTexts,advancedSourceSegments,advancedSourceRevision,advancedSourceBlobs,advancedTranslation} from '../pali/study/advanced-source-texts.js';
import {courseTracks,advancedReadingLessonIds,stageForLesson} from '../pali/study/course-outline.js';
import {activeTrack,initializeCourseTrack,selectCourseTrack,trackLessons} from '../pali/study/course-track.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {startLessonSession} from '../pali/study/lesson-session.js';
import {chooseExtendedExercise,extendedProgress,gradeExercise,selectExtended,submitExtended,advanceExtended,pauseExtended,normalizeExtended} from '../pali/study/lesson-extended.js';
import {buildAdvancedBanks} from '../pali/study/intermediate-word-banks.js';
const all=[...guidedLessons,...intermediateLessons,...fullReadingLessons];
test('third selectable level is independent of the two published levels and their stored records',()=>{
 assert.equal(all.length,43);assert.equal(new Set(all.map(l=>l.id)).size,43);
 assert.deepEqual(courseTracks.map(t=>t.id),['foundation','intermediate','advanced']);
 assert.deepEqual(trackLessons(all,courseTracks[0]),guidedLessons);assert.deepEqual(trackLessons(all,courseTracks[1]),intermediateLessons);
 assert.deepEqual(fullReadingLessons.map(l=>l.id),advancedReadingLessonIds);
 for(const l of fullReadingLessons)assert.ok(stageForLesson(l.id));
 const foundation=guidedLessons[3],intermediate=intermediateLessons[2],advanced=fullReadingLessons[1];
 const state={lessonId:foundation.id,lessonSessions:{[foundation.id]:startLessonSession(foundation,1),[intermediate.id]:startLessonSession(intermediate,2)},lessonSkipped:{[foundation.id]:{version:1,at:1}},lessonHistory:{}};
 const before=structuredClone(state);initializeCourseTrack(state);
 selectCourseTrack(state,'intermediate');state.lessonId=intermediate.id;
 selectCourseTrack(state,'advanced');assert.equal(state.lessonId,null);state.lessonId=advanced.id;
 selectCourseTrack(state,'foundation');assert.equal(state.lessonId,foundation.id);
 selectCourseTrack(state,'intermediate');assert.equal(state.lessonId,intermediate.id);
 selectCourseTrack(state,'advanced');assert.equal(state.lessonId,advanced.id);assert.equal(activeTrack(state).id,'advanced');
 assert.deepEqual(state.lessonSessions,before.lessonSessions);assert.deepEqual(state.lessonSkipped,before.lessonSkipped);assert.deepEqual(state.lessonHistory,before.lessonHistory);
});
test('all 160 main-text segments are covered exactly once by the 23 connected translation tasks',()=>{
 assert.match(advancedSourceRevision,/^[a-f0-9]{40}$/);assert.equal(Object.keys(advancedSourceBlobs).length,8);
 const counts={'an4.170':26,'sn12.15':20,'sn45.8':40,'an5.57':74};
 let total=0,sections=0;
 for(const lesson of fullReadingLessons.slice(0,4)){
  assert.ok(lesson.independentReading);assert.equal(lesson.steps.length,3);
  const name=lesson.sourceSegment.split(':')[0],src=advancedSourceTexts[name],parts=fullReadingChapters[lesson.id];
  assert.equal(src.segments.length,counts[name]);assert.deepEqual(parts.flatMap(p=>p.refs),src.segments.map(r=>r.ref));assert.equal(src.segments.at(-1).ref,src.end);
  assert.deepEqual(lesson.paliParts,src.segments.map(r=>r.pi));assert.equal(lesson.paliParts.length,counts[name]);
  for(const q of lesson.steps){assert.ok(q.choices.includes(q.answer));assert.equal(q.prompt,advancedSourceSegments[q.sourceSegment].pi)}
  const exercises=exercisesFor(lesson);assert.deepEqual(exercises,advancedReadingExercises[lesson.id]);const translations=exercises.filter(e=>e.stage==='full-reading');assert.equal(translations.length,parts.length);
  for(const [i,e] of translations.entries()){
   assert.deepEqual(e.refs,parts[i].refs);assert.equal(e.stimulus,parts[i].rows.map(r=>r.pi).join('\n'));assert.equal(e.model,parts[i].rows.map(r=>r.en).filter(Boolean).join('\n'));assert.ok(e.model.length>12&&e.model.length<2000);assert.ok(e.checks.length>=2);assert.equal(gradeExercise(e,'A translation'),null);
   if(name==='sn45.8'||name==='an5.57')assert.equal(e.support.length,0);else assert.ok(e.support.length);
  }
  assert.equal(exercises.length,parts.length+3);
  const match=exercises[0],analysis=exercises[1],order=exercises[2];
  assert.equal(match.kind,'match');assert.equal(analysis.kind,'analysis');assert.equal(order.kind,'order');
  for(const [form] of match.pairs)assert.ok(match.quote.includes(form),form);
  assert.equal(gradeExercise(match,match.pairs.map((_,i)=>i)),true);
  assert.ok(advancedSourceSegments[order.ref].pi.includes(order.quote));
  assert.equal(gradeExercise(order,order.parts.map((_,i)=>i)),true);
  assert.ok(analysis.model&&analysis.checks.length>=3);assert.equal(gradeExercise(analysis,'My grammatical analysis'),null);
  total+=src.segments.length;sections+=parts.length;
 }
 assert.equal(total,160);assert.equal(sections,23);assert.equal(fullReadingLessons.slice(0,4).flatMap(exercisesFor).length,35);
 const merged=fullReadingChapters['advanced-five-reflections'].find(p=>p.refs.includes('an5.57:6.7'));assert.ok(merged.joined&&merged.model.includes('heir'));
});
test('independent analysis and chosen passage work can be reviewed and resumed without assigning automatic correctness',()=>{
 const l=fullReadingLessons[0],tasks=exercisesFor(l),analysis=tasks.find(e=>e.kind==='analysis'),passage=tasks.filter(e=>e.stage==='full-reading').at(-1);
 let s={phase:'complete'};
 s=chooseExtendedExercise(l,s,analysis.id);assert.equal(s.extended.active.id,analysis.id);
 s=submitExtended(l,selectExtended(l,s,'My own analysis'));assert.equal(s.extended.results[analysis.id].correct,null);
 s=advanceExtended(l,s);assert.equal(s.extended.results[analysis.id].reviewed,true);
 s=pauseExtended(s);s=chooseExtendedExercise(l,s,passage.id);assert.equal(s.extended.active.id,passage.id);
 s=submitExtended(l,selectExtended(l,s,'My own translation'));assert.equal(s.extended.results[passage.id].reviewed,false);
 s=advanceExtended(l,s);s=pauseExtended(s);
 const persisted=normalizeExtended(l,JSON.parse(JSON.stringify(s.extended)));
 assert.equal(persisted.results[analysis.id].reviewed,true);assert.equal(persisted.results[passage.id].reviewed,true);
 assert.equal(extendedProgress(l,s).reviewed,2);
 assert.deepEqual(chooseExtendedExercise(l,s,passage.id),s);
});
test('advanced word bank reuses existing ranked vocabulary and reviewed form skills only',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url));globalThis.fetch=async input=>new Response(await readFile(resolve(root,String(input).split('?')[0].replace(/^\//,''))));
 const {openStudy}=await import('../assets/pali-db.js'),{curriculum}=await import('../pali/study/curriculum.js');const db=await openStudy(),plan=await curriculum(db,db.lines),banks=buildAdvancedBanks(db,plan);let words=0,exact=0,rows=0;
 for(const [id,b] of banks){assert.equal(b.rows.length,advancedWordAnchors[id].length);assert.deepEqual(b.missing,[]);for(const r of b.rows){rows++;if(r.word){words++;assert.ok(plan.byId.has(r.word.id))}if(r.exact){exact++;assert.ok(plan.byId.has(r.exact.choiceId))}}}
 assert.equal(banks.size,8);assert.equal(rows,48);assert.ok(words>=18);assert.ok(exact>=4);console.log('Advanced anchors:',rows,'linked:',words,'exact:',exact);
});

test('four extended reading projects include every main-text segment and verse stanza, with exact repetition provenance',()=>{
 const expected={'mn20':78,'sn36.6':59,'snp1.8':40,'snp3.8':82};
 let segments=0,translations=0,verseTasks=0,repeats=0;
 for(const l of fullReadingLessons.slice(4)){
  const name=l.sourceSegment.split(':')[0],src=advancedSourceTexts[name],parts=fullReadingChapters[l.id],tasks=exercisesFor(l);
  assert.equal(src.segments.length,expected[name]);segments+=src.segments.length;
  assert.deepEqual(parts.flatMap(p=>p.refs),src.segments.map(r=>r.ref));
  assert.deepEqual(l.paliParts,src.segments.map(r=>r.pi));
  assert.equal(src.segments.at(-1).ref,src.end);
  for(const q of l.steps)assert.equal(q.prompt,advancedSourceSegments[q.sourceSegment].pi);
  const ts=tasks.filter(e=>e.stage==='full-reading');translations+=ts.length;
  for(const [i,t] of ts.entries()){
   const p=parts[i];assert.deepEqual(t.refs,p.refs);assert.equal(t.stimulus,p.rows.map(r=>r.pi).join('\n'));
   assert.equal(t.model,p.rows.map(advancedTranslation).filter(Boolean).join('\n'));assert.ok(t.model.length>12&&t.model.length<2000);assert.ok(t.checks.length>=2);
   assert.equal(gradeExercise(t,'translation'),null);
   if(p.rows.every(r=>r.verse))assert.match(t.label,/^Verse translation/);
   for(const [ref,previous] of p.repeats){repeats++;const row=advancedSourceSegments[ref],prior=advancedSourceSegments[previous];assert.equal(row.en,'');assert.equal(row.pi,prior.pi);assert.equal(advancedTranslation(row),prior.en);assert.ok(t.note.includes(previous));}
   if(name==='mn20'||name==='snp3.8')assert.equal(t.support.length,0);
  }
  for(const task of tasks.filter(e=>e.kind==='match')){for(const [form] of task.pairs)assert.ok(task.quote.includes(form),form);assert.equal(gradeExercise(task,task.pairs.map((_,i)=>i)),true);}
  for(const task of tasks.filter(e=>e.kind==='analysis')){assert.ok(task.checks.length>=3);assert.equal(gradeExercise(task,'analysis'),null);}
  const order=tasks.find(e=>e.kind==='order');assert.ok(advancedSourceSegments[order.ref].pi.includes(order.quote));
  verseTasks+=tasks.filter(t=>[l.id+'-verse-syntax',l.id+'-verse-analysis'].includes(t.id)).length;
  if(name.startsWith('snp')){assert.ok(src.segments.every(r=>r.verse));assert.match(l.reference,/^Snp /);}
 }
 assert.equal(segments,259);assert.equal(translations,31);assert.equal(repeats,11);assert.equal(verseTasks,6);
 assert.equal(fullReadingLessons.slice(4).flatMap(exercisesFor).length,49);
});
