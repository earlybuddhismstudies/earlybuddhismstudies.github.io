/* Only presentation preferences: never search text, authentication or study progress. */
const bool=v=>typeof v==='boolean';
const oneOf=(...choices)=>v=>choices.includes(v);
const themes=['All themes','Ethics & conduct','Mind & meditation','Wisdom & understanding','Dependent arising & experience','Liberation','The gradual path','Protection & recollection'];
export const defaults=Object.freeze({
 'concept.compact':false,'concept.letter':'All','concept.theme':'All themes',
 'textual.compact':false,'textual.order':'canonical',
 'reading.night':false,'search.scope':'all','simile.view':'list',
 'pericope.hidePali':false,'pericope.hideEnglish':false,
 'dhp.hidePali':false,'dhp.hideEnglish':false,'vocabulary.examples':true
});
const rules={
 'concept.compact':bool,'concept.letter':v=>v==='All'||typeof v==='string'&&/^[A-Z]$/.test(v),'concept.theme':oneOf(...themes),
 'textual.compact':bool,'textual.order':oneOf('canonical','theme'),'reading.night':bool,'search.scope':oneOf('all','page'),
 'simile.view':oneOf('list','grid'),'pericope.hidePali':bool,'pericope.hideEnglish':bool,
 'dhp.hidePali':bool,'dhp.hideEnglish':bool,'vocabulary.examples':bool
};
const legacy={
 'concept.compact':['ebs-concept-study-compact',v=>v==='true'?true:v==='false'?false:undefined,String],
 'textual.compact':['ebs-sutta-study-compact',v=>v==='true'?true:v==='false'?false:undefined,String],
 'textual.order':['ebs-sutta-study-order',v=>v,String],
 'reading.night':['ebs-reading-night',v=>v==='1'?true:v==='0'?false:undefined,v=>v?'1':'0'],
 'simile.view':['ebs-simile-view',v=>v,String],
 'pericope.hidePali':['ebs-pericope-pcHidePali',v=>v==='true'?true:v==='false'?false:undefined,String],
 'pericope.hideEnglish':['ebs-pericope-pcHideEnglish',v=>v==='true'?true:v==='false'?false:undefined,String],
 'vocabulary.examples':['ebs-vocabulary-show-examples',v=>v==='true'?true:v==='false'?false:undefined,String]
};
export const profileKey=id=>'ebs-view-preferences-v1:'+ (id?'account:'+id:'guest');
const valid=(key,value)=>Object.hasOwn(rules,key)&&rules[key](value);
const isEntry=(key,x)=>x&&valid(key,x.value)&&Number.isSafeInteger(x.updated)&&x.updated>=0&&typeof x.stamp==='string'&&x.stamp.length<=100;
export function cleanItems(items){
 const out={};if(!items||typeof items!=='object')return out;
 for(const key of Object.keys(rules))if(isEntry(key,items[key]))out[key]={value:items[key].value,updated:items[key].updated,stamp:items[key].stamp};
 return out;
}
const newer=(a,b)=>!b||a.updated>b.updated||a.updated===b.updated&&a.stamp>b.stamp;
export function mergeItems(base,patch){
 const out=cleanItems(base);for(const [key,item] of Object.entries(cleanItems(patch)))if(newer(item,out[key]))out[key]=item;return out;
}
export function decodeCloud(raw){
 if(typeof raw!=='string')throw Error('Invalid preference document');
 const x=JSON.parse(raw);if(x?.schema!==1||!x.items||typeof x.items!=='object'||Array.isArray(x.items))throw Error('Invalid preference document');
 return cleanItems(x.items);
}
export const encodeCloud=items=>JSON.stringify({schema:1,items:cleanItems(items)});
export function createPreferences({storage,clock=Date.now,writer=Math.random().toString(36).slice(2),schedule=(f,ms)=>setTimeout(f,ms),cancel=id=>clearTimeout(id)}={}){
 let uid=null,epoch=0,authenticated=false,adapter=null,ready=false,busy=false,timer=null,seq=0,preAuth={},status='guest',storageOK=true;
 const listeners=new Map(),statusListeners=new Set();
 const read=k=>{try{return storage?.getItem(k)??null}catch{storageOK=false;return null}};
 const write=(k,v)=>{try{if(!storage)throw Error('No local storage');storage.setItem(k,v);return true}catch{storageOK=false;return false}};
 function load(id){
  let x={};try{x=JSON.parse(read(profileKey(id))||'{}')||{}}catch{}
  const items=cleanItems(x.items), pending=cleanItems(x.pending);
  if(!id){
   for(const [key,[k,decode]] of Object.entries(legacy))if(!items[key]){const value=decode(read(k));if(valid(key,value))items[key]={value,updated:0,stamp:'legacy'}}
   try{const d=JSON.parse(read('dhp-reading-settings-v2')||'{}');for(const [key,p] of [['dhp.hidePali','p'],['dhp.hideEnglish','e']])if(!items[key]&&valid(key,d[p]))items[key]={value:d[p],updated:0,stamp:'legacy'}}catch{}
  }
  return {items:mergeItems(items,pending),pending};
 }
 let profile=load(null);
 const get=key=>profile.items[key]?.value??defaults[key];
 const snapshot=()=>Object.fromEntries(Object.keys(defaults).map(k=>[k,get(k)]));
 function notify(before){
  for(const [key,callbacks] of listeners)if(before[key]!==get(key))for(const cb of callbacks)try{cb(get(key))}catch(e){console.warn(e)}
 }
 function setStatus(s){status=s;for(const cb of statusListeners)try{cb(s,storageOK)}catch(e){console.warn(e)}}
 function persist(){write(profileKey(uid),JSON.stringify({schema:1,items:profile.items,pending:profile.pending}));}
 function saveLegacy(key,value){
  if(uid)return;
  if(legacy[key]){const [k,,encode]=legacy[key];write(k,encode(value))}
  else if(key.startsWith('dhp.'))write('dhp-reading-settings-v2',JSON.stringify({p:get('dhp.hidePali'),e:get('dhp.hideEnglish')}));
 }
 function queue(){if(!uid||!adapter||!ready||busy||timer!==null)return;timer=schedule(()=>{timer=null;void flush()},180)}
 function set(key,value){
  if(!valid(key,value))return false;
  const before=snapshot(),stored=load(uid);
  profile.items=mergeItems(profile.items,stored.items);profile.pending=mergeItems(profile.pending,stored.pending);
  const item={value,updated:Math.max(clock(),(profile.items[key]?.updated||0)+1),stamp:writer+':'+(++seq)};
  profile.items[key]=item;
  if(uid)profile.pending[key]=item;else if(!authenticated)preAuth[key]=item;
  persist();saveLegacy(key,value);notify(before);
  setStatus(uid?(ready?'saving':'local'):'guest');queue();return true;
 }
 function subscribe(key,callback){if(!Object.hasOwn(defaults,key))return()=>{};if(!listeners.has(key))listeners.set(key,new Set());listeners.get(key).add(callback);callback(get(key));return()=>listeners.get(key)?.delete(callback)}
 function subscribeStatus(cb){statusListeners.add(cb);cb(status,storageOK);return()=>statusListeners.delete(cb)}
 async function connect(id,cloud){
  const before=snapshot(),gen=++epoch,first=!authenticated,early=first?preAuth:{};
  authenticated=true;preAuth={};if(timer!==null)cancel(timer);timer=null;busy=false;ready=false;
  uid=id||null;adapter=uid?cloud:null;profile=load(uid);
  if(uid){profile.pending=mergeItems(profile.pending,early);profile.items=mergeItems(profile.items,profile.pending)}
  persist();notify(before);setStatus(uid?'loading':'guest');
  if(!uid||!adapter){if(uid)setStatus('local');return}
  try{
   const remote=await adapter.read(uid);if(gen!==epoch)return;
   const previous=snapshot();
   // An account with no prior settings may inherit this browser's guest presentation choices.
   // An existing account never imports another guest/device's choices.
   if(remote===null&&Object.keys(load(uid).items).every(k=>profile.pending[k])){
    profile.pending=mergeItems(profile.pending,load(null).items);
   }
   if(remote===null)profile.pending=mergeItems(profile.items,profile.pending);
   const remoteItems=remote===null?{}:cleanItems(remote);
   profile.items=mergeItems(remoteItems,profile.pending);
   for(const [k,v] of Object.entries(profile.pending))if(!newer(v,remoteItems[k]))delete profile.pending[k];
   // For first-time guest migration, remoteItems may be empty; retain all imported entries.
   persist();notify(previous);ready=true;setStatus(Object.keys(profile.pending).length?'saving':'synced');queue();
  }catch{if(gen===epoch)setStatus('local')}
 }
 async function flush(){
  if(!uid||!adapter||!ready||busy||!Object.keys(profile.pending).length)return;
  const gen=epoch,id=uid,patch=cleanItems(profile.pending);busy=true;setStatus('saving');
  try{
   const remote=cleanItems(await adapter.patch(id,patch));if(gen!==epoch)return;
   const before=snapshot();
   for(const [key,item] of Object.entries(patch))if(profile.pending[key]&&profile.pending[key].updated===item.updated&&profile.pending[key].stamp===item.stamp)delete profile.pending[key];
   profile.items=mergeItems(remote,profile.pending);persist();notify(before);setStatus(Object.keys(profile.pending).length?'saving':'synced');
  }catch{if(gen===epoch){ready=false;setStatus('local')}}
  finally{if(gen===epoch){busy=false;queue()}}
 }
 async function retry(){if(uid&&adapter&&!busy){if(ready&&Object.keys(profile.pending).length)return flush();return connect(uid,adapter)}}
 function external(key){
  if(key!==profileKey(uid))return;
  const before=snapshot(),loaded=load(uid);
  profile.items=mergeItems(profile.items,loaded.items);profile.pending=mergeItems(profile.pending,loaded.pending);
  notify(before);queue();
 }
 return {get,set,subscribe,subscribeStatus,connect,flush,retry,external};
}
