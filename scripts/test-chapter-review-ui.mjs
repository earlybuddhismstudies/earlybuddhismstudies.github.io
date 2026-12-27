import test from 'node:test';
import assert from 'node:assert/strict';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {startLessonSession,lessonQuestion,selectLessonAnswer,submitLessonAnswer,continueLessonSession,normalizeLessonSession} from '../pali/study/lesson-session.js';
import {chapterPracticeProgress,selectChapterReview,submitChapterReview} from '../pali/study/lesson-mastery.js';
import {extendedProgress,chooseExtendedExercise,selectExtended,submitExtended,pauseExtended,selfReviewedExercise,slottedExercise} from '../pali/study/lesson-extended.js';
import {chapterReviewSummary,openChapterReview,createChapterReviewPanel} from '../pali/study/chapter-review.js';
import {createGuidedLesson} from '../pali/study/guided-lesson-ui.js';

// Small DOM/event harness for visible controls and their state transitions.
// It deliberately does not emulate layout or inspect CSS implementation.
class Element{
 constructor(tag){
  this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.events={};this.dataset={};
  this.value='';this.open=false;this.hidden=false;this.className='';this._text='';
  const classes=new Set();this.classList={
   add:(...names)=>names.forEach(name=>classes.add(name)),
   toggle:(name,force)=>{const enabled=force??!classes.has(name);if(enabled)classes.add(name);else classes.delete(name);return enabled}
  };
 }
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
const nodes=(root,predicate)=>[...walk(root)].filter(predicate);
const control=(root,label)=>nodes(root,node=>node.tagName==='BUTTON'&&node.textContent===label)[0];
const hasText=(root,text)=>nodes(root,node=>node.textContent===text).length>0;
const click=(root,label)=>{const button=control(root,label);assert.ok(button,'Missing button: '+label);assert.notEqual(button.disabled,true);button.onclick()};
const submit=root=>{const form=nodes(root,node=>node.tagName==='FORM')[0];assert.ok(form,'Missing answer form');form.onsubmit({preventDefault(){}});return form};
function withDOM(run){
 const previous=globalThis.document;
 globalThis.document={createElement:tag=>new Element(tag),createDocumentFragment:()=>new Element('#document-fragment')};
 try{return run()}finally{globalThis.document=previous}
}

const origin=1000000,minute=60000;
const lesson={...guidedLessons[0],steps:guidedLessons[0].steps.slice(0,1)};
const step=lesson.steps[0],nextLesson=guidedLessons[1];
const context=(completed=1,now=origin+20)=>({now,completed});
const reload=session=>normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));
const wrongAnswer=step.choices.find(choice=>choice!==step.answer);
function firstRound({wrong=false,feedback=false}={}){
 let session=lessonQuestion(startLessonSession(lesson,origin));
 session=submitLessonAnswer(lesson,session,wrong?wrongAnswer:step.answer,context(1,origin+10));
 return feedback?session:continueLessonSession(lesson,session,context(1,origin+11));
}
const response=exercise=>slottedExercise(exercise)?exercise.blanks.map(blank=>blank.answer):exercise.kind==='type'?exercise.answers[0]:selfReviewedExercise(exercise)?'My own explanation':Array.from({length:exercise.kind==='order'?exercise.parts.length:exercise.pairs.length},(_,i)=>i);
function completeExtras(session,except=[]){
 const results=Object.fromEntries(exercisesFor(lesson).filter(exercise=>!except.includes(exercise.id)).map(exercise=>[exercise.id,{
  response:response(exercise),correct:selfReviewedExercise(exercise)?null:true,assisted:false,attempts:1,
  ...(selfReviewedExercise(exercise)?{reviewed:true}:{})
 }]));
 return {...session,extended:{version:1,results,active:null}};
}
const row=session=>({lesson,session,completed:session.phase==='complete',skipped:false});
function harness(initial,completed=1){
 let saved=reload(initial),time=origin+20,count=completed,panel,writes=0,nexts=0,pauses=0;
 const receipts=new Set(),clock=()=>context(count,time);
 const render=()=>{panel=createGuidedLesson({lesson,session:saved,nextLesson,courseProgress:[row(saved),{lesson:nextLesson}],
  now:clock,onComplete:id=>{if(!receipts.has(id)){receipts.add(id);count++}return clock()},
  onSession:session=>{saved=structuredClone(session);writes++;return true},onRender:render,
  onNext:()=>{nexts++},onPause:()=>{pauses++},onRestart:()=>{}
 });return panel};
 return {render,clock,setNow:at=>{time=at},setCompleted:value=>{count=value},reload:()=>{saved=reload(saved);return render()},
  get panel(){return panel},get saved(){return saved},get writes(){return writes},get completed(){return count},get events(){return receipts.size},get nexts(){return nexts},get pauses(){return pauses}};
}

test('waiting core mistakes leave fresh varied practice available without counting navigation',()=>withDOM(()=>{
 const base=firstRound({wrong:true}),h=harness(base);h.render();
 assert.deepEqual(chapterPracticeProgress(lesson,h.saved,h.clock()).waiting,[step.id]);
 assert.ok(control(h.panel,'Start varied practice'));assert.equal(control(h.panel,'Practise the remaining core questions'),undefined);
 assert.ok(control(h.panel,'Continue to the next unit'));
 assert.ok(hasText(h.panel,'Next review after 2 other completed exercises.'));
 click(h.panel,'Start varied practice');assert.equal(h.saved.extended.active.phase,'question');
 assert.equal(h.saved.review?.active??null,null);assert.equal(h.events,0);
 assert.deepEqual(h.saved.answers,base.answers);assert.equal(h.saved.completedAt,base.completedAt);
}));

test('a submitted first-round answer counts once; Continue and reloaded feedback count nothing',()=>withDOM(()=>{
 const initial=selectLessonAnswer(lesson,lessonQuestion(startLessonSession(lesson,origin)),step.answer),h=harness(initial,0);h.render();
 const form=submit(h.panel);assert.equal(h.events,1);assert.equal(h.completed,1);
 assert.equal(h.saved.answers[step.id].spacing.anchor,1);assert.equal(h.saved.answers[step.id].spacing.after,4);
 const assessed=structuredClone(h.saved);form.onsubmit({preventDefault(){}});assert.deepEqual(h.saved,assessed);assert.equal(h.events,1);
 h.reload();assert.ok(hasText(h.panel,'Correct'));assert.equal(h.events,1);
 click(h.panel,'See practice results');assert.equal(h.saved.phase,'complete');assert.equal(h.saved.extended.active.phase,'question');assert.equal(h.events,1);
}));

test('five minutes away do not unlock a retry; exactly two other exercises do',()=>withDOM(()=>{
 const base=completeExtras(firstRound({wrong:true})),h=harness(base);h.render();
 for(const label of ['Practise the remaining core questions','Continue varied practice','Start varied practice','Review ready questions'])assert.equal(control(h.panel,label),undefined,label);
 assert.ok(control(h.panel,'Check for ready reviews'));assert.ok(control(h.panel,'Continue to the next unit'));
 h.setNow(origin+5*minute);click(h.panel,'Check for ready reviews');assert.equal(h.writes,0);assert.deepEqual(h.saved,base);
 assert.equal(control(h.panel,'Practise the remaining core questions'),undefined);
 click(h.panel,'Continue to the next unit');assert.equal(h.nexts,1);assert.equal(h.events,0);
 h.setCompleted(2);h.render();assert.equal(control(h.panel,'Practise the remaining core questions'),undefined);
 h.setCompleted(3);click(h.panel,'Check for ready reviews');click(h.panel,'Practise the remaining core questions');
 assert.equal(h.saved.review.active.id,step.id);assert.equal(h.saved.review.active.phase,'question');
 assert.equal(h.saved.phase,'complete');assert.equal(h.saved.completedAt,base.completedAt);assert.equal(h.events,0);
}));

test('initial success becomes optional after three other exercises and a correct review anchors eight more',()=>withDOM(()=>{
 const base=completeExtras(firstRound()),progress=[row(base)],opened=[];let clock=context(1);
 const panel=createChapterReviewPanel({progress,now:()=>clock,onReview:id=>opened.push(id)});
 assert.equal(chapterReviewSummary(progress,clock).count,0);assert.equal(control(panel,'Review a ready question'),undefined);
 assert.ok(hasText(panel,'Next chapter review after 3 other completed exercises.'));
 clock=context(1,origin+5*minute);click(panel,'Check for ready chapter reviews');assert.equal(chapterReviewSummary(progress,clock).count,0);
 clock=context(4,origin+5*minute);click(panel,'Check for ready chapter reviews');click(panel,'Review a ready question');assert.deepEqual(opened,[lesson.id]);
 const h=harness(base,4);h.render();click(h.panel,'Review ready questions');assert.equal(h.saved.review.active.spaced,true);
 const option=nodes(h.panel,n=>n.tagName==='INPUT'&&n.type==='radio'&&n.value===step.answer)[0];option.checked=true;option.onchange();submit(h.panel);
 assert.equal(h.events,1);assert.equal(h.saved.review.results[step.id].spacing.anchor,5);assert.equal(h.saved.review.results[step.id].spacing.after,13);
 assert.deepEqual(h.saved.answers,base.answers);assert.equal(h.saved.completedAt,base.completedAt);assert.equal(h.saved.phase,'complete');
}));

test('home Review excludes untouched extras and submitted self-reviewed responses',()=>{
 const base=firstRound(),free=exercisesFor(lesson).find(selfReviewedExercise);assert.ok(free);
 let session=chooseExtendedExercise(lesson,base,free.id,context());
 session=submitExtended(lesson,selectExtended(lesson,session,'My own reading'),context());session=pauseExtended(session);
 const summary=chapterReviewSummary([row(session)],context());assert.equal(summary.count,0);assert.deepEqual(summary.rows[0].extendedIds,[]);
 assert.equal(session.extended.results[free.id].correct,null);assert.equal(session.extended.results[free.id].reviewed,false);assert.equal(session.extended.results[free.id].spacing,undefined);
 assert.equal(chapterReviewSummary([row(session)],context(1,origin+5*minute)).count,0);
 const ready=chapterReviewSummary([row(session)],context(4));assert.deepEqual(ready.rows[0].coreIds,[step.id]);assert.deepEqual(ready.rows[0].extendedIds,[]);
 assert.equal(chapterReviewSummary([{...row(session),skipped:true}],context(4)).rows.length,0);
});

test('saved core draft and feedback remain intact without another completion after reload',()=>withDOM(()=>{
 const base=completeExtras(firstRound());let active=openChapterReview(lesson,base,context(4));active=selectChapterReview(lesson,active,step.answer);
 assert.strictEqual(openChapterReview(lesson,active,context(4)),active);
 const h=harness(active,4);h.render();assert.equal(nodes(h.panel,n=>n.tagName==='INPUT'&&n.type==='radio'&&n.value===step.answer)[0].checked,true);
 const form=submit(h.panel);assert.equal(h.saved.review.results[step.id].attempts,1);assert.equal(h.events,1);
 const assessed=structuredClone(h.saved);form.onsubmit({preventDefault(){}});h.reload();assert.deepEqual(h.saved,assessed);assert.equal(h.events,1);
 assert.strictEqual(openChapterReview(lesson,h.saved,h.clock()),h.saved);assert.equal(h.saved.review.active.phase,'feedback');
}));

test('saved varied drafts and feedback take precedence over a ready core review and count one answer',()=>withDOM(()=>{
 const exercise=exercisesFor(lesson).find(e=>e.kind==='type'),base=completeExtras(firstRound(),[exercise.id]);
 let active=chooseExtendedExercise(lesson,base,exercise.id,context());active=selectExtended(lesson,active,response(exercise));
 assert.strictEqual(openChapterReview(lesson,active,context(4)),active);
 const h=harness(active,4);h.render();assert.equal(nodes(h.panel,n=>n.id==='extended-answer')[0].value,response(exercise));
 const form=submit(h.panel),assessed=structuredClone(h.saved);assert.equal(h.events,1);assert.equal(h.saved.extended.results[exercise.id].spacing.anchor,5);
 form.onsubmit({preventDefault(){}});h.reload();assert.deepEqual(h.saved,assessed);assert.equal(h.events,1);
 assert.strictEqual(openChapterReview(lesson,h.saved,h.clock()),h.saved);assert.equal(h.saved.review?.active??null,null);
 const ids=[],panel=createChapterReviewPanel({progress:[row(h.saved)],now:h.clock,onReview:id=>ids.push(id)});
 click(panel,'Continue saved chapter practice');assert.deepEqual(ids,[lesson.id]);
}));

test('free responses count only their explicit self-review confirmation, once',()=>withDOM(()=>{
 const exercise=exercisesFor(lesson).find(selfReviewedExercise),base=firstRound();
 let active=chooseExtendedExercise(lesson,base,exercise.id,context());active=selectExtended(lesson,active,'My own explanation');
 const h=harness(active);h.render();submit(h.panel);assert.equal(h.events,0);assert.equal(h.saved.extended.results[exercise.id].correct,null);
 h.reload();assert.equal(h.events,0);const acknowledge=control(h.panel,'Reviewed — continue');assert.ok(acknowledge);acknowledge.onclick();
 assert.equal(h.events,1);assert.equal(h.saved.extended.results[exercise.id].reviewed,true);
 acknowledge.onclick();assert.equal(h.events,1);assert.equal(h.saved.extended.results[exercise.id].correct,null);
}));

test('another completed varied answer releases an old core mistake and Continue interleaves it',()=>withDOM(()=>{
 const base=firstRound({wrong:true}),exercise=exercisesFor(lesson).find(e=>e.kind==='type');
 let active=chooseExtendedExercise(lesson,base,exercise.id,context(2));active=selectExtended(lesson,active,response(exercise));
 const h=harness(active,2);h.render();submit(h.panel);assert.equal(h.completed,3);assert.equal(h.events,1);
 const before=structuredClone(h.saved.extended.results);click(h.panel,'Continue practice');
 assert.equal(h.saved.review.active.id,step.id);assert.equal(h.saved.extended.active,null);assert.deepEqual(h.saved.extended.results,before);assert.equal(h.events,1);
 assert.deepEqual(h.saved.answers,base.answers);assert.equal(h.saved.completedAt,base.completedAt);
}));

test('saved core and varied questions cannot submit before their count threshold even after a long pause',()=>withDOM(()=>{
 const core=firstRound({wrong:true});
 const coreDraft=reload({...core,review:{results:{},active:{id:step.id,phase:'question',selection:step.answer,assisted:false}}});
 const exercise=exercisesFor(lesson).find(e=>e.kind==='type');let extra=chooseExtendedExercise(lesson,firstRound(),exercise.id,context());
 extra=submitExtended(lesson,selectExtended(lesson,extra,response(exercise)),context(2));
 const extraDraft=reload({...extra,extended:{...extra.extended,active:{...extra.extended.active,phase:'question',spaced:true}}});
 for(const {draft,after,kind} of [{draft:coreDraft,after:core.answers[step.id].spacing.after,kind:'core'},{draft:extraDraft,after:extra.extended.results[exercise.id].spacing.after,kind:'extra'}]){
  const early=context(after-1,origin+5*minute);
  assert.strictEqual(kind==='core'?submitChapterReview(lesson,draft,false,early):submitExtended(lesson,draft,early),draft);
  const h=harness(draft,after-1);h.setNow(early.now);h.render();assert.ok(hasText(h.panel,'Your saved question is waiting'));
  assert.equal(nodes(h.panel,n=>n.tagName==='BUTTON'&&n.type==='submit'&&!n.disabled).length,0);
  click(h.panel,'Check for ready reviews');click(h.panel,'Save and leave');click(h.panel,'Continue to the next unit');assert.equal(h.events,0);assert.equal(h.writes,0);assert.deepEqual(h.saved,draft);
  h.setCompleted(after);click(h.panel,'Check for ready reviews');assert.ok(control(h.panel,'Check answer'));
  if(kind==='core')assert.equal(nodes(h.panel,n=>n.tagName==='INPUT'&&n.type==='radio'&&n.value===step.answer)[0].checked,true);
  else assert.equal(nodes(h.panel,n=>n.id==='extended-answer')[0].value,response(exercise));
  h.reload();assert.deepEqual(h.saved,draft);submit(h.panel);assert.equal(h.events,1);
 }
}));

