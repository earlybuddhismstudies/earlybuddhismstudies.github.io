// Explicit self-assessment must never fabricate or erase assessed progress.
// Run with: node --test scripts/test-pali-mastery.mjs
import assert from 'node:assert/strict';
import {after,beforeEach,test} from 'node:test';
import {historyFor,isManuallyMastered,nextGap,record,setManualMastery,stage} from '../assets/pali-learning.js';

const NOW=1800000000000,DAY=86400000;
const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const originalDispatch=Object.getOwnPropertyDescriptor(globalThis,'dispatchEvent');
let events;
function memoryStorage(){
 const values=Object.create(null);
 Object.defineProperties(values,{
  getItem:{value:key=>Object.hasOwn(values,key)?values[key]:null},
  setItem:{value:(key,value)=>{values[key]=String(value)}}
 });
 return values;
}
beforeEach(()=>{
 events=[];
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:memoryStorage()});
 Object.defineProperty(globalThis,'dispatchEvent',{configurable:true,value:event=>{events.push(event.type)}});
});
after(()=>{
 for(const [name,descriptor] of [['localStorage',originalStorage],['dispatchEvent',originalDispatch]]){
  if(descriptor)Object.defineProperty(globalThis,name,descriptor);else delete globalThis[name];
 }
});
const key=(uid,id)=>'ebs-skills-v1/'+uid+'/'+id;
const seed=(uid,id,value)=>localStorage.setItem(key(uid,id),JSON.stringify(value));
const saved=(uid,id)=>JSON.parse(localStorage.getItem(key(uid,id)));

test('marking an unseen skill records only explicit self-assessment',()=>{
 const value=setManualMastery('guest','letter:a',true,'Alphabet & pronunciation',NOW);
 assert.deepEqual(value,{manualMastery:{at:NOW,source:'Alphabet & pronunciation'}});
 assert.deepEqual(saved('guest','letter:a'),value);
 assert.equal(stage(value,false,NOW),'Mastered');
 assert.equal(isManuallyMastered(value),true);
 assert.equal(isManuallyMastered({manualMastery:{at:null}}),false);
 assert.equal(isManuallyMastered({manualMastery:{at:'not a timestamp'}}),false);
 assert.equal(isManuallyMastered(undefined),false);
});

test('mark and undo preserve every field of the underlying review history',()=>{
 const prior={seen:true,studied:true,source:'MN 19',last:NOW-1000,attempts:7,streak:1,due:NOW,extraNote:'keep'};
 seed('account-a','word:12',prior);
 const marked=setManualMastery('account-a','word:12',true,'Vocabulary',NOW);
 assert.deepEqual(marked,{...prior,manualMastery:{at:NOW,source:'Vocabulary'}});
 const undone=setManualMastery('account-a','word:12',false);
 assert.deepEqual(undone,prior);
 assert.deepEqual(saved('account-a','word:12'),prior);
 assert.equal(stage(undone,false,NOW),'Recognised');
});

test('undo restores unseen, legacy, earned mastery and due-review states',()=>{
 const cases=[
  [{},false,'Unseen'],
  [{},true,'Mastered'],
  [{seen:true,attempts:2,streak:2,due:NOW+DAY},false,'Mastered'],
  [{seen:true,attempts:2,streak:2,due:NOW-DAY},false,'Review due'],
  [{seen:true,attempts:1,streak:0,due:NOW-DAY},false,'Practising']
 ];
 for(const [index,[prior,legacy,expected]] of cases.entries()){
  const id='skill:'+index;seed('guest',id,prior);
  assert.equal(stage(setManualMastery('guest',id,true,undefined,NOW),legacy,NOW),'Mastered');
  const restored=setManualMastery('guest',id,false);
  assert.deepEqual(restored,prior);
  assert.equal(stage(restored,legacy,NOW),expected);
  assert.notEqual(localStorage.getItem(key('guest',id)),null,'undo retains the skill record');
 }
});

test('repeating a manual mark is idempotent and keeps its provenance',()=>{
 const first=setManualMastery('guest','letter:a',true,'Alphabet',NOW);
 assert.deepEqual(setManualMastery('guest','letter:a',true,'A different section',NOW+DAY),first);
 assert.deepEqual(historyFor('guest').get('letter:a'),first);
});

test('a later assessed pass removes self-assessment and uses the actual streak',()=>{
 seed('guest','word:12',{seen:true,source:'Reader',last:NOW-1000,attempts:4,streak:1,due:NOW-DAY});
 setManualMastery('guest','word:12',true,'Vocabulary',NOW);
 const value=record('guest','word:12','pass','Guided course',NOW+1000);
 assert.equal(isManuallyMastered(value),false);
 assert.equal(value.attempts,5);
 assert.equal(value.streak,2);
 assert.equal(value.due,NOW+1000+3*DAY);
 assert.equal(value.source,'Guided course');
 assert.equal(stage(value,false,NOW+1000),'Mastered');
});

test('a later assessed miss removes self-assessment and schedules review',()=>{
 setManualMastery('guest','letter:a',true,'Alphabet',NOW);
 const value=record('guest','letter:a','miss','Guided course',NOW+1000);
 assert.equal(isManuallyMastered(value),false);
 assert.equal(value.attempts,1);
 assert.equal(value.streak,0);
 assert.equal(value.due,NOW+1000);
 assert.equal(stage(value,false,NOW+1000),'Practising');
});

test('reading and study encounters retain the manual override without assessed attempts',()=>{
 const marked=setManualMastery('guest','word:12',true,'Vocabulary',NOW);
 for(const event of ['seen','seen','study']){
  const value=record('guest','word:12',event,'Reader',NOW+1000);
  assert.deepEqual(value.manualMastery,marked.manualMastery);
  assert.equal(value.attempts,undefined);
  assert.equal(value.streak,undefined);
  assert.equal(stage(value,false,NOW+1000),'Mastered');
 }
});

test('manual mastery is profile-scoped, skips the queue, and leaves legacy decks untouched',()=>{
 localStorage.setItem('pali-frequency-v1-account-a','{"cards":{"0":{"mastered":true}}}');
 const legacy=localStorage.getItem('pali-frequency-v1-account-a');
 seed('account-a','letter:a',{seen:true,attempts:2,streak:2,due:NOW-DAY});
 setManualMastery('account-a','letter:a',true,'Alphabet',NOW);
 seed('account-a','letter:ā',{seen:true,attempts:2,streak:2,due:NOW-DAY});
 const history=historyFor('account-a'),queue=[{id:'letter:a'},{id:'letter:ā'},{id:'letter:i'}];
 const status=x=>stage(history.get(x.id),false,NOW);
 assert.equal(nextGap(queue,status).id,'letter:ā');
 assert.equal(nextGap([queue[0]],status),undefined);
 assert.equal(historyFor('account-b').has('letter:a'),false);
 assert.equal(localStorage.getItem('pali-frequency-v1-account-a'),legacy);
});

test('invalid inputs do not write and storage failures use the established error event',()=>{
 assert.equal(setManualMastery('', 'letter:a',true),undefined);
 assert.equal(setManualMastery('guest','',true),undefined);
 assert.equal(setManualMastery('guest','letter:a',true,'Alphabet',Infinity),undefined);
 assert.deepEqual(Object.keys(localStorage),[]);
 const prior={seen:true,attempts:1,streak:1,due:NOW};
 seed('guest','letter:a',prior);
 const snapshot=JSON.stringify(prior);
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:()=>snapshot,
  setItem:()=>{throw new Error('Quota exceeded')}
 }});
 assert.equal(setManualMastery('guest','letter:a',true,'Alphabet',NOW),undefined);
 assert.deepEqual(events,['ebs-study-storage-error']);
 assert.equal(localStorage.getItem('unused'),snapshot);
});
