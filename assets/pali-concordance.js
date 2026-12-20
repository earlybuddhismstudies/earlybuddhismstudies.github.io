// Passage-local evidence, independent of the learner's profile and card state.
// An identical spelling is useful for comparison but never proves a sense.
import {norm} from './pali-db.js';

export function concordance(lines,componentsOf=()=>[]){
 const byId=new Map(),spelling=new Map(),lemma=new Map(),parts=new Map();
 function put(index,key,hit){
  if(!key)return;
  key=norm(key);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(hit);
 }
 for(const l of lines){
  if(byId.has(l.id))continue;
  byId.set(l.id,l);
  for(const t of l.tokens){
   const c=t.context.length===1?t.context[0]:null;
   if(c?.review?.status==='abbreviation'||c?.review?.status==='colophon'||norm(t.text)==='pe')continue;
   const hit={l,t,c};
   put(spelling,t.text,hit);
   if(!c||c.review?.status==='open')continue;
   put(lemma,c.lemma,hit);
   for(const {item,practice,gloss} of componentsOf(l,t)){
    const head=(item||practice)?.text;
    if(head)put(parts,head,{...hit,gloss});
   }
  }
 }
 function find(t,current=null){
  const key=norm(t.text.trim()),c=t.context.length===1?t.context[0]:null;
  // Free lookup uses the literal query. Only an explicit reading supplies
  // a different lemma; never use a conjectural frequency-card match.
  const head=c?.lemma&&c.review?.status!=='open'?norm(c.lemma):key;
  const seen=new Set(),sections=[];
  for(const [name,index,k] of [['Same spelling',spelling,key],['Headword',lemma,head],['In compounds',parts,head]]){
   const hits=[];
   for(const h of index.get(k)||[]){
    if(h.l.id===current?.id&&h.t.j===t.j)continue;
    if(seen.has(h.t))continue;
    seen.add(h.t);hits.push(h);
   }
   if(!hits.length)continue;
   // Show distinct sources early, leaving the rest in passage order.
   const refs=new Set(),first=[],rest=[];
   for(const hit of hits){
    const ref=hit.l.ref;
    (refs.has(ref)?rest:first).push(hit);
    refs.add(ref);
   }
   sections.push({name,key:k,hits:first.concat(rest)});
  }
  return sections;
 }
 return {find,byId,forms:spelling.size,lemmas:lemma.size};
}
