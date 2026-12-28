import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as cryptoHelpers from '../assets/owner-workspace-crypto.mjs';
let counter=0;
class Node{
 constructor(tag='',value=''){this.tag=tag;this.text=value;this.children=[];this.handlers={};this.hidden=false;this.value='';this.disabled=false;this.checked=false}
 set textContent(value){this.text=value;this.children=[]}
 get textContent(){return this.text+this.children.map(c=>c.textContent).join('')}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.text='';this.children=children}
 querySelector(tag){return this.children.find(x=>x.tag===tag)}
 addEventListener(event,handler){this.handlers[event]=handler}
 focus(){}
}
const ids=['ow-status','ow-reader','ow-access','ow-unlock','ow-login','ow-key','ow-document','ow-lock','ow-logout','ow-remember','ow-forget-saved','ow-reader-note'];
const b64=bytes=>Buffer.from(bytes).toString('base64url');
async function newData(){
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt']);
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(cryptoHelpers.FORMAT)},key,new TextEncoder().encode('# Synthetic work\n\n## Section\nFixture only.'));
 return {code:b64(raw),payload:{format:cryptoHelpers.FORMAT,iv:b64(iv),ciphertext:b64(ciphertext)}}
}
const pause=()=>new Promise(r=>setTimeout(r,5));
async function until(test,message){for(let i=0;i<80;i++){if(test())return;await pause()}assert.fail(message)}
async function mount(data,keys,initialUid=null,options={}){
 const nodes=new Map(ids.map(id=>[id,new Node()]));
 nodes.get('ow-unlock').append(new Node('button'));
 const el=id=>nodes.get(id),auth={currentUser:initialUid?{uid:initialUid}:null};
 let callback,fail,loadCount=0,saveCount=0,fetchCount=0;
 const setUser=(uid)=>{auth.currentUser=uid?{uid}:null;callback(auth.currentUser)};
 const storage=new Map();
 globalThis.document={getElementById:el,createElement:tag=>new Node(tag),createTextNode:t=>new Node('',t),createDocumentFragment:()=>new Node('fragment')};
 globalThis.window={addEventListener(){}};
 globalThis.localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 globalThis.__workspaceCrypto=cryptoHelpers;
 globalThis.__workspaceStore={
   load:async(uid)=>{loadCount++;if(options.loadError)throw Error('disabled');return keys.get(uid)||null},
   save:async(uid,key)=>{saveCount++;if(options.saveError)throw Error('disabled');keys.set(uid,structuredClone(key))},
   forget:async(uid)=>{keys.delete(uid)}
 };
 globalThis.__workspaceAuth={auth,onAuthStateChanged(_auth,next,error){callback=next;fail=error;callback(auth.currentUser)}};
 globalThis.__workspaceSignOut={signOut:async()=>setUser(null)};
 globalThis.fetch=async()=>{fetchCount++;if(options.delayFetch)await options.delayFetch;return {ok:true,json:async()=>data.payload}};
 let js=await readFile(new URL('../assets/owner-workspace.mjs',import.meta.url),'utf8');
 js=js.replace("import {importWorkspaceKey,decryptWorkspaceWithKey} from './owner-workspace-crypto.mjs?v=2';","const {importWorkspaceKey,decryptWorkspaceWithKey}=globalThis.__workspaceCrypto;");
 js=js.replace("import {createOwnerWorkspaceKeyStore} from './owner-workspace-key-store.mjs?v=1';","const createOwnerWorkspaceKeyStore=()=>globalThis.__workspaceStore;");
 js=js.replace("await import('/assets/account-core.js?v=1')","globalThis.__workspaceAuth").replace("await import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')","globalThis.__workspaceSignOut");
 await import('data:text/javascript;base64,'+Buffer.from(js+'\n// fixture '+(++counter)).toString('base64'));
 return {el,setUser,fail:()=>fail(),get loads(){return loadCount},get saves(){return saveCount},get fetches(){return fetchCount},
  async submit(code,remember){el('ow-key').value=code;el('ow-remember').checked=remember;await el('ow-unlock').handlers.submit({preventDefault(){}})},
  lock:()=>el('ow-lock').handlers.click(),logout:()=>el('ow-logout').handlers.click()
 };
}
test('Remember opt-in, automatic unlock after reopening, account isolation, lock and logout',async()=>{
 const data=await newData(),keys=new Map();
 const guest=await mount(data,keys);
 assert.equal(guest.loads,0);assert.equal(guest.fetches,0);assert.equal(guest.el('ow-unlock').hidden,true);
 guest.setUser('owner-fixture');
 await until(()=>!guest.el('ow-unlock').hidden,'manual form never appeared');
 await guest.submit('x'.repeat(43),true);
 assert.equal(guest.saves,0);assert.equal(guest.el('ow-reader').hidden,true);
 await guest.submit(data.code,true);
 assert.equal(guest.saves,1);assert.equal(guest.el('ow-reader').hidden,false);assert.equal(guest.el('ow-key').value,'');
 assert.ok(cryptoHelpers.isWorkspaceKey(keys.get('owner-fixture')));
 const reopened=await mount(data,keys,'owner-fixture');
 await until(()=>!reopened.el('ow-reader').hidden,'saved key failed to open automatically');
 assert.equal(reopened.el('ow-document').textContent.includes('Fixture only.'),true);
 assert.equal(reopened.el('ow-key').value,'');
 await reopened.logout();
 assert.equal(reopened.el('ow-reader').hidden,true);assert.equal(reopened.el('ow-document').textContent,'');
 reopened.setUser('different-fixture');
 await until(()=>!reopened.el('ow-unlock').hidden,'other account did not receive locked form');
 assert.equal(reopened.el('ow-reader').hidden,true);
 reopened.setUser('owner-fixture');
 await until(()=>!reopened.el('ow-reader').hidden,'owner key no longer works');
 await reopened.lock();
 assert.equal(keys.has('owner-fixture'),false);assert.equal(reopened.el('ow-document').textContent,'');
 const fresh=await mount(data,keys,'owner-fixture');
 await until(()=>!fresh.el('ow-unlock').hidden,'forgotten key should require code');
 assert.equal(fresh.el('ow-reader').hidden,true);
 await fresh.submit(data.code,false);
 assert.equal(fresh.saves,0);assert.equal(keys.size,0);
});
test('Storage failure allows manual unlocking without a remembered key',async()=>{
 const data=await newData(),keys=new Map();
 const f=await mount(data,keys,'owner-fixture',{loadError:true,saveError:true});
 await until(()=>!f.el('ow-unlock').hidden,'storage failure blocked manual form');
 await f.submit(data.code,true);
 assert.equal(f.el('ow-reader').hidden,false);assert.match(f.el('ow-reader-note').textContent,/kunde inte spara/);
 assert.equal(keys.size,0);
});
test('Logout invalidates an in-flight automatic decrypt',async()=>{
 const data=await newData(),keys=new Map([['owner-fixture',await cryptoHelpers.importWorkspaceKey(data.code)]]);
 let finish;const delayFetch=new Promise(resolve=>{finish=resolve});
 const f=await mount(data,keys,'owner-fixture',{delayFetch});
 await until(()=>f.fetches===1,'expected automatic unlock attempt');
 await f.logout();finish();await pause();await pause();
 assert.equal(f.el('ow-reader').hidden,true);assert.equal(f.el('ow-document').textContent,'');
});
