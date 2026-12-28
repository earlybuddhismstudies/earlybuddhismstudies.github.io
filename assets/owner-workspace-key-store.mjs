/* Store only a browser-native, non-extractable, decrypt-only CryptoKey.
   The account UID is a local lookup key, never a server or public value.
   This is device trust, not a substitute for server-side authorization. */
import {isWorkspaceKey} from './owner-workspace-crypto.mjs?v=2';
const DB='ebs-private-workspace-keys-v1', STORE='keys';
export function createOwnerWorkspaceKeyStore(getIDB=()=>globalThis.indexedDB){
  function open(){
    return new Promise((resolve,reject)=>{
      const engine=getIDB();
      if(!engine){reject(new Error('Local key storage unavailable'));return}
      let abandoned=false;
      const request=engine.open(DB,1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};
      request.onblocked=()=>{abandoned=true;reject(new Error('Local key storage is blocked'))};
      request.onerror=()=>reject(request.error||new Error('Local key storage error'));
      request.onsuccess=()=>{if(abandoned)request.result.close();else resolve(request.result)};
    });
  }
  async function operation(uid,mode,apply){
    if(typeof uid!=='string'||!uid)throw new Error('Missing local account');
    const db=await open();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(STORE,mode);
        let value;
        tx.oncomplete=()=>resolve(value);
        tx.onerror=tx.onabort=()=>reject(tx.error||new Error('Local key operation failed'));
        const request=apply(tx.objectStore(STORE),uid);
        request.onsuccess=()=>{value=request.result};
      });
    }finally{db.close()}
  }
  return {
    async load(uid){
      const key=await operation(uid,'readonly',(store,id)=>store.get(id));
      return isWorkspaceKey(key)?key:null;
    },
    async save(uid,key){
      if(!isWorkspaceKey(key))throw new Error('Refusing to store an invalid or exportable key');
      await operation(uid,'readwrite',(store,id)=>store.put(key,id));
    },
    async forget(uid){await operation(uid,'readwrite',(store,id)=>store.delete(id))}
  };
}
