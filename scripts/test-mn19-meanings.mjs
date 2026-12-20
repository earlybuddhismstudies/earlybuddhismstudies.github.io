// Run offline from the repository root with node scripts/test-mn19-meanings.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy,norm} from '../assets/pali-db.js';
import {nextGap,wordId} from '../assets/pali-learning.js';
import {curriculum,guidedLines} from '../pali/study/curriculum.js';

globalThis.fetch=async path=>new Response(await readFile(new URL('..'+path,import.meta.url)));
const db=await openStudy(),lines=guidedLines('mn19'),plan=await curriculum(db,db.lines);
const ids=new Set(plan.all.map(x=>x.id));
assert.equal(ids.size,plan.all.length);
assert.equal(ids.size,plan.byId.size);
const forms=new Set(),skills=new Set();
let occurrences=0,ellipsis=0;
for(const l of lines){
 const passage=plan.forText([l]);
 for(const t of l.tokens){
  const x=plan.contextualItem(l,t);
  if(db.rank(t)){assert(!x);continue}
  if(norm(t.text)==='pe'){assert(!x);ellipsis++;continue}
  assert.equal(x.answer,t.context[0].meaning);
  assert.equal(x.l,l);
  assert.equal(x.t,t);
  assert(ids.has(x.id)&&passage.some(y=>y.id===x.id));
  forms.add(norm(t.text));skills.add(x.id);occurrences++;
 }
}
assert.deepEqual([forms.size,skills.size,occurrences,ellipsis],[143,149,257,7]);
assert.equal(plan.forText(lines).filter(x=>x.kind==='meaning').length,skills.size);
// Even completing a whole reading must not skip missing basic vocabulary.
const gaps=new Set([wordId(16),wordId(79)]);
for(const lemma of ['viharati','gacchati']){
 const next=nextGap(plan.all,x=>gaps.has(x.id)?'Unseen':'Mastered');
 assert.equal(next.text,lemma);gaps.delete(next.id);
}
console.log({forms:forms.size,skills:skills.size,occurrences,ellipsis});
