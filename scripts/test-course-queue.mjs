// Queue decisions are separate from assessed or self-reported mastery.
// Run with: node --test scripts/test-course-queue.mjs
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {stage,record as recordLearning,reviewDelayMinutes,historyFor} from '../assets/pali-learning.js';
import {deferredCourseItems,nextCourseItem,postponeCourseItems,resumeCourseItems} from '../pali/study/course-queue.js';

const NOW=1800000000000,DAY=86400000;
const alphabet=Object.freeze([{id:'letter:a'},{id:'letter:ā'},{id:'letter:i'}].map(Object.freeze));
const vocabulary=Object.freeze([{id:'word:1'},{id:'word:2'}].map(Object.freeze));
const queue=Object.freeze([...alphabet,...vocabulary]);
const unseen=()=> 'Unseen';
function withStorage(fn){
 const original=globalThis.localStorage,data={};
 Object.defineProperties(data,{getItem:{value:key=>data[key]??null},setItem:{value:(key,value)=>{data[key]=value}}});
 globalThis.localStorage=data;
 try{return fn(data)}finally{globalThis.localStorage=original}
}

test('postponing the alphabet advances directly to vocabulary for 24 hours',()=>{
 const paused=postponeCourseItems({},alphabet,NOW);
 assert.deepEqual(paused,{'letter:a':NOW+DAY,'letter:ā':NOW+DAY,'letter:i':NOW+DAY});
 assert.equal(nextCourseItem(queue,unseen,paused,undefined,NOW),vocabulary[0]);
 assert.deepEqual(deferredCourseItems(queue,paused,NOW),alphabet);
});

test('post-answer scheduling cannot resurrect a paused item through the skip fallback',()=>{
 const paused=postponeCourseItems({},alphabet,NOW);
 // The current vocabulary skill needs its second unaided success, while the
 // alphabet has an older due item that would otherwise outrank it.
 const history={
  'letter:a':{attempts:2,streak:2,due:NOW-DAY},
  'word:1':{attempts:1,streak:1,due:NOW},
  'word:2':{attempts:2,streak:2,due:NOW+DAY}
 };
 const status=x=>stage(history[x.id],false,NOW);
 assert.equal(nextCourseItem(queue,status,paused,'word:1',NOW),vocabulary[0]);
 history['word:1']={attempts:2,streak:2,due:NOW+DAY};
 assert.equal(nextCourseItem(queue,status,paused,'word:1',NOW),undefined);
 assert.deepEqual(deferredCourseItems(queue,paused,NOW),alphabet);
});

test('an all-paused queue yields no available item while retaining its pending list',()=>{
 const paused=postponeCourseItems({},queue,NOW);
 assert.equal(nextCourseItem(queue,unseen,paused,undefined,NOW),undefined);
 assert.deepEqual(deferredCourseItems(queue,paused,NOW),queue);
 assert.equal(queue.length,5);
});

test('pauses expire exactly at their 24-hour boundary',()=>{
 const paused=postponeCourseItems({},alphabet,NOW);
 assert.equal(nextCourseItem(queue,unseen,paused,undefined,NOW+DAY-1),vocabulary[0]);
 assert.equal(nextCourseItem(queue,unseen,paused,undefined,NOW+DAY),alphabet[0]);
 assert.deepEqual(deferredCourseItems(queue,paused,NOW+DAY),[]);
});

test('resuming a selection retains unrelated pauses and the original map',()=>{
 const prior=Object.freeze(postponeCourseItems({},queue,NOW));
 const resumed=resumeCourseItems(prior,[alphabet[1],vocabulary[1]]);
 assert.deepEqual(deferredCourseItems(queue,resumed,NOW),[alphabet[0],alphabet[2],vocabulary[0]]);
 assert.equal(nextCourseItem(queue,unseen,resumed,undefined,NOW),alphabet[1]);
 assert.equal(prior['letter:ā'],NOW+DAY);
 assert.equal(prior['word:2'],NOW+DAY);
 assert.notEqual(resumed,prior);
});

test('legacy and malformed timestamps do not permanently exclude skills',()=>{
 for(const timestamp of [undefined,null,true,false,'later',String(NOW+DAY),NaN,Infinity,-Infinity,{},[]]){
  const paused={'letter:a':timestamp};
  assert.equal(nextCourseItem([alphabet[0]],unseen,paused,undefined,NOW),alphabet[0]);
  assert.deepEqual(deferredCourseItems([alphabet[0]],paused,NOW),[]);
 }
 assert.equal(nextCourseItem(queue,unseen,null,undefined,NOW),alphabet[0]);
});

test('manual mastery stays excluded after its pause expires or is resumed',()=>{
 const history=Object.freeze({
  'letter:a':Object.freeze({manualMastery:Object.freeze({at:NOW,source:'Alphabet'})}),
  'letter:ā':Object.freeze({attempts:2,streak:2,due:NOW+2*DAY})
 });
 const status=x=>stage(history[x.id],false,NOW+DAY);
 const paused=postponeCourseItems({},alphabet,NOW);
 assert.equal(nextCourseItem(queue,status,paused,undefined,NOW+DAY),alphabet[2]);
 const resumed=resumeCourseItems(paused,alphabet);
 assert.equal(nextCourseItem(queue,status,resumed,undefined,NOW),alphabet[2]);
});

test('pausing preserves unrelated data and never mutates course items or learning history',()=>{
 const prior=Object.freeze({'word:2':NOW+2*DAY,'archived:skill':'legacy value'});
 const history=Object.freeze({'word:1':Object.freeze({attempts:1,streak:0,due:NOW,source:'Reader'})});
 const before=JSON.stringify({queue,history,prior});
 const paused=postponeCourseItems(prior,alphabet,NOW);
 assert.equal(paused['word:2'],NOW+2*DAY);
 assert.equal(paused['archived:skill'],'legacy value');
 assert.notEqual(paused,prior);
 const status=x=>stage(history[x.id],false,NOW);
 nextCourseItem(queue,status,paused,'word:1',NOW);
 deferredCourseItems(queue,paused,NOW);
 resumeCourseItems(paused,alphabet);
 assert.equal(JSON.stringify({queue,history,prior}),before);
});


test('a first successful answer waits two minutes and does not immediately repeat',()=>withStorage(()=>{
 const delay=2*60000;
 const first=recordLearning('test','form:1:nom:type','pass','test',NOW);
 assert.equal(first.due,NOW+delay);
 assert.equal(stage(first,false,NOW),'Recognised');
 assert.equal(stage(first,false,NOW+delay-1),'Recognised');
 assert.equal(stage(first,false,NOW+delay),'Review due');
 const items=[{id:'one'},{id:'two'},{id:'three'}];
 const history={one:first};
 const status=x=>stage(history[x.id],false,NOW);
 assert.equal(nextCourseItem(items,status,{},'one',NOW),items[1]);
 history.two=recordLearning('test','form:2:nom:type','pass','test',NOW);
 assert.equal(nextCourseItem(items,status,{},'two',NOW),items[2]);
 history.three=recordLearning('test','form:3:nom:type','pass','test',NOW);
 assert.equal(nextCourseItem(items,status,{},'three',NOW),undefined);
 assert.equal(nextCourseItem(items,x=>stage(history[x.id],false,NOW+delay),{},undefined,NOW+delay),items[0]);
}));


test('short spaced intervals lengthen with successful recall and reset after a miss',()=>{
 assert.deepEqual([1,2,3,4,5].map(streak=>reviewDelayMinutes('pass',streak)),[2,8,30,120,1440]);
 assert.equal(reviewDelayMinutes('miss',0),2);
 const now=NOW,first={attempts:1,streak:1,due:now+2*60000};
 assert.equal(stage(first,false,now),'Recognised');
 assert.equal(stage(first,false,now+2*60000),'Review due');
 const second={attempts:2,streak:2,due:now+8*60000};
 assert.equal(stage(second,false,now),'Mastered');
 assert.equal(stage(second,false,now+8*60000),'Review due');
 const missed={attempts:3,streak:0,due:now+2*60000};
 assert.equal(stage(missed,false,now),'Cooling down');
 assert.equal(stage(missed,false,now+2*60000),'Review due');
});

test('a recorded series spaces successful recall further apart and a miss restarts the short interval',()=>withStorage(()=>{
 let at=NOW,latest;
 for(const delay of [2,8,30,120,1440,4320,10080,10080]){
  latest=recordLearning('series','word:42','pass','test',at);
  assert.equal(latest.due,at+delay*60000);
  assert.notEqual(stage(latest,false,latest.due-1),'Review due');
  assert.equal(stage(latest,false,latest.due),'Review due');at=latest.due;
 }
 const missed=recordLearning('series','word:42','miss','test',at);
 assert.equal(missed.attempts,9);assert.equal(missed.streak,0);assert.equal(missed.due,at+120000);
 assert.equal(stage(missed,false,at),'Cooling down');
 const recovery=recordLearning('series','word:42','pass','test',missed.due);
 assert.equal(recovery.streak,1);assert.equal(recovery.due,missed.due+120000);
}));

test('old first-pass word and form delays shorten once without guessing from a later study timestamp',()=>withStorage(store=>{
 const old={seen:true,attempts:1,streak:1,due:NOW+DAY,source:'Reader',last:NOW-10,studied:true};
 for(const id of ['word:1','meaning:context','form:1:nom:type'])store.setItem('ebs-skills-v1/legacy/'+id,JSON.stringify(old));
 const migrated=historyFor('legacy',NOW);
 for(const [id,entry] of migrated){
  assert.deepEqual(entry,{...old,due:NOW+120000,reviewScheduleVersion:2});
  assert.deepEqual(JSON.parse(store.getItem('ebs-skills-v1/legacy/'+id)),entry);
 }
 assert.deepEqual(historyFor('legacy',NOW+60000),migrated,'reloading never moves the new deadline');
 assert.equal(stage(historyFor('legacy',NOW+120000).get('word:1'),false,NOW+120000),'Review due');
}));

test('migration preserves current schedules, prior mastery, mature evidence, due items and other skill families',()=>withStorage(store=>{
 const old={attempts:1,streak:1,due:NOW+DAY,last:NOW-1234};
 const records={
  'word:short':{...old,due:NOW+60000},'word:overdue':{...old,due:NOW-1},
  'word:current':{...old,reviewScheduleVersion:2},'word:manual':{...old,manualMastery:{at:NOW-1,source:'Self-assessment'}},
  'word:mastered':{...old,attempts:2,streak:2},'word:missed':{...old,attempts:3,streak:0},
  'grammar:example':old,'letter:a':old
 };
 for(const [id,entry] of Object.entries(records))store.setItem('ebs-skills-v1/legacy/'+id,JSON.stringify(entry));
 assert.deepEqual(Object.fromEntries(historyFor('legacy',NOW)),records);
 assert.equal(historyFor('another-profile',NOW).size,0);
}));

test('a malformed history entry cannot hide unrelated saved skills',()=>withStorage(store=>{
 store.setItem('ebs-skills-v1/profile/broken','{');
 store.setItem('ebs-skills-v1/profile/word:1',JSON.stringify({attempts:1,streak:1,due:NOW-1}));
 assert.deepEqual([...historyFor('profile',NOW).keys()],['word:1']);
}));
