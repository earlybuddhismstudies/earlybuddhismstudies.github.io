import assert from 'node:assert/strict';
import {test} from 'node:test';
import {record,historyFor,stage,setManualMastery} from '../assets/pali-learning.js';
import {adaptiveWordSummary,nextAdaptiveWord} from '../pali/study/adaptive-word-practice.js';
import {skillAssessmentEvents} from '../pali/study/lesson-skill-map.js';

const NOW=1800000000000,DAY=86400000;
const clock=(completed,now=NOW)=>({now,completed});
const item=id=>({id,kind:'word',text:id,answer:id,contexts:[]});
function withStorage(fn){
 const original=globalThis.localStorage,data={};
 Object.defineProperties(data,{getItem:{value:key=>data[key]??null},setItem:{value:(key,value)=>{data[key]=value}}});
 globalThis.localStorage=data;try{return fn(data)}finally{globalThis.localStorage=original}
}
const stored=(data,uid,id,value)=>data['ebs-skills-v1/'+uid+'/'+id]=JSON.stringify(value);

test('counted word reviews wait through idle minutes and unlock only at the exact intervening-exercise boundary',()=>withStorage(()=>{
 const a=item('word:1'),b=item('word:2'),fresh=item('word:3'),uid='counted';
 const ledger=new Map([[a.id,record(uid,a.id,'pass','Course',clock(10))],[b.id,record(uid,b.id,'miss','Course',clock(11))]]);
 const context=clock(11,NOW+5*60000),status=x=>stage(ledger.get(x.id),false,context);
 const summary=adaptiveWordSummary([a,b],status,ledger,{},'mixed',context);
 assert.deepEqual(summary.available,[]);assert.equal(summary.nextExercises,2);assert.equal(summary.nextDue,null);
 assert.equal(nextAdaptiveWord([a,b],{status,ledger,now:context}),null);
 assert.equal(nextAdaptiveWord([a,b,fresh],{status,ledger,now:context}),fresh);
 assert.equal(stage(ledger.get(a.id),false,clock(12,NOW+100*DAY)),'Recognised');
 assert.equal(stage(ledger.get(b.id),false,clock(12,NOW+100*DAY)),'Cooling down');
 const ready=clock(13,NOW+5*60000),readyStatus=x=>stage(ledger.get(x.id),false,ready);
 assert.equal(stage(ledger.get(a.id),false,ready),'Review due');assert.equal(stage(ledger.get(b.id),false,ready),'Review due');
 assert.equal(nextAdaptiveWord([a,b],{status:readyStatus,ledger,now:ready}),b,'the eligible assessed miss retains priority');
}));

test('3, 8 and 20 other exercises lead to calendar days; doing more exercises cannot shorten a day interval',()=>withStorage(()=>{
 const uid='series',id='word:1';let completed=1,now=NOW,r;
 for(const gap of [3,8,20]){
  r=record(uid,id,'pass','Course',clock(completed,now));
  assert.equal(r.reviewSpacing.anchor,completed);assert.equal(r.reviewSpacing.after,completed+gap);
  assert.notEqual(stage(r,false,clock(completed+gap-1,now+10*DAY)),'Review due');
  assert.equal(stage(r,false,clock(completed+gap,now)),'Review due');
  completed+=gap+1;now+=100;
 }
 for(const days of [1,3,7,7]){
  r=record(uid,id,'pass','Course',clock(completed,now));
  assert.equal(r.reviewSpacing.due,now+days*DAY);assert.equal(r.reviewSpacing.after,undefined);
  assert.equal(stage(r,false,clock(completed+1000,now+days*DAY-1)),'Mastered');
  assert.equal(stage(r,false,clock(completed,now+days*DAY)),'Review due');
  const entry=item(id),ledger=new Map([[id,r]]),context=clock(completed,now);
  const summary=adaptiveWordSummary([entry],x=>stage(ledger.get(x.id),false,context),ledger,{},'mixed',context);
  assert.equal(summary.nextExercises,null);assert.equal(summary.nextDue,r.reviewSpacing.due,'the compatibility minute date never drives the counted course');
  now=r.reviewSpacing.due;completed++;
 }
 r=record(uid,id,'miss','Course',clock(completed,now));assert.equal(r.reviewSpacing.after,completed+2);assert.equal(r.reviewSpacing.streak,0);
}));

test('a completed helped response shortens review without rewriting assessed evidence; opening help alone does not move it',()=>withStorage(()=>{
 const uid='help',id='form:1:masc nom sg:type';
 record(uid,id,'pass','Course',clock(1));const previous=record(uid,id,'pass','Course',clock(5));
 const revealed=record(uid,id,'study','Source opened',clock(6,NOW+5*60000));
 assert.deepEqual(revealed.reviewSpacing,previous.reviewSpacing);
 const helped=record(uid,id,'study','Completed with help',clock(7,NOW+6*60000),{completedAttempt:true,completionId:'helped-answer'});
 for(const field of ['attempts','streak','due'])assert.equal(helped[field],previous[field],field+' is historic assessed evidence');
 assert.equal(helped.reviewSpacing.streak,0);assert.equal(helped.reviewSpacing.anchor,7);assert.equal(helped.reviewSpacing.after,9);
 assert.equal(stage(helped,false,clock(8,NOW+10*DAY)),'Cooling down');assert.equal(stage(helped,false,clock(9)),'Review due');
 const laterReveal=record(uid,id,'study','Source opened again',clock(8,NOW+7*60000));assert.deepEqual(laterReveal.reviewSpacing,helped.reviewSpacing);
}));

test('completion receipts can safely retry typed and recognition writes without duplicating either assessed attempt',()=>withStorage(()=>{
 const uid='aliases',form={id:'form:1:masc nom sg:type',choiceId:'form:1:masc nom sg:choose',kind:'form',mode:'type'};
 const events=skillAssessmentEvents(form,{correct:true,assisted:false}),context=clock(1),options={completedAttempt:true,completionId:'one-written-answer'};
 assert.equal(events.length,2);
 // The first alias was saved before an interrupted batch. Repeating the batch
 // completes the missing recognition write and leaves the original unchanged.
 const first=record(uid,events[0].id,events[0].event,'Course',context,options);
 for(const event of events)record(uid,event.id,event.event,'Course',context,options);
 for(const event of events)record(uid,event.id,event.event,'Course',clock(99,NOW+DAY),options);
 const ledger=historyFor(uid,clock(1));
 assert.deepEqual(ledger.get(events[0].id),first);
 for(const event of events){assert.equal(ledger.get(event.id).attempts,1);assert.equal(ledger.get(event.id).reviewSpacing.anchor,1);assert.equal(ledger.get(event.id).reviewSpacing.after,4)}
 assert.equal(historyFor('another-profile',clock(999)).size,0);
}));

test('a stale A callback cannot replay after B, and retrying an interrupted B batch fills only its missing alias',()=>withStorage(()=>{
 const uid='old-callback',form={id:'form:1:masc nom sg:type',choiceId:'form:1:masc nom sg:choose',kind:'form',mode:'type'};
 const events=skillAssessmentEvents(form,{correct:true,assisted:false}),a={completedAttempt:true,completionId:'answer-A'},b={completedAttempt:true,completionId:'answer-B'};
 for(const event of events)record(uid,event.id,event.event,'Course',clock(1),a);
 const typedB=record(uid,events[0].id,events[0].event,'Course',clock(5),b);
 record(uid,events[0].id,events[0].event,'Old page',clock(100,NOW+DAY),a);
 assert.deepEqual(historyFor(uid,clock(100)).get(events[0].id),typedB);
 for(const event of events)record(uid,event.id,event.event,'Course',clock(5),b);
 const both=historyFor(uid,clock(5));assert.deepEqual(both.get(events[0].id),typedB);
 for(const event of events){assert.equal(both.get(event.id).attempts,2);assert.deepEqual(both.get(event.id).appliedPracticeCompletions,['answer-A','answer-B']);assert.equal(both.get(event.id).reviewSpacing.anchor,5)}
}));

test('known old minute deadlines migrate once without using later source-opening time as an assessment',()=>withStorage(data=>{
 const uid='migration',id='word:1';record(uid,id,'pass','Old course',NOW);record(uid,id,'study','Later reading',NOW+5*60000);
 const before=JSON.parse(data['ebs-skills-v1/'+uid+'/'+id]);
 const first=historyFor(uid,clock(7,NOW+10*60000)).get(id);
 assert.equal(first.reviewSpacing.anchor,7);assert.equal(first.reviewSpacing.after,10);assert.equal(first.reviewSpacing.at,NOW);
 for(const field of ['attempts','streak','due','last','source','studied'])assert.equal(first[field],before[field]);
 assert.equal(stage(first,false,clock(7,NOW+100*DAY)),'Recognised');
 assert.deepEqual(historyFor(uid,clock(9,NOW+100*DAY)).get(id),first,'migration cannot move the goalpost on reload');
 assert.equal(stage(first,false,clock(10)),'Review due');
}));

test('legacy two-hour reviews become counted practice while actual day deadlines and manual mastery survive migration',()=>withStorage(data=>{
 const uid='legacy';
 const short={attempts:4,streak:4,due:NOW+120*60000,reviewScheduleVersion:2,last:NOW+100};
 const daily={attempts:5,streak:5,due:NOW+DAY,reviewScheduleVersion:2,last:NOW+200};
 const manual={...short,manualMastery:{at:NOW,source:'Self-assessment'}};
 stored(data,uid,'word:1',short);stored(data,uid,'word:2',daily);stored(data,uid,'word:3',manual);
 const history=historyFor(uid,clock(30,NOW+300));
 assert.equal(history.get('word:1').reviewSpacing.after,50);assert.equal(history.get('word:1').reviewSpacing.streak,3);
 assert.equal(history.get('word:2').reviewSpacing.due,daily.due);assert.equal(history.get('word:2').reviewSpacing.at,NOW);
 assert.equal(history.get('word:2').reviewSpacing.streak,4);assert.deepEqual(history.get('word:3'),manual);
 assert.equal(stage(history.get('word:2'),false,clock(10000,NOW+DAY-1)),'Mastered');
 assert.equal(stage(history.get('word:2'),false,clock(30,NOW+DAY)),'Review due');
 assert.equal(stage(history.get('word:3'),false,clock(10000,NOW+100*DAY)),'Mastered');
}));

test('obsolete first-pass day waits gain a fixed exercise anchor; unknown mature records remain byte-for-byte unchanged',()=>withStorage(data=>{
 const uid='oldest',first={attempts:1,streak:1,due:NOW+DAY,last:NOW+200,source:'Later reading'},mature={attempts:3,streak:2,due:NOW+3*DAY,last:NOW+200,source:'Old review'};
 stored(data,uid,'word:1',first);stored(data,uid,'word:2',mature);
 const migrated=historyFor(uid,clock(12,NOW+300));assert.equal(migrated.get('word:1').reviewSpacing.after,15);
 for(const [key,value] of Object.entries(first))assert.equal(migrated.get('word:1')[key],value);
 assert.deepEqual(migrated.get('word:2'),mature);assert.deepEqual(historyFor(uid,clock(14,NOW+5*60000)).get('word:1'),migrated.get('word:1'));
 assert.equal(stage(migrated.get('word:2'),false,clock(10000,NOW+DAY)),'Mastered');
}));

test('calendar deferrals and manual marks remain authoritative over a completed exercise count',()=>withStorage(()=>{
 const uid='choices',id='word:1',entry=item(id),r=record(uid,id,'pass','Course',clock(1)),ledger=new Map([[id,r]]),context=clock(99);
 const status=x=>stage(ledger.get(x.id),false,context),deferred={[id]:NOW+DAY};
 assert.equal(nextAdaptiveWord([entry],{status,ledger,deferred,now:context}),null);
 const summary=adaptiveWordSummary([entry],status,ledger,deferred,'mixed',context);assert.equal(summary.paused,1);assert.equal(summary.nextDue,NOW+DAY);
 ledger.set(id,setManualMastery(uid,id,true,'Self-assessment',NOW));
 assert.equal(nextAdaptiveWord([entry],{status,ledger,now:context}),null);
}));
