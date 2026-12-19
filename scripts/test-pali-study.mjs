import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openStudy,lookup,index,norm,verses} from '../assets/pali-db.js';
global.fetch=async path=>new Response(fs.readFileSync(new URL('..'+path,import.meta.url)));
const db=await openStudy();
assert.equal(db.deck.length,6000);
assert.equal(db.mn.length,152);
assert.equal(db.lemmas.size,6000);
assert.equal(norm('taṁ'),norm('Taṃ'));
assert.ok((await lookup('bhikkhave')).bhikkhu.analyses.length);
assert.equal(db.rank({text:'so',context:[{lemma:'ta'},{lemma:'bhikkhu'}]}),null);
assert.equal(db.rank({text:'bhikkhave',context:[{lemma:'bhikkhu'}]}),1);
assert.ok(db.lines.every(l=>l.tokens.length&&l.pi&&l.en&&l.ref&&l.url));
assert.equal(new Set(db.lines.map(l=>l.id)).size,db.lines.length);
assert.ok(db.mn.every(d=>d.ranks.every(([r,n])=>db.deck[r-1]&&n>0)));
console.log(db.deck.length,'cards,',Object.keys((await index()).forms).length,'forms,',db.exampleCount,'cards with examples,',db.pc.length,'passages,',db.lines.length,'segments');

const dhp=await verses();
assert.equal(dhp.length,423);
assert.equal(dhp[0].tokens[4].text,'Manasā');
assert.ok(dhp.every(v=>v.en&&v.pi&&v.tokens.every(t=>t.context.length)));
for(const l of [...db.lines,...dhp]){
 let end=0;
 for(const t of l.tokens){
   const start=l.pi.indexOf(t.text,end);
   assert.ok(start>=0,l.id);
   end=start+t.text.length;
 }
}
