/* Public format and decryption routine. The 256-bit access key is never part of site source. */
export const FORMAT='ebs-owner-document-v1';
function decode(value){
  if(typeof value!=='string'||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('Invalid encoded data');
  return Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(value.length/4)*4,'=')),c=>c.charCodeAt(0));
}
export async function decryptWorkspace(payload,access){
  const keyBytes=decode(access.trim());
  if(keyBytes.length!==32)throw new Error('Invalid access code');
  try{
    if(!payload||payload.format!==FORMAT||typeof payload.ciphertext!=='string'||payload.ciphertext.length>300000)throw new Error('Invalid document');
    const iv=decode(payload.iv);
    if(iv.length!==12)throw new Error('Invalid document');
    const key=await crypto.subtle.importKey('raw',keyBytes,{name:'AES-GCM'},false,['decrypt']);
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(FORMAT),tagLength:128},key,decode(payload.ciphertext));
    return new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  }finally{keyBytes.fill(0)}
}
