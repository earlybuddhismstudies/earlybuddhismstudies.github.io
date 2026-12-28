/* Private authenticated EBS submissions. Firestore acknowledges delivery; no GitHub credentials. */
import {auth,onAuthStateChanged} from './account-core.js?v=1';
import {getFirestore,collection,doc,setDoc,getDocFromServer,getDocsFromServer,query,where,limit,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {isReceipt} from './community-contributions.mjs?v=1';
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
  return {receipt:snapshot.id,title:String(x.heading??'Contribution').slice(0,160),category:String(x.category??''),status:String(x.status??'pending'),reply:typeof x.reply==='string'?x.reply.slice(0,12000):'',created:x.createdAt?.toMillis?.()??0};
 }).sort((a,b)=>b.created-a.created);
}
