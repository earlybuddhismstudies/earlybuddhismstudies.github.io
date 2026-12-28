import test from 'node:test';
import assert from 'node:assert/strict';
import {createPreferences,mergeItems,encodeCloud,decodeCloud,profileKey} from '../assets/view-preferences-core.mjs';
function storage(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}}
const cloud=()=>{const data=new Map();return {data,read:async id=>data.get(id)??null,patch:async(id,patch)=>{const items=mergeItems(data.get(id),patch);data.set(id,items);return items}}};
let time=100;
function make(s=storage(),writer='test'){return createPreferences({storage:s,writer,clock:()=>++time,schedule:()=>1,cancel:()=>{}})}
test('migration and guest reload retain settings without account use',()=>{
 const s=storage();s.setItem('ebs-concept-study-compact','true');s.setItem('ebs-reading-night','1');
 const p=make(s);assert.equal(p.get('concept.compact'),true);assert.equal(p.get('reading.night'),true);
 p.set('search.scope','page');p.set('concept.letter','P');p.set('concept.theme','Mind & meditation');
 assert.equal(make(s).get('search.scope'),'page');assert.equal(make(s).get('concept.letter'),'P');
 assert.equal(p.set('search.query','private search'),false);assert.equal(p.set('concept.letter','not a letter'),false);
});
test('new account inherits guest choices, another device retrieves them, independent changes merge',async()=>{
 const s=storage(),c=cloud(),a=make(s,'a'),b=make(storage(),'b');a.set('concept.compact',true);
 await a.connect('A',c);await a.flush();await b.connect('A',c);assert.equal(b.get('concept.compact'),true);
 a.set('reading.night',true);b.set('search.scope','page');await a.flush();await b.flush();await a.retry();
 assert.equal(a.get('search.scope'),'page');assert.equal(a.get('reading.night'),true);
 assert.equal(b.get('reading.night'),true);assert.deepEqual(decodeCloud(encodeCloud(c.data.get('A'))),c.data.get('A'));
});
test('accounts separated; sign-out restores guest and existing account never imports guest',async()=>{
 const s=storage(),c=cloud(),p=make(s);p.set('concept.compact',true);await p.connect(null,null);
 await p.connect('A',c);p.set('concept.compact',false);await p.flush();
 const other=make(storage(),'b');await other.connect('B',c);other.set('reading.night',true);await other.flush();
 await p.connect('B',c);assert.equal(p.get('concept.compact'),false);assert.equal(p.get('reading.night'),true);
 await p.connect(null,null);assert.equal(p.get('concept.compact'),true);assert.equal(p.get('reading.night'),false);
 await p.connect('A',c);assert.equal(p.get('concept.compact'),false);
});
test('offline changes retained on reload and retried, no false synced status',async()=>{
 const s=storage(),real=cloud(),p=make(s),statuses=[];
 p.subscribeStatus(x=>statuses.push(x));await p.connect('A',{read:async()=>{throw Error('offline')},patch:real.patch});
 p.set('concept.compact',true);assert.equal(statuses.at(-1),'local');
 const restored=make(s);await restored.connect('A',real);await restored.flush();assert.equal(real.data.get('A')['concept.compact'].value,true);
 assert.equal(JSON.parse(s.getItem(profileKey('A'))).pending['concept.compact'],undefined);
});
test('explicit choice before auth, even when it equals the guest value, is respected',async()=>{
 const s=storage(),c=cloud(),a=make(storage(),'remote');await a.connect('A',c);a.set('concept.compact',false);await a.flush();
 s.setItem('ebs-concept-study-compact','true');const p=make(s,'early');p.set('concept.compact',true);await p.connect('A',c);await p.flush();
 assert.equal(p.get('concept.compact'),true);assert.equal(c.data.get('A')['concept.compact'].value,true);
});
test('stale async account read cannot replace active account',async()=>{
 const p=make(),c=cloud();let resolve;const first=p.connect('A',{read:()=>new Promise(r=>resolve=r),patch:c.patch});
 await p.connect('B',c);p.set('reading.night',true);resolve({'reading.night':{value:false,updated:999,stamp:'old'}});await first;
 assert.equal(p.get('reading.night'),true);
});
test('browser-storage failure does not break controls',()=>{
 const p=make({getItem(){throw Error('denied')},setItem(){throw Error('denied')}});p.set('concept.compact',true);assert.equal(p.get('concept.compact'),true);
});
