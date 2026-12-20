// Run with optional local Bilara Pāli and Sujato English JSON paths.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy,words} from '../assets/pali-db.js';
import {guidedLines,segments,suttaPaths,curriculum,orderEligible} from '../pali/study/curriculum.js';
import {readerUnits} from '../pali/study/reading-notes.js';
const source=suttaPaths('an5.57');
const read=async(path,url)=>path?JSON.parse(await readFile(path,'utf8')):fetch(url).then(r=>r.json());
const [pi,en]=await Promise.all([read(process.argv[2],source.pi),read(process.argv[3],source.en)]);
const lines=guidedLines('an5.57'),full=segments('an5.57',pi,en);
assert.equal(lines.length,60);
globalThis.fetch=async p=>new Response(await readFile(new URL('..'+p,import.meta.url)));
const db=await openStudy(),plan=await curriculum(db,db.lines),scope=plan.forText(lines);
const mn=new Set(plan.forText(guidedLines('mn19')).map(x=>x.id));
for(const [i,l] of lines.entries()){
 assert.deepEqual(full[i],l,l.id);
 assert(l.lesson&&l.alignment,l.id);
 assert.equal(l.tokens.length,l.alignment.length,l.id);
 assert(l.alignment.flat().every(j=>j>=0&&j<words(l.en).length),l.id);
 assert.equal(readerUnits(l).filter(u=>u.members).length,l.phrases.length);
 for(const t of l.tokens){
  assert.equal(t.context.length,1,l.id);
  if(!db.rank(t))assert(plan.contextualItem(l,t),l.id);
  for(const c of plan.componentsOf(l,t))assert(c.item||c.practice,c.gloss);
 }
}
for(const x of scope)assert(plan.byId.has(x.id));
const section=id=>lines.find(l=>l.id==='sc/an5.57:'+id);
for(const i of [2,3,4]){
 const l=section(i+'.2');
 assert.equal(db.rank(l.tokens[7]),null);
 assert.equal(readerUnits(l).filter(u=>u.text==='duccaritaṁ caranti').length,3);
 assert(!orderEligible(l));
}
assert.deepEqual(plan.forText([section('1.7')]).filter(x=>x.text==='kamma').map(x=>x.id),['word:119']);
assert.equal(plan.contextualItem(section('1.3'),section('1.3').tokens[0]).id,plan.contextualItem(section('2.1'),section('2.1').tokens[4]).id);
console.log(lines.length,lines.flatMap(l=>l.tokens).length,full.length,scope.length,scope.filter(x=>x.kind==='word'&&mn.has(x.id)).length);
console.log(Object.fromEntries(['word','part','meaning','form','grammar','order'].map(k=>[k,scope.filter(x=>x.kind===k).length])));
assert.equal(full.length,lines.length);
assert.equal(lines.flatMap(l=>l.tokens).length,778);
for(const id of ['7.3','8.2','9.2','10.2','11.3']){
 const l=section(id),unit=readerUnits(l).find(u=>u.text==='maggo sañjāyati');
 assert.equal(unit.text,'maggo sañjāyati');
 assert.deepEqual(unit.members.map(t=>db.rank(t)),[92,4767]);
 assert.deepEqual(unit.members.flatMap(t=>l.alignment[t.j]),[6,7,8,9]);
}
for(const id of ['6.5-7','11.2','14.3-15.2','16.5']){
 const l=section(id);
 assert(!orderEligible(l));
 if(id==='16.5')assert.equal(l.alignment.flat().length,0);
}
assert(scope.some(x=>x.id==='word:16'));
assert(!scope.some(x=>x.id==='word:79'));
