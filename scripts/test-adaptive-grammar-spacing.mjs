import test from 'node:test';
import assert from 'node:assert/strict';
import {grammarTopics} from '../pali/study/adaptive-grammar-data.js';
import {grammarProgress,recommendGrammar,normalizeAdaptive,startAdaptive,selectAdaptive,assistAdaptive,submitAdaptive,nextAdaptive,adaptiveTask,courseGrammarEvidence,evidenceKey} from '../pali/study/adaptive-grammar.js';
import {createAdaptiveGrammarPanel} from '../pali/study/adaptive-grammar-ui.js';
import {nextReviewSpacing} from '../pali/study/review-spacing.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession} from '../pali/study/lesson-session.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';

const minute=60000;
const evidence=(stamp=1)=>({instrumental:[{id:'course-instrumental',ref:'mn19:7.2',weak:true,unresolved:true,stamp,attempts:0}]});
const progress=(raw,now,ev=evidence())=>grammarProgress(ev,raw,now).find(t=>t.id==='instrumental');
function submit(raw,now,{ev=evidence(),wrong=false,help=false}={}){
 let state=startAdaptive(ev,raw,'instrumental',now);
 assert.ok(state.active,'an example must be ready');
 const task=adaptiveTask(state.active.id);
 const response=wrong?(task.kind==='choice'?task.choices.find(x=>x!==task.answer):'wrong'):task.answer;
 state=selectAdaptive(state,response);if(help)state=assistAdaptive(state);
 return submitAdaptive(state,now);
}
function fourWaiting({now=1000,wrong=false,help=false}={}){
 let state={},ids=[];
 for(let i=0;i<4;i++){
  state=submit(state,now+i,{wrong,help});ids.push(state.active.id);state=nextAdaptive(state);
 }
 assert.equal(new Set(ids).size,4,'no example may immediately repeat');
 return {state,ids,now};
}
const completed=lesson=>lesson.steps.reduce((s,q)=>continueLessonSession(lesson,submitLessonAnswer(lesson,lessonQuestion(s),q.answer,100),101),startLessonSession(lesson,99));

test('two distinct successes retain transfer evidence but cannot immediately become an A, B, A, B review',()=>{
 let state=nextAdaptive(submit({},1000));
 const first=Object.keys(state.results)[0];
 state=nextAdaptive(submit(state,1001));
 const p=progress(state,1002);
 assert.equal(p.demonstrated,true);assert.equal(p.due,false);assert.equal(p.waiting.length,2);
 assert.equal(p.nextDue,1000+2*minute);assert.equal(recommendGrammar(evidence(),state,1002),null);
 const manual=startAdaptive(evidence(),state,'instrumental',1002);
 assert.ok(manual.active);assert.ok(!Object.hasOwn(state.results,manual.active.id),'manual extra practice chooses an untouched example');
 assert.equal(recommendGrammar(evidence(),state,1000+2*minute-1),null);
 const due=startAdaptive(evidence(),state,undefined,1000+2*minute);
 assert.equal(due.active.id,first);
 const again=submitAdaptive(selectAdaptive(due,adaptiveTask(first).answer),1000+2*minute);
 assert.equal(again.results[first].spacing.streak,2);
 assert.equal(again.results[first].spacing.due,1000+10*minute);
 assert.equal(progress(again,1000+2*minute).demonstrated,true);
});

test('a topic with four recent mistakes waits without fallback, then resumes exactly at its due boundary',()=>{
 const {state,ids,now}=fourWaiting({wrong:true});
 const p=progress(state,now+4);
 assert.equal(p.need,true);assert.equal(p.demonstrated,false);assert.deepEqual(p.ready,[]);assert.equal(p.waiting.length,4);
 assert.equal(startAdaptive(evidence(),state,'instrumental',now+2*minute-1).active,null);
 assert.equal(recommendGrammar(evidence(),state,now+2*minute-1),null);
 const resumed=startAdaptive(evidence(),state,'instrumental',now+2*minute);
 assert.equal(resumed.active.id,ids[0]);
});

test('new course evidence reopens the transfer criterion without bypassing recent example deadlines',()=>{
 const {state,ids,now}=fourWaiting();
 const changed=evidence(5000),p=progress(state,now+10,changed);
 assert.equal(p.demonstrated,false);assert.equal(p.need,true);assert.equal(p.ready.length,0);
 assert.equal(startAdaptive(changed,state,'instrumental',now+10).active,null);
 const renewed=startAdaptive(changed,state,'instrumental',now+2*minute);
 assert.equal(renewed.active.id,ids[0]);
 const answered=submitAdaptive(selectAdaptive(renewed,adaptiveTask(ids[0]).answer),now+2*minute);
 assert.equal(answered.results[ids[0]].spacing.streak,1,'new evidence starts a short review interval');
 assert.notEqual(answered.results[ids[0]].key,state.results[ids[0]].key);
 assert.deepEqual(state.results[ids[0]].spacing,{version:1,streak:1,at:now,due:now+2*minute});
});

test('successive recall expands every interval and an error or helped answer resets the short wait',()=>{
 const topic=grammarTopics.find(t=>t.id==='instrumental'),task=topic.items.find(t=>t.kind==='type');
 let raw={version:1,results:{},active:null},at=0;
 for(const [index,minutes] of [2,8,30,120,1440,4320,10080,10080].entries()){
  raw={...raw,active:{id:task.id,phase:'question',response:task.answer,assisted:false,key:''}};
  raw=submitAdaptive(raw,at);
  const record=raw.results[task.id];
  assert.equal(record.spacing.streak,Math.min(index+1,7));
  assert.equal(record.spacing.due-at,minutes*minute);
  assert.equal(record.at,at);raw=nextAdaptive(raw);at=record.spacing.due;
 }
 raw={...raw,active:{id:task.id,phase:'question',response:'wrong',assisted:false,key:''}};
 raw=submitAdaptive(raw,at);assert.equal(raw.results[task.id].spacing.streak,0);assert.equal(raw.results[task.id].spacing.due,at+2*minute);
 at+=2*minute;raw=nextAdaptive(raw);
 raw={...raw,active:{id:task.id,phase:'question',response:task.answer,assisted:true,key:''}};
 raw=submitAdaptive(raw,at);assert.equal(raw.results[task.id].spacing.streak,0);assert.equal(raw.results[task.id].spacing.due,at+2*minute);
 assert.equal(progress(raw,at,{}).demonstrated,false);
});

test('legacy exact assessment times get a conservative first interval while evidence and total attempts survive',()=>{
 const current=nextAdaptive(submit({},1000)),id=Object.keys(current.results)[0];
 const legacy=structuredClone(current);delete legacy.results[id].spacing;legacy.results[id].attempts=8;
 const normal=normalizeAdaptive(legacy);assert.deepEqual(normal,legacy);
 const before=progress(normal,1000+2*minute-1);
 assert.ok(before.waiting.includes(id));assert.equal(before.nextDue,1000+2*minute);
 assert.ok(progress(normal,1000+2*minute).ready.includes(id));
 const draft={...normal,active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:normal.results[id].key}};
 const next=submitAdaptive(draft,1000+2*minute);
 assert.equal(next.results[id].attempts,9);assert.equal(next.results[id].spacing.streak,2,'eight total attempts are not a success streak');
 const noDate=structuredClone(legacy);noDate.results[id].at=0;
 assert.ok(progress(noDate,1).ready.includes(id));
});

test('saved feedback remains read-only and an early saved question cannot replay an assessment',()=>{
 const answered=submit({},1000),id=answered.active.id;
 const snapshot=JSON.parse(JSON.stringify(answered)),restored=normalizeAdaptive(snapshot);
 assert.deepEqual(restored,answered);assert.equal(restored.active.phase,'feedback');
 assert.deepEqual(submitAdaptive(restored,1001),restored);
 const draft={...nextAdaptive(restored),active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:restored.results[id].key}};
 assert.deepEqual(submitAdaptive(draft,1001),draft);
 const ready=submitAdaptive(draft,1000+2*minute);
 assert.equal(ready.results[id].attempts,2);assert.equal(answered.results[id].attempts,1);
});

test('spacing inconsistent with a saved answer cannot turn a mistake into a long successful interval',()=>{
 const answered=submit({},1000,{wrong:true}),id=answered.active.id,forged=structuredClone(answered);
 forged.results[id].spacing=nextReviewSpacing({version:1,streak:3,at:0,due:30*minute},{correct:true,now:1000});
 const restored=normalizeAdaptive(forged);
 assert.equal(restored.results[id].correct,false);assert.equal(restored.results[id].spacing,undefined);
 assert.equal(progress(restored,1001).nextDue,1000+2*minute);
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
 const later={...fixed,attempts:4,spacing:nextReviewSpacing(spacing,{correct:true,now:spacing.due})};
 assert.equal(evidenceKey([entry(later)]),evidenceKey([before]));
 const missed={...later,response:'wrong',correct:false,attempts:5,difficultyAttempt:5,spacing:nextReviewSpacing(later.spacing,{correct:false,now:later.spacing.due})};
 assert.notEqual(evidenceKey([entry(missed)]),evidenceKey([before]));assert.equal(entry(missed).unresolved,true);
 const legacy={...record,attempts:2};delete legacy.spacing;
 assert.equal(entry(legacy).weak,true,'old repeated attempts keep their historical difficulty');
});

test('a core question keeps the same difficulty evidence after correction and subsequent successful reviews',()=>{
 const lesson=guidedLessons.find(l=>l.id==='pali-instrumental'),base=completed(lesson),step=lesson.steps[0];
 const missed={selected:step.choices.find(v=>v!==step.answer),assisted:false,attempts:1,hadDifficulty:true,difficultyAttempt:1,spacing:nextReviewSpacing(null,{correct:false,now:200000})};
 const entries=result=>courseGrammarEvidence([lesson],{[lesson.id]:{...base,review:{results:{[step.id]:result},active:null}}}).instrumental;
 const failedKey=evidenceKey(entries(missed));
 const corrected={...missed,selected:step.answer,attempts:2,spacing:nextReviewSpacing(missed.spacing,{correct:true,now:missed.spacing.due})};
 assert.equal(evidenceKey(entries(corrected)),failedKey);
 assert.equal(entries(corrected).find(x=>x.id.endsWith('/'+step.id)).unresolved,false);
 const repeated={...corrected,attempts:3,spacing:nextReviewSpacing(corrected.spacing,{correct:true,now:corrected.spacing.due})};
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
function ui(raw,now=1000){
 let saved=structuredClone(raw),at=now,returned=0,panel;
 const render=()=>panel=createAdaptiveGrammarPanel({evidence:evidence(),raw:saved,onChange:s=>{saved=structuredClone(s)},onOverview:()=>returned++,now:()=>at});
 render();return {get panel(){return panel},get saved(){return saved},get returned(){return returned},setNow:n=>{at=n},render};
}
function withDOM(run){const previous=globalThis.document;globalThis.document={createElement:tag=>new Element(tag)};try{run()}finally{globalThis.document=previous}}

test('waiting UI offers another topic, return to course and a due-time check without a repeat loop',()=>withDOM(()=>{
 const {state,now}=fourWaiting({wrong:true}),h=ui(state,now+5);
 assert.equal(find(h.panel,'Start recommended practice'),undefined);
 assert.ok(find(h.panel,'Next scheduled grammar review in about 2 minutes.'));
 const option=by(h.panel,n=>n.tagName==='option'&&n.value==='instrumental');assert.equal(option.disabled,true);
 assert.ok(find(h.panel,'Choose another topic'));
 find(h.panel,'Return to course').onclick();assert.equal(h.returned,1);assert.equal(h.panel.open,false);
 h.setNow(now+2*minute);find(h.panel,'Check for ready reviews').onclick();
 assert.ok(find(h.panel,'Start recommended practice'));
 find(h.panel,'Start recommended practice').onclick();assert.ok(h.saved.active);
}));

test('a held saved question keeps its response and resumes only when its scheduled example is ready',()=>withDOM(()=>{
 const answered=submit({},1000),id=answered.active.id;
 const draft={...nextAdaptive(answered),active:{id,phase:'question',response:adaptiveTask(id).answer,assisted:false,key:answered.results[id].key}};
 const h=ui(draft,1001);
 assert.ok(find(h.panel,'Your saved answer is waiting for this example’s scheduled review. It will resume when the example is ready.'));
 assert.deepEqual(h.saved,draft);
 assert.equal(find(h.panel,'Check answer'),undefined);
 h.setNow(1000+2*minute);find(h.panel,'Check for ready reviews').onclick();
 assert.ok(find(h.panel,'Check answer'));assert.equal(h.saved.active.response,adaptiveTask(id).answer);
}));

test('feedback continuation precedes the long source explanation and reload never records another attempt',()=>withDOM(()=>{
 const answered=submit({},1000),h=ui(answered,1001),nodes=[...walk(h.panel)];
 const next=nodes.findIndex(n=>n.textContent==='Another example'),source=nodes.findIndex(n=>n.textContent===adaptiveTask(answered.active.id).quote);
 assert.ok(next>=0&&source>next);
 assert.equal(h.saved.results[answered.active.id].attempts,1);h.render();assert.equal(h.saved.results[answered.active.id].attempts,1);
 assert.ok(find(h.panel,'Correct — without help'));
 find(h.panel,'Another example').onclick();assert.notEqual(h.saved.active.id,answered.active.id);
}));
