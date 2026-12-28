// EBS lexical database. Keep legacy ranks, NFC surfaces and passage annotations separate.
export const norm=s=>String(s).normalize('NFC').toLowerCase().replace(/ṁ/g,'ṃ');
export const words=s=>Array.from(s.matchAll(/[\p{L}\p{M}]+/gu),m=>m[0]);
const cache=new Map();
export function data(url){
 if(!cache.has(url))cache.set(url,fetch(url).then(r=>{
   if(!r.ok)throw Error('Could not read '+url);
   return r.json();
 }).catch(e=>{cache.delete(url);throw e}));
 return cache.get(url);
}
export const index=()=>data('/assets/pali-lookup-data/index.json');
export const examples=()=>data('/pali/vocabulary/examples.json');
export const coverage=()=>data('/pali/vocabulary/mn-coverage.json');
export const passages=()=>data('/pali/study/passages.json');
function loadChunk(id){
 const n=String(Math.abs(id)).padStart(2,'0');
 return data((id>0?'/pali/vocabulary/data/cards-':'/pali/inflections/data/words-')+n+'.json?v=2');
}
export const batches=(n,sign=1)=>Promise.all(Array.from({length:n},(_,i)=>loadChunk(sign*(i+1))));
export async function lookup(surface){
 const k=norm(surface),{forms}=await index();
 const ids=Object.hasOwn(forms||{},k)?forms[k]:[], entries=Object.create(null);
 function item(lemma){return entries[lemma]??=( {analyses:[],s:[],m:[]} )}
 for(const [id,rows] of await Promise.all(ids.map(async id=>[id,await loadChunk(id)]))){
   if(id>0){
     for(const [lemma,count,senses,examples,ref,example,source] of rows){
       if(![lemma,example,...examples].some(form=>norm(form)===k))continue;
       const entry=item(lemma);
       for(const [pos,meaning] of senses)if(!entry.s.some(s=>s[0]===pos&&s[1]===meaning))entry.s.push([pos,meaning]);
       if(!entry.m.includes(source))entry.m.push(source);
     }
   }else{
     for(const [lemma,kind,gender,meaning,paradigm,rank,cells] of rows){
       const grammar=cells.filter(([,spellings])=>spellings.some(form=>norm(form)===k)).map(([g])=>g);
       if(!grammar.length)continue;
       const entry=item(lemma);
       entry.analyses.push({kind,gender,meaning,grammar});
       if(!entry.m.includes('DPD paradigm'))entry.m.push('DPD paradigm');
     }
   }
 }
 if(!Object.keys(entries).length && /^[a-zāīūṅñṭḍṇḷṃ]+$/u.test(k)){
   const shard=k.codePointAt(0).toString(16);
   const fallback=await data('/assets/dpd-fallback/'+shard+'.json').catch(()=>null);
   const matches=fallback&&Object.hasOwn(fallback,k)?fallback[k]:[];
   for(const h of matches){
     const entry=item(h.lemma);
     for(const meaning of [h.meaning_1,h.meaning_2].filter(Boolean))if(!entry.s.some(s=>s[0]===h.pos&&s[1]===meaning))entry.s.push([h.pos||'Headword',meaning]);
     const source='DPD v0.4.20261124 · headword '+h.id+' · CC BY-NC-SA 4.0';
     if(!entry.m.includes(source))entry.m.push(source);
   }
 }
 return entries;
}
// Context rows are scoped to a passage. Keep alternatives instead of choosing by frequency.
export function annotate(p){
 const byForm=new Map();
 for(const [form,lemma,meaning,grammar] of p.rows){
   const key=norm(form);
   if(!byForm.has(key))byForm.set(key,[]);
   byForm.get(key).push({form,lemma,meaning,grammar,parts:lemma.split(/\s*\+\s*/),source:p.url});
 }
 return p.lines.map(([pi,en],i)=>({id:p.id+':'+i,pi,en,url:p.url,ref:p.ref,
   tokens:words(pi).map((text,j)=>({text,j,context:byForm.get(norm(text))||[]}))}));
}
export async function openStudy(){
 const [cards,inf,idx,pc,ex,mn,meta]=await Promise.all([batches(24),data('/pali/inflections/meta.json').then(m=>batches(m.chunks,-1)),index(),passages(),examples(),coverage(),data('/pali/vocabulary/meta.json')]);
 const deck=cards.flat(),lemmas=new Map(),forms=new Map(),samples=new Map();
 if(deck.length!==6000||mn.length!==152)throw Error('Incomplete study data');
 function add(map,key,rank){
   key=norm(key);
   if(!map.has(key))map.set(key,new Set());
   map.get(key).add(rank);
 }
 deck.forEach(([lemma,,,variants,,extra],i)=>{
   add(lemmas,lemma,i+1);
   for(const form of [lemma,...variants,extra].filter(Boolean))add(forms,form,i+1);
 });
 for(const [lemma,,,,,rank,cells] of inf.flat()){
   if(!lemmas.get(norm(lemma))?.has(rank))continue;
   for(const [,variants] of cells)for(const v of variants)add(forms,v,rank);
 }
 function ranks(t){
   if(!t.context.length)return [...forms.get(norm(t.text))||[]];
   return [...new Set(t.context.flatMap(c=>[...lemmas.get(norm(c.lemma))||[]]))];
 }
 function rank(t){
   const ids=ranks(t);
   return ids.length===1&&t.context.every(c=>lemmas.get(norm(c.lemma))?.has(ids[0]))?ids[0]:null;
 }
 function sample(lemma,e){
   const k=norm(lemma);
   if(!samples.has(k))samples.set(k,[]);
   if(!samples.get(k).some(x=>x.pi===e.pi))samples.get(k).push(e);
 }
 for(const [lemma,e] of Object.entries(ex))for(const x of [e,...e.alternatives||[]])sample(lemma,x);
 const lines=pc.flatMap(annotate);
 for(const l of [...lines,...await verses()])for(const t of l.tokens)if(rank(t))sample(deck[rank(t)-1][0],{pi:l.pi,en:l.en,form:t.text,ref:l.ref,url:l.url});
 const exampleCount=deck.filter(([lemma])=>samples.has(norm(lemma))).length;
 return {exampleCount,deck,lemmas,forms,ranks,rank,samples,lines,pc,mn,meta,concepts:idx.concepts};
}
// Individual verse provenance from the generated study page. Context is attached by occurrence rather than surface.
export async function verses(){
 const records=await data('/pali/study/verses.json');
 return records.map(([chapter,pi,en,annotations,translation="legacy"],i)=>{
   const url='/dhammapada-study.html#'+chapter,ref='dhp'+(i+1);
   const tokens=annotations.map(([text,lemma,meaning,grammar],j)=>({
     text,j,context:lemma?[{lemma,grammar,meaning,parts:lemma.split(/\s*\+\s*/),source:url}]:[]
   }));
   return {id:ref,ref,url,pi,en,tokens,translation};
 });
}
