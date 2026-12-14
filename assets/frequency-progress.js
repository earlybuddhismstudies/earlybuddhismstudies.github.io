// Read-only bridge to the rank-indexed frequency deck. No account writes here.
export const normalizeLemma = s => String(s ?? '').trim().toLowerCase().normalize('NFC').replace(/ṁ/g,'ṃ');
export const frequencyKey = s => {
  const k=normalizeLemma(s);
  return k==='evam' ? 'evaṃ' : k;
};
let indexPromise;
export function frequencyIndex(){
  return indexPromise ||= Promise.all(Array.from({length:24},(_,i)=>
    fetch('/pali/vocabulary/data/cards-'+String(i+1).padStart(2,'0')+'.json?v=2')
      .then(r=>{if(!r.ok)throw Error('Vocabulary data unavailable');return r.json()})
  )).then(batches=>{
    const index=new Map();
    batches.flat().forEach((c,i)=>{
      const k=frequencyKey(c[0]);
      if(!index.has(k))index.set(k,[]);
      index.get(k).push({i,lemma:c[0]});
    });
    return index;
  }).catch(e=>{indexPromise=null;throw e});
}
function read(key){
  try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}
}
function valid(p){return p?.version===1 && p.cards && typeof p.cards==='object' && !Array.isArray(p.cards) ? p : null}
export async function frequencyProfile(uid, fetchRemote){
  if(!uid)return {profile:valid(read('pali-frequency-v1-guest')),available:true,local:true};
  const key='pali-frequency-v1-account-'+uid,local=valid(read(key)),marker=read(key+'-sync')||{revision:0,updated:0};
  try{
    const snap=await fetchRemote();
    if(!snap.exists())return {profile:local,available:true,local:!!local};
    const remote=snap.data(),profile=valid(JSON.parse(remote.progress));
    if(!profile)throw Error('Invalid frequency profile');
    // Match the vocabulary tool: preserve unsynced edits (including a conflict)
    // in the same account on this device, never merge or overwrite a cloud profile.
    if(local&&local.updated>marker.updated)return {profile:local,available:true,local:true};
    return {profile,available:true,local:false};
  }catch{return {profile:local,available:!!local,local:!!local}}
}
export function matchedProgress(index,profile,lemma){
  const hits=index.get(frequencyKey(lemma))||[];
  if(hits.length!==1)return null; // avoid crediting ambiguous or unmatched lemmata
  const c=profile?.cards?.[hits[0].i];
  return {lemma:hits[0].lemma,mastered:c?.mastered===true,learning:!!c&&!c.mastered};
}
