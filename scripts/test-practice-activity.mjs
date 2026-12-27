import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createPracticeActivity,newPracticeEventId} from '../assets/pali-practice-activity.js';

const NOW=1800000000000;
function storage(){
 const values=new Map();
 return {values,get length(){return values.size},key:index=>[...values.keys()][index]??null,getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,String(value)),removeItem:key=>values.delete(key)};
}
function withErrors(fn){
 const dispatch=globalThis.dispatchEvent,errors=[];
 globalThis.dispatchEvent=event=>{errors.push(event.type);return true};
 try{return fn(errors)}finally{globalThis.dispatchEvent=dispatch}
}

test('only explicit completion advances the count; elapsed minutes or days do not',()=>{
 const store=storage(),activity=createPracticeActivity('guest',{storage:store});
 assert.deepEqual(activity.snapshot(NOW),{now:NOW,completed:0});
 assert.deepEqual(activity.complete('core:first'),{completed:1,added:true,saved:true});
 assert.equal(activity.count(),1);
 assert.deepEqual(activity.snapshot(NOW+5*60000),{now:NOW+5*60000,completed:1});
 assert.deepEqual(activity.snapshot(NOW+7*86400000),{now:NOW+7*86400000,completed:1});
 assert.equal(store.length,1);
});

test('duplicate submissions and typed/recognition aliases share one completion receipt',()=>{
 const store=storage(),activity=createPracticeActivity('learner',{storage:store});
 const event=newPracticeEventId();
 assert.deepEqual(activity.complete(event),{completed:1,added:true,saved:true});
 assert.deepEqual(activity.complete(event),{completed:1,added:false,saved:true});
 // Both existing skill IDs can reuse this ticket without adding another task.
 for(const skill of ['form:92:masc acc sg:type','form:92:masc acc sg:choose']){
  assert.ok(skill);assert.deepEqual(activity.complete(event),{completed:1,added:false,saved:true});
 }
 assert.equal(activity.complete(newPracticeEventId()).completed,2);
 assert.equal(store.length,2);
});

test('recreated profiles restore receipts and preserve their idempotency',()=>{
 const store=storage(),first=createPracticeActivity('guest',{storage:store});
 first.complete('chapter:one');first.complete('grammar:one');
 const restored=createPracticeActivity('guest',{storage:store});
 assert.equal(restored.count(),2);
 assert.deepEqual(restored.complete('chapter:one'),{completed:2,added:false,saved:true});
 assert.equal(restored.complete('form:one').completed,3);
 assert.equal(first.count(),3);
});

test('two instances see each other’s distinct receipts without a shared increment overwrite',()=>{
 const store=storage(),a=createPracticeActivity('same',{storage:store}),b=createPracticeActivity('same',{storage:store});
 assert.equal(a.count(),0);assert.equal(b.count(),0);
 a.complete('tab-a:first');b.complete('tab-b:first');
 assert.equal(a.count(),2);assert.equal(b.count(),2);
 assert.equal(b.complete('tab-a:first').added,false);
 a.complete('tab-a:second');b.complete('tab-b:second');
 assert.equal(a.count(),4);assert.equal(b.count(),4);assert.equal(store.length,4);
});

test('profiles and encoded delimiters remain isolated even when they use the same event ID',()=>{
 const store=storage(),a=createPracticeActivity('guest',{storage:store}),b=createPracticeActivity('guest/second',{storage:store});
 a.complete('same/event');assert.equal(b.count(),0);
 b.complete('same/event');b.complete('next');
 assert.equal(a.count(),1);assert.equal(b.count(),2);
 assert.equal(createPracticeActivity('guest%2Fsecond',{storage:store}).count(),0);
 assert.equal(createPracticeActivity('guest/second',{storage:store}).count(),2);
});

test('malformed, unsupported and unrelated storage records never add completed exercises',()=>{
 const store=storage(),activity=createPracticeActivity('guest',{storage:store});
 store.setItem('ebs-skills-v1/guest/word:12',JSON.stringify({attempts:99}));
 store.setItem('ebs-pali-practice-v2/guest/future','1');
 store.setItem('ebs-pali-practice-v1/guest/','1');
 store.setItem('ebs-pali-practice-v1/guest/%zz','1');
 store.setItem('ebs-pali-practice-v1/guest/%00','1');
 store.setItem('ebs-pali-practice-v1/guest/wrong-value','true');
 store.setItem('ebs-pali-practice-v1/guest/noncanonical%2fkey','1');
 store.setItem('ebs-pali-practice-v1/other/valid','1');
 assert.equal(activity.count(),0);
 assert.deepEqual(activity.complete('__proto__'),{completed:1,added:true,saved:true});
 assert.equal(activity.count(),1);assert.equal(Object.prototype.completed,undefined);
});

test('invalid completion tokens cannot change history or masquerade as saved work',()=>{
 const store=storage(),activity=createPracticeActivity('guest',{storage:store});
 for(const token of [null,undefined,0,{},[],true,'','  ','bad\u0000key','x'.repeat(1025),'\ud800']){
  assert.deepEqual(activity.complete(token),{completed:0,added:false,saved:false});
 }
 assert.equal(store.length,0);
 assert.throws(()=>createPracticeActivity('',{storage:store}),TypeError);
 assert.throws(()=>createPracticeActivity('\ud800',{storage:store}),TypeError);
});

test('failed writes retain idempotent session progress and can persist the same receipt later',()=>withErrors(errors=>{
 const store=storage(),original=store.setItem;let fail=true;
 store.setItem=(key,value)=>{if(fail)throw new Error('Full storage');return original(key,value)};
 const activity=createPracticeActivity('failed-write',{storage:store});
 assert.deepEqual(activity.complete('first'),{completed:1,added:true,saved:false});
 assert.deepEqual(activity.complete('first'),{completed:1,added:false,saved:false});
 assert.equal(createPracticeActivity('failed-write',{storage:store}).count(),1);
 assert.equal(activity.complete('second').completed,2);
 assert.deepEqual(errors,['ebs-study-storage-error']);
 fail=false;
 assert.deepEqual(activity.complete('first'),{completed:2,added:false,saved:true});
 assert.deepEqual(activity.complete('second'),{completed:2,added:false,saved:true});
 assert.equal(store.length,2);assert.equal(activity.count(),2);
}));

test('read failures preserve previously observed receipts and pending session work',()=>withErrors(errors=>{
 const store=storage(),activity=createPracticeActivity('failed-read',{storage:store});
 activity.complete('stored');
 const original=store.key;store.key=()=>{throw new Error('Unavailable')};
 assert.equal(activity.count(),1);
 assert.deepEqual(activity.complete('pending'),{completed:2,added:true,saved:false});
 assert.equal(createPracticeActivity('failed-read',{storage:store}).count(),2);
 assert.ok(errors.every(type=>type==='ebs-study-storage-error'));
 store.key=original;
 assert.equal(activity.count(),2);
 assert.deepEqual(activity.complete('pending'),{completed:2,added:false,saved:true});
 assert.equal(store.length,2);
}));

test('missing storage offers isolated in-memory session progress with an honest save result',()=>withErrors(errors=>{
 const a=createPracticeActivity('unavailable-a',{storage:null}),b=createPracticeActivity('unavailable-b',{storage:null});
 assert.equal(a.count(),0);assert.equal(b.count(),0);
 assert.deepEqual(a.complete('one'),{completed:1,added:true,saved:false});
 assert.deepEqual(a.complete('one'),{completed:1,added:false,saved:false});
 assert.equal(b.count(),0);
 assert.equal(createPracticeActivity('unavailable-a',{storage:null}).count(),1);
 assert.ok(errors.length>=2);assert.ok(errors.every(type=>type==='ebs-study-storage-error'));
}));

test('successful reads remain authoritative when receipt data changes outside the instance',()=>{
 const store=storage(),activity=createPracticeActivity('guest',{storage:store});
 activity.complete('first');activity.complete('second');assert.equal(activity.count(),2);
 const key=[...store.values.keys()].find(key=>key.endsWith('/first'));
 store.removeItem(key);assert.equal(activity.count(),1);
 store.setItem('ebs-pali-practice-v1/guest/external','1');assert.equal(activity.count(),2);
});

test('new practice event identifiers are valid and unique across many question renders',()=>{
 const store=storage(),activity=createPracticeActivity('tokens',{storage:store}),ids=new Set();
 for(let i=0;i<100;i++){const id=newPracticeEventId();assert.ok(typeof id==='string'&&id.length>10);ids.add(id)}
 assert.equal(ids.size,100);
 for(const id of ids)assert.equal(activity.complete(id).added,true);
 assert.equal(activity.count(),100);
});
