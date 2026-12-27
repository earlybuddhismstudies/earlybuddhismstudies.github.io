import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPracticeActivity} from '../assets/pali-practice-activity.js';
import {stage,historyFor} from '../assets/pali-learning.js';
import {recordPracticeAssessment,recordSkillStudy} from '../pali/study/practice-completion.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession,migrateLessonSessionSpacing} from '../pali/study/lesson-session.js';
import {chapterPracticeProgress} from '../pali/study/lesson-mastery.js';
import {chooseExtendedExercise,selectExtended,submitExtended,selfReviewedExercise,slottedExercise} from '../pali/study/lesson-extended.js';
import {startAdaptive,selectAdaptive,submitAdaptive,adaptiveTask,grammarProgress} from '../pali/study/adaptive-grammar.js';
import {createGuidedLesson} from '../pali/study/guided-lesson-ui.js';

const NOW=1800000000000,DAY=86400000;
const lesson={...guidedLessons[0],steps:guidedLessons[0].steps.slice(0,1)},step=lesson.steps[0];
const word={id:'word:92',kind:'word',r:92};
const written={id:'form:92:masc acc sg:type',choiceId:'form:92:masc acc sg:choose',kind:'form',r:92,mode:'type'};
const response=e=>slottedExercise(e)?e.blanks.map(b=>b.answer):e.kind==='type'?e.answers[0]:selfReviewedExercise(e)?'My own explanation':Array.from({length:e.kind==='order'?e.parts.length:e.pairs.length},(_,i)=>i);
function storage(){
 const data={};
 Object.defineProperties(data,{getItem:{value:key=>data[key]??null},setItem:{writable:true,value:(key,value)=>{data[key]=String(value)}}});
 return data;
}
function withStorage(run){
 const previous=globalThis.localStorage,store=storage();globalThis.localStorage=store;
 try{return run(store)}finally{globalThis.localStorage=previous}
}
function complete(activity,id,now=NOW){activity.complete(id);return activity.snapshot(now)}
function firstRound(activity,id='initial-core'){
 let session=lessonQuestion(startLessonSession(lesson,NOW));
 session=submitLessonAnswer(lesson,session,step.answer,complete(activity,id));
 return continueLessonSession(lesson,session,activity.snapshot(NOW));
}
function assess(activity,ledger,item,eventId,outcome={correct:true,assisted:false},now=NOW,uid='integration'){
 return recordPracticeAssessment({uid,item,outcome,ledger,activity,eventId,now});
}

test('real vocabulary, grammar and varied submissions together release a core review after three other exercises',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map(),session=firstRound(activity);
 assert.equal(activity.count(),1);
 assert.deepEqual(chapterPracticeProgress(lesson,session,activity.snapshot(NOW+5*60000)).dueReview,[]);
 const writtenResult=assess(activity,ledger,written,'written-first');
 assert.equal(writtenResult.context.completed,2);assert.equal(activity.count(),2);
 assert.equal(chapterPracticeProgress(lesson,session,activity.snapshot(NOW)).nextExercises,2);
 let grammar=startAdaptive({},null,'instrumental',activity.snapshot(NOW));
 const task=adaptiveTask(grammar.active.id);
 grammar=selectAdaptive(grammar,task.answer);
 grammar=submitAdaptive(grammar,complete(activity,'grammar-first'));
 assert.equal(grammar.results[task.id].spacing.anchor,3);
 assert.equal(chapterPracticeProgress(lesson,session,activity.snapshot(NOW)).nextExercises,1);
 const varied=exercisesFor(lesson).find(e=>!selfReviewedExercise(e));assert.ok(varied);
 let extended=chooseExtendedExercise(lesson,session,varied.id,activity.snapshot(NOW));
 extended=selectExtended(lesson,extended,response(varied));
 extended=submitExtended(lesson,extended,complete(activity,'varied-first'));
 assert.equal(extended.extended.results[varied.id].spacing.anchor,4);
 assert.deepEqual(chapterPracticeProgress(lesson,extended,activity.snapshot(NOW)).dueReview,[step.id]);
 assert.equal(stage(ledger.get(written.id),false,activity.snapshot(NOW)),'Recognised');
 assert.ok(grammarProgress({},grammar,activity.snapshot(NOW)).find(topic=>topic.id===task.topic).waiting.includes(task.id));
 assert.equal(activity.count(),4);
 assert.deepEqual(extended.answers,session.answers);assert.equal(extended.completedAt,session.completedAt);
}));

test('typed production and recognition share one post-submission anchor and duplicate feedback cannot reassess either ID',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map();
 const first=assess(activity,ledger,written,'typed-once');
 assert.equal(first.saved,true);assert.equal(activity.count(),1);
 for(const id of [written.id,written.choiceId]){
  assert.equal(ledger.get(id).attempts,1);assert.equal(ledger.get(id).streak,1);
  assert.equal(ledger.get(id).reviewSpacing.anchor,1);assert.equal(ledger.get(id).reviewSpacing.after,4);
 }
 const snapshot=structuredClone([...ledger]);
 assert.equal(assess(activity,ledger,written,'typed-once').saved,true);
 assert.equal(activity.count(),1);assert.deepEqual([...ledger],snapshot);
 const restored=historyFor('integration',activity.snapshot(NOW+5*60000));
 assert.equal(assess(activity,restored,written,'typed-once',undefined,NOW+5*60000).saved,true);
 assert.equal(activity.count(),1);assert.deepEqual([...restored],snapshot);
 assert.equal(stage(restored.get(written.id),false,activity.snapshot(NOW+5*60000)),'Recognised');
}));

test('opening help is not intervening work, but completing a helped response counts once and shortens the gap',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map();
 assert.equal(recordSkillStudy({uid:'integration',item:word,ledger,activity,now:NOW}),true);
 assert.equal(activity.count(),0);assert.equal(ledger.get(word.id).attempts,undefined);assert.equal(ledger.get(word.id).reviewSpacing,undefined);
 const helped=assess(activity,ledger,word,'helped-response',{correct:true,assisted:true});
 assert.equal(helped.saved,true);assert.equal(activity.count(),1);
 assert.equal(ledger.get(word.id).attempts,undefined,'help does not invent an assessed failure');
 assert.equal(ledger.get(word.id).reviewSpacing.anchor,1);assert.equal(ledger.get(word.id).reviewSpacing.after,3);
 assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW+5*60000)),'Cooling down');
 recordSkillStudy({uid:'integration',item:word,ledger,activity,now:NOW+5*60000});
 assert.equal(activity.count(),1);assert.equal(ledger.get(word.id).reviewSpacing.after,3);
 complete(activity,'other-one');assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW)),'Cooling down');
 complete(activity,'other-two');assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW)),'Review due');
}));

test('retrying a partially saved typed assessment completes the missing alias without another receipt or primary attempt',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map(),write=store.setItem;let fail=true;
 store.setItem=(key,value)=>{if(fail&&key==='ebs-skills-v1/integration/'+written.choiceId)throw new Error('Temporary storage failure');write(key,value)};
 assert.equal(assess(activity,ledger,written,'partial-write').saved,false);
 assert.equal(activity.count(),1);assert.equal(ledger.get(written.id).attempts,1);assert.equal(ledger.has(written.choiceId),false);
 fail=false;
 assert.equal(assess(activity,ledger,written,'partial-write').saved,true);
 assert.equal(activity.count(),1);assert.equal(ledger.get(written.id).attempts,1);assert.equal(ledger.get(written.choiceId).attempts,1);
}));

test('an older completion callback cannot replay after a newer assessment of the same typed skill',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map();
 assert.equal(assess(activity,ledger,written,'attempt-A').saved,true);
 for(let i=0;i<3;i++)complete(activity,'between-A-and-B-'+i);
 assert.equal(stage(ledger.get(written.id),false,activity.snapshot(NOW)),'Review due');
 assert.equal(assess(activity,ledger,written,'attempt-B',undefined,NOW+1000).saved,true);
 const settled=structuredClone([...ledger]),count=activity.count();
 for(const id of [written.id,written.choiceId]){
  assert.equal(ledger.get(id).attempts,2);assert.equal(ledger.get(id).reviewSpacing.streak,2);
  assert.equal(ledger.get(id).reviewSpacing.anchor,5);assert.equal(ledger.get(id).reviewSpacing.after,13);
 }
 assert.equal(assess(activity,ledger,written,'attempt-A',{correct:false,assisted:false},NOW+5*60000).saved,true);
 assert.equal(activity.count(),count);assert.deepEqual([...ledger],settled);
 const restored=historyFor('integration',activity.snapshot(NOW+DAY));
 assert.equal(assess(activity,restored,written,'attempt-A',undefined,NOW+DAY).saved,true);
 assert.equal(activity.count(),count);assert.deepEqual([...restored],settled);
}));

test('the first calendar interval cannot be accelerated by many further exercise completions',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store}),ledger=new Map();
 for(let attempt=1;attempt<=4;attempt++){
  const result=assess(activity,ledger,word,'word-attempt-'+attempt);
  assert.equal(result.saved,true);
  if(attempt<4){
   const gap=[3,8,20][attempt-1];
   assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW+5*60000)),attempt===1?'Recognised':'Mastered');
   for(let i=0;i<gap;i++)complete(activity,'intervening-'+attempt+'-'+i);
   assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW)),'Review due');
  }
 }
 const schedule=ledger.get(word.id).reviewSpacing;assert.equal(schedule.streak,4);assert.equal(schedule.due,NOW+DAY);assert.equal(schedule.after,undefined);
 for(let i=0;i<60;i++)complete(activity,'later-'+i);
 assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW+DAY-1)),'Mastered');
 assert.equal(stage(ledger.get(word.id),false,activity.snapshot(NOW+DAY)),'Review due');
}));

test('legacy minute anchors migrate once and remain unchanged by a five-minute pause or reload',()=>withStorage(store=>{
 const activity=createPracticeActivity('integration',{storage:store});
 let legacy=lessonQuestion(startLessonSession(lesson,NOW));
 legacy=submitLessonAnswer(lesson,legacy,step.answer,NOW);legacy=continueLessonSession(lesson,legacy,NOW);
 const original=structuredClone(legacy),migrated=migrateLessonSessionSpacing(lesson,legacy,activity.snapshot(NOW));
 assert.deepEqual(legacy,original);assert.equal(activity.count(),0);
 assert.equal(migrated.answers[step.id].spacing.anchor,0);assert.equal(migrated.answers[step.id].spacing.after,3);
 const restored=normalizeLessonSession(lesson,JSON.parse(JSON.stringify(migrated)));
 assert.strictEqual(migrateLessonSessionSpacing(lesson,restored,activity.snapshot(NOW+5*60000)),restored);
 assert.equal(chapterPracticeProgress(lesson,restored,activity.snapshot(NOW+5*60000)).nextExercises,3);
 complete(activity,'other-first');complete(activity,'other-second');
 assert.deepEqual(chapterPracticeProgress(lesson,restored,activity.snapshot(NOW+DAY)).dueReview,[]);
 complete(activity,'other-third');assert.deepEqual(chapterPracticeProgress(lesson,restored,activity.snapshot(NOW+DAY)).dueReview,[step.id]);
}));

test('another profile’s completed work cannot release this profile’s waiting skill',()=>withStorage(store=>{
 const a=createPracticeActivity('learner-a',{storage:store}),b=createPracticeActivity('learner-b',{storage:store}),ledger=new Map();
 assess(a,ledger,word,'a-first',undefined,NOW,'learner-a');
 for(let i=0;i<8;i++)complete(b,'b-'+i);
 assert.equal(a.count(),1);assert.equal(b.count(),8);
 assert.equal(stage(ledger.get(word.id),false,a.snapshot(NOW+5*60000)),'Recognised');
 for(let i=0;i<3;i++)complete(a,'a-other-'+i);
 assert.equal(stage(ledger.get(word.id),false,a.snapshot(NOW)),'Review due');
}));

// Small event harness for the real course controls. No visual/layout assertions.
class Element{
 constructor(tag){this.tagName=tag.toUpperCase();this.children=[];this.events={};this.attributes={};this.dataset={};this._text='';this.value='';this.open=false;this.hidden=false;this.className='';const classes=new Set();this.classList={add:(...values)=>values.forEach(value=>classes.add(value)),toggle:(value,on)=>{const enabled=on??!classes.has(value);if(enabled)classes.add(value);else classes.delete(value);return enabled}}}
 set textContent(value){this._text=String(value??'');this.children=[]}
 get textContent(){return this._text+this.children.map(child=>typeof child==='object'?child.textContent:String(child)).join('')}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this._text='';this.children=children}
 setAttribute(name,value){this.attributes[name]=String(value)}
 addEventListener(name,fn){(this.events[name]??=[]).push(fn)}
 dispatch(name,event={}){for(const fn of this.events[name]||[])fn(event)}
 querySelector(tag){return [...walk(this)].slice(1).find(node=>node.tagName===tag.toUpperCase())||null}
 focus(){}
 scrollIntoView(){}
}
function* walk(node){yield node;for(const child of node.children||[])if(typeof child==='object')yield* walk(child)}
const find=(root,predicate)=>[...walk(root)].find(predicate);
const button=(root,text)=>find(root,node=>node.tagName==='BUTTON'&&node.textContent===text);
const form=root=>find(root,node=>node.tagName==='FORM');
function withDOM(run){const previous=globalThis.document;globalThis.document={createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('fragment')};try{return run()}finally{globalThis.document=previous}}
function uiHarness(initial,activity){
 let session=initial,panel;
 const render=()=>panel=createGuidedLesson({lesson,session,nextLesson:guidedLessons[1],courseProgress:[{lesson,session,completed:session.phase==='complete'}],now:()=>activity.snapshot(NOW),onComplete:id=>complete(activity,id),onSession:next=>{session=structuredClone(next);return true},onRender:()=>render(),onPause:()=>{},onNext:()=>{},onRestart:()=>{}});
 return {render,get panel(){return panel},get session(){return session},reload:()=>{session=normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));return render()}};
}

test('the actual first-pass UI counts a submitted answer once; drafts and restored feedback do not',()=>withStorage(store=>withDOM(()=>{
 const activity=createPracticeActivity('integration',{storage:store}),h=uiHarness(lessonQuestion(startLessonSession(lesson,NOW)),activity);h.render();
 const radio=find(h.panel,node=>node.tagName==='INPUT'&&node.type==='radio'&&node.value===step.answer);assert.ok(radio);radio.checked=true;radio.onchange();assert.equal(activity.count(),0);
 h.reload();assert.equal(activity.count(),0);
 const before=form(h.panel);before.onsubmit({preventDefault(){}});
 assert.equal(activity.count(),1);assert.equal(h.session.answers[step.id].spacing.anchor,1);assert.equal(h.session.answers[step.id].spacing.after,4);
 before.onsubmit({preventDefault(){}});assert.equal(activity.count(),1);
 h.reload();assert.equal(activity.count(),1);assert.equal(h.session.phase,'feedback');
 button(h.panel,'See practice results').onclick();assert.equal(activity.count(),1);assert.equal(h.session.phase,'complete');
})));

test('a free response counts only at explicit self-review acknowledgement, after any comparisons or revisions',()=>withStorage(store=>withDOM(()=>{
 const activity=createPracticeActivity('integration',{storage:store}),base=firstRound(activity),exercise=exercisesFor(lesson).find(selfReviewedExercise);assert.ok(exercise);
 const initial=chooseExtendedExercise(lesson,base,exercise.id,activity.snapshot(NOW));
 const h=uiHarness(initial,activity);h.render();
 const input=find(h.panel,node=>node.id==='extended-answer');input.value='My reading before comparison';input.dispatch('input');assert.equal(activity.count(),1);
 const compare=form(h.panel);compare.onsubmit({preventDefault(){}});assert.equal(activity.count(),1);assert.equal(h.session.extended.results[exercise.id].reviewed,false);
 compare.onsubmit({preventDefault(){}});assert.equal(activity.count(),1);
 h.reload();assert.equal(activity.count(),1);button(h.panel,'Revise my answer').onclick();assert.equal(activity.count(),1);
 const revised=find(h.panel,node=>node.id==='extended-answer');revised.value='My revised reading after comparison';revised.dispatch('input');form(h.panel).onsubmit({preventDefault(){}});
 assert.equal(activity.count(),1);assert.equal(h.session.extended.results[exercise.id].attempts,2);
 const acknowledgement=button(h.panel,'Reviewed — continue');assert.ok(acknowledgement);acknowledgement.onclick();
 assert.equal(activity.count(),2);assert.equal(h.session.extended.results[exercise.id].reviewed,true);assert.equal(h.session.extended.results[exercise.id].correct,null);assert.equal(h.session.extended.results[exercise.id].spacing,undefined);
 acknowledgement.onclick();assert.equal(activity.count(),2);h.reload();assert.equal(activity.count(),2);
})));
