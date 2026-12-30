import {test} from 'node:test';
import assert from 'node:assert/strict';
import {watchOwnerWorkspaceShortcut,WORKSPACE_MARKER} from '../assets/owner-workspace-nav.mjs';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture({initial=[],cloud=new Set(),roles=new Set(),read,write,storageBlocked=false,authBlocked=false,uid=null}={}){
  const values=new Map(initial), listeners={}, visibility=[],reads=[],writes=[];
  const auth={currentUser:uid?{uid}:null};
  let observe=()=>{},fail=()=>{},imports=0;
  const events={addEventListener(type,fn){listeners[type]=fn}};
  watchOwnerWorkspaceShortcut(value=>visibility.push(value),{
    getStorage:()=>{if(storageBlocked)throw Error('blocked');return {getItem:key=>values.get(key)??null}},
    loadAuth:async()=>{if(authBlocked)throw Error('blocked');return {auth,onAuthStateChanged(_auth,next,error){observe=next;fail=error;next(auth.currentUser)}}},
    loadCloud:async()=>{imports++;return {
      hasWorkspaceShortcut:async id=>{reads.push(id);return read?read(id):cloud.has(id)},
      rememberWorkspaceShortcut:async id=>{writes.push(id);if(write)return write(id);cloud.add(id)},
      isCommunityOwner:async id=>roles.has(id)
    }},
    events
  });
  return {visibility,reads,writes,get imports(){return imports},setUser(uid){auth.currentUser=uid?{uid}:null;observe(auth.currentUser)},fail:()=>fail(),setMarker(uid){values.set(WORKSPACE_MARKER+uid,'1');listeners.storage({key:WORKSPACE_MARKER+uid})},setLocalMarker(uid){values.set(WORKSPACE_MARKER+uid,'1');listeners['ebs-owner-workspace-marker-ready']({})},restore:()=>listeners.pageshow({})};
}

test('Guest never loads the cloud shortcut or sees a link, even if a different device marker exists',async()=>{
  const f=fixture({initial:[[WORKSPACE_MARKER+'owner-fixture','1']]});await flush();
  assert.equal(f.imports,0);assert.deepEqual(f.visibility,[false]);
});
test('Previously unlocked desktop migrates the shortcut; fresh mobile uses the same account preference',async()=>{
  const cloud=new Set();
  const desktop=fixture({cloud,initial:[[WORKSPACE_MARKER+'owner-fixture','1']],uid:'owner-fixture'});await flush();
  assert.equal(desktop.visibility.at(-1),true);assert.deepEqual(desktop.writes,['owner-fixture']);
  const phone=fixture({cloud,uid:'owner-fixture'});await flush();
  assert.equal(phone.visibility.at(-1),true);assert.deepEqual(phone.writes,[]);
  phone.setUser('other-fixture');await flush();assert.equal(phone.visibility.at(-1),false);
  phone.setUser('owner-fixture');await flush();assert.equal(phone.visibility.at(-1),true);
  phone.setUser(null);assert.equal(phone.visibility.at(-1),false);
});
test('Existing server-provisioned owner role reveals link on a new device without a remembered key',async()=>{
  const f=fixture({roles:new Set(['owner-fixture']),uid:'owner-fixture'});await flush();
  assert.equal(f.visibility.at(-1),true);assert.deepEqual(f.writes,[]);
  f.fail();assert.equal(f.visibility.at(-1),false);
});
test('Previous local marker is immediate and stays useful even if account sync is unavailable',async()=>{
  const f=fixture({uid:'owner-fixture',initial:[[WORKSPACE_MARKER+'owner-fixture','1']],read:async()=>{throw Error('offline')},write:async()=>{throw Error('offline')}});
  await flush();assert.equal(f.visibility.at(-1),true);assert.deepEqual(f.writes,['owner-fixture']);
  f.setUser('other-fixture');await flush();assert.equal(f.visibility.at(-1),false);
});
test('First unlock in a tab and storage events migrate the shortcut while signed in',async()=>{
  const f=fixture({uid:'owner-fixture'});await flush();assert.equal(f.visibility.at(-1),false);
  f.setLocalMarker('owner-fixture');await flush();assert.equal(f.visibility.at(-1),true);
  f.setUser('other-fixture');await flush();f.setMarker('other-fixture');await flush();assert.equal(f.visibility.at(-1),true);
  f.setUser(null);assert.equal(f.visibility.at(-1),false);
});
test('Blocked local storage still allows a synced account shortcut; auth failure hides it',async()=>{
  const f=fixture({storageBlocked:true,cloud:new Set(['owner-fixture']),uid:'owner-fixture'});await flush();
  assert.equal(f.visibility.at(-1),true);f.fail();assert.equal(f.visibility.at(-1),false);
  const x=fixture({authBlocked:true,uid:'owner-fixture'});await flush();assert.equal(x.imports,0);assert.equal(x.visibility.at(-1),false);
});
test('A stale response must not expose another account shortcut or migrate its marker',async()=>{
  let finish;
  const f=fixture({uid:'owner-fixture',read:id=>id==='owner-fixture'?new Promise(r=>finish=r):false});await flush();
  f.setUser('other-fixture');await flush();finish(true);await flush();
  assert.equal(f.visibility.at(-1),false);assert.deepEqual(f.writes,[]);
  f.setUser(null);assert.equal(f.visibility.at(-1),false);
});
