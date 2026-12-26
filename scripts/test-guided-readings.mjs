import assert from 'node:assert/strict';
import fs from 'node:fs';
import {openStudy,verses,words} from '../assets/pali-db.js';
import {notes} from '../pali/study/reading-notes.js';
import {grammarId} from '../assets/pali-learning.js';
import {guidedLines,segments,curriculum,grammarEligible} from '../pali/study/curriculum.js';
global.fetch=async path=>new Response(fs.readFileSync(new URL('..'+path,import.meta.url)));
const db=await openStudy(),plan=await curriculum(db,[...db.lines,...await verses()]);
const lines=guidedLines();
assert.equal(lines.length,Object.keys(notes).length);
assert.ok(lines.length>=181);
for(const l of lines){
 assert.equal(l.tokens.length,l.alignment.length);
 for(const t of l.tokens){
  assert.ok(t.context[0].grammar&&t.context[0].meaning);
  if(grammarEligible(t))assert.ok(plan.byId.has(grammarId(t)),l.id);
  for(const i of l.alignment[t.j])assert.ok(words(l.en)[i],l.id);
 }
}
function token(id,s){return lines.find(l=>l.id==='sc/'+id).tokens.find(t=>t.text===s)}
const subject=token('mn19:1.5','bhikkhū'),object=token('mn19:1.3','bhikkhū');
assert.equal(db.rank(subject),db.rank(object));
assert.notEqual(grammarId(subject),grammarId(object));
assert.equal(plan.formsOf(subject)[0].tag,'masc nom pl');
assert.equal(plan.formsOf(object)[0].tag,'masc acc pl');
assert.equal(plan.formsOf(token('mn19:1.3','āmantesi')).length,0);
assert.equal(plan.formsOf(token('an5.57:1.8-9','bhavissāmī'))[0].tag,'fut 1st sg');
const l=lines.find(line=>line.id==='sc/an5.57:1.8-9'),first='an5.57:1.8',last='an5.57:1.9';
const p=l.pi.indexOf('tassa'),e=l.en.indexOf(' A woman');
const pi={[first]:l.pi.slice(0,p),[last]:l.pi.slice(p)},en={[first]:l.en.slice(0,e),[last]:l.en.slice(e)};
const [merged]=segments('an5.57',pi,en);
assert.equal(merged.id,l.id);
assert.equal(merged.alignment[9].map(i=>words(merged.en)[i]).join(' '),'I shall be');
assert.equal(segments('an5.57',pi,{...en,[first]:'Revised'})[0].alignment,undefined);
assert.equal(segments('an5.57',{...pi,[first]:'Changed'},en)[0].lesson,undefined);
console.log(lines.length,'readings',lines.flatMap(l=>l.tokens).length,'tokens',plan.all.length,'skills');
