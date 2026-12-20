// Add DN, SN and AN to the existing MN index from SuttaCentral Bilara (published).
import {readFile,mkdir,writeFile,readdir} from 'node:fs/promises';
import {norm,words} from '../assets/pali-db.js';
import {bucket,containsRef} from '../assets/nikaya-forms.js';
const root=process.argv[2],out=new URL('../assets/nikaya-forms/',import.meta.url);
if(!root)throw Error('Provide the Bilara published checkout');
const files=[],stats={},chunks=Array.from({length:64},()=>Object.create(null));
for(const collection of ['dn','sn','an']){
 const dir=root+'/root/pli/ms/sutta/'+collection;
 const paths=(await readdir(dir,{recursive:true})).filter(p=>p.endsWith('_root-pli-ms.json')).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 const stat=stats[collection]={files:0,ranges:0,tokens:0,segments:0,empty:[]};
 for(const path of paths){
  const ref=path.split('/').pop().split('_')[0];
  const pi=JSON.parse(await readFile(dir+'/'+path,'utf8'));
  const en=JSON.parse(await readFile(root+'/translation/en/sujato/sutta/'+collection+'/'+path.replace('_root-pli-ms','_translation-en-sujato'),'utf8'));
  const title=Object.entries(en).filter(([id])=>id.includes(':0.')).at(-1)?.[1]?.trim()||'';
  const counts=new Map();
  for(const [id,s] of Object.entries(pi)){
   if(id.includes(':0.'))continue;
   if(!containsRef(ref,id.split(':')[0]))throw Error(ref+' '+id);
   const forms=words(s).map(norm);
   if(forms.length)stat.segments++;
   for(const form of forms)if(form!=='pe'){
    counts.set(form,(counts.get(form)||0)+1);stat.tokens++;
   }
  }
  if(!counts.size)stat.empty.push(ref);
  for(const [key,count] of counts)(chunks[bucket(key)][key]??=[]).push(files.length,count);
  files.push([ref,title]);stat.files++;if(ref.includes('-'))stat.ranges++;
 }
}
await mkdir(out,{recursive:true});
const save=(name,data)=>writeFile(new URL(name+'.json',out),JSON.stringify(data)+'\n');
await Promise.all(chunks.map((c,i)=>save(i,c)));
await save('catalog',{stats,files});
console.log(stats);
