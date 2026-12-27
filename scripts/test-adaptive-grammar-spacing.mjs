import test from 'node:test';
import assert from 'node:assert/strict';
import {grammarTopics} from '../pali/study/adaptive-grammar-data.js';
import {grammarProgress,recommendGrammar,normalizeAdaptive,migrateAdaptiveSpacing,startAdaptive,selectAdaptive,assistAdaptive,submitAdaptive,nextAdaptive,adaptiveTask,courseGrammarEvidence,evidenceKey} from '../pali/study/adaptive-grammar.js';
import {createAdaptiveGrammarPanel} from '../pali/study/adaptive-grammar-ui.js';
import {nextReviewSpacing} from '../pali/study/review-spacing.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession} from '../pali/study/lesson-session.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';

const day=86400000,clock=(completed,now=1000)=>({now,completed});
const evidence=(stamp=1)=>({instrumental:[{id:'course-instrumental',ref:'mn19:7.2',weak:true,unresolved:true,stamp,attempts:0}]});
const progress=(raw,context,ev=evidence())=>grammarProgress(ev,raw,context).find(t=>t.id==='instrumental');
function submit(raw,context,{ev=evidence(),wrong=false,help=false}={}){
 let state=startAdaptive(ev,raw,'instrumental',context);assert.ok(state.active,'an example must be ready');
 const task=adaptiveTask(state.active.id),response=wrong?(task.kind==='choice'?task.choices.find(x=>x!==task.answer):'wrong'):task.answer;
 state=selectAdaptive(state,response);if(help)state=assistAdaptive(state);
 return submitAdaptive(state,{...context,completed:context.completed+1});
}
function fourWaiting({now=1000,wrong=false,help=false}={}){
 const topic=grammarTopics.find(t=>t.id==='instrumental'),results={},key=evidenceKey(evidence().instrumental);
 for(const [index,task] of topic.items.entries()){
  const response=wrong?(task.kind==='choice'?task.choices.find(x=>x!==task.answer):'wrong'):task.answer;
  results[task.id]={response,correct:!wrong,assisted:help,attempts:1,at:now+index,key};
 }
 const state=migrateAdaptiveSpacing({version:1,results,active:null},clock(10,now+5));
 return {state,ids:topic.items.map(t=>t.id),now,completed:10};
}
const completed=lesson=>lesson.steps.reduce((s,q)=>continueLessonSession(lesson,submitLessonAnswer(lesson,lessonQuestion(s),q.answer,100),101),startLessonSession(lesson,99));

test('two distinct successes retain transfer evidence while a five-minute pause never unlocks the same pair',()=>{
 let state=nextAdaptive(submit({},clock(0,1000)));const first=Object.keys(state.results)[0];
 state=nextAdaptive(submit(state,clock(1,1001)));
 const p=progress(state,clock(2,1002));assert.equal(p.demonstrated,true);assert.equal(p.due,false);assert.equal(p.waiting.length,2);
 assert.equal(p.nextDue,null);assert.equal(p.nextExercises,2);assert.equal(recommendGrammar(evidence(),state,clock(2,301002)),null);
 const manual=startAdaptive(evidence(),state,'instrumental',clock(2));assert.ok(manual.active);assert.ok(!Object.hasOwn(state.results,manual.active.id));
 assert.equal(recommendGrammar(evidence(),state,clock(3,301002)),null);
 const ready=startAdaptive(evidence(),state,undefined,clock(4));assert.equal(ready.active.id,first);
 const again=submitAdaptive(selectAdaptive(ready,adaptiveTask(first).answer),clock(5));
 assert.equal(again.results[first].spacing.streak,2);assert.equal(again.results[first].spacing.after,13);
 assert.equal(progress(again,clock(5)).demonstrated,true);
});

test('a migrated topic with four recent mistakes waits without fallback until two other exercises are completed',()=>{
 const {state,ids}=fourWaiting({wrong:true});const p=progress(state,clock(10,301005));
 assert.equal(p.need,true);assert.equal(p.demonstrated,false);assert.deepEqual(p.ready,[]);assert.equal(p.waiting.length,4);assert.equal(p.nextExercises,2);
 assert.equal(startAdaptive(evidence(),state,'instrumental',clock(11,999999)).active,null);
 assert.equal(recommendGrammar(evidence(),state,clock(11,999999)),null);
 assert.equal(startAdaptive(evidence(),state,'instrumental',clock(12)).active.id,ids[0]);
});

test('new course evidence reopens transfer without bypassing the examples’ remaining exercise distances',()=>{
 const {state,ids}=fourWaiting(),changed=evidence(5000),p=progress(state,clock(10,999999),changed);
 assert.equal(p.demonstrated,false);assert.equal(p.need,true);assert.equal(p.ready.length,0);
 assert.equal(startAdaptive(changed,state,'instrumental',clock(12,999999)).active,null);
 const renewed=startAdaptive(changed,state,'instrumental',clock(13));assert.equal(renewed.active.id,ids[0]);
 const answered=submitAdaptive(selectAdaptive(renewed,adaptiveTask(ids[0]).answer),clock(14));
 assert.equal(answered.results[ids[0]].spacing.streak,1);assert.equal(answered.results[ids[0]].spacing.after,17);
 assert.notEqual(answered.results[ids[0]].key,state.results[ids[0]].key);
 assert.equal(state.results[ids[0]].spacing.anchor,10);assert.equal(state.results[ids[0]].spacing.after,13);
});

test('grammar intervals grow through other exercises into days and mistakes or help return to two exercises',()=>{
 const task=grammarTopics.find(t=>t.id==='instrumental').items.find(t=>t.kind==='type');
 let raw={version:1,results:{},active:null},at=1000,count=1;
 for(const [index,gap] of [3,8,20,day,3*day,7*day,7*day].entries()){
  raw={...raw,active:{id:task.id,phase:'question',response:task.answer,assisted:false,key:''}};
  raw=submitAdaptive(raw,clock(count,at));const r=raw.results[task.id];assert.equal(r.spacing.streak,Math.min(index+1,6));assert.equal(r.at,at);
  if(index<3){assert.equal(r.spacing.after,count+gap);assert.equal(r.spacing.due,undefined);count=r.spacing.after+1}
  else{assert.equal(r.spacing.due,at+gap);assert.equal(r.spacing.after,undefined);at=r.spacing.due;count++}
  raw=nextAdaptive(raw);
 }
 raw={...raw,active:{id:task.id,phase:'question',response:'wrong',assisted:false,key:''}};
 raw=submitAdaptive(raw,clock(count,at));assert.equal(raw.results[task.id].spacing.streak,0);assert.equal(raw.results[task.id].spacing.after,count+2);
 count+=3;raw={...nextAdaptive(raw),active:{id:task.id,phase:'question',response:task.answer,assisted:true,key:''}};
 raw=submitAdaptive(raw,clock(count,at));assert.equal(raw.results[task.id].spacing.after,count+2);assert.equal(raw.results[task.id].spacing.streak,0);
 assert.equal(progress(raw,clock(count,at),{}).demonstrated,false);
});

test('legacy assessment timestamps and attempt evidence survive a one-time migration with a fixed anchor',()=>{
 const current=nextAdaptive(submit({},clock(0))),id=Object.keys(current.results)[0];
 const legacy=structuredClone(current);delete legacy.results[id].spacing;legacy.results[id].attempts=8;
 assert.deepEqual(normalizeAdaptive(legacy),legacy);
 const migrated=migrateAdaptiveSpacing(legacy,clock(20,999999));assert.equal(migrated.results[id].spacing.after,23);assert.equal(migrated.results[id].at,1000);assert.equal(migrated.results[id].attempts,8);
 assert.equal(migrateAdaptiveSpacing(migrated,clock(50)),migrated);assert.ok(progress(migrated,clock(22,999999)).waiting.includes(id));
 const draft={...migrated,active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:migrated.results[id].key}};
 const next=submitAdaptive(draft,clock(24));assert.equal(next.results[id].attempts,9);assert.equal(next.results[id].spacing.streak,2);
 const oldDay={...legacy,results:{...legacy.results,[id]:{...legacy.results[id],at:1000,spacing:{version:1,streak:5,at:1000,due:1000+day}}}};
 assert.equal(migrateAdaptiveSpacing(oldDay,clock(100)).results[id].spacing.due,1000+day);
 const noDate=structuredClone(legacy);noDate.results[id].at=0;assert.equal(migrateAdaptiveSpacing(noDate,clock(10)),noDate);
});

test('saved feedback remains read-only and a saved question cannot replay an assessment before its count boundary',()=>{
 const answered=submit({},clock(0)),id=answered.active.id,restored=normalizeAdaptive(JSON.parse(JSON.stringify(answered)));
 assert.deepEqual(restored,answered);assert.equal(restored.active.phase,'feedback');assert.deepEqual(submitAdaptive(restored,clock(10)),restored);
 const draft={...nextAdaptive(restored),active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:restored.results[id].key}};
 assert.deepEqual(submitAdaptive(draft,clock(3,999999)),draft);
 const ready=submitAdaptive(draft,clock(4));assert.equal(ready.results[id].attempts,2);assert.equal(answered.results[id].attempts,1);
});

test('spacing inconsistent with a saved answer cannot turn a mistake into a long successful interval',()=>{
 const answered=submit({},clock(0),{wrong:true}),id=answered.active.id,forged=structuredClone(answered);
 forged.results[id].spacing=nextReviewSpacing({version:2,streak:3,at:0,anchor:0,after:20},{correct:true,now:clock(1)});
 const restored=normalizeAdaptive(forged);assert.equal(restored.results[id].correct,false);assert.equal(restored.results[id].spacing,undefined);
 const migrated=migrateAdaptiveSpacing(restored,clock(5));assert.equal(migrated.results[id].spacing.streak,0);assert.equal(migrated.results[id].spacing.after,7);
});

test('a failed optional core review becomes targeted evidence without changing first-pass completion',()=>{
 const lesson=guidedLessons.find(l=>l.id==='pali-instrumental'),base=completed(lesson),step=lesson.steps[0];
 const reviewed={...base,review:{results:{[step.id]:{selected:step.choices.find(v=>v!==step.answer),assisted:false,attempts:1,spacing:nextReviewSpacing(null,{correct:false,now:200000})}},active:null}};
 const entries=courseGrammarEvidence([lesson],{[lesson.id]:reviewed}).instrumental;
 const entry=entries.find(x=>x.id.endsWith('/'+step.id));
 assert.equal(entry.weak,true);assert.equal(entry.unresolved,true);assert.equal(entry.stamp,base.answers[step.id].at);assert.equal(entry.attempts,1);
 assert.equal(reviewed.phase,'complete');assert.equal(reviewed.answers[step.id].correct,true);
 assert.deepEqual(base.answers,reviewed.answers);
});

test('all-correct spaced writing does not create a weakness and a real difficulty revision survives later successes',()=>{
 const lesson=guidedLessons.find(l=>l.id==='pali-instrumental'),base=completed(lesson),task=exercisesFor(lesson).find(e=>e.id==='instr-tool');
 const spacing=nextReviewSpacing(nextReviewSpacing(null,{correct:true,now:1000}),{correct:true,now:121000});
 const record={response:task.answers[0],correct:true,assisted:false,attempts:2,spacing};
 const session=result=>({...base,extended:{version:1,results:{[task.id]:result},active:null}});
 const entry=result=>courseGrammarEvidence([lesson],{[lesson.id]:session(result)}).instrumental.find(x=>x.id.endsWith('/'+task.id));
 assert.equal(entry(record).weak,false);assert.equal(entry(record).unresolved,false);
 const fixed={...record,attempts:3,hadDifficulty:true,difficultyAttempt:1};
 const before=entry(fixed);assert.equal(before.weak,true);assert.equal(before.unresolved,false);
 const later={...fixed,attempts:4,spacing:nextReviewSpacing(spacing,{correct:true,now:clock(40,200000)})};
 assert.equal(evidenceKey([entry(later)]),evidenceKey([before]));
 const missed={...later,response:'wrong',correct:false,attempts:5,difficultyAttempt:5,spacing:nextReviewSpacing(later.spacing,{correct:false,now:clock(50,300000)})};
 assert.notEqual(evidenceKey([entry(missed)]),evidenceKey([before]));assert.equal(entry(missed).unresolved,true);
 const legacy={...record,attempts:2};delete legacy.spacing;
 assert.equal(entry(legacy).weak,true,'old repeated attempts keep their historical difficulty');
});

test('a core question keeps the same difficulty evidence after correction and subsequent successful reviews',()=>{
 const lesson=guidedLessons.find(l=>l.id==='pali-instrumental'),base=completed(lesson),step=lesson.steps[0];
 const missed={selected:step.choices.find(v=>v!==step.answer),assisted:false,attempts:1,hadDifficulty:true,difficultyAttempt:1,spacing:nextReviewSpacing(null,{correct:false,now:200000})};
 const entries=result=>courseGrammarEvidence([lesson],{[lesson.id]:{...base,review:{results:{[step.id]:result},active:null}}}).instrumental;
 const failedKey=evidenceKey(entries(missed));
 const corrected={...missed,selected:step.answer,attempts:2,spacing:nextReviewSpacing(missed.spacing,{correct:true,now:clock(4,200001)})};
 assert.equal(evidenceKey(entries(corrected)),failedKey);
 assert.equal(entries(corrected).find(x=>x.id.endsWith('/'+step.id)).unresolved,false);
 const repeated={...corrected,attempts:3,spacing:nextReviewSpacing(corrected.spacing,{correct:true,now:clock(8,200002)})};
 assert.equal(evidenceKey(entries(repeated)),failedKey);
});

class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.value='';this.open=false;this.attributes={};}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(name,value){this.attributes[name]=value}
 focus(){}
}
function* walk(root){yield root;for(const child of root.children||[])if(typeof child==='object')yield* walk(child)}
const find=(panel,text)=>[...walk(panel)].find(n=>n.textContent===text);
const by=(panel,predicate)=>[...walk(panel)].find(predicate);
function ui(raw,context=clock(0)){
 let saved=structuredClone(raw),at={...context},returned=0,completedCalls=0,panel;const receipts=new Set();
 const render=()=>panel=createAdaptiveGrammarPanel({evidence:evidence(),raw:saved,onChange:s=>{saved=structuredClone(s)},onOverview:()=>returned++,now:()=>({...at}),onComplete:id=>{if(!receipts.has(id)){receipts.add(id);at.completed++;completedCalls++}return {...at}}});
 render();return {get panel(){return panel},get saved(){return saved},get returned(){return returned},get completedCalls(){return completedCalls},setNow:n=>{at={...n}},render};
}
function withDOM(run){const previous=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};try{run()}finally{globalThis.document=previous}}

test('waiting UI shows other-exercise distance, another topic and return controls without a minute timer',()=>withDOM(()=>{
 const {state}=fourWaiting({wrong:true}),h=ui(state,clock(10,301005));
 assert.equal(find(h.panel,'Start recommended practice'),undefined);
 assert.ok(by(h.panel,n=>n.textContent.includes('2 other exercises')));
 assert.equal(by(h.panel,n=>n.tagName==='option'&&n.value==='instrumental').disabled,true);
 assert.ok(find(h.panel,'Choose another topic'));find(h.panel,'Return to course').onclick();assert.equal(h.returned,1);assert.equal(h.panel.open,false);
 h.setNow(clock(12,301005));find(h.panel,'Check for ready reviews').onclick();assert.ok(find(h.panel,'Start recommended practice'));
 find(h.panel,'Start recommended practice').onclick();assert.ok(h.saved.active);assert.equal(h.completedCalls,0);
}));

test('a held grammar draft survives a five-minute pause and resumes unchanged after the required other work',()=>withDOM(()=>{
 const answered=submit({},clock(0)),id=answered.active.id;
 const draft={...nextAdaptive(answered),active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:answered.results[id].key}};
 const h=ui(draft,clock(1,301000));assert.deepEqual(h.saved,draft);assert.equal(find(h.panel,'Check answer'),undefined);
 assert.ok(find(h.panel,'Check for ready reviews'));assert.equal(h.completedCalls,0);
 h.setNow(clock(4,301000));find(h.panel,'Check for ready reviews').onclick();assert.ok(find(h.panel,'Check answer'));assert.equal(h.saved.active.response,adaptiveTask(id).answer);
 const form=by(h.panel,n=>n.tagName==='form');form.onsubmit({preventDefault(){}});
 assert.equal(h.completedCalls,1);assert.equal(h.saved.results[id].spacing.anchor,5);assert.equal(h.saved.results[id].spacing.after,13);
 form.onsubmit({preventDefault(){}});assert.equal(h.completedCalls,1);h.render();assert.equal(h.completedCalls,1);assert.equal(h.saved.results[id].attempts,2);
}));

test('feedback controls precede the long explanation and reload or Continue never counts another completion',()=>withDOM(()=>{
 const answered=submit({},clock(0)),h=ui(answered,clock(1)),nodes=[...walk(h.panel)];
 const next=nodes.findIndex(n=>n.textContent==='Another example'),source=nodes.findIndex(n=>n.textContent===adaptiveTask(answered.active.id).quote);assert.ok(next>=0&&source>next);
 assert.equal(h.saved.results[answered.active.id].attempts,1);h.render();assert.equal(h.saved.results[answered.active.id].attempts,1);assert.equal(h.completedCalls,0);
 assert.ok(find(h.panel,'Correct — without help'));find(h.panel,'Another example').onclick();assert.notEqual(h.saved.active.id,answered.active.id);assert.equal(h.completedCalls,0);
}));
