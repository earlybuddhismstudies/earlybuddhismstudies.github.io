import {initializeApp,getApps} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFirestore,collection,doc,getDocs,setDoc,getDocFromServer} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {frequencyIndex,frequencyProfile,matchedProgress} from '/assets/frequency-progress.js?v=1';
const app=getApps()[0]||initializeApp({apiKey:"AIzaSyA_xC9EKnjYa5MO1Jr04mOUXPuiyYVbpTM",authDomain:"early-buddhism-studies.firebaseapp.com",projectId:"early-buddhism-studies",storageBucket:"early-buddhism-studies.firebasestorage.app",messagingSenderId:"971498238940",appId:"1:971498238940:web:156fc46f66d00a2e54d519"});
const auth=getAuth(app),db=getFirestore(app),status=document.createElement('p'),start=document.getElementById('start');
document.getElementById('practice').before(status);
status.className='pcCloudStatus';status.style.cssText='max-width:640px;margin:12px 0;font:14px system-ui;color:#526455';
let epoch=0,refreshFrequency=null;
window.addEventListener('storage',e=>{const uid=auth.currentUser?.uid,key=uid?'pali-frequency-v1-account-'+uid:'pali-frequency-v1-guest';if(e.key===key||e.key===key+'-sync')refreshFrequency?.()});
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')}catch{return {}}};
onAuthStateChanged(auth,async user=>{
 const gen=++epoch;refreshFrequency=null;window.pericopeCloudWrite=null;start.disabled=true;document.getElementById('practice').hidden=true;
 const uid=user?.uid,key=uid?'ebs-pericope-account-'+uid:'ebs-pericope-v1';
 window.pericopeAccountKey=key;
 const local=read(key),col=uid?collection(db,'users',uid,'wordProgress'):null;
 status.textContent='Loading vocabulary progress…';
 const loadShared=()=>Promise.all([frequencyIndex(),frequencyProfile(uid,()=>getDocFromServer(doc(db,'users',uid,'study','pali-vocabulary')))]).then(([index,p])=>({
   lookup:lemma=>p.available?matchedProgress(index,p.profile,lemma):null,
   note:p.available?(p.local?'Frequency vocabulary: device progress.':'Frequency vocabulary: account progress.'):'Frequency vocabulary progress unavailable.'
 })).catch(()=>({lookup:()=>null,note:'Frequency vocabulary progress unavailable.'}));
 let progress=local,contextNote=uid?'Signed in · context progress loaded.':'Guest mode · saved on this device.';
 if(uid){
   try{
     const snap=await getDocs(col),remote={};
     snap.forEach(d=>{const x=d.data();if(typeof x.key==='string'&&x.progress)remote[x.key]=x.progress});
     progress={...local,...remote};
   }catch{contextNote='Cloud unavailable · context progress saved locally.'}
 }
 const freq=await loadShared();if(gen!==epoch)return;
 window.pericopeProfile(uid,progress,freq.lookup);
 status.textContent=contextNote+' '+freq.note;
 if(uid)window.pericopeCloudWrite=async(k,p)=>{
   try{await setDoc(doc(col,encodeURIComponent(k)),{key:k,progress:{...p},updated:Date.now()});if(gen===epoch)status.textContent='Signed in · context progress saved. '+freq.note}
   catch{if(gen===epoch)status.textContent='Cloud save failed · context progress saved locally. '+freq.note}
 };
 refreshFrequency=async()=>{const updated=await loadShared();if(gen!==epoch)return;window.pericopeRefreshFrequency?.(updated.lookup);status.textContent=contextNote+' '+updated.note};
 start.disabled=false;
});
