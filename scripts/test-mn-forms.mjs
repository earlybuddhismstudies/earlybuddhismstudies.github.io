// Optional argument: local checkout of SuttaCentral bilara-data, published branch.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {mnForms,bucket,occurrences} from '../assets/mn-forms.js';
import {norm} from '../assets/pali-db.js';
import {segments} from '../pali/study/curriculum.js';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const local=p=>new URL('..'+p.split('?')[0],import.meta.url);
globalThis.fetch=async p=>({ok:true,json:()=>read(local(p))});
const cat=await read(local('/assets/mn-forms/catalog.json'));
const counts=Array.from({length:153},()=>new Map());
let forms=0,tokens=0;
for(let i=0;i<16;i++){
 const shard=await read(local('/assets/mn-forms/'+i+'.json'));
 for(const [key,pairs] of Object.entries(shard)){
  assert.equal(bucket(key),i);forms++;
  for(let j=0;j<pairs.length;j+=2){
   const n=pairs[j],count=pairs[j+1];
   assert(n>0&&n<=152&&count>0&&!counts[n].has(key));
   counts[n].set(key,count);tokens+=count;
  }
 }
}
assert.equal(cat.tokens,tokens);assert.equal(cat.forms,forms);
assert.equal(cat.titles.length,152);
assert.deepEqual(await mnForms('KAMMAṀ'),await mnForms('kammaṃ'));
assert.deepEqual(await mnForms('pe'),[]);
assert.deepEqual(await mnForms('two words'),[]);
const root=process.argv[2];let total=0;
for(let n=1;n<=152;n++){
 assert(counts[n].size&&cat.titles[n-1]);
 if(!root)continue;
 const ref='mn'+n;
 const pi=await read(root+'/root/pli/ms/sutta/mn/'+ref+'_root-pli-ms.json');
 const lines=segments(ref,pi);
 total+=lines.length;
 const map=new Map();
 for(const l of lines)for(const t of l.tokens){
  const k=norm(t.text);
  if(k!=='pe')map.set(k,(map.get(k)||0)+1);
 }
 assert.deepEqual(map,counts[n],ref);
 assert.equal(occurrences(lines,'viharati').length,map.get('viharati')||0);
}
if(root)assert.equal(total,cat.segments);
console.log({forms,tokens,segments:cat.segments,sourceCompared:!!root});
