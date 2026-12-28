import {test} from 'node:test';
import assert from 'node:assert/strict';
import {watchOwnerWorkspaceShortcut,WORKSPACE_MARKER} from '../assets/owner-workspace-nav.mjs';

const flush=()=>new Promise(resolve=>setImmediate(resolve));
function fixture(initial=[]){
  const values=new Map(initial), listeners={}, visibility=[];
  const auth={currentUser:null};
  let observe=()=>{},fail=()=>{},imports=0;
  const storage={
    get length(){return values.size},
    key(i){return [...values.keys()][i]??null},
    getItem(key){return values.get(key)??null}
  };
  const events={addEventListener(type,fn){listeners[type]=fn}};
  watchOwnerWorkspaceShortcut(value=>visibility.push(value),{
    getStorage:()=>storage,
    loadAuth:async()=>{imports++;return {auth,onAuthStateChanged(_auth,next,error){observe=next;fail=error;next(auth.currentUser)}}},
    events
  });
  return {visibility,get imports(){return imports},setUser(uid){auth.currentUser=uid?{uid}:null;observe(auth.currentUser)},fail:()=>fail(),setMarker(uid){values.set(WORKSPACE_MARKER+uid,'1');listeners.storage({key:WORKSPACE_MARKER+uid})},setLocalMarker(uid){values.set(WORKSPACE_MARKER+uid,'1');listeners['ebs-owner-workspace-marker-ready']({})},removeMarker(uid){values.delete(WORKSPACE_MARKER+uid);listeners.storage({key:WORKSPACE_MARKER+uid})},restore:()=>listeners.pageshow({})};
}

test('A guest browser with no workspace marker never loads authentication for this shortcut',async()=>{
  const f=fixture();await flush();
  assert.equal(f.imports,0);assert.deepEqual(f.visibility,[false]);
});

test('Only the observed authenticated account with its own local marker sees the shortcut; logout and switching clear it',async()=>{
  const f=fixture([[WORKSPACE_MARKER+'owner-fixture','1']]);await flush();
  assert.equal(f.imports,1);assert.deepEqual(f.visibility,[false]);
  f.setUser('different-fixture');assert.equal(f.visibility.at(-1),false);
  f.setUser('owner-fixture');assert.equal(f.visibility.at(-1),true);
  f.restore();assert.deepEqual(f.visibility,[false,true]);
  f.setUser(null);assert.equal(f.visibility.at(-1),false);
  f.setUser('owner-fixture');assert.equal(f.visibility.at(-1),true);
  f.setUser('different-fixture');assert.equal(f.visibility.at(-1),false);
});

test('First unlock in another tab makes the shortcut available; deletion and auth failure hide it',async()=>{
  const f=fixture();await flush();assert.equal(f.imports,0);
  f.setMarker('owner-fixture');await flush();assert.equal(f.imports,1);
  f.setUser('owner-fixture');assert.equal(f.visibility.at(-1),true);
  f.removeMarker('owner-fixture');assert.equal(f.visibility.at(-1),false);
  f.setMarker('owner-fixture');assert.equal(f.visibility.at(-1),true);
  f.fail();assert.equal(f.visibility.at(-1),false);
});

test('Storage blocked or account service unavailable fails closed',async()=>{
  let shown=[];let loads=0;
  watchOwnerWorkspaceShortcut(v=>shown.push(v),{
    getStorage(){throw new Error('blocked')},loadAuth:async()=>{loads++},events:{addEventListener(){}}
  });
  await flush();assert.equal(loads,0);assert.deepEqual(shown,[false]);
  shown=[];
  watchOwnerWorkspaceShortcut(v=>shown.push(v),{
    getStorage:()=>({length:1,key:()=>WORKSPACE_MARKER+'fixture',getItem:()=>'1'}),
    loadAuth:async()=>{throw new Error('unavailable')},events:{addEventListener(){}}
  });
  await flush();assert.deepEqual(shown,[false]);
});

test('First successful unlock in the same tab reveals the link for the observed account',async()=>{
  const f=fixture();await flush();assert.equal(f.imports,0);
  f.setLocalMarker('owner-fixture');await flush();assert.equal(f.imports,1);
  f.setUser('owner-fixture');assert.equal(f.visibility.at(-1),true);
  f.setUser(null);assert.equal(f.visibility.at(-1),false);
});
