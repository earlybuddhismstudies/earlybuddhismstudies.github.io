import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {bucket,nikayaForms,matchesRef,resolveRef} from '../assets/nikaya-forms.js';
import {norm,words} from '../assets/pali-db.js';
import {segments,suttaPaths} from '../pali/study/curriculum.js';
const json=async path=>JSON.parse(await readFile(path,'utf8'));
const local=url=>new URL('..'+url.split('?')[0],import.meta.url);
globalThis.fetch=async url=>({ok:true,json:()=>json(local(url))});
const root=process.argv[2],{files,stats}=await json(local('/assets/nikaya-forms/catalog.json'));
const maps=files.map(()=>new Map()),all=new Set();
let tokens=0;
for(const [dir,count] of [['mn-forms',16],['nikaya-forms',64]]){
 for(let i=0;i<count;i++){
  const shard=await json(local('/assets/'+dir+'/'+i+'.json'));
  for(const [key,pairs] of Object.entries(shard)){
   all.add(key);
   for(let j=0;j<pairs.length;j+=2){
    tokens+=pairs[j+1];
    if(dir==='mn-forms')continue;
    assert.equal(bucket(key),i);
    const m=maps[pairs[j]];
    assert(!m.has(key)&&pairs[j+1]>0);
    m.set(key,pairs[j+1]);
   }
  }
 }
}
assert.equal(files.length,3261);
assert.deepEqual(files.filter((_,i)=>!maps[i].size).map(x=>x[0]),['an4.106']);
assert.equal(await resolveRef('an1.2'),'an1.1-10');
assert.equal(await resolveRef('sn45.144'),'sn45.141-145');
assert.equal(await resolveRef('an5.57'),'an5.57');
assert(matchesRef('an1.1-10','AN 1.3'));
assert(!matchesRef('an1.1-10','AN 1.11'));
assert.deepEqual(await nikayaForms('kammaṁ'),await nikayaForms('KAMMAṂ'));
const sample=await nikayaForms('viharati');
console.log('viharati',sample.length,sample.reduce((n,r)=>n+r.count,0));
for(const [group,stat] of Object.entries(stats)){
 let segmentsCount=0,count=0;
 for(const [i,[ref]] of files.entries()){
  if(!ref.startsWith(group))continue;
  const paths=suttaPaths(ref);
  count+=[...maps[i].values()].reduce((a,b)=>a+b,0);
  if(!root)continue;
  const pi=await json(root+'/'+paths.pi.split('/published/')[1]);
  const lines=segments(ref,pi);
  segmentsCount+=Object.entries(pi).filter(([id,s])=>!id.includes(':0.')&&words(s).length).length;
  const actual=new Map();
  for(const l of lines)for(const t of l.tokens){
   const key=norm(t.text);
   if(key!=='pe')actual.set(key,(actual.get(key)||0)+1);
  }
  assert.deepEqual(actual,maps[i],ref);
 }
 assert.equal(count,stat.tokens);
 if(root)assert.equal(segmentsCount,stat.segments);
}
console.log({forms:all.size,tokens,checked:!!root});
