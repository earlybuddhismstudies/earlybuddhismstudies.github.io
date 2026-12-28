import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decryptWorkspace, FORMAT} from '../assets/owner-workspace-crypto.mjs';
test('Authenticated encryption accepts only the correct key and unmodified payload',async()=>{
 const key=crypto.getRandomValues(new Uint8Array(32)), iv=crypto.getRandomValues(new Uint8Array(12));
 const b64=bytes=>Buffer.from(bytes).toString('base64url');
 const c=await crypto.subtle.importKey('raw',key,{name:'AES-GCM'},false,['encrypt']);
 const mock='# Fixture\n\n## Test\nSynthetic content only.';
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(FORMAT)},c,new TextEncoder().encode(mock));
 const payload={format:FORMAT,iv:b64(iv),ciphertext:b64(ciphertext)};
 assert.equal(await decryptWorkspace(payload,b64(key)),mock);
 await assert.rejects(decryptWorkspace(payload,b64(crypto.getRandomValues(new Uint8Array(32)))));
 await assert.rejects(decryptWorkspace({...payload,ciphertext:(payload.ciphertext[0]==='a'?'b':'a')+payload.ciphertext.slice(1)},b64(key)));
 await assert.rejects(decryptWorkspace({...payload,format:'wrong'},b64(key)));
});
