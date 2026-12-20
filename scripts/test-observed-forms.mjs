import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy,norm} from '../assets/pali-db.js';
import {observedForms,candidateRanks} from '../assets/pali-observed.js';
import {curriculum} from '../pali/study/curriculum.js';
import {nikayaForms} from '../assets/nikaya-forms.js';
globalThis.fetch=async p=>new Response(await readFile(new URL('..'+p.split('?')[0],import.meta.url)));
const db=await openStudy(),plan=await curriculum(db,db.lines);
const seen=new Map(),slots=new Set(),withGrammar=new Set();
let cards=0,multiple=0;
for(let rank=1;rank<=db.deck.length;rank++){
 const rows=await observedForms(db,plan,rank);
 if(rows.length)cards++;
 if(rows.length>1)multiple++;
 for(const {text,counts,total,items,alternatives} of rows){
  assert(total>0&&counts.length===4);
  assert.equal(alternatives.length+1,db.forms.get(text).size);
  if(seen.has(text))assert.equal(seen.get(text),total);
  seen.set(text,total);
  for(const item of items){
   assert.equal(item.r,rank);
   assert(plan.byId.get(item.id)===item,item.id);
   assert(item.variants.map(norm).includes(text));
   withGrammar.add(text);slots.add(item.id);
  }
 }
}
for(const text of ['viharati','gacchati','maggo','kammaṃ','bhikkhū']){
 const hits=await nikayaForms(text);
 const ranks=candidateRanks(db,{text,context:[]});
 assert(ranks.length);
 for(const r of ranks){
  const row=(await observedForms(db,plan,r)).find(f=>f.text===text);
  assert.deepEqual(row.counts,['dn','mn','sn','an'].map(c=>hits.filter(x=>x.ref.startsWith(c)).reduce((n,x)=>n+x.count,0)));
 }
}
assert.deepEqual(candidateRanks(db,{text:'assa',context:[{lemma:'ya + assa'}]}),[]);
assert.equal(seen.get('viharati'),3234);
assert.equal(seen.size,17756);
assert.equal([...seen.values()].reduce((a,b)=>a+b,0),840990);
console.log({cards,multiple,forms:seen.size,withGrammar:withGrammar.size,slots:slots.size});
console.log((await observedForms(db,plan,16)).slice(0,4).map(x=>[x.text,x.items.map(y=>y.tag)]));
const kata=plan.byId.get('form:195:nt instr sg:choose');
assert(kata.variants.includes('katā')&&kata.variants.includes('katena'));
assert.equal(plan.formsOf({text:'cittaṃ',context:[{lemma:'citta',tag:'nt nom sg'}]}).length,1);
assert.deepEqual((await observedForms(db,plan,16)).find(x=>x.text==='viharanti').counts,[45,94,126,126]);
