import test from 'node:test';
import assert from 'node:assert/strict';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {exercisesFor} from '../pali/study/lesson-exercise-bank.js';
import {startLessonSession,lessonQuestion,submitLessonAnswer,continueLessonSession,normalizeLessonSession} from '../pali/study/lesson-session.js';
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

const minute=60000,origin=1000000;
const lesson={...guidedLessons[0],steps:guidedLessons[0].steps.slice(0,1)};
const step=lesson.steps[0],nextLesson=guidedLessons[1];
const reload=session=>normalizeLessonSession(lesson,JSON.parse(JSON.stringify(session)));
const wrongAnswer=step.choices.find(choice=>choice!==step.answer);
function firstRound({wrong=false,feedback=false}={}){
 let session=lessonQuestion(startLessonSession(lesson,origin));
 session=submitLessonAnswer(lesson,session,wrong?wrongAnswer:step.answer,origin+10);
 return feedback?session:continueLessonSession(lesson,session,origin+11);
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
function harness(initial,at=initial.completedAt??initial.updatedAt){
 let saved=reload(initial),clock=at,panel,writes=0,renders=0,nexts=0,pauses=0;
 const render=()=>{renders++;panel=createGuidedLesson({lesson,session:saved,nextLesson,courseProgress:[row(saved),{lesson:nextLesson}],
  now:()=>clock,onSession:session=>{saved=structuredClone(session);writes++;return true},onRender:render,
  onNext:()=>{nexts++},onPause:()=>{pauses++},onRestart:()=>{}
 });return panel};
 return {render,setNow:at=>{clock=at},reload:()=>{saved=reload(saved);return render()},
  get panel(){return panel},get saved(){return saved},get writes(){return writes},get renders(){return renders},get nexts(){return nexts},get pauses(){return pauses}};
}

test('waiting core mistakes leave fresh varied practice available from completion',()=>withDOM(()=>{
 const base=firstRound({wrong:true}),h=harness(base);h.render();
 assert.equal(chapterPracticeProgress(lesson,h.saved,base.completedAt).available.length,0);
 assert.ok(control(h.panel,'Start varied practice'));
 assert.equal(control(h.panel,'Practise the remaining core questions'),undefined);
 assert.ok(control(h.panel,'Continue to the next unit'));
 assert.ok(hasText(h.panel,'1 recent answer is waiting before another attempt. Work on other exercises or continue to the next unit.'));
 click(h.panel,'Start varied practice');
 assert.equal(h.saved.extended.active.phase,'question');
 assert.equal(h.saved.review?.active??null,null);
 assert.deepEqual(h.saved.answers,base.answers);assert.equal(h.saved.completedAt,base.completedAt);
 assert.deepEqual(chapterPracticeProgress(lesson,h.saved,base.completedAt).waiting,[step.id]);
}));

test('continuing the last first-round feedback starts other practice while the mistake rests',()=>withDOM(()=>{
 const feedback=firstRound({wrong:true,feedback:true}),h=harness(feedback,origin+11);h.render();
 click(h.panel,'See practice results');
 assert.equal(h.saved.phase,'complete');assert.equal(h.saved.extended.active.phase,'question');
 assert.equal(h.saved.review?.active??null,null);
 assert.deepEqual(h.saved.answers,feedback.answers);
 assert.equal(h.saved.extended.results[h.saved.extended.active.id],undefined);
}));

test('waiting-only completion offers a check and next unit, then unlocks a real retry at its due time',()=>withDOM(()=>{
 const base=completeExtras(firstRound({wrong:true})),h=harness(base),due=base.answers[step.id].at+2*minute;h.render();
 for(const label of ['Practise the remaining core questions','Continue varied practice','Start varied practice','Review ready questions'])assert.equal(control(h.panel,label),undefined,label);
 assert.ok(control(h.panel,'Check for ready reviews'));assert.ok(control(h.panel,'Continue to the next unit'));
 click(h.panel,'Check for ready reviews');assert.equal(h.writes,0);assert.deepEqual(h.saved,base);
 click(h.panel,'Continue to the next unit');assert.equal(h.nexts,1);assert.deepEqual(h.saved,base);
 h.setNow(due);click(h.panel,'Check for ready reviews');
 assert.ok(control(h.panel,'Practise the remaining core questions'));
 click(h.panel,'Practise the remaining core questions');
 assert.equal(h.saved.review.active.id,step.id);assert.equal(h.saved.review.active.phase,'question');
 assert.equal(h.saved.phase,'complete');assert.equal(h.saved.completedAt,base.completedAt);
}));

test('initial success appears as optional review at two minutes without reopening chapter completion',()=>withDOM(()=>{
 const base=completeExtras(firstRound()),progress=[row(base)],due=base.answers[step.id].at+2*minute,opened=[];let clock=due-1;
 const panel=createChapterReviewPanel({progress,now:()=>clock,onReview:id=>opened.push(id)});
 assert.equal(chapterReviewSummary(progress,clock).count,0);
 assert.equal(control(panel,'Review a ready question'),undefined);
 assert.ok(hasText(panel,'No chapter reviews are ready yet. Continue another exercise or unit while these answers rest.'));
 clock=due;click(panel,'Check for ready chapter reviews');
 assert.ok(hasText(panel,'1 question is ready from this course level.'));
 click(panel,'Review a ready question');assert.deepEqual(opened,[lesson.id]);
 const h=harness(base,due);h.render();assert.ok(hasText(h.panel,'Chapter practice complete'));
 assert.equal(control(h.panel,'Practise the remaining core questions'),undefined);
 click(h.panel,'Review ready questions');
 assert.equal(h.saved.review.active.spaced,true);assert.equal(h.saved.review.active.id,step.id);
 assert.equal(h.saved.phase,'complete');assert.equal(h.saved.completedAt,base.completedAt);
 assert.deepEqual(h.saved.answers,base.answers);assert.deepEqual(chapterPracticeProgress(lesson,h.saved,due).remaining,[]);
}));

test('timed home Review excludes untouched extras and submitted self-reviewed responses',()=>{
 const base=firstRound(),free=exercisesFor(lesson).find(selfReviewedExercise);assert.ok(free);
 let session=chooseExtendedExercise(lesson,base,free.id,base.completedAt);
 session=submitExtended(lesson,selectExtended(lesson,session,'My own reading of the passage'),base.completedAt);
 session=pauseExtended(session);
 const p=extendedProgress(lesson,session,base.completedAt);assert.ok(p.available.includes(free.id));
 assert.ok(p.available.some(id=>!Object.hasOwn(session.extended.results,id)));
 const summary=chapterReviewSummary([row(session)],base.completedAt);
 assert.equal(summary.count,0);assert.deepEqual(summary.rows[0].extendedIds,[]);
 assert.equal(session.extended.results[free.id].correct,null);assert.equal(session.extended.results[free.id].reviewed,false);
 assert.equal(session.extended.results[free.id].spacing,undefined);
 const later=chapterReviewSummary([row(session)],base.completedAt+2*minute);
 assert.deepEqual(later.rows[0].coreIds,[step.id]);assert.deepEqual(later.rows[0].extendedIds,[]);assert.equal(later.count,1);
 assert.equal(chapterReviewSummary([{...row(session),skipped:true}],base.completedAt+2*minute).rows.length,0);
});

test('home Review preserves a saved core choice and feedback without another assessment on reload',()=>withDOM(()=>{
 const base=completeExtras(firstRound()),due=base.answers[step.id].at+2*minute;
 let active=openChapterReview(lesson,base,due);active=selectChapterReview(lesson,active,step.answer);
 assert.strictEqual(openChapterReview(lesson,active,due+1),active);
 const h=harness(active,due);h.render();
 const restored=nodes(h.panel,node=>node.tagName==='INPUT'&&node.type==='radio'&&node.value===step.answer)[0];assert.equal(restored.checked,true);
 assert.equal(h.writes,0);assert.equal(h.saved.review.results[step.id],undefined);
 const form=submit(h.panel);assert.equal(h.saved.review.results[step.id].attempts,1);
 const assessed=structuredClone(h.saved);form.onsubmit({preventDefault(){}});assert.deepEqual(h.saved,assessed);
 h.reload();assert.ok(hasText(h.panel,'Correct'));assert.deepEqual(h.saved,assessed);
 assert.strictEqual(openChapterReview(lesson,h.saved,due+1),h.saved);
 assert.equal(h.saved.review.active.phase,'feedback');assert.equal(h.saved.review.results[step.id].attempts,1);
 assert.equal(h.writes,1);assert.deepEqual(h.saved.answers,base.answers);
}));

test('home Review resumes saved varied drafts and feedback before selecting a due core question',()=>withDOM(()=>{
 const exercise=exercisesFor(lesson).find(e=>e.kind==='type');assert.ok(exercise);
 const base=completeExtras(firstRound(),[exercise.id]),due=base.answers[step.id].at+2*minute;
 let active=chooseExtendedExercise(lesson,base,exercise.id,base.completedAt);
 active=selectExtended(lesson,active,response(exercise));
 assert.strictEqual(openChapterReview(lesson,active,due),active);
 const h=harness(active,due);h.render();
 assert.equal(nodes(h.panel,node=>node.id==='extended-answer')[0].value,response(exercise));assert.equal(h.writes,0);
 const form=submit(h.panel),assessed=structuredClone(h.saved);assert.equal(h.saved.extended.results[exercise.id].attempts,1);
 form.onsubmit({preventDefault(){}});assert.deepEqual(h.saved,assessed);
 h.reload();assert.ok(hasText(h.panel,'Review your answer'));assert.deepEqual(h.saved,assessed);
 assert.strictEqual(openChapterReview(lesson,h.saved,due+1),h.saved);
 assert.equal(h.saved.extended.active.phase,'feedback');assert.equal(h.saved.review?.active??null,null);
 const summary=chapterReviewSummary([row(h.saved)],due+1);assert.equal(summary.ready[0].resume,true);
 const ids=[];const panel=createChapterReviewPanel({progress:[row(h.saved)],now:()=>due+1,onReview:id=>ids.push(id)});
 click(panel,'Continue saved chapter practice');assert.deepEqual(ids,[lesson.id]);
}));

test('a now-due core mistake interleaves after varied feedback without replacing the assessed response',()=>withDOM(()=>{
 const base=firstRound({wrong:true}),exercise=exercisesFor(lesson).find(e=>e.kind==='type'),due=base.answers[step.id].at+2*minute;
 assert.ok(exercise);let active=chooseExtendedExercise(lesson,base,exercise.id,base.completedAt);
 active=submitExtended(lesson,selectExtended(lesson,active,response(exercise)),base.completedAt+1);
 const before=structuredClone(active.extended.results),h=harness(active,due);h.render();
 assert.ok(hasText(h.panel,'Review your answer'));assert.ok(control(h.panel,'Continue practice'));
 click(h.panel,'Continue practice');
 assert.equal(h.saved.review.active.id,step.id);assert.equal(h.saved.review.active.phase,'question');
 assert.equal(h.saved.extended.active,null);assert.deepEqual(h.saved.extended.results,before);
 assert.deepEqual(h.saved.answers,base.answers);assert.equal(h.saved.completedAt,base.completedAt);
 assert.ok(hasText(h.panel,step.question));
}));

test('a saved core draft cannot bypass its current cooldown through submission',()=>{
 const base=firstRound({wrong:true}),due=base.answers[step.id].at+2*minute;
 // A pre-spacing client could already have opened this retry. Keep its choice
 // during migration, but the newer client must still respect the first wait.
 const draft=reload({...base,review:{results:{},active:{id:step.id,phase:'question',selection:step.answer,assisted:false}}});
 assert.equal(draft.review.active.selection,step.answer);
 assert.strictEqual(submitChapterReview(lesson,draft,false,due-1),draft);
 const submitted=submitChapterReview(lesson,draft,false,due);
 assert.equal(submitted.review.active.phase,'feedback');assert.equal(submitted.review.results[step.id].attempts,1);
 assert.deepEqual(submitted.answers,base.answers);

 // A stale saved question can also coexist with a newer optional-review result.
 const future=submitted.review.results[step.id].spacing.due;
 const stale=reload({...submitted,review:{...submitted.review,active:{...submitted.review.active,phase:'question',spaced:true}}});
 assert.equal(stale.review.active.selection,step.answer);
 assert.strictEqual(submitChapterReview(lesson,stale,false,future-1),stale);
 assert.equal(submitChapterReview(lesson,stale,false,future).review.results[step.id].attempts,2);
});

test('a saved varied draft cannot bypass a future review result through submission',()=>{
 const base=firstRound(),exercise=exercisesFor(lesson).find(e=>e.kind==='type');assert.ok(exercise);
 let session=chooseExtendedExercise(lesson,base,exercise.id,base.completedAt);
 session=submitExtended(lesson,selectExtended(lesson,session,response(exercise)),base.completedAt);
 const due=session.extended.results[exercise.id].spacing.due;
 const draft=reload({...session,extended:{...session.extended,active:{...session.extended.active,phase:'question',spaced:true}}});
 assert.equal(draft.extended.active.response,response(exercise));
 assert.strictEqual(submitExtended(lesson,draft,due-1),draft);
 const submitted=submitExtended(lesson,draft,due);
 assert.equal(submitted.extended.active.phase,'feedback');assert.equal(submitted.extended.results[exercise.id].attempts,2);
 assert.deepEqual(submitted.answers,base.answers);
});

test('waiting saved questions keep their drafts through check, leave and next-unit actions, then resume exactly when due',()=>withDOM(()=>{
 const core=firstRound({wrong:true});
 const coreDraft=reload({...core,review:{results:{},active:{id:step.id,phase:'question',selection:step.answer,assisted:false}}});
 const base=firstRound(),exercise=exercisesFor(lesson).find(e=>e.kind==='type');assert.ok(exercise);
 let extra=chooseExtendedExercise(lesson,base,exercise.id,base.completedAt);
 extra=submitExtended(lesson,selectExtended(lesson,extra,response(exercise)),base.completedAt);
 const extraDraft=reload({...extra,extended:{...extra.extended,active:{...extra.extended.active,phase:'question',spaced:true}}});
 for(const {draft,due,kind} of [
  {draft:coreDraft,due:core.answers[step.id].at+2*minute,kind:'core'},
  {draft:extraDraft,due:extra.extended.results[exercise.id].spacing.due,kind:'extra'}
 ]){
  const h=harness(draft,due-1);h.render();
  assert.equal(nodes(h.panel,node=>node.tagName==='BUTTON'&&node.type==='submit'&&!node.disabled).length,0,kind+' waiting question must not offer submission');
  assert.ok(control(h.panel,'Check for ready reviews'));assert.ok(control(h.panel,'Save and leave'));
  click(h.panel,'Check for ready reviews');assert.equal(h.writes,0);assert.deepEqual(h.saved,draft);
  click(h.panel,'Save and leave');assert.equal(h.pauses,1);assert.deepEqual(h.saved,draft);
  click(h.panel,'Continue to the next unit');assert.equal(h.nexts,1);assert.deepEqual(h.saved,draft);
  h.setNow(due);click(h.panel,'Check for ready reviews');
  assert.ok(control(h.panel,'Check answer'));assert.equal(h.writes,0);
  if(kind==='core')assert.equal(nodes(h.panel,node=>node.tagName==='INPUT'&&node.type==='radio'&&node.value===step.answer)[0].checked,true);
  else assert.equal(nodes(h.panel,node=>node.id==='extended-answer')[0].value,response(exercise));
  h.reload();assert.deepEqual(h.saved,draft);
  submit(h.panel);
  if(kind==='core')assert.equal(h.saved.review.results[step.id].attempts,1);
  else assert.equal(h.saved.extended.results[exercise.id].attempts,2);
 }
}));
