// Run from the repository root with node scripts/test-reading-context.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {openStudy} from '../assets/pali-db.js';
import {grammarId} from '../assets/pali-learning.js';
import {curriculum,guidedLines,grammarEligible} from '../pali/study/curriculum.js';
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('..'+url.split('?')[0],import.meta.url),'utf8'))});
const db=await openStudy(),plan=await curriculum(db,db.lines);
const lines=guidedLines();
let count=0,other=0,repeat=0;
for(const l of lines){
 const scoped=plan.forText([l]).filter(x=>x.kind==='grammar');
 const keys=new Set();
 for(const t of l.tokens){
  const item=plan.grammarItem(l,t);
  if(!grammarEligible(t)){assert.equal(item,undefined);continue}
  count++;
  const id=grammarId(t),first=plan.byId.get(id);
  keys.add(id);
  if(first.l.id!==l.id)other++;
  else if(first.t.j!==t.j)repeat++;
  assert.equal(item.id,id);
  assert.equal(item.l,l);
  assert.equal(item.t,t);
  assert.equal(item.text,t.text);
  assert.equal(item.answer,t.context[0].grammar);
  assert.equal(item.group,first.group);
  assert.notEqual(item,first);
 }
 assert.equal(scoped.length,keys.size);
 for(const x of scoped){
  assert.ok(keys.has(x.id));
  assert.equal(x.l,l);assert.equal(x.t,l.tokens[x.t.j]);
 }
}
const path=lines.find(l=>l.id==='sc/an5.57:11.3');
const token=path.tokens.find(t=>t.text==='maggo');
const selected=plan.grammarItem(path,token);
assert.equal(plan.byId.get(selected.id).l.ref,'mn19');
assert.equal(selected.l.ref,'an5.57');
assert.ok(count>0&&other>0&&repeat>0);
console.log({count,other,repeat});
