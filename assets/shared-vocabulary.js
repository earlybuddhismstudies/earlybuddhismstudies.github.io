import {getFirestore,doc,getDocFromServer} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
export function initSharedVocabulary(auth){
 const norm=s=>String(s).trim().toLowerCase().normalize('NFC').replace(/ṁ/g,'ṃ');
 let profile=null,ready=false,epoch=0;
 const index=new Map();
 const data=Promise.all(Array.from({length:24},(_,i)=>fetch('/pali/vocabulary/data/cards-'+String(i+1).padStart(2,'0')+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}))).then(a=>{a.flat().forEach((c,i)=>{const k=norm(c[0]);if(!index.has(k))index.set(k,[]);index.get(k).push({i,lemma:c[0]})});return true}).catch(()=>false);
 function local(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}}
 function render(){
  for(const p of document.querySelectorAll('.shared-vocab-status')){
   const hits=index.get(norm(p.dataset.lemma))||[];p.replaceChildren();
   if(!hits.length){p.textContent='No exact match in frequency vocabulary.';continue}
   for(const {i,lemma} of hits){
    const row=document.createElement('div'),c=profile?.cards?.[i],label=!ready?'Progress unavailable':c?.mastered?'Mastered':c?'Learning':'New word';
    row.textContent=lemma+' · '+label+' · ';
    const a=document.createElement('a');a.textContent='Practise in Vocabulary';a.href='/pali/vocabulary/?practice='+encodeURIComponent(lemma);row.append(a);p.append(row);
   }
  }
 }
 function attach(p,lemma){if(!lemma)return;let n=p.querySelector(':scope > .shared-vocab-status');if(!n){n=document.createElement('div');n.className='shared-vocab-status';n.style.cssText='font:12px/1.5 system-ui;margin-top:8px;border-top:1px solid #ccc;padding-top:6px';p.append(n)}n.dataset.lemma=lemma;data.then(render)}
 document.addEventListener('ebs-pericope-lemma',e=>{const p=document.querySelector('.pcGloss');if(p)attach(p,e.detail)});
 document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.word-disclosure')||!d.open)return;const p=d.querySelector(':scope > .word-popup'),g=p?.querySelector('.grammar');if(!g)return;const raw=g.textContent.replace(/^Lemma \/ components:\s*/i,'').trim();const lemma=raw.split(/[·;,\n]/)[0].trim();attach(p,lemma)},true);
 onAuthStateChanged(auth,async user=>{const gen=++epoch;ready=false;profile=null;render();if(!user){profile=local('pali-frequency-v1-guest');ready=true;await data;render();return}
 try{const snap=await getDocFromServer(doc(getFirestore(auth.app),'users',user.uid,'study','pali-vocabulary'));if(gen!==epoch)return;profile=snap.exists()?JSON.parse(snap.data().progress):null;ready=true}catch{if(gen!==epoch)return;profile=null;ready=false}await data;if(gen===epoch)render()});
}
