import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy} from '../assets/pali-db.js';
import {guidedLines,curriculum,orderEligible,segments} from '../pali/study/curriculum.js';
import {readerUnits} from '../pali/study/reading-notes.js';
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('..'+url.split('?')[0],import.meta.url),'utf8'))});
const db=await openStudy(),plan=await curriculum(db,db.lines),ls=guidedLines('an5.57');
assert.equal(ls.length,74);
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
assert.equal(ls.filter(orderEligible).length,24);
assert.ok(!orderEligible(segments('an5.57',{'an5.57:1.1':ls[0].pi},{'an5.57:1.1':'short'})[0]));
const shared=items.filter(x=>mn.has(x.id));
assert.ok(shared.some(x=>x.kind==='part'&&x.text==='an'));
assert.equal(items.length,new Set(items.map(x=>x.id)).size);
console.log({parts,groups,tokens:ls.flatMap(l=>l.tokens).length,skills:items.length,shared:shared.length,overlap:shared.map(x=>x.text)});
