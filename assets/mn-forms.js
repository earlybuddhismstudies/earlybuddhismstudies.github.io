import {norm,words,data} from './pali-db.js';
export function bucket(key){
 let h=0;
 for(const ch of key)h=(31*h+ch.codePointAt(0))&15;
 return h;
}
// Surface evidence only. No lemma inference and no learning-record writes.
export async function mnForms(text){
 const key=norm(text.trim());
 if(key==='pe'||words(key)[0]!==key)return [];
 const read=name=>data('/assets/mn-forms/'+name+'.json?v=1');
 const [catalog,shard]=await Promise.all([read('catalog'),read(bucket(key))]);
 const pairs=Object.hasOwn(shard,key)?shard[key]:[],rows=[];
 for(let i=0;i<pairs.length;i+=2){
  const n=pairs[i];
  rows.push({n,title:catalog.titles[n-1],count:pairs[i+1]});
 }
 return rows;
}
export function occurrences(lines,text){
 const key=norm(text.trim());
 return lines.flatMap(l=>l.tokens.filter(t=>norm(t.text)===key).map(t=>({l,t})));
}
