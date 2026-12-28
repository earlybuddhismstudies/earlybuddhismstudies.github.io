import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {connectionWorkshops,connectionSourceRevision} from '../pali/study/lesson-foundation-connections.js';
import {connectionPractice,connectionPracticeSourceRevision} from '../pali/study/lesson-connection-practice.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor,exerciseSourceUrl} from '../pali/study/lesson-exercise-bank.js';
import {notes} from '../pali/study/reading-notes.js';
import {advancedSourceSegments} from '../pali/study/advanced-source-texts.js';
import {adaptiveSourceBlobs} from '../pali/study/adaptive-grammar-data.js';
import {gradeExercise,readyToSubmit,selfReviewedExercise,slottedExercise,normalizeExtended,extendedProgress,chooseExtendedExercise,selectExtended,submitExtended,advanceExtended,assistExtended} from '../pali/study/lesson-extended.js';
import {normalizeLessonSession} from '../pali/study/lesson-session.js';
import {lessonCourseProgress} from '../pali/study/lesson-course.js';
import {createLessonOverview} from '../pali/study/guided-lesson-ui.js';
import {createExtendedExercise} from '../pali/study/lesson-extended-ui.js';

const fixture=JSON.parse(readFileSync(new URL('./fixtures/course-connection-sources.json',import.meta.url),'utf8'));
const history=JSON.parse(readFileSync(new URL('./fixtures/guided-course-30-unit-history.json',import.meta.url),'utf8'));
const expected=['pali-infinitives','pali-sandhi-compounds','pali-connectives','pali-quotation'];
const lessons=expected.map(id=>guidedLessons.find(lesson=>lesson.id===id));
const tasks=Object.values(connectionPractice).flat();
const examples=Object.values(connectionWorkshops).flatMap(workshop=>workshop.sections.flatMap(section=>section.examples||[]));
const historical=id=>history.lessons.find(lesson=>lesson.id===id);
const clone=value=>JSON.parse(JSON.stringify(value));
const reload=(lesson,session)=>normalizeLessonSession(lesson,clone(session));
const task=id=>{const found=tasks.find(item=>item.id===id);assert.ok(found,'Missing task '+id);return found};
const text=(value,label)=>assert.ok(typeof value==='string'&&value.trim(),label+' contains readable text');
const tokens=value=>value.normalize('NFC').toLowerCase().replace(/ṃ/g,'ṁ').match(/[\p{L}\p{M}]+/gu)||[];

function references(ref){
 const match=/^([^:]+):(\d+)\.(\d+)(?:[-–](?:(\d+)\.)?(\d+))?$/.exec(ref);
 assert.ok(match,'A canonical source reference is required: '+ref);
 const [,discourse,chapter,start,endChapter=chapter,end=start]=match;
 assert.equal(endChapter,chapter,'This batch uses only same-section continuous ranges');
 assert.ok(Number(end)>=Number(start),'Forward source range: '+ref);
 return Array.from({length:Number(end)-Number(start)+1},(_,i)=>discourse+':'+chapter+'.'+(Number(start)+i));
}
function original(ref){
 const exact=fixture.segments[ref]||advancedSourceSegments[ref]?.pi||notes[ref]?.pi;
 if(exact)return exact;
 const refs=references(ref);assert.ok(refs.length>1,'No checked original available for '+ref);
 return refs.map(original).join(' ');
}
const attested=(ref,quote,label)=>assert.ok(original(ref).includes(quote),label+' must preserve an exact contiguous excerpt of '+ref+': '+quote);

// Independently selected forms and mappings, not read from the tasks' answer fields.
const keys={
 'connections-infinitives-three-constructions':[0,1,2],
 'connections-infinitives-explain-meaning':['atthaṁ','vibhajituṁ'],
 'connections-infinitives-going-purpose':['dassanāya','gantuṁ'],
 'connections-infinitives-finite-ability':'Pahoti',
 'connections-joins-speaker':'Sohaṁ',
 'connections-joins-boundaries':[0,1,2],
 'connections-joins-death-reflection':['Maraṇadhammomhi','maraṇaṁ'],
 'connections-compounds-relationships':[0,1,2],
 'connections-connectives-scope':[0,1,2],
 'connections-connectives-coordination':['cāyaṁ','ca','ca'],
 'connections-connectives-qualification':'Api ca kho',
 'connections-quotation-short-content':[0,1,2,3],
 'connections-quotation-outside-instruction':'abhiṇhaṁ',
 'connections-quotation-narrator-resumes':[0,1,2,3]
};
const priorIds={
 'pali-infinitives':['inf-verb','inf-roles','inf-clause','inf-translate','prod-infinitive-ability'],
 'pali-sandhi-compounds':['join-five','join-aging','join-roles','join-heir','prod-sandhi-deeds','prod-sandhi-aging'],
 'pali-connectives':['connect-alternative','connect-clause','connect-pair','connect-qualification','prod-alternatives-outcomes'],
 'pali-quotation':['quote-marker','quote-dialogue','quote-report','quote-iti','cum-foundations-dialogue','cum-foundations-grammar','cum-foundations-translation','prod-quotation-reply','prod-quotation-independent']
};

test('the checked fixture pins original contexts, speakers and source provenance',()=>{
 assert.equal(fixture.sourceRevision,'f77b67d6433076bbde3649d0a7c733ca8ed5b49c');
 assert.equal(connectionSourceRevision,fixture.sourceRevision);
 assert.equal(connectionPracticeSourceRevision,fixture.sourceRevision);
 assert.equal(fixture.retrieval.artifactId,18098326662);
 assert.equal(fixture.retrieval.workflowRun,52409776390);
 assert.equal(fixture.retrieval.artifactZipSha256,'90ad0c98ff7e6176adb4b112107a7473edddc0342d1386653202184d986fd5c1');
 for(const [id,source] of Object.entries(fixture.sources)){
  assert.equal(source.blob,adaptiveSourceBlobs[id],id+' agrees with the existing EBS source pin');
  assert.equal(source.path,'root/pli/ms/sutta/mn/'+id+'_root-pli-ms.json');
 }
 assert.match(fixture.segments['mn18:10.8'],/tesaṁ bhikkhūnaṁ etadahosi/,'The monks think the ability sentence');
 assert.match(fixture.segments['mn18:10.10'],/^Pahoti cāyasmā mahākaccāno /);
 assert.match(fixture.segments['mn18:10.11'],/mahākaccānaṁ etamatthaṁ paṭipuccheyyāmā/);
 assert.match(fixture.segments['mn118:7.2'],/bhagavā .* bhikkhū āmantesi:/,'The Buddha addresses the assembly');
 assert.match(fixture.segments['mn118:8.8'],/tathārūpā ayaṁ, bhikkhave, parisā/);
 assert.equal(fixture.segments['mn118:8.9'],'yathārūpaṁ parisaṁ alaṁ yojanagaṇanāni dassanāya gantuṁ puṭosenāpi.');
 assert.doesNotMatch(JSON.stringify(fixture),/\/workspace\/|sandbox:|download_url|[?&]sig=/,'Fixture contains public provenance, not local or signed download paths');
});

test('four worked chapters preserve the existing unit versions and every core assessment',()=>{
 assert.deepEqual(Object.keys(connectionWorkshops),expected);
 assert.deepEqual(Object.keys(connectionPractice),expected);
 assert.deepEqual(guidedLessons.slice(10,14).map(lesson=>lesson.id),expected);
 for(const lesson of lessons){
  const saved=historical(lesson.id),workshop=connectionWorkshops[lesson.id];
  assert.equal(lesson.version,saved.version);
  assert.deepEqual(lesson.steps.map(({id,question,choices,answer})=>({id,question,choices,answer})),saved.steps,lesson.id+' preserves core questions, choices and keys');
  text(workshop.title,lesson.id+'.title');text(workshop.takeaway,lesson.id+'.takeaway');
  workshop.paragraphs.forEach(value=>text(value,lesson.id+'.introduction'));
  for(const section of workshop.sections){
   text(section.title,lesson.id+'.section');section.paragraphs.forEach(value=>text(value,section.title));
   const refs=new Set(section.refs.flatMap(references));
   section.refs.forEach(ref=>text(original(ref),ref));
   for(const example of section.examples||[])for(const ref of references(example.ref))assert.ok(refs.has(ref),example.ref+' is covered by the section citations');
  }
 }
});

test('all worked examples and task excerpts preserve the exact cited original wording',()=>{
 assert.equal(examples.length,25);
 for(const example of examples){
  attested(example.ref,example.pali,'Worked example');
  text(example.gloss,example.ref+'.translation');text(example.note,example.ref+'.excerpt note');
  assert.equal(example.translationCredit,'EBS study translation');
  assert.equal(example.sourceRevision,fixture.sourceRevision);
 }
 for(const exercise of tasks){
  text(exercise.prompt,exercise.id+'.prompt');text(exercise.note,exercise.id+'.note');
  assert.equal(exercise.sourceRevision,fixture.sourceRevision);
  attested(exercise.ref,exercise.quote,exercise.id);
  for(const passage of exercise.passages||[])attested(passage.ref,passage.quote,exercise.id);
  if(exercise.passages){
   assert.equal(exercise.quote,exercise.passages[0].quote,exercise.id+' does not combine unrelated excerpts into one quotation');
   assert.deepEqual(exercise.refs,[...new Set(exercise.passages.map(p=>p.ref))]);
   assert.equal(exercise.stimulus,exercise.passages.map((p,i)=>(i+1)+'. '+p.quote).join('\n\n'));
  }
  for(const ref of exercise.refs||[exercise.ref]){
   const [first]=references(ref),[discourse,segment]=first.split(':'),url=new URL(exerciseSourceUrl(ref));
   assert.equal(url.origin,'https://suttacentral.net');assert.equal(url.pathname,'/'+discourse+'/pli/ms');assert.equal(url.hash,'#'+segment);
  }
 }
});

test('twenty new tasks append to prior practice without replacing or reordering it',()=>{
 assert.equal(tasks.length,20);assert.equal(new Set(tasks.map(e=>e.id)).size,20);
 assert.equal(tasks.filter(selfReviewedExercise).length,6);
 assert.deepEqual(tasks.filter(e=>!selfReviewedExercise(e)).map(e=>e.id).sort(),Object.keys(keys).sort());
 for(const lesson of lessons){
  const added=connectionPractice[lesson.id],all=exercisesFor(lesson);
  assert.deepEqual(all.slice(0,-added.length).map(e=>e.id),priorIds[lesson.id]);
  assert.deepEqual(all.slice(-added.length),added);
  assert.equal(new Set(all.map(e=>e.id)).size,all.length);
 }
});

test('independent answers pass while incomplete, swapped and wrong answers do not',()=>{
 for(const [id,key] of Object.entries(keys)){
  const exercise=task(id);assert.equal(readyToSubmit(exercise,key),true,id);assert.equal(gradeExercise(exercise,key),true,id);
  const empty=Array.isArray(key)?[]:'';
  assert.equal(readyToSubmit(exercise,empty),false,id);assert.equal(gradeExercise(exercise,empty),null,id);
  if(slottedExercise(exercise)){
   assert.deepEqual(exercise.blanks.map(b=>b.answer),key,id+' keeps the checked forms');
   for(let i=0;i<key.length;i++){
    const partial=key.slice();partial[i]='';assert.equal(readyToSubmit(exercise,partial),false,id+' requires every slot');
    const wrong=key.slice();wrong[i]='incorrect';assert.equal(gradeExercise(exercise,wrong),false,id+' checks each slot');
   }
  }else if(Array.isArray(key)){
   const wrong=key.slice();[wrong[0],wrong[1]]=[wrong[1],wrong[0]];assert.equal(gradeExercise(exercise,wrong),false,id+' rejects swapped relationships');
   if(exercise.kind==='match'){
    assert.equal(new Set(exercise.pairs.map(p=>p[1])).size,exercise.pairs.length,id+' gives distinct destinations');
    const passages=exercise.passages||[{quote:exercise.quote}];
    for(const [form] of exercise.pairs)assert.ok(passages.some(p=>p.quote.includes(form)),id+' attests '+form);
   }else assert.equal(exercise.parts.join(' '),exercise.quote,id+' reconstructs the exact source sequence');
  }else assert.equal(gradeExercise(exercise,'incorrect'),false,id);
 }
});

test('clozes hide repeated target forms and restore the exact source punctuation',()=>{
 for(const exercise of tasks.filter(e=>e.kind==='cloze')){
  let restored=exercise.stimulus;const visible=tokens(exercise.stimulus),quoted=tokens(exercise.quote);
  assert.equal([...exercise.stimulus.matchAll(/\[\d+\]/g)].length,exercise.blanks.length);
  for(const [i,blank] of exercise.blanks.entries()){
   const label='['+(i+1)+']',target=tokens(blank.answer).join(' ');
   assert.equal(exercise.stimulus.split(label).length-1,1);
   assert.ok(!visible.includes(target),exercise.id+' conceals '+blank.answer+' in the source cue');
   assert.equal(quoted.filter(word=>word===target).length,exercise.blanks.filter(b=>tokens(b.answer).join(' ')===target).length,exercise.id+' conceals every identical occurrence');
   restored=restored.replace(label,blank.answer);
  }
  assert.equal(restored,exercise.quote);
 }
 const coordination=task('connections-connectives-coordination');
 assert.deepEqual(keys[coordination.id],['cāyaṁ','ca','ca']);
 const preAnswer=[coordination.prompt,...coordination.blanks.map(b=>b.cue),...(coordination.support||[])].join(' ');
 assert.ok(!tokens(preAnswer).includes('ca'),'The task does not reveal the repeated particle in another pre-answer cue');
});

test('written Pāli accepts nasal and Unicode equivalents but keeps meaningful diacritics',()=>{
 const decorate=value=>' “'+value.toUpperCase().replace(/ṁ/g,'ṃ').normalize('NFD')+'.” ';
 for(const [id,key] of Object.entries(keys)){
  const exercise=task(id);
  if(exercise.kind==='type'||slottedExercise(exercise))assert.equal(gradeExercise(exercise,Array.isArray(key)?key.map(decorate):decorate(key)),true,id);
 }
 for(const [id,response] of [
  ['connections-infinitives-explain-meaning',['attha','vibhajituṁ']],
  ['connections-infinitives-going-purpose',['dassanaya','gantuṁ']],
  ['connections-joins-speaker','soham'],
  ['connections-joins-death-reflection',['Maranadhammomhi','maraṇaṁ']],
  ['connections-connectives-coordination',['cayaṁ','ca','ca']],
  ['connections-quotation-outside-instruction','abhinham']
 ])assert.equal(gradeExercise(task(id),response),false,id+' retains phonemic spelling distinctions');
});

test('free analysis and translation require explicit self-review and never acquire correctness',()=>{
 for(const lesson of lessons)for(const exercise of connectionPractice[lesson.id].filter(selfReviewedExercise)){
  const base=clone(historical(lesson.id).completed),response='My independently written explanation or translation.';
  text(exercise.model,exercise.id+'.model');assert.ok(exercise.checks.length>=3);
  assert.equal(gradeExercise(exercise,exercise.model),null,'Copying the model is still ungraded');
  assert.equal(gradeExercise(exercise,response),null);
  let session=chooseExtendedExercise(lesson,base,exercise.id,{now:30000,completed:0});
  session=submitExtended(lesson,selectExtended(lesson,session,response),{now:30001,completed:0});
  const result=session.extended.results[exercise.id];
  assert.equal(result.correct,null);assert.equal(result.reviewed,false);assert.equal(result.spacing,undefined);assert.equal(result.hadDifficulty,undefined);
  session=reload(lesson,session);assert.equal(session.extended.active.phase,'feedback');assert.equal(session.extended.active.response,response);
  assert.ok(extendedProgress(lesson,session,{now:30002,completed:0}).remaining.includes(exercise.id));
  session=advanceExtended(lesson,session,{now:30003,completed:1});
  assert.equal(session.extended.results[exercise.id].reviewed,true);assert.equal(session.extended.results[exercise.id].correct,null);
  assert.deepEqual(session.answers,base.answers);assert.equal(session.completedAt,base.completedAt);
 }
});

test('partial new work and saved feedback survive reload; helped success retains the count gap',()=>{
 const lesson=lessons[2],exercise=task('connections-connectives-coordination'),base=clone(historical(lesson.id).completed);
 let session=chooseExtendedExercise(lesson,base,exercise.id,{now:30000,completed:0});
 session=reload(lesson,selectExtended(lesson,session,['cāyaṁ','ca','']));
 assert.deepEqual(session.extended.active.response,['cāyaṁ','ca','']);assert.equal(session.extended.results[exercise.id],undefined);
 assert.deepEqual(submitExtended(lesson,session,{now:30001,completed:0}),session);
 session=assistExtended(lesson,selectExtended(lesson,session,clone(keys[exercise.id])));
 session=submitExtended(lesson,session,{now:30002,completed:1});
 const saved=clone(session.extended.results[exercise.id]);
 assert.equal(saved.correct,true);assert.equal(saved.assisted,true);assert.equal(saved.spacing.after,3);
 session=reload(lesson,session);assert.deepEqual(session.extended.results[exercise.id],saved);assert.equal(session.extended.active.phase,'feedback');
 assert.deepEqual(submitExtended(lesson,session,{now:30003,completed:1}),session,'Restored feedback cannot resubmit');
 assert.ok(extendedProgress(lesson,session,{now:330002,completed:1}).waiting.includes(exercise.id),'Five idle minutes do not replace two other exercises');
 assert.ok(extendedProgress(lesson,session,{now:330002,completed:3}).available.includes(exercise.id));
 assert.deepEqual(session.answers,base.answers);assert.equal(session.completedAt,base.completedAt);
});

test('historic sessions and all prior exercise results survive the appended work',()=>{
 const priorAnswer=e=>slottedExercise(e)?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:selfReviewedExercise(e)?'My previously reviewed response':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
 for(const lesson of lessons){
  const saved=historical(lesson.id);
  for(const state of ['completed','paused','feedback'])assert.deepEqual(reload(lesson,saved[state]),saved[state],lesson.id+' '+state);
  const previous=exercisesFor(lesson).slice(0,priorIds[lesson.id].length);
  const results=Object.fromEntries(previous.map(e=>[e.id,{response:priorAnswer(e),correct:selfReviewedExercise(e)?null:true,assisted:false,attempts:2,...(selfReviewedExercise(e)?{reviewed:true}:{})}]));
  const originalSession={...clone(saved.completed),extended:{version:1,results,active:null}},snapshot=clone(originalSession),restored=reload(lesson,originalSession);
  assert.deepEqual(originalSession,snapshot,'The old record is not mutated');
  assert.deepEqual(restored.answers,saved.completed.answers);assert.equal(restored.completedAt,saved.completed.completedAt);
  assert.deepEqual(normalizeExtended(lesson,restored.extended).results,results);
  assert.deepEqual(extendedProgress(lesson,restored,{now:30000,completed:0}).remaining,connectionPractice[lesson.id].map(e=>e.id));
  assert.equal(lessonCourseProgress(guidedLessons,{[lesson.id]:restored}).find(row=>row.lesson.id===lesson.id).completed,true);
  assert.equal(lessonCourseProgress(guidedLessons,{}, {[lesson.id]:[restored]}).find(row=>row.lesson.id===lesson.id).completed,true);
 }
});

// Minimal rendering harness: inspect public source/attribution semantics, not CSS.
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.className='';this._text='';this.classList={add(){},toggle(){}}}
 set textContent(value){this._text=String(value??'');this.children=[]}
 get textContent(){return this._text+this.children.map(child=>typeof child==='object'?child.textContent:String(child)).join('')}
 append(...children){this.children.push(...children)}
 setAttribute(name,value){this.attributes[name]=String(value)}
 addEventListener(){}
}
function* walk(node){yield node;for(const child of node.children||[])if(typeof child==='object')yield* walk(child)}
const nodes=(root,predicate)=>[...walk(root)].filter(predicate);
function withDOM(run){const previous=globalThis.document;globalThis.document={createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('#document-fragment')};try{return run()}finally{globalThis.document=previous}}
function checkMarkers(element,ref){
 const refs=references(ref);assert.equal(element.attributes['data-translation'],'ebs');
 assert.equal(element.attributes['data-source-ref'],ref);assert.equal(element.attributes['data-first'],refs[0]);assert.equal(element.attributes['data-last'],refs.at(-1));
 assert.equal(element.attributes['data-source-revision'],fixture.sourceRevision);
}

test('new reading translations render as credited pairs with precise original-source markers',()=>withDOM(()=>{
 for(const lesson of lessons){
  const panel=createLessonOverview({lesson,onStart(){}}),expectedExamples=connectionWorkshops[lesson.id].sections.flatMap(section=>section.examples||[]);
  const figures=nodes(panel,node=>node.tagName==='FIGURE'&&node.attributes['data-translation']==='ebs');
  assert.equal(figures.length,expectedExamples.length);
  for(const [index,figure] of figures.entries()){
   const example=expectedExamples[index];checkMarkers(figure,example.ref);
   assert.equal(figure.children.find(child=>child.lang==='pi').textContent,example.pali);
   assert.equal(figure.children.find(child=>child.lang==='en').textContent,example.gloss);
   assert.match(figure.children.find(child=>child.tagName==='FIGCAPTION').textContent,/EBS study translation/);
   assert.ok(nodes(figure,node=>node.tagName==='A').some(link=>link.href===exerciseSourceUrl(example.ref)),'Visible citation points to the original witness');
  }
  assert.ok(panel.textContent.includes(lesson.translationCredit),'Existing published translation keeps its own attribution');
 }
}));

test('translation models carry explicit source markers; grammatical analysis is not labelled as translation',()=>withDOM(()=>{
 for(const exercise of tasks.filter(selfReviewedExercise)){
  const active={id:exercise.id,phase:'feedback',response:'My answer',assisted:false};
  const record={response:'My answer',correct:null,assisted:false,attempts:1,reviewed:false};
  const panel=createExtendedExercise({exercise,active,record,progress:{available:[],remaining:[]},onContinue(){}});
  const marked=nodes(panel,node=>node.attributes['data-translation']==='ebs');
  if(exercise.kind==='compare'){
   assert.equal(exercise.modelCredit,'EBS study translation');assert.equal(marked.length,1);checkMarkers(marked[0],exercise.ref);
   assert.equal(marked[0].textContent,exercise.model);assert.ok(panel.textContent.includes('EBS study translation'));
  }else assert.equal(marked.length,0,'Argument/checklist text is not a translated source passage');
 }
}));
