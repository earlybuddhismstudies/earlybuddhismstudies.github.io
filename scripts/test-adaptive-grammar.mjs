import test from 'node:test';
import assert from 'node:assert/strict';
import {grammarTopics,grammarTasks,adaptiveSourceRevision,adaptiveSourceBlobs} from '../pali/study/adaptive-grammar-data.js';
import {advancedSourceBlobs,advancedSourceSegments,advancedSourceRevision} from '../pali/study/advanced-source-texts.js';
import {sourceBlobs,intermediateSources,sourceRevision} from '../pali/study/intermediate-source-excerpts.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {intermediateLessons} from '../pali/study/intermediate-course-data.js';
import {fullReadingLessons} from '../pali/study/advanced-course-data.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession} from '../pali/study/lesson-session.js';
import {courseGrammarEvidence,evidenceTopics,grammarProgress,recommendGrammar,normalizeAdaptive,startAdaptive,selectAdaptive,assistAdaptive,submitAdaptive,nextAdaptive,adaptiveTask,adaptiveChoiceOrder,gradeAdaptive} from '../pali/study/adaptive-grammar.js';
const all=[...guidedLessons,...intermediateLessons,...fullReadingLessons];
const evidence=(topic='instrumental',ref='mn19:7.2')=>({[topic]:[{id:'test',ref,weak:true,unresolved:true,stamp:1,attempts:0}]});
const status=(ev,state,topic='instrumental',now=10)=>grammarProgress(ev,state,now).find(t=>t.id===topic);
const correct=(ev,state,topic='instrumental',now=10)=>{state=startAdaptive(ev,state,topic,now);const t=adaptiveTask(state.active.id);return nextAdaptive(submitAdaptive(selectAdaptive(state,t.answer),now))};
test('transfer bank is source-pinned, with four different discourses and two written forms per topic',()=>{
 assert.equal(grammarTopics.length,15);assert.equal(grammarTasks.length,60);assert.equal(new Set(grammarTasks.map(t=>t.id)).size,60);
 assert.equal(adaptiveSourceRevision,sourceRevision);assert.equal(adaptiveSourceRevision,advancedSourceRevision);
 for(const [name,sha] of Object.entries(adaptiveSourceBlobs))assert.equal(sha,(advancedSourceBlobs[name]||sourceBlobs[name])[0],name);
 let checked=0;
 for(const topic of grammarTopics){
  assert.equal(topic.items.length,4);assert.equal(new Set(topic.items.map(t=>t.ref.split(':')[0])).size,4);assert.equal(topic.items.filter(t=>t.kind==='type').length,2);
  for(const t of topic.items){
   const segment=advancedSourceSegments[t.ref]||intermediateSources[t.ref];if(segment){assert.ok(segment.pi.includes(t.quote),t.id);checked++}
   if(t.kind==='type'){assert.ok(t.quote.includes(t.answer));assert.ok(t.stimulus.includes('[…]'));assert.ok(!t.stimulus.includes(t.answer)||t.id==='adapt-connective-3')}
   else{assert.equal(new Set(t.choices).size,3);assert.ok(t.choices.includes(t.answer));assert.deepEqual([...adaptiveChoiceOrder(t,3)].sort(),[...t.choices].sort())}
   assert.equal(gradeAdaptive(t,t.answer),true);
  }
 }
 assert.ok(checked>=30);
});
test('all mapped evidence comes from existing assessed IDs, not free translation or composition',()=>{
 const existing=new Set(all.flatMap(l=>[...l.steps.map(s=>s.id),...exercisesFor(l).filter(e=>!['order','compare','compose','analysis'].includes(e.kind)).map(e=>e.id)]));
 for(const [id,topic] of Object.entries(evidenceTopics)){assert.ok(existing.has(id),id);assert.ok(grammarTopics.some(t=>t.id===topic))}
 assert.ok(Object.keys(evidenceTopics).length>150);
});
test('latest targeted first-pass response generates a distinct signal; skipped, untouched and invalid answers do not',()=>{
 const lesson=guidedLessons.find(l=>l.id==='pali-instrumental'),q=lesson.steps[0];let s=startLessonSession(lesson,100);
 s=submitLessonAnswer(lesson,lessonQuestion(s),q.choices.find(x=>x!==q.answer),101);
 const snapshot=structuredClone(s);
 const ev=courseGrammarEvidence(all,{[lesson.id]:s});
 assert.equal(ev.instrumental.length,1);assert.equal(ev.instrumental[0].weak,true);assert.equal(ev.instrumental[0].ref,q.sourceSegment);
 assert.equal(recommendGrammar(ev,{}).id,'instrumental');
 assert.deepEqual(s,snapshot);
 assert.equal(courseGrammarEvidence(all,{[lesson.id]:s},{},{[lesson.id]:{version:lesson.version,at:1}}).instrumental.length,0);
 const fresh=startLessonSession(lesson,200);
 assert.equal(courseGrammarEvidence(all,{[lesson.id]:fresh},{[lesson.id]:[s]}).instrumental[0].weak,true);
 const replay=submitLessonAnswer(lesson,lessonQuestion(fresh),q.answer,201);
 assert.equal(courseGrammarEvidence(all,{[lesson.id]:replay},{[lesson.id]:[s]}).instrumental[0].weak,false);
 assert.equal(recommendGrammar(courseGrammarEvidence(all,{[lesson.id]:replay},{[lesson.id]:[s]}),{}),null);
});
test('assisted answers do not pass and choices are sourced from a different discourse when available',()=>{
 const ev=evidence('instrumental','sn36.6:1.8');let s=startAdaptive(ev,{},'instrumental',1);const t=adaptiveTask(s.active.id);
 assert.notEqual(t.ref.split(':')[0],'sn36.6');
 s=submitAdaptive(selectAdaptive(assistAdaptive(s),t.answer),2);
 assert.equal(s.results[t.id].assisted,true);assert.equal(status(ev,s).sources.length,0);assert.equal(status(ev,s).need,true);
 const restored=normalizeAdaptive(JSON.parse(JSON.stringify(s)));assert.deepEqual(restored,s);
 s=nextAdaptive(s);s=startAdaptive(ev,s,'instrumental',3);assert.notEqual(s.active.id,t.id);
});
test('distinct unaided source successes with written practice pass transfer check; repeated successes alone cannot pass',()=>{
 const ev=evidence();let s={};for(let i=0;i<5&&!status(ev,s).demonstrated;i++)s=correct(ev,s,'instrumental',10+i);
 const p=status(ev,s);assert.equal(p.demonstrated,true);assert.ok(p.sources.length>=2);assert.ok(p.passed.some(id=>adaptiveTask(id).kind==='type'));assert.equal(p.need,false);assert.equal(recommendGrammar(ev,s,20),null);
 assert.equal(recommendGrammar(ev,s,{now:20,completed:p.nextExercises}).id,'instrumental');
 const newEv=evidence();newEv.instrumental[0].stamp=500;assert.equal(status(newEv,s).demonstrated,false);assert.equal(status(newEv,s).need,true);
 const one=startAdaptive(ev,{},'instrumental',1),t=adaptiveTask(one.active.id);
 const record=submitAdaptive(selectAdaptive(one,t.answer),2).results[t.id];
 const single={version:1,results:{[t.id]:{...record,attempts:30}},active:null};
 assert.equal(status(ev,single).demonstrated,false);
});
test('an incorrect response must be resolved; saved drafts and feedback are not lost',()=>{
 const ev=evidence();let s=startAdaptive(ev,{},'instrumental',1),t=adaptiveTask(s.active.id);
 const wrong=t.kind==='choice'?t.choices.find(x=>x!==t.answer):'wrong';
 s=selectAdaptive(s,wrong);assert.deepEqual(normalizeAdaptive(JSON.parse(JSON.stringify(s))),s);
 s=submitAdaptive(s,2);assert.equal(s.results[t.id].correct,false);assert.equal(status(ev,s).need,true);assert.equal(status(ev,s).demonstrated,false);s=nextAdaptive(s);
 for(let i=0;i<3;i++)s=correct(ev,s,'instrumental',3+i);
 assert.equal(status(ev,s).demonstrated,false);
 assert.equal(startAdaptive(ev,s,'instrumental',{now:120001,completed:1}).active,null);
 s=correct(ev,s,'instrumental',{now:120002,completed:2});
 assert.equal(status(ev,s).demonstrated,true);assert.equal(s.results[t.id].correct,true);assert.ok(s.results[t.id].attempts>=2);
 assert.equal(gradeAdaptive({kind:'type',answer:'dukkhaṁ'},'dukkhaṃ'),true);assert.equal(gradeAdaptive({kind:'type',answer:'dukkhā'},'dukkha'),false);
});
test('optional practice and empty shared history never fabricate an assessed course record',()=>{
 assert.equal(recommendGrammar({},{}),null);
 const s=startAdaptive({},{});assert.equal(s.active,null);
 const manual=startAdaptive({},s,'infinitive',10);assert.ok(manual.active);assert.equal(adaptiveTask(manual.active.id).topic,'infinitive');
 assert.deepEqual(normalizeAdaptive({results:{bogus:{attempts:99,response:'foo',correct:true}}}),{version:1,results:{},active:null});
});
test('adaptive panel offers a working choice of topic, saves input and shows source feedback after submission',async()=>{
 // Minimal DOM harness for event and state integration. Responsive layout is
 // checked separately in a real browser when a browser is available.
 class Element{
  constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.value='';this.open=false;this.attributes={};}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  setAttribute(name,value){this.attributes[name]=value}
  focus(){}
 }
 const old=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};
 try{
  const {createAdaptiveGrammarPanel}=await import('../pali/study/adaptive-grammar-ui.js');
  const ev=evidence('instrumental','sn36.6:1.8');let saved;
  const panel=createAdaptiveGrammarPanel({evidence:ev,raw:null,onChange:state=>saved=structuredClone(state),now:()=>123});
  const walk=function*(root){yield root;for(const child of root.children||[])if(typeof child==='object')yield* walk(child)};
  const find=(text)=>[...walk(panel)].find(n=>n.textContent===text);
  find('Start recommended practice').onclick();
  const task=adaptiveTask(saved.active.id);assert.ok(task);
  if(task.kind==='choice'){
   const radio=[...walk(panel)].find(n=>n.type==='radio'&&n.value===task.answer);radio.onchange();
  }else{const input=[...walk(panel)].find(n=>n.id==='adaptive-answer');input.value=task.answer;input.oninput()}
  assert.equal(saved.active.response,task.answer);
  const form=[...walk(panel)].find(n=>n.tagName==='form');form.onsubmit({preventDefault(){}});
  assert.equal(saved.active.phase,'feedback');assert.equal(saved.results[task.id].correct,true);
  assert.ok([...walk(panel)].some(n=>n.tagName==='a'&&n.href.includes(task.ref.split(':')[0])));
  find('Another example').onclick();assert.notEqual(saved.active.id,task.id);
  find('Save and return later').onclick();assert.equal(panel.open,false);assert.equal(saved.active.phase,'question');
 }finally{globalThis.document=old}
});
