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
  if(db.rank(t)&&!t.context[0].review?.skillLemma){assert(!x);continue}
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

const links=lines.flatMap(l=>l.tokens.map(t=>plan.componentsOf(l,t))).filter(a=>a.length);
const linked=links.flat().filter(c=>c.item);
const pieces=new Set(linked.map(c=>c.item.id));
const direct=new Set(lines.flatMap(l=>l.tokens.map(t=>db.rank(t))).filter(Boolean));
const extra=[...pieces].filter(id=>!direct.has(plan.byId.get(id).r));
assert.deepEqual([links.length,links.filter(a=>a.some(c=>c.item)).length,linked.length,links.flat().length,pieces.size,extra.length],
 [131,125,222,323,60,38]);
const passageWords=plan.forText(lines).filter(x=>x.kind==='word');
assert.equal(passageWords.length,direct.size+extra.length);
for(const {item} of linked){
 assert.equal(item,plan.byId.get(wordId(item.r)));
 assert(passageWords.includes(item));
}
const sentence=lines.find(l=>l.id==='sc/mn19:2.4');
const joined=sentence.tokens.find(t=>norm(t.text)==='bhāgamakāsiṃ');
const cards=plan.componentsOf(sentence,joined).map(c=>c.item);
assert.deepEqual(cards.map(x=>x.text),['bhāga','karoti']);
assert(cards.every(x=>plan.forText([sentence]).includes(x)));
assert(!db.rank(joined));
assert(!cards.includes(plan.contextualItem(sentence,joined)));
assert.deepEqual(plan.componentsOf({...sentence,lesson:null},joined),[]);
const ambiguous=links.flat().filter(c=>c.gloss.startsWith('assa —'));
assert(ambiguous.length&&ambiguous.every(c=>!c.item));
console.log('MN 19 component links:',linked.length,'links to',pieces.size,'cards, including',extra.length,'additional headwords.');
const local=links.flat().filter(c=>c.practice);
assert.equal(local.length,95);
assert.equal(new Set(local.map(c=>c.practice.id)).size,24);
const remaining=links.flat().filter(c=>!c.item&&!c.practice);
assert.equal(remaining.length,6);
assert(remaining.every(c=>/^(pajahaṃ|vinodaṃ|assa) — /.test(c.gloss)));
for(const {practice:x,item} of local){
 assert(!item);
 assert.equal(plan.byId.get(x.id).answer,x.answer);
 assert.equal(x.kind,'part');
 assert(plan.forText([x.l]).some(y=>y.id===x.id&&y.l.id===x.l.id));
 assert(x.t.context[0].componentGlosses.includes(x.gloss));
}
const censure=plan.forText(lines.filter(l=>l.id==='sc/mn19:7.4'));
assert(censure.some(x=>x.id==='meaning:["garahaṃ","garaha / garahā","censure"]'));
assert(censure.some(x=>x.id===wordId(4497)));
console.log('Additional component readings:',local.length,'occurrences,',remaining.length,'unscored.',direct.size,'direct headwords.');
