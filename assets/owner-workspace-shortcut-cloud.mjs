/* Account-scoped navigation preference only: no private document, key,
   email or authority is stored here. Reuse the private study document family. */
import {auth} from './account-core.js?v=1';
import {getFirestore,doc,getDocFromServer,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
export {isCommunityOwner} from './community-inbox-cloud.mjs?v=2';
const db=getFirestore(auth.app);
const ref=uid=>doc(db,'users',uid,'study','owner-workspace-shortcut');
const FLAG='{"schema":1,"show":true}';
const current=uid=>!!uid&&auth.currentUser?.uid===uid;
export async function hasWorkspaceShortcut(uid){
  if(!current(uid))return false;
  const snapshot=await getDocFromServer(ref(uid));
  return current(uid)&&snapshot.exists()&&snapshot.data().progress===FLAG;
}
export async function rememberWorkspaceShortcut(uid){
  if(!current(uid))return;
  await runTransaction(db,async tx=>{
    if(!current(uid))throw Error('Account changed');
    const snapshot=await tx.get(ref(uid));
    if(!current(uid))throw Error('Account changed');
    if(snapshot.exists())return; // do not overwrite any existing data
    tx.set(ref(uid),{progress:FLAG,revision:1});
  });
}
