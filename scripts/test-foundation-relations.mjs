import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {relationsWorkshops,relationsPractice} from '../pali/study/lesson-foundation-relations.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor,exerciseSourceUrl} from '../pali/study/lesson-exercise-bank.js';
import {notes} from '../pali/study/reading-notes.js';
import {gradeExercise,readyToSubmit,selfReviewedExercise,slottedExercise,normalizeExtended,extendedProgress,chooseExtendedExercise,selectExtended,submitExtended,advanceExtended} from '../pali/study/lesson-extended.js';
import {normalizeLessonSession} from '../pali/study/lesson-session.js';
import {lessonCourseProgress,recommendedLesson} from '../pali/study/lesson-course.js';

const expected=['pali-pronouns','pali-instrumental','pali-genitive','pali-person-tense'];
const lessons=expected.map(id=>guidedLessons.find(lesson=>lesson.id===id));
const exercises=Object.values(relationsPractice).flat();
const examples=Object.values(relationsWorkshops).flatMap(workshop=>workshop.sections.flatMap(section=>section.examples||[]));
const history=JSON.parse(readFileSync(new URL('./fixtures/guided-course-30-unit-history.json',import.meta.url),'utf8'));
const historical=id=>history.lessons.find(lesson=>lesson.id===id);
const clone=value=>JSON.parse(JSON.stringify(value));
const reload=(lesson,session)=>normalizeLessonSession(lesson,clone(session));
const nonempty=(value,label)=>assert.ok(typeof value==='string'&&value.trim(),label+' must contain text');
const tokens=value=>value.normalize('NFC').toLowerCase().replace(/ṃ/g,'ṁ').match(/[\p{L}\p{M}]+/gu)||[];
const task=id=>{const exercise=exercises.find(item=>item.id===id);assert.ok(exercise,'Missing task '+id);return exercise;};

// Precise first segment of the joined reader unit. This is the same offline
// Bilara fixture as test-foundation-lesson-data.mjs (AN 5.57 Pāli blob
// 3168502b2f9d1f0ce7a6d6249b4396f4bce51191). A citation to 1.8 must not borrow 1.9.
const separateSegments={'an5.57:1.8':'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—'};
function source(ref){
 const exact=notes[ref.replace('–','-')]?.pi||separateSegments[ref];
 if(exact)return exact;
 const match=/^([^:]+):(\d+)\.(\d+)[-–](?:(\d+)\.)?(\d+)$/.exec(ref);
 assert.ok(match,'No reviewed source for '+ref);
 const [,discourse,chapter,start,endChapter=chapter,end]=match;
 assert.equal(endChapter,chapter,'Only a continuous same-chapter range is used here');
 assert.ok(Number(end)>=Number(start),'Source range must run forward');
 return Array.from({length:Number(end)-Number(start)+1},(_,i)=>source(discourse+':'+chapter+'.'+(Number(start)+i))).join(' ');
}

// Independent expected keys for the 13 assessed tasks, rather than obtaining
// the submitted form from each task's own answer field.
const keys={
 'relations-pronouns-new-thought':'ayaṁ nekkhammavitakko',
 'relations-pronouns-speaker-listeners':['vo','amhākaṁ'],
 'relations-pronouns-contextual-links':[0,1,2],
 'relations-instrumental-event-map':[0,1,2,3],
 'relations-instrumental-reviewers':['itthiyā','purisena'],
 'relations-instrumental-opened-path':['vivaṭo','mayā','khemo','maggo'],
 'relations-genitive-spoken-words':'bhagavato',
 'relations-genitive-contrasting-groups':['akusalānaṁ','dhammānaṁ','kusalānaṁ','dhammānaṁ'],
 'relations-genitive-dependencies':[0,1,2],
 'relations-verbs-narrative-sequence':[0,1,2],
 'relations-verbs-plural-future-pair':['karissanti','bhavissantī'],
 'relations-verbs-first-person-past':'addasaṁ',
 'relations-cumulative-inheritance':['yaṁ','karissanti','vā','vā','tassa','dāyādā','bhavissantī']
};
const previousIds={
 'pali-pronouns':['pron-subject','pron-demonstrative','pron-person','pron-my-mind','prod-pronouns-mind'],
 'pali-instrumental':['instr-tool','instr-agent','instr-channels','instr-agents','prod-instrumental-actions'],
 'pali-genitive':['gen-owner','gen-mind','gen-plural','gen-purpose','prod-genitive-inclination'],
 'pali-person-tense':['tense-identify','tense-present','tense-past','tense-future','tense-plural-future','prod-person-past-plural','prod-person-future']
};
const oldAnswer=exercise=>slottedExercise(exercise)?exercise.blanks.map(blank=>blank.answer):exercise.kind==='type'?exercise.answers[0]:selfReviewedExercise(exercise)?'My earlier independently reviewed reading':Array.from({length:exercise.kind==='order'?exercise.parts.length:exercise.pairs.length},(_,i)=>i);

test('four substantive workshops extend the next existing Foundation chapters',()=>{
 assert.deepEqual(Object.keys(relationsWorkshops),expected);
 assert.deepEqual(Object.keys(relationsPractice),expected);
 assert.deepEqual(guidedLessons.slice(6,10).map(lesson=>lesson.id),expected);
 for(const lesson of lessons){
  const workshop=relationsWorkshops[lesson.id];
  assert.equal(lesson.version,historical(lesson.id).version,lesson.id+' keeps its saved version');
  assert.deepEqual(lesson.steps.map(step=>step.id),historical(lesson.id).steps.map(step=>step.id),lesson.id+' keeps its original assessment IDs');
  nonempty(workshop.title,lesson.id+'.title');
  nonempty(workshop.takeaway,lesson.id+'.takeaway');
  assert.ok(workshop.paragraphs.length,lesson.id+' needs an introduction');
  workshop.paragraphs.forEach(paragraph=>nonempty(paragraph,lesson.id+'.introduction'));
  assert.equal(workshop.sections.length,3,lesson.id+' has three worked-reading sections');
  for(const section of workshop.sections){
   nonempty(section.title,lesson.id+'.section.title');
   assert.ok(section.paragraphs.length,lesson.id+' needs explanatory prose');
   section.paragraphs.forEach(paragraph=>nonempty(paragraph,lesson.id+'.section.paragraph'));
   assert.ok(section.refs?.length,lesson.id+' needs section citations');
   assert.equal(new Set(section.refs).size,section.refs.length,lesson.id+' has no duplicate section citations');
   section.refs.forEach(ref=>nonempty(source(ref),ref));
   for(const example of section.examples||[])assert.ok(section.refs.includes(example.ref),example.ref+' belongs among its section sources');
  }
 }
});

test('all 24 worked examples preserve the exact wording of the reviewed source',()=>{
 assert.equal(examples.length,24);
 assert.ok(notes['an5.57:1.8-9'].pi.startsWith(separateSegments['an5.57:1.8']+' '));
 for(const example of examples){
  nonempty(example.pali,example.ref+'.pali');
  nonempty(example.gloss,example.ref+'.gloss');
  nonempty(example.note,example.ref+'.note');
  assert.ok(source(example.ref).includes(example.pali),example.ref+' must attest the exact excerpt: '+example.pali);
 }
});

test('18 stable new tasks append to the prior practice, with 13 assessed and five self-reviewed',()=>{
 assert.equal(exercises.length,18);
 assert.equal(new Set(exercises.map(exercise=>exercise.id)).size,18);
 assert.equal(exercises.filter(selfReviewedExercise).length,5);
 assert.equal(exercises.filter(exercise=>!selfReviewedExercise(exercise)).length,13);
 assert.deepEqual(exercises.filter(exercise=>!selfReviewedExercise(exercise)).map(exercise=>exercise.id).sort(),Object.keys(keys).sort());
 for(const lesson of lessons){
  const added=relationsPractice[lesson.id],all=exercisesFor(lesson);
  assert.deepEqual(all.slice(0,-added.length).map(exercise=>exercise.id),previousIds[lesson.id],lesson.id+' preserves the prior task order and IDs');
  assert.deepEqual(all.slice(-added.length),added,lesson.id+' appends the new tasks');
  assert.equal(new Set(all.map(exercise=>exercise.id)).size,all.length,lesson.id+' has no colliding IDs');
 }
});

test('task excerpts and every separately numbered passage are exactly attested',()=>{
 for(const exercise of exercises){
  nonempty(exercise.prompt,exercise.id+'.prompt');
  nonempty(exercise.note,exercise.id+'.note');
  assert.ok(source(exercise.ref).includes(exercise.quote),exercise.id+' exact anchor quotation');
  for(const passage of exercise.passages||[]){
   assert.ok(source(passage.ref).includes(passage.quote),exercise.id+' exact excerpt at '+passage.ref);
   assert.ok(exercise.refs.includes(passage.ref),exercise.id+' preserves each separate citation');
  }
  if(exercise.passages){
   assert.equal(exercise.quote,exercise.passages[0].quote,exercise.id+' does not fabricate a continuous quotation');
   assert.deepEqual(exercise.refs,[...new Set(exercise.passages.map(passage=>passage.ref))]);
   assert.equal(exercise.stimulus,exercise.passages.map((passage,i)=>(i+1)+'. '+passage.quote).join('\n\n'),exercise.id+' visibly separates the excerpts');
  }
 }
 const narrative=task('relations-verbs-narrative-sequence');
 assert.equal(narrative.quote,['mn19:1.2','mn19:1.3','mn19:1.4','mn19:1.5'].map(ref=>notes[ref].pi).join(' '),'The continuous narrative retains the intervening direct address');
});

test('all citations point to canonical source anchors, including joined reader units and ranges',()=>{
 const refs=new Set([
  ...Object.values(relationsWorkshops).flatMap(workshop=>workshop.sections.flatMap(section=>section.refs)),
  ...exercises.flatMap(exercise=>[exercise.ref,...(exercise.refs||[])])
 ]);
 for(const ref of refs){
  nonempty(source(ref),ref);
  const [discourse,segment]=ref.split(':'),url=new URL(exerciseSourceUrl(ref));
  assert.equal(url.origin,'https://suttacentral.net');
  assert.equal(url.pathname,'/'+discourse+'/pli/ms');
  assert.equal(url.hash,'#'+segment.split(/[-–]/)[0],ref+' must use the first canonical segment anchor');
 }
});

test('cloze blanks hide every occurrence of their target and reconstruct the exact source',()=>{
 const clozes=exercises.filter(exercise=>exercise.kind==='cloze');
 assert.equal(clozes.length,5);
 for(const exercise of clozes){
  let restored=exercise.stimulus;
  const visible=tokens(exercise.stimulus),quoted=tokens(exercise.quote);
  assert.equal([...exercise.stimulus.matchAll(/\[\d+\]/g)].length,exercise.blanks.length,exercise.id+' has no extra placeholders');
  for(const [i,blank] of exercise.blanks.entries()){
   const placeholder='['+(i+1)+']',target=tokens(blank.answer).join(' ');
   nonempty(blank.cue,exercise.id+'.cue');
   assert.equal(exercise.stimulus.split(placeholder).length-1,1,exercise.id+' placeholder '+placeholder);
   assert.ok(!visible.includes(target),exercise.id+' must not expose '+blank.answer+' elsewhere in the source line');
   assert.equal(quoted.filter(token=>token===target).length,exercise.blanks.filter(item=>tokens(item.answer).join(' ')===target).length,exercise.id+' masks every identical occurrence of '+blank.answer);
   restored=restored.replace(placeholder,blank.answer);
  }
  assert.equal(restored,exercise.quote,exercise.id+' reconstructs punctuation, spacing and printed forms');
 }
 const cumulative=task('relations-cumulative-inheritance');
 assert.equal(cumulative.blanks.length,7,'The cumulative task integrates seven forms');
 assert.equal(cumulative.blanks.filter(blank=>blank.answer==='vā').length,2,'Both alternative particles must be recalled');
 const genitives=task('relations-genitive-contrasting-groups');
 assert.equal(genitives.blanks.filter(blank=>blank.answer==='dhammānaṁ').length,2,'Both agreeing genitive groups must be recalled');
});

test('all independent answer keys pass and incomplete or wrong assessed responses do not pass',()=>{
 for(const [id,key] of Object.entries(keys)){
  const exercise=task(id),response=clone(key);
  assert.equal(readyToSubmit(exercise,response),true,id);
  assert.equal(gradeExercise(exercise,response),true,id);
  assert.equal(readyToSubmit(exercise,Array.isArray(response)?[]:''),false,id+' blocks an empty submission');
  assert.equal(gradeExercise(exercise,Array.isArray(response)?[]:''),null,id+' does not score an incomplete response');
  if(slottedExercise(exercise)){
   assert.deepEqual(exercise.blanks.map(blank=>blank.answer),key,id+' keeps the independently checked forms');
   for(let i=0;i<response.length;i++){
    const incomplete=response.slice();incomplete[i]='';
    assert.equal(readyToSubmit(exercise,incomplete),false,id+' requires slot '+(i+1));
    const wrong=response.slice();wrong[i]='different';
    assert.equal(gradeExercise(exercise,wrong),false,id+' checks slot '+(i+1));
   }
  }else if(exercise.kind==='match'){
   const wrong=response.slice();[wrong[0],wrong[1]]=[wrong[1],wrong[0]];
   assert.equal(readyToSubmit(exercise,wrong),true,id+' wrong permutation is a complete answer');
   assert.equal(gradeExercise(exercise,wrong),false,id+' rejects mismatched roles');
   assert.equal(new Set(exercise.pairs.map(pair=>pair[1])).size,exercise.pairs.length,id+' gives distinct matching choices');
   const supplied=(exercise.passages||[{quote:exercise.quote}]).map(passage=>passage.quote);
   for(const [form] of exercise.pairs)assert.ok(supplied.some(quote=>quote.includes(form)),id+' attests the displayed form '+form);
  }else{
   assert.ok(exercise.quote.includes(key),id+' asks for a form actually present in the excerpt');
   assert.equal(gradeExercise(exercise,'different'),false,id);
  }
 }
 const build=task('relations-instrumental-opened-path');
 assert.equal(keys[build.id].join(' '),build.quote,'The constrained build restores its attested model');
 assert.equal(build.stimulusLanguage,'en');
 assert.match(build.note,/another grammatical Pāli order may also be possible/i);
});

test('typed Pāli accepts Unicode and nasal equivalents while preserving meaningful contrasts',()=>{
 const decorate=value=>' “'+value.toUpperCase().replace(/ṁ/g,'ṃ').normalize('NFD')+'.” ';
 for(const [id,key] of Object.entries(keys)){
  const exercise=task(id);
  if(exercise.kind==='type'||slottedExercise(exercise)){
   const variant=Array.isArray(key)?key.map(decorate):decorate(key);
   assert.equal(gradeExercise(exercise,variant),true,id+' accepts case, NFC-equivalent marks, edge punctuation and ṁ/ṃ');
  }
 }
 const contrasts=[
  ['relations-pronouns-new-thought','ayaṁ nekkhamavitakko'],
  ['relations-pronouns-speaker-listeners',['vo','amhakaṁ']],
  ['relations-instrumental-reviewers',['itthiya','purisena']],
  ['relations-instrumental-opened-path',['vivato','mayā','khemo','maggo']],
  ['relations-instrumental-opened-path',['vivaṭo','maya','khemo','maggo']],
  ['relations-genitive-spoken-words','bhagavā'],
  ['relations-genitive-contrasting-groups',['akusalānaṁ','dhammanaṁ','kusalānaṁ','dhammānaṁ']],
  ['relations-verbs-first-person-past','addasam'],
  ['relations-verbs-plural-future-pair',['karissanti','bhavissanti']],
  ['relations-cumulative-inheritance',['yaṁ','karissanti','va','vā','tassa','dāyādā','bhavissantī']]
 ];
 for(const [id,response] of contrasts)assert.equal(gradeExercise(task(id),response),false,id+' retains the required Pāli distinction');
});

test('the path demonstrative and noun agree in the cited pronoun context',()=>{
 const passage=notes['an5.57:7.4'];
 for(const form of ['taṁ','maggaṁ']){
  const row=passage.rows.find(item=>item[0]===form);
  assert.ok(row,form+' occurs in the reviewed source');
  assert.equal(row[3],'masculine accusative singular',form+' has the same agreement analysis');
 }
 assert.match(passage.phrases.find(phrase=>phrase.text==='taṁ maggaṁ').grammar,/masculine accusative singular/);
 const comparison=task('relations-pronouns-two-scenes');
 assert.ok(comparison.passages.some(item=>item.ref==='an5.57:7.4'&&item.quote===passage.pi));
 assert.match(comparison.model,/taṁ maggaṁ names the path as the object/);
});

test('all five open responses remain ungraded until explicit self-review, including after reload',()=>{
 for(const lesson of lessons)for(const exercise of relationsPractice[lesson.id].filter(selfReviewedExercise)){
  const base=clone(historical(lesson.id).completed),response='My independent interpretation, to compare with the supplied model.';
  nonempty(exercise.model,exercise.id+'.model');
  assert.ok(exercise.checks?.length>=3,exercise.id+' provides concrete self-review checks');
  assert.equal(gradeExercise(exercise,exercise.model),null,exercise.id+' does not award correctness for copying the model');
  assert.equal(gradeExercise(exercise,'An alternative English wording'),null,exercise.id+' does not machine-grade free English');
  let session=chooseExtendedExercise(lesson,base,exercise.id,30000);
  session=submitExtended(lesson,selectExtended(lesson,session,response),30001);
  const record=session.extended.results[exercise.id];
  assert.equal(record.correct,null,exercise.id);
  assert.equal(record.reviewed,false,exercise.id+' submission alone is not self-review');
  assert.equal(record.spacing,undefined,exercise.id+' has no assessed recall schedule');
  assert.equal(record.hadDifficulty,undefined,exercise.id+' cannot diagnose a grammar failure');
  session=reload(lesson,session);
  assert.equal(session.extended.active.phase,'feedback',exercise.id+' restores the comparison');
  assert.equal(session.extended.active.response,response,exercise.id+' retains the learner’s own words');
  assert.ok(extendedProgress(lesson,session,30002).remaining.includes(exercise.id));
  session=advanceExtended(lesson,session,30003);
  assert.equal(session.extended.results[exercise.id].reviewed,true,exercise.id+' requires the explicit review action');
  assert.equal(session.extended.results[exercise.id].correct,null,exercise.id+' remains unscored after self-review');
  assert.ok(!extendedProgress(lesson,session,30003).remaining.includes(exercise.id));
  assert.deepEqual(session.answers,base.answers,exercise.id+' preserves first-pass answers');
  assert.equal(session.completedAt,base.completedAt,exercise.id+' preserves historic completion');
 }
});

test('a partially completed cumulative response and its assessed feedback survive reload',()=>{
 const lesson=lessons.find(item=>item.id==='pali-person-tense'),exercise=task('relations-cumulative-inheritance'),base=clone(historical(lesson.id).completed);
 const partial=['yaṁ','karissanti','vā','','','',''];
 let session=chooseExtendedExercise(lesson,base,exercise.id,30000);
 session=reload(lesson,selectExtended(lesson,session,partial));
 assert.equal(session.extended.active.id,exercise.id);
 assert.equal(session.extended.active.phase,'question');
 assert.deepEqual(session.extended.active.response,partial);
 assert.equal(session.extended.results[exercise.id],undefined,'A draft is not an assessed answer');
 assert.deepEqual(submitExtended(lesson,session,30001),session,'Incomplete cumulative work cannot be submitted');
 session=submitExtended(lesson,selectExtended(lesson,session,clone(keys[exercise.id])),30002);
 const feedback=clone(session.extended.results[exercise.id]);
 session=reload(lesson,session);
 assert.equal(session.extended.active.phase,'feedback');
 assert.equal(session.extended.results[exercise.id].correct,true);
 assert.equal(session.extended.results[exercise.id].attempts,1);
 assert.deepEqual(session.extended.results[exercise.id],feedback);
 assert.deepEqual(submitExtended(lesson,session,30003),session,'Reloaded feedback does not replay the assessment');
 assert.deepEqual(session.answers,base.answers);
 assert.equal(session.completedAt,base.completedAt);
});

test('published completion, paused work and earlier practice survive the appended tasks',()=>{
 for(const lesson of lessons){
  const saved=historical(lesson.id);
  for(const phase of ['completed','paused','feedback'])assert.deepEqual(reload(lesson,saved[phase]),saved[phase],lesson.id+' preserves its published '+phase+' session');
  const addedIds=new Set(relationsPractice[lesson.id].map(exercise=>exercise.id));
  const previous=exercisesFor(lesson).filter(exercise=>!addedIds.has(exercise.id));
  const results=Object.fromEntries(previous.map(exercise=>[exercise.id,{
   response:oldAnswer(exercise),correct:selfReviewedExercise(exercise)?null:true,assisted:false,attempts:2,
   ...(selfReviewedExercise(exercise)?{reviewed:true}:{})
  }]));
  const original={...clone(saved.completed),extended:{version:1,results,active:null}},snapshot=clone(original),restored=reload(lesson,original);
  assert.deepEqual(original,snapshot,lesson.id+' does not mutate the supplied record');
  assert.deepEqual(restored.answers,saved.completed.answers,lesson.id+' retains original answers and timestamps');
  assert.equal(restored.completedAt,saved.completed.completedAt,lesson.id+' retains its completion date');
  assert.equal(restored.phase,'complete',lesson.id+' remains a completed chapter');
  assert.deepEqual(normalizeExtended(lesson,restored.extended).results,results,lesson.id+' retains earlier practice results');
  assert.deepEqual(extendedProgress(lesson,restored,30000).remaining,relationsPractice[lesson.id].map(exercise=>exercise.id),lesson.id+' adds only the new optional work');
  const current=lessonCourseProgress(guidedLessons,{[lesson.id]:restored}).find(row=>row.lesson.id===lesson.id);
  assert.equal(current.completed,true,lesson.id+' stays completed in course navigation');
  const archived=lessonCourseProgress(guidedLessons,{}, {[lesson.id]:[restored]}).find(row=>row.lesson.id===lesson.id);
  assert.equal(archived.completed,true,lesson.id+' retains archived completion too');
  assert.notEqual(recommendedLesson(guidedLessons,{[lesson.id]:restored},{},lesson.id)?.id,lesson.id,lesson.id+' does not force a completed chapter to restart');
 }
});
