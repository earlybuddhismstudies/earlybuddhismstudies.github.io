// Completed exercises are independent of elapsed time and of skill mastery.
// One receipt per completion avoids a shared read/increment/write counter:
// distinct tabs can add their own receipts without overwriting each other.
const PREFIX='ebs-pali-practice-v1/';
const RECEIPT='1';
const defaultMemory=new Map(),unavailableMemory=new Map(),storageMemory=new WeakMap();
const object=value=>(typeof value==='object'&&value!==null)||typeof value==='function';
function encodedId(value,max=1024){
 if(typeof value!=='string'||!value.trim()||value.length>max||/[\u0000-\u001f\u007f]/u.test(value))return null;
 try{return encodeURIComponent(value)}catch{return null}
}
function profileMemory(uid,options){
 let profiles=defaultMemory;
 if(Object.hasOwn(options,'storage')){
  if(object(options.storage)){
   profiles=storageMemory.get(options.storage);
   if(!profiles){profiles=new Map();storageMemory.set(options.storage,profiles)}
  }else profiles=unavailableMemory;
 }
 if(!profiles.has(uid))profiles.set(uid,{observed:new Set(),pending:new Set()});
 return profiles.get(uid);
}
function storageKeys(storage){
 if(Number.isSafeInteger(storage.length)&&storage.length>=0&&typeof storage.key==='function'){
  const keys=[];for(let i=0,n=storage.length;i<n;i++){const key=storage.key(i);if(typeof key==='string')keys.push(key)}return keys;
 }
 return Object.keys(storage);
}

export function createPracticeActivity(uid,options={}){
 const profile=encodedId(uid,512);
 if(profile===null)throw new TypeError('A valid practice profile identifier is required');
 const prefix=PREFIX+profile+'/',memory=profileMemory(uid,options),failures=new Set();
 const backend=()=>Object.hasOwn(options,'storage')?options.storage:globalThis.localStorage;
 const report=kind=>{
  if(failures.has(kind))return;
  failures.add(kind);
  try{globalThis.dispatchEvent?.(new Event('ebs-study-storage-error'))}catch{}
 };
 function read(){
  try{
   const storage=backend();if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function')throw new Error('Storage unavailable');
   const found=new Set();
   for(const key of storageKeys(storage)){
    if(!key.startsWith(prefix))continue;
    const encoded=key.slice(prefix.length);let id;
    try{id=decodeURIComponent(encoded)}catch{continue}
    if(encodedId(id)!==encoded||storage.getItem(key)!==RECEIPT)continue;
    found.add(id);
   }
   memory.observed=found;
   for(const id of found)memory.pending.delete(id);
   failures.delete('read');
   return storage;
  }catch{report('read');return null}
 }
 const total=()=>new Set([...memory.observed,...memory.pending]).size;
 function count(){read();return total()}
 function snapshot(now=Date.now()){
  return {now:Number.isFinite(now)&&now>=0?now:Date.now(),completed:count()};
 }
 function complete(eventId){
  const storage=read(),encoded=encodedId(eventId);
  if(encoded===null)return {completed:total(),added:false,saved:false};
  const added=!memory.observed.has(eventId)&&!memory.pending.has(eventId);
  if(storage&&memory.observed.has(eventId))return {completed:total(),added:false,saved:true};
  memory.pending.add(eventId);
  let saved=false;
  if(storage)try{
   storage.setItem(prefix+encoded,RECEIPT);
   if(storage.getItem(prefix+encoded)!==RECEIPT)throw new Error('Practice receipt was not stored');
   memory.observed.add(eventId);memory.pending.delete(eventId);saved=true;failures.delete('write');
  }catch{report('write')}
  // Include receipts just added in another tab, while keeping any unsaved
  // completion usable for the remainder of this in-memory browser session.
  if(storage)read();
  return {completed:total(),added,saved};
 }
 return {count,snapshot,complete};
}

let eventSequence=0;
const sessionNonce=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
export function newPracticeEventId(){
 try{if(typeof globalThis.crypto?.randomUUID==='function')return 'practice:'+globalThis.crypto.randomUUID()}catch{}
 // This is an idempotency label, not a credential. The counter keeps labels
 // distinct within this runtime when the browser UUID API is unavailable.
 return 'practice:'+sessionNonce+'-'+(++eventSequence).toString(36);
}
