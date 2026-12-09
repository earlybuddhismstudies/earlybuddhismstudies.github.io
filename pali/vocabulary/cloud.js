// Independent study document; never writes Dhammapada progress.
import {getApps} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFirestore,doc,getDocFromServer,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const el=id=>document.getElementById(id), status=t=>el('cloudStatus').textContent=t;
const guest='pali-frequency-v1-guest';
let bridge,auth,db,uid=null,revision=0,ready=false,pending=null,busy=false,blocked=false,timer,epoch=0;
function accountKey(id){return 'pali-frequency-v1-account-'+id}
function markerKey(id){return accountKey(id)+'-sync'}
function marker(id){try{return JSON.parse(localStorage.getItem(markerKey(id)))||{revision:0,updated:0}}catch{return {revision:0,updated:0}}}
function mark(id,rev,raw){try{localStorage.setItem(markerKey(id),JSON.stringify({revision:rev,updated:JSON.parse(raw).updated,confirmed:Date.now()}))}catch{}}
function backup(id,raw){try{if(!raw||!Object.keys(JSON.parse(raw).cards).length)return;const k=accountKey(id)+'-backup-'+JSON.parse(raw).updated;localStorage.setItem(k,raw);const keys=Object.keys(localStorage).filter(x=>x.startsWith(accountKey(id)+'-backup-')).sort((a,b)=>Number(b.split('-').pop())-Number(a.split('-').pop()));for(const old of keys.slice(12))localStorage.removeItem(old)}catch{}}
let remoteCount=null;
function recovery(){
 const panel=el('recoveryPanel');if(!panel)return;panel.replaceChildren();
 const current=bridge.valid(JSON.parse(bridge.snapshot()));
 const count=x=>Object.keys(x?.cards||{}).length;
 const p=document.createElement('p');p.textContent='Current profile: '+count(current)+' studied words · Cloud: '+(remoteCount===null?'not verified':remoteCount+' studied words');panel.append(p);
 if(!uid)return;
 const candidates=[guest,...Object.keys(localStorage).filter(k=>k.startsWith(accountKey(uid)+'-backup-'))];
 for(const k of candidates){const data=bridge.read(k);if(!count(data))continue;
 const row=document.createElement('p'),b=document.createElement('button');b.type='button';b.textContent='Merge '+count(data)+' words from '+(k===guest?'guest progress':'local backup')+' ('+new Date(data.updated).toLocaleString()+')';b.disabled=!ready||blocked;
 b.onclick=()=>{if(!ready||blocked||!confirm('Merge this backup? For overlapping words the most recently reviewed record is retained.'))return;const now=bridge.valid(JSON.parse(bridge.snapshot()));backup(uid,JSON.stringify(now));const merged={...now,cards:{...now.cards},target:Math.max(now.target,data.target),updated:Date.now()};for(const [id,c] of Object.entries(data.cards)){if(!merged.cards[id]||c.last>merged.cards[id].last)merged.cards[id]=c}bridge.profile(accountKey(uid),merged);queue(bridge.snapshot());recovery()};row.append(b);panel.append(row)}
}
function ref(id){return doc(db,'users',id,'study','pali-vocabulary')}
async function flush(){
  if(!ready||!pending||busy||blocked||!uid)return;
  const id=uid,expected=revision,raw=pending,gen=epoch;busy=true;
  try{
    await runTransaction(db, async tx=>{
      const snapshot=await tx.get(ref(id)),rev=snapshot.exists()?snapshot.data().revision:0;
      if(rev!==expected)throw Error('SYNC_CONFLICT');
      tx.set(ref(id),{progress:raw,revision:expected+1});
    });
    mark(id,expected+1,raw);backup(id,raw);
    if(epoch!==gen)return;
    revision=expected+1;remoteCount=Object.keys(JSON.parse(raw).cards).length;recovery();if(pending===raw)pending=null;status('Synced to your study account. Last sync '+new Date().toLocaleString()+'.');
  }catch(err){
    if(epoch!==gen)return;
    if(err.message==='SYNC_CONFLICT'){blocked=true;status('Cloud conflict: another device has newer progress. Your copy is saved locally; export it before reloading. No cloud data has been overwritten.')}
    else {status('Cloud save unavailable. Progress remains saved on this device; retrying automatically.');clearTimeout(timer);timer=setTimeout(flush,15000)}
  }finally{busy=false}
  if(ready&&pending&&pending!==raw&&!blocked)flush();
}
function queue(raw){if(uid)backup(uid,raw);if(!ready||blocked)return;pending=raw;status('Saving to your study account…');clearTimeout(timer);timer=setTimeout(flush,600)}
async function connect(user){
  const gen=++epoch;remoteCount=null;ready=false;pending=null;blocked=false;clearTimeout(timer);uid=user?.uid||null;bridge.setHook(null);const hint=el('vocabAccountHint');if(hint){hint.replaceChildren();const a=document.createElement('a');a.href='/dhammapada-vocabulary.html#accountpanel';a.textContent=uid?'Manage your study account':'Sign in to sync your study progress';hint.append(a,uid?'. You are signed in.':'. Guest progress is kept separate from signed-in progress.');}
  if(!uid){bridge.profile(guest);bridge.setLock(false);status('Guest mode · saved on this device.');recovery();return}
  const id=uid,key=accountKey(id),local=bridge.read(key),sync=marker(id);
  backup(id,local&&JSON.stringify(local));bridge.setLock(true);status('Loading your study account…');
  try{
    const d=await getDocFromServer(ref(id));
    if(epoch!==gen)return;
    let raw;
    if(d.exists()){
      const remote=d.data();revision=remote.revision;
      if(!Number.isInteger(revision)||revision<0||typeof remote.progress!=='string')throw Error('Invalid cloud progress');
      const decoded=bridge.valid(JSON.parse(remote.progress));remoteCount=Object.keys(decoded.cards).length;backup(id,remote.progress);
      // Only restore unsynced local edits automatically when their base revision is still current.
      if(local&&local.updated>sync.updated&&sync.revision!==revision&&JSON.stringify(local)!==JSON.stringify(decoded)){
        blocked=true;bridge.profile(key,local);status('Cloud conflict: local edits and a newer cloud revision both exist. Local study remains available; export a backup before resolving. No cloud data was overwritten.');
      }else if(local&&local.updated>sync.updated&&sync.revision===revision){raw=JSON.stringify(local);bridge.profile(key,raw)}
      else{raw=remote.progress;bridge.profile(key,raw);mark(id,revision,raw)}
    }else{
      revision=0;remoteCount=0;const g=bridge.read(guest);
      const initial=local||(g&&Object.keys(g.cards).length&&confirm('Copy this browser’s guest vocabulary progress into your account? Guest progress will be preserved.')?g:bridge.fresh());
      raw=JSON.stringify(initial);bridge.profile(key,raw);
    }
    if(!blocked){ready=true;bridge.setHook(queue);status('Signed in · '+remoteCount+' studied words loaded from cloud. '+(sync.confirmed?'Last confirmed save: '+new Date(sync.confirmed).toLocaleString():'No confirmed save time recorded on this device.'));if(!d.exists()||JSON.stringify(local)===raw&&local?.updated>sync.updated)queue(bridge.snapshot())}
  }catch(err){
    if(epoch!==gen)return;
    bridge.profile(key,local||bridge.fresh());status('Cloud progress unavailable. Saved to this device only; remote data has not been changed.');
  }finally{if(epoch===gen){bridge.setLock(false);recovery()}}
}
function init(){
  bridge=window.paliVocabBridge;const panel=document.createElement('div');panel.id='recoveryPanel';el('cloudStatus').after(panel);
  try{const app=getApps()[0];if(!app)throw Error('Account service not loaded');auth=getAuth(app);db=getFirestore(app);onAuthStateChanged(auth,connect,()=>status('Account service unavailable · local progress remains available.'))}
  catch{status('Account service unavailable · local progress remains available.')}
}
if(window.paliVocabBridge)init();else window.addEventListener('pali-vocab-ready',init,{once:true});
window.addEventListener('online',()=>{if(ready)flush()});
window.addEventListener('beforeunload',e=>{if(pending){e.preventDefault();e.returnValue=''}});
