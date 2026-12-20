// Full local-data course regression; run from the checked-out EBS repository:
// node scripts/test-mn19-course.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
globalThis.fetch=async input=>{
 const path=String(input).split('?')[0];
 assert.ok(path.startsWith('/'),'Use repository data only');
 const data=await readFile(resolve(root,'.'+path),'utf8');
 return {ok:true,json:async()=>JSON.parse(data)};
};
const {openStudy}=await import('../assets/pali-db.js');
const {curriculum,guidedLines,orderEligible,vocabularyEligible,grammarEligible}=await import('../pali/study/curriculum.js');
const {grammarId,wordId}=await import('../assets/pali-learning.js');
const db=await openStudy(),plan=await curriculum(db,db.lines),lines=guidedLines('mn19');
assert.equal(db.deck.length,6000);
assert.equal(lines.length,121);
const scope=plan.forText(lines),ids=new Set(scope.map(x=>x.id));
assert.equal(ids.size,scope.length,'no repeated skill IDs in text scope');
assert.equal(plan.all.filter(Boolean).length,plan.all.length,'no undefined queue items');
assert.equal(new Set(plan.all.map(x=>x.id)).size,plan.all.length,'no duplicate global queue items');
assert.equal(plan.all.length,plan.byId.size,'all registered skills occur in the queue');
assert.equal(scope.filter(x=>x.kind==='order').length,98);
let excluded=0,open=0;
for(const l of lines){
 assert.equal(ids.has('order:'+l.id),orderEligible(l));
 for(const t of l.tokens){
  if(!vocabularyEligible(t)){excluded++;assert.ok(!plan.forText([{...l,tokens:[t]}]).some(x=>x.kind!=='order'));continue}
  if(!grammarEligible(t)){open++;assert.ok(!ids.has(grammarId(t)));assert.equal(plan.formsOf(t).length,0)}
  if(t.context[0]?.componentGlosses?.length){
   for(const {item,practice} of plan.componentsOf(l,t)){if(item){assert.equal(item.kind,'word');assert.ok(ids.has(item.id));assert.equal(item.id,wordId(item.r))}if(practice){assert.equal(practice.kind,'part');assert.ok(ids.has(practice.id))}}
  }
 }
}
assert.equal(excluded,7);assert.equal(open,7);
const garaha=lines.find(l=>l.id==='sc/mn19:7.4').tokens.find(t=>t.text==='garahaṁ');
const garahaLine=lines.find(l=>l.id==='sc/mn19:7.4');
const garahaMeaning=plan.contextualItem(garahaLine,garaha);
assert.ok(garahaMeaning);assert.match(garahaMeaning.id,/garaha \/ garahā/,'preserve prior meaning skill key');
console.log('Full-course integration: '+scope.length+' unique MN 19 skills; '+scope.filter(x=>x.kind==='order').length+' scored reconstruction segments.');
console.log(Object.fromEntries(['word','part','meaning','form','grammar','order'].map(k=>[k,scope.filter(x=>x.kind===k).length])));
console.log('Global queue, abbreviation exclusions, uncertain grammar and component links: passed.');
