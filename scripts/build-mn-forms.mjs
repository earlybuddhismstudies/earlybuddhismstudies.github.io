// node scripts/build-mn-forms.mjs /path/to/bilara-data (published branch)
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {words,norm} from '../assets/pali-db.js';
import {bucket} from '../assets/mn-forms.js';
const root=process.argv[2],out=new URL('../assets/mn-forms/',import.meta.url);
if(!root)throw Error('Provide the Bilara published checkout');
const index=new Map(),titles=[];
let tokens=0,segments=0;
for(let n=1;n<=152;n++){
 const read=async f=>JSON.parse(await readFile(root+'/'+f,'utf8'));
 const pi=await read('root/pli/ms/sutta/mn/mn'+n+'_root-pli-ms.json');
 const en=await read('translation/en/sujato/sutta/mn/mn'+n+'_translation-en-sujato.json');
 const title=Object.entries(en).filter(([id])=>id.startsWith('mn'+n+':0.')).at(-1)?.[1]?.trim();
 titles.push(title||'');
 const counts=new Map();
 for(const [id,s] of Object.entries(pi)){
  if(!id.startsWith('mn'+n+':')||id.startsWith('mn'+n+':0.'))continue;
  const forms=words(s).map(norm);
  if(forms.length)segments++;
  for(const key of forms){
   if(key==='pe')continue;
   counts.set(key,(counts.get(key)||0)+1);tokens++;
  }
 }
 if(!counts.size)throw Error('Missing MN '+n);
 for(const [key,count] of counts){
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(n,count);
 }
}
await mkdir(out,{recursive:true});
const save=(name,data)=>writeFile(new URL(name+'.json',out),JSON.stringify(data)+'\n');
const chunks=Array.from({length:16},()=>({}));
for(const key of [...index.keys()].sort())chunks[bucket(key)][key]=index.get(key);
await Promise.all(chunks.map((c,i)=>save(i,c)));
await save('catalog',{tokens,segments,forms:index.size,titles});
console.log(tokens,segments,index.size,index.get('viharati').length/2);
