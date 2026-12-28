/* Public format and decryption routines. A stored key is non-extractable. */
export const FORMAT='ebs-owner-document-v1';
function decode(value){
  if(typeof value!=='string'||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('Invalid encoded data');
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')),c=>c.charCodeAt(0));
}
export function isWorkspaceKey(key){
  return !!key&&key.type==='secret'&&key.extractable===false&&key.algorithm?.name==='AES-GCM'&&key.algorithm.length===256&&key.usages?.length===1&&key.usages[0]==='decrypt';
}
export async function importWorkspaceKey(access){
  const keyBytes=decode(access.trim());
  try{
    if(keyBytes.length!==32)throw new Error('Invalid access code');
    return await crypto.subtle.importKey('raw',keyBytes,{name:'AES-GCM'},false,['decrypt']);
  }finally{keyBytes.fill(0)}
}
export async function decryptWorkspaceWithKey(payload,key){
  if(!isWorkspaceKey(key))throw new Error('Invalid decryption key');
  if(!payload||payload.format!==FORMAT||typeof payload.ciphertext!=='string'||payload.ciphertext.length>300000)throw new Error('Invalid document');
  const iv=decode(payload.iv);
  if(iv.length!==12)throw new Error('Invalid document');
  const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(FORMAT),tagLength:128},key,decode(payload.ciphertext));
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
}
export async function decryptWorkspace(payload,access){
  return decryptWorkspaceWithKey(payload,await importWorkspaceKey(access));
}
