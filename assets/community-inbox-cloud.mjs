/* Private authenticated EBS submissions. Firestore acknowledges delivery; no GitHub credentials. */
import {auth,onAuthStateChanged} from './account-core.js?v=1';
import {getFirestore,collection,doc,setDoc,getDocFromServer,getDocsFromServer,query,where,limit,serverTimestamp,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {isReceipt} from './community-contributions.mjs?v=1';
import {activeStatuses,decisionPatch,editorialLane} from './community-review-policy.mjs?v=1';
const db=getFirestore(auth.app), BOX='communitySubmissions';
export {auth,onAuthStateChanged};
const current=uid=>auth.currentUser?.uid===uid;
function same(data,uid,receipt,payload){
 return data?.uid===uid&&data.receipt===receipt&&Object.entries(payload).every(([key,value])=>data[key]===value);
}
export async function submitContribution(uid,receipt,payload){
 if(!current(uid)||!isReceipt(receipt))throw Error('Sign in to your EBS account before sending.');
 const ref=doc(db,BOX,receipt);
 try{
  // Create-only security rule prevents client edits and duplicate delivery.
  await setDoc(ref,{...payload,uid,receipt,createdAt:serverTimestamp(),status:'pending'});
 }catch(error){
  if(current(uid)){
   // If the server already committed this receipt (e.g. response lost), confirm it without writing twice.
   try{const x=await getDocFromServer(ref);if(x.exists()&&same(x.data(),uid,receipt,payload))return;}catch{}
  }
  throw Error('EBS could not confirm delivery. Your message remains in the form. Please try again.');
 }
}
export async function listContributions(uid){
 if(!current(uid))throw Error('Sign in to your EBS account.');
 const snapshots=await getDocsFromServer(query(collection(db,BOX),where('uid','==',uid),limit(200)));
 if(!current(uid))throw Error('The active account changed.');
 return snapshots.docs.map(snapshot=>{
  const x=snapshot.data();
  return {receipt:snapshot.id,title:String(x.heading??'Contribution').slice(0,160),category:String(x.category??''),status:String(x.status??'pending'),reply:typeof x.reply==='string'?x.reply.slice(0,12000):'',decisionNote:typeof x.decisionNote==='string'?x.decisionNote.slice(0,1000):'',created:x.createdAt?.toMillis?.()??0};
 }).sort((a,b)=>b.created-a.created);
}

// This role document is provisioned privately by the project administrator;
// no account identifier is committed to the repository. Never trust a client
// flag, display name, message, email, or local-storage marker as authority.
export async function isCommunityOwner(uid){
 if(!current(uid))return false;
 try{
  const snap=await getDocFromServer(doc(db,'communityEditorRoles',uid));
  return current(uid)&&snap.exists()&&snap.data().role==='owner';
 }catch(error){
  if(error?.code==='permission-denied')return false;
  throw error;
 }
}
export async function listEditorialContributions(uid){
 if(!await isCommunityOwner(uid))throw Error('Editor access unavailable.');
 const snapshots=await getDocsFromServer(query(collection(db,BOX),where('status','in',activeStatuses),limit(200)));
 if(!current(uid))throw Error('The active account changed.');
 return snapshots.docs.map(snapshot=>{
  const x=snapshot.data();
  return {receipt:snapshot.id,lane:editorialLane(x,uid),title:String(x.heading??'Contribution').slice(0,160),
   category:String(x.category??''),scope:String(x.scope??''),page:String(x.page??'').slice(0,500),
   quote:String(x.quote??'').slice(0,400),message:String(x.message??'').slice(0,1800),
   status:String(x.status??'pending'),reply:typeof x.reply==='string'?x.reply.slice(0,12000):'',
   decisionNote:typeof x.decisionNote==='string'?x.decisionNote.slice(0,1000):'',
   created:x.createdAt?.toMillis?.()??0};
 }).sort((a,b)=>a.created-b.created);
}
export async function recordOwnerDecision(uid,receipt,decision,note){
 if(!current(uid)||!isReceipt(receipt)||!await isCommunityOwner(uid))throw Error('Editor access unavailable.');
 const ref=doc(db,BOX,receipt);
 await runTransaction(db,async tx=>{
  if(!current(uid))throw Error('The active account changed.');
  const snap=await tx.get(ref);
  if(!snap.exists())throw Error('This contribution no longer exists.');
  const patch=decisionPatch(snap.data(),uid,decision,note);
  tx.update(ref,{...patch,decisionAt:serverTimestamp()});
 });
}
