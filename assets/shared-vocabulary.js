import {getFirestore,doc,getDocFromServer} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {frequencyIndex,frequencyProfile,frequencyKey} from './frequency-progress.js?v=1';
export function initSharedVocabulary(auth){
 let profile=null,ready=false,epoch=0,index=null;
 const data=frequencyIndex().then(value=>{index=value;return true}).catch(()=>false);
 function render(){
  for(const p of document.querySelectorAll('.shared-vocab-status')){
   p.replaceChildren();if(!index){p.textContent='Frequency vocabulary unavailable.';continue}
   const hits=index.get(frequencyKey(p.dataset.lemma))||[];
   if(!hits.length){p.textContent='No exact match in frequency vocabulary.';continue}
   for(const {i,lemma} of hits){
    const row=document.createElement('div'),c=profile?.cards?.[i],label=!ready?'Progress unavailable':c?.mastered?'Mastered':c?'Learning':'New word';
    row.textContent=lemma+' · '+label+' · ';
    const a=document.createElement('a');a.textContent='Practise in Vocabulary';a.href='/pali/vocabulary/?practice='+encodeURIComponent(lemma);row.append(a);p.append(row);
   }
  }
 }
 function attach(p,lemma){if(!lemma)return;
  const uid=window.ebsLearningProfile;
  if(uid)data.then(()=>{const hits=index?.get(frequencyKey(lemma));if(hits?.length===1)import('./pali-learning.js').then(m=>m.record(uid,m.wordId(hits[0].i+1),'seen',location.pathname)).catch(()=>{})});
let n=p.querySelector(':scope > .shared-vocab-status');if(!n){n=document.createElement('div');n.className='shared-vocab-status';n.style.cssText='font:12px/1.5 system-ui;margin-top:8px;border-top:1px solid #ccc;padding-top:6px';p.append(n)}n.dataset.lemma=lemma;data.then(render)}
 document.addEventListener('ebs-pericope-lemma',e=>{const p=document.querySelector('.pcGloss');if(p)attach(p,e.detail)});
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.word-disclosure')||!d.open)return;const p=d.querySelector(':scope > .word-popup'),g=p?.querySelector('.grammar');if(!g)return;const raw=g.textContent.replace(/^Lemma \/ components:\s*/i,'').trim();const lemma=raw.split('Grammar:')[0].split(/[·;,\n]/)[0].trim();attach(p,lemma);
 const word=d.querySelector('summary').textContent.trim();
 if(!p.querySelector('.personal-link')){
   const link=document.createElement('a');link.className='personal-link';link.textContent='Study this word';
   const n=d.closest('section')?.querySelector('[data-verse]')?.dataset.verse;
   link.href='/pali/study/?word='+encodeURIComponent(word)+(n?'&verse='+encodeURIComponent(n):'')+'#words';p.append(link)
 }
 },true);
 onAuthStateChanged(auth,async user=>{
  const gen=++epoch;ready=false;profile=null;render();
  const value=await frequencyProfile(user?.uid,()=>getDocFromServer(doc(getFirestore(auth.app),'users',user.uid,'study','pali-vocabulary')));
  await data;if(gen!==epoch)return;profile=value.profile;ready=value.available;render();
 });
}
