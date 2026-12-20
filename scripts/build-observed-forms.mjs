// Rebuild after the MN and DN/SN/AN indexes or the EBS deck change.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {openStudy} from '../assets/pali-db.js';
const json=async path=>JSON.parse(await readFile(new URL('../assets/'+path,import.meta.url),'utf8'));
globalThis.fetch=async p=>new Response(await readFile(new URL('..'+p.split('?')[0],import.meta.url)));
const db=await openStudy(),counts=new Map();
const {files}=await json('nikaya-forms/catalog.json');
const groups=['dn','mn','sn','an'];
for(const [dir,n] of [['mn-forms',16],['nikaya-forms',64]]){
 for(let i=0;i<n;i++){
  const chunk=await json(dir+'/'+i+'.json');
  for(const [text,pairs] of Object.entries(chunk)){
   if(!counts.has(text))counts.set(text,[0,0,0,0]);
   const totals=counts.get(text);
   for(let j=0;j<pairs.length;j+=2){
    const group=dir==='mn-forms'?1:groups.indexOf(files[pairs[j]][0].slice(0,2));
    if(group<0)throw Error('Unknown group');
    totals[group]+=pairs[j+1];
   }
  }
 }
}
const rows=db.deck.map(([lemma])=>[lemma,[]]),summary={};
for(const [text,hits] of counts){
 const ranks=db.forms.get(text),key=!ranks?'unmatched':ranks.size===1?'single':'multiple';
 const stat=summary[key]??={forms:0,tokens:0};
 stat.forms++;stat.tokens+=hits.reduce((a,b)=>a+b,0);
 for(const r of ranks||[])rows[r-1][1].push([text,...hits]);
}
const sum=row=>row.slice(1).reduce((a,b)=>a+b,0);
for(const [,forms] of rows)forms.sort((a,b)=>sum(b)-sum(a)||a[0].localeCompare(b[0],'en'));
const out=new URL('../assets/observed-forms/',import.meta.url);
await mkdir(out,{recursive:true});
for(let n=0;n<rows.length;n+=500)await writeFile(new URL(n/500+'.json',out),JSON.stringify(rows.slice(n,n+500))+'\n');
console.log(summary,rows.filter(r=>r[1].length).length,rows.filter(r=>r[1].length>1).length);
