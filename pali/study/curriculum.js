import {containsRef} from '../../assets/nikaya-forms.js';
import {componentLinks} from './component-links.js?v=an557-6';
import {notes,annotateSegment,combineSegments} from './reading-notes.js?v=course-reviews-3';
import {normalize,wordId,formId,grammarId} from '../../assets/pali-learning.js?v=course-foundations-2';
import {batches,data,words} from '../../assets/pali-db.js';
const alphabet=[
 ['a','short a'],['ā','long a'],['i','short i'],['ī','long i'],['u','short u'],['ū','long u'],
 ['e','e vowel'],['o','o vowel']
];
for(const [group,place] of [['k kh g gh ṅ','velar'],['c ch j jh ñ','palatal'],['ṭ ṭh ḍ ḍh ṇ','retroflex'],['t th d dh n','dental'],['p ph b bh m','labial']]){
 group.split(' ').forEach((letter,i)=>alphabet.push([letter,place+' · '+['voiceless unaspirated','voiceless aspirated','voiced unaspirated','voiced aspirated','nasal'][i]]));
}
alphabet.push(['y','like y in yes'],['r','tongue-tip tap or trill'],['l','ordinary l'],['v','light lip and teeth sound'],['s','unvoiced s'],['h','audible breath'],['ḷ','retroflex l'],['ṃ','nasal sign, also written ṁ']);
const labels={masc:'masculine',fem:'feminine',nt:'neuter',nom:'nominative',acc:'accusative',instr:'instrumental',dat:'dative',abl:'ablative',gen:'genitive',loc:'locative',voc:'vocative',pr:'present',imp:'imperative',opt:'optative',fut:'future',aor:'aorist (past)',cond:'conditional',imperf:'imperfect',perf:'perfect',sg:'singular',pl:'plural',reflx:'middle voice','1st':'1st person','2nd':'2nd person','3rd':'3rd person'};
export const label=s=>s.split(' ').map(x=>labels[x]||x).join(' · ');
// Uncertain morphology remains visible in reading mode, but is not a scored fact.
export function grammarEligible(t){
 const c=t.context?.length===1&&t.context[0];
 return !!(c?.grammar&&c.review?.status!=='open'&&c.review?.status!=='abbreviation'&&normalize(t.text)!=='pe');
}
export function vocabularyEligible(t){
 return t.context?.[0]?.review?.status!=='abbreviation'&&normalize(t.text)!=='pe';
}
// Segments with a compressed English cue (even without literal ellipses).
const compressedMN19=new Set(["sc/mn19:4-5.8","sc/mn19:8.7","sc/mn19:9-10.8","sc/mn19:20.1","sc/mn19:22.1","sc/mn19:23.2"]);
export function sourceAbbreviated(l){
 return l.tokens.some(t=>!vocabularyEligible(t));
}
export function orderEligible(l){
 // Sujato abbreviates repeated lists or renders three clauses with one verb.
 if(l.ref==='an5.57'&&l.id.startsWith('sc/'))return !!l.en&&!!l.lesson&&!!l.alignment&&!sourceAbbreviated(l)&&
   /^sc\/an5\.57:(1\.(1|2|3|7|8-9)|2\.[134]|[345]\.3|6\.[34]|7\.[134]|(?:8|9|10)\.[23]|11\.[34]|14\.1-2|15\.3-4|16\.1-2)$/.test(l.id);
 return l.ref!=='mn19'||(!!l.en&&!sourceAbbreviated(l)&&!/(?:…|\.{3})/u.test(l.en)&&!compressedMN19.has(l.id));
}
export async function curriculum(db,lines){
 lines=[...lines,...guidedLines()];
 const groups=[],byId=new Map(),byRank=new Map();
 function group(name){const g={name,items:[]};groups.push(g);return x=>{
   if(byId.has(x.id))return;
   x.group=g;g.items.push(x);byId.set(x.id,x);
 }}
 const letters=group('Alphabet & pronunciation');
 for(const [text,answer] of alphabet)letters({id:'letter:'+text,text,answer,kind:'letter'});
 const tables=(await batches((await data('/pali/inflections/meta.json')).chunks,-1)).flat();
 // Multiple source paradigms can describe one course skill. Preserve the
 // original ID and preferred spelling while accepting every listed variant.
 const paradigms=new Map();
 for(const [lemma,,,,,r,cells] of tables){
  if(!paradigms.has(r))paradigms.set(r,{lemma,r,slots:new Map()});
  const entry=paradigms.get(r);
  if(entry.lemma!==lemma)throw Error('Different headwords for rank '+r);
  for(const [tag,variants] of cells){
   if(!entry.slots.has(tag))entry.slots.set(tag,new Set());
   for(const v of variants)entry.slots.get(tag).add(v);
  }
 }
 const inf=[...paradigms.values()];
 const boundaries=[20,100,250,500,1000,2000,3000,4000,5000,6000];
 let lo=1;
 for(const hi of boundaries){
  const vocab=group('Vocabulary · '+lo+'–'+hi);
  for(let r=lo;r<=hi;r++){
   const [text,,senses]=db.deck[r-1];
   vocab({id:wordId(r),r,text,kind:'word',answer:senses.map(x=>x.join(' ')).join(' · ')});
  }
  const rows=inf.filter(w=>w.r>=lo&&w.r<=hi);
  if(rows.length){
   const forms=group('Inflections · '+lo+'–'+hi);
   for(const {lemma,r,slots} of rows){
    const cells=Array.from(slots,([tag,variants])=>[tag,[...variants]]);
    for(const [tag,variants] of cells){
     const x={id:formId(r,tag),kind:'form',text:lemma+' · '+label(tag),answer:variants[0],variants,cells,tag,r};
     forms(x);
     if(!byRank.has(r))byRank.set(r,[]);
     byRank.get(r).push(x);
    }
   }
  }
  lo=hi+1;
 }
 // Keep contextual readings separate from headword mastery. Only use notes
 // matched to the exact Pāli segment, never an inferred dictionary candidate.
 const meanings=group('Meanings in context'),meaningItems=[];
 function meaningOf(l,t){
  const c=t.context.length===1&&t.context[0];
  if((l.ref!=='mn19'&&l.ref!=='an5.57')||!l.lesson||!c?.meaning||!vocabularyEligible(t)||(db.rank(t)&&!c.review?.skillLemma))return;
  const id='meaning:'+JSON.stringify([t.text,c.review?.skillLemma||c.lemma,c.meaning].map(normalize));
  return {id,kind:'meaning',text:t.text,answer:c.meaning,l,t};
 }
 for(const l of lines)for(const t of l.tokens){
  const x=meaningOf(l,t);
  if(x&&!byId.has(x.id)){meanings(x);meaningItems.push(x)}
 }
 function contextualItem(l,t){
  const x=meaningOf(l,t),item=x&&byId.get(x.id);
  // Practise the actual passage selected, even when a skill recurs.
  if(item)return {...item,l,t,text:t.text,answer:x.answer};
 }
 const addPart=group('Word parts in context'),partItems=[];
 for(const l of lines)for(const t of l.tokens)for(const {part} of componentLinks(db,l,t)){
  if(part&&!byId.has(part.id)){addPart(part);partItems.push(part)}
 }
 const context=group('Grammar in context');
 for(const l of lines)for(const t of l.tokens)if(grammarEligible(t)){
  context({id:grammarId(t),kind:'grammar',text:t.text,answer:t.context[0].grammar,l,t});
 }
 const order=group('Sentence structure');
 for(const l of lines)if(orderEligible(l))order({id:'order:'+l.id,kind:'order',text:l.ref.toUpperCase()+' · '+l.pi,l});
 // Share the progress key, but always show the occurrence the reader chose.
 function grammarItem(l,t){
  if(!grammarEligible(t))return;
  const item=byId.get(grammarId(t));
  if(item)return {...item,l,t,text:t.text,answer:t.context[0].grammar};
 }
 function formsOf(t){
  const c=t.context[0],r=db.rank(t);
  if(!r||c?.tag===null||c?.review?.status==='open'||c?.review?.status==='abbreviation')return [];
  return (byRank.get(r)||[]).filter(x=>(!c?.tag||c.tag===x.tag)&&x.variants.some(v=>normalize(v)===normalize(c?.variant||t.text)));
 }
 function componentsOf(l,t){
  return componentLinks(db,l,t).map(({gloss,rank,part})=>{
   const skill=part&&byId.get(part.id);
   return {gloss,item:rank?byId.get(wordId(rank)):null,practice:skill?{...skill,l,t}:null};
  });
 }
 function forText(ls){
   const items=new Map();
   function include(x){if(x)items.set(x.id,x)}
   for(const l of ls){
    for(const t of l.tokens){
     if(!vocabularyEligible(t))continue;
     const r=db.rank(t);
     if(r){
      include(byId.get(wordId(r)));
      const forms=formsOf(t);
      if(forms.length===1)include(forms[0]);
     }
     include(contextualItem(l,t));
     for(const {item,practice} of componentsOf(l,t)){include(item);include(practice)}
     include(grammarItem(l,t));
    }
    include(byId.get('order:'+l.id));
   }
   return [...items.values()];
 }
 // Mix a small amount of grammar into vocabulary study, then revisit the remaining cells.
 const all=[...groups[0].items],grammar=groups.at(-2).items,orderItems=groups.at(-1).items;
 const forms=[...byId.values()].filter(x=>x.kind==='form').sort((a,b)=>a.r-b.r);
 let pi=0,mi=0,fi=0,gi=0,oi=0;
 for(let r=1;r<=db.deck.length;r++){
  all.push(byId.get(wordId(r)));
  if(r%25===0&&partItems[pi])all.push(partItems[pi++]);
  if(r%10===0&&meaningItems[mi])all.push(meaningItems[mi++]);
  if(r%5===0){
   for(let j=0;j<2&&forms[fi]?.r<=r;j++)all.push(forms[fi++]);
   if(grammar[gi])all.push(grammar[gi++]);
   if(r%20===0&&orderItems[oi])all.push(orderItems[oi++]);
  }
 }
 all.push(...partItems.slice(pi),...meaningItems.slice(mi),...forms.slice(fi),...grammar.slice(gi),...orderItems.slice(oi));
 return {groups,byId,forText,formsOf,grammarItem,contextualItem,componentsOf,all};
}
export function suttaPaths(input){
 const ref=input.toLowerCase().replace(/\s/g,'').replace(/[–—]/g,'-');
 const m=ref.match(/^(?:(dn|mn)([1-9]\d{0,2})|(an|sn)([1-9]\d?)\.[1-9]\d{0,3}(?:-\d{1,4})?)$/);
 if(!m)throw Error('Use a reference such as MN 19, DN 1, AN 5.57 or SN 22.59.');
 const folder=m[1]||m[3]+'/'+m[3]+m[4];
 const base='https://raw.githubusercontent.com/suttacentral/bilara-data/published/';
 return {ref,pi:base+'root/pli/ms/sutta/'+folder+'/'+ref+'_root-pli-ms.json',en:base+'translation/en/sujato/sutta/'+folder+'/'+ref+'_translation-en-sujato.json'};
}
export function segments(ref,pi,en={}){
 ({pi,en}=combineSegments(ref,pi,en));
 return Object.entries(pi).filter(([id,s])=>containsRef(ref,id.split(':')[0])&&!id.includes(':0.')&&words(s).length).map(([id,s])=>({
   id:'sc/'+id,ref,pi:s.trim(),en:en[id]?.trim()||'',url:'https://suttacentral.net/'+ref+'/pli/ms#'+id.split(':')[1].split('-')[0],
   tokens:words(s).map((text,j)=>({text,j,context:[]}))
  })).map(annotateSegment);
}
export function guidedLines(ref){
 return Object.entries(notes).filter(([id])=>!ref||id.startsWith(ref+':')).flatMap(([id,n])=>segments(id.split(':')[0],{[id]:n.pi},{[id]:n.en}));
}
