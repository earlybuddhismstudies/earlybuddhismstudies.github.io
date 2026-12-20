import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy} from '../assets/pali-db.js';
import {guidedLines,curriculum,orderEligible,segments} from '../pali/study/curriculum.js';
import {readerUnits,readingKey,unitAlignment,translationHint,notes} from '../pali/study/reading-notes.js';
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('..'+url.split('?')[0],import.meta.url),'utf8'))});
const db=await openStudy(),plan=await curriculum(db,db.lines),ls=guidedLines('an5.57');
assert.equal(ls.length,60);
const mn=new Set(plan.forText(guidedLines('mn19')).map(x=>x.id)),items=plan.forText(ls);
let parts=0,groups=0;
for(const l of ls){
 assert.ok(l.lesson&&l.alignment.length===l.tokens.length,l.id);
 const words=l.en.match(/[\p{L}\p{M}]+/gu)||[];
 assert.ok(l.alignment.flat().every(i=>words[i]),l.id);
 const units=readerUnits(l).filter(u=>u.members);
 assert.equal(units.length,l.phrases.length);groups+=units.length;
 for(const t of l.tokens)for(const link of plan.componentsOf(l,t)){
  assert.ok(link.item||link.practice,link.gloss);parts++;
 }
}
assert.equal(ls.filter(orderEligible).length,27);
assert.ok(!orderEligible(segments('an5.57',{'an5.57:1.1':ls[0].pi},{'an5.57:1.1':'short'})[0]));
assert.equal(readingKey('an5.57:15.1'),'an5.57:14.3-15.2');
assert.equal(readingKey('an5.57:6.7'),'an5.57:6.5-7');
assert.equal(ls.filter(l=>l.phrases.some(p=>p.text==='maggo sañjāyati')).length,5);
for(const l of ls){
 if(!l.en||l.tokens.some(t=>t.context[0].review?.status==='open'))assert.ok(!orderEligible(l),l.id);
 for(const t of l.tokens)if(t.context[0].review?.status==='open')assert.ok(!items.some(x=>x.kind==='grammar'&&x.text===t.text));
}
const shared=items.filter(x=>mn.has(x.id));
assert.ok(shared.some(x=>x.kind==='part'&&x.text==='an'));
assert.equal(items.length,new Set(items.map(x=>x.id)).size);
console.log({parts,groups,tokens:ls.flatMap(l=>l.tokens).length,skills:items.length,shared:shared.length,overlap:shared.map(x=>x.text)});

assert.equal(ls.flatMap(l=>l.tokens).length,778);
assert.equal(groups,161);
assert.equal(ls.filter(l=>l.en).length,59);
assert.equal(ls.flatMap(l=>l.tokens).filter(t=>t.context[0].review?.status==='open').length,3);
const reviewed=ls.flatMap(l=>l.tokens).filter(t=>t.context[0].review?.comparison);
assert.deepEqual(reviewed.map(t=>t.text),['dhammā','dhammesu','patirūpassa','abhibhosmi','daṭṭhu','Anivatti']);
for(const t of reviewed){
 const c=t.context[0],scored=['dhammesu','patirūpassa','daṭṭhu'].includes(t.text);
 assert.equal(c.review.status,scored?'supported':'open');
 assert.ok(c.review.sources.length>=2);
 assert.equal(items.some(x=>x.kind==='grammar'&&x.text===t.text),scored);
}
assert.ok(items.some(x=>x.kind==='meaning'&&x.id.includes('abhibhū + asmi')));
 // A shared rendering is never evidence for a one-to-one translation.
for(const l of ls){
 const units=readerUnits(l),words=l.en.match(/[\p{L}\p{M}]+/gu)||[];
 const touched=new Set();
 for(const h of l.translationHints||[])for(const j of h.ids){
  assert.ok(l.tokens[j]&&!touched.has(j),l.id);
  touched.add(j);
  assert.equal(translationHint(l,l.tokens[j]),h);
  if(h.compare)assert.ok(notes[h.compare]?.en);
 }
 for(const u of units.filter(u=>u.phrase)){
  const hint=translationHint(l,u);
  if(hint?.compare)assert.ok(notes[hint.compare]?.en);
  if(!u.phrase.english)continue;
  const phrase=unitAlignment(u,l.alignment).map(i=>words[i]).join(' ');
  assert.equal(phrase,u.text==='taṁ maggaṁ'?'it':'By doing so');
  for(const t of u.members){
   assert.deepEqual(unitAlignment(t,l.alignment),[]);
   assert.ok(translationHint(l,t).compare);
  }
  const key=l.id.slice(3);
  const changed=segments('an5.57',{[key]:l.pi},{[key]:'Different rendering'})[0];
  const other=readerUnits(changed).find(x=>x.text===u.text);
  assert.ok(other);
  assert.equal(translationHint(changed,other),undefined);
  assert.deepEqual(unitAlignment(other,changed.alignment),[]);
  assert.equal(other.phrase.english,undefined);
 }
}
assert.equal(ls.flatMap(l=>readerUnits(l)).filter(u=>u.phrase?.english).length,10);
// Optional source audit: pass the Bilara Pāli and Sujato JSON paths in that order.
if(process.argv.length===4){
 const [pi,en]=await Promise.all(process.argv.slice(2).map(async p=>JSON.parse(await readFile(p,'utf8'))));
 assert.deepEqual(segments('an5.57',pi,en),ls);
 for(const [field,data] of Object.entries({pi,en})){
  const body=Object.entries(data).filter(([id])=>!id.startsWith('an5.57:0.'));
  assert.equal(body.length,75);
  assert.equal(ls.map(l=>l[field]).join(' ').trim(),body.map(([,v])=>v.trim()).filter(Boolean).join(' '));
  for(const [key] of body)assert.ok(ls.some(l=>l.id==='sc/'+readingKey(key)),key);
 }
 const changed={...pi,'an5.57:6.7':'Changed.'};
 const changedLines=segments('an5.57',changed,en);
 assert.ok(changedLines.some(l=>l.id==='sc/an5.57:6.7'&&!l.lesson));
 assert.ok(!changedLines.some(l=>l.id==='sc/an5.57:6.5-7'));
}
