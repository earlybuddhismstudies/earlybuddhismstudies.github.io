/* Reuse the existing private per-user study document family. Never write progress documents. */
import {auth,onAuthStateChanged} from './account-core.js?v=1';
import {getFirestore,doc,getDocFromServer,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {decodeCloud,encodeCloud,mergeItems} from './view-preferences-core.mjs?v=1';
const db=getFirestore(auth.app);
const ref=uid=>doc(db,'users',uid,'study','reading-preferences');
const adapter={
 async read(uid){
  if(auth.currentUser?.uid!==uid)throw Error('Account changed');
  const snapshot=await getDocFromServer(ref(uid));
  return snapshot.exists()?decodeCloud(snapshot.data().progress):null;
 },
 async patch(uid,patch){
  if(auth.currentUser?.uid!==uid)throw Error('Account changed');
  return runTransaction(db,async tx=>{
   if(auth.currentUser?.uid!==uid)throw Error('Account changed');
   const snapshot=await tx.get(ref(uid)),data=snapshot.exists()?snapshot.data():null;
   if(data&&(!Number.isSafeInteger(data.revision)||data.revision<0))throw Error('Invalid preference revision');
   const remote=data?decodeCloud(data.progress):{},items=mergeItems(remote,patch);
   if(!data||encodeCloud(remote)!==encodeCloud(items))tx.set(ref(uid),{progress:encodeCloud(items),revision:(data?.revision??0)+1});
   return items;
  });
 }
};
export function connectPreferences(preferences){
 return onAuthStateChanged(auth,user=>{void preferences.connect(user?.uid||null,adapter)},()=>{void preferences.connect(null,null)});
}
