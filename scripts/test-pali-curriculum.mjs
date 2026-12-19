import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openStudy,verses} from '../assets/pali-db.js';
import {curriculum,suttaPaths,segments} from '../pali/study/curriculum.js';
import {historyFor,record,stage,nextGap,wordId,formId} from '../assets/pali-learning.js';
global.fetch=async path=>new Response(fs.readFileSync(new URL('..'+path,import.meta.url)));
global.localStorage={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const db=await openStudy(),plan=await curriculum(db,[...db.lines,...await verses()]);
assert.equal(plan.all.length,plan.byId.size);
assert.equal(new Set(plan.all.map(x=>x.id)).size,plan.all.length);
assert.equal(plan.groups[0].items.length,41);
assert.equal(plan.all.filter(x=>x.kind==='word').length,6000);
const goal=plan.forText(db.lines.filter(l=>l.ref==='an5.57'));
assert.ok(goal.some(x=>x.text==='kamma'));
const learnt=new Set(goal.map(x=>x.id));
for(const id of learnt){
 record('guest',id,'pass','AN 5.57',1);
 record('guest',id,'pass','AN 5.57',2);
}
const ledger=historyFor('guest'),skill=x=>stage(ledger.get(x.id),false,3);
assert.equal(nextGap(plan.all,skill).id,'letter:a');
for(const [r,lemma] of [[16,'viharati'],[79,'gacchati']]){
 const x=plan.byId.get(wordId(r));
 assert.equal(x.text,lemma);assert.equal(skill(x),'Unseen');
 assert.equal(nextGap(plan.all,y=>y===x?skill(y):'Mastered').text,lemma);
}
assert.equal(skill(plan.byId.get(wordId(119))),'Mastered');
assert.equal(historyFor('account-other').size,0);
assert.equal(stage(record('guest','letter:a','seen','reader')),'Encountered');
assert.equal(stage(record('guest','letter:a','study','course')),'Studied');
assert.equal(stage(record('guest','letter:a','pass','course')),'Recognised');
assert.equal(stage(record('guest','letter:a','pass','course')),'Mastered');
assert.equal(stage(historyFor('guest').get('letter:a'),false,Date.now()+4*86400000),'Review due');
assert.equal(stage(record('guest','letter:a','miss','course')),'Practising');
assert.ok(plan.byId.has(formId(16,'pr 3rd sg')));
assert.notEqual(formId(16,'pr 3rd sg'),formId(16,'pr 3rd pl'));
assert.throws(()=>suttaPaths('../other'));
assert.ok(suttaPaths('AN 5.57').pi.includes('/an/an5/an5.57_'));
const example=segments('mn19',{'mn19:0.1':'Title','mn19:1.2':'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme.'});
assert.equal(example.length,1);
assert.ok(plan.forText(example).some(x=>x.id===wordId(16)));
console.log('Passed',plan.all.length,'skills,',goal.length,'linked AN 5.57 skills');
