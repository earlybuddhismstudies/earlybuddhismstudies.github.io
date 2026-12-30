/* A navigation preference, not authorization. The private document stays
   encrypted and each device still needs its own unlock key. */
export const WORKSPACE_MARKER='ebs-private-workspace-v1:';
export function watchOwnerWorkspaceShortcut(setVisible,{
  getStorage=()=>window.localStorage,
  loadAuth=()=>import('/assets/account-core.js?v=1'),
  loadCloud=()=>import('/assets/owner-workspace-shortcut-cloud.mjs?v=1'),
  events=window
}={}){
  let auth=null,observedUid=null,ready=false,epoch=0,visible=false;
  setVisible(false);
  function publish(value){
    const next=!!value;
    if(next!==visible){visible=next;setVisible(next)}
  }
  function localMarker(uid){
    try{return getStorage().getItem(WORKSPACE_MARKER+uid)==='1'}catch{return false}
  }
  function refresh(){
    const uid=ready&&observedUid&&auth?.currentUser?.uid===observedUid?observedUid:null;
    const generation=++epoch;
    const active=()=>generation===epoch&&ready&&auth?.currentUser?.uid===uid&&observedUid===uid;
    if(!uid){publish(false);return}
    const local=localMarker(uid);
    // Previous successful local unlocks are immediately usable, even offline.
    publish(local);
    void Promise.resolve().then(loadCloud).then(async cloud=>{
      if(!active())return;
      let saved=false;
      try{saved=await cloud.hasWorkspaceShortcut(uid)}catch{}
      if(!active())return;
      if(saved){publish(true);return}
      if(localMarker(uid)){
        publish(true);
        // Migrate the old per-device link to a private per-account preference.
        try{await cloud.rememberWorkspaceShortcut(uid)}catch{}
      }else{
        // Reuse an existing server-provisioned owner role if present.
        // This is ONLY link visibility; no permissions are granted here.
        let owner=false;
        try{owner=await cloud.isCommunityOwner(uid)}catch{}
        if(active())publish(owner||localMarker(uid));
      }
    }).catch(()=>{if(active())publish(localMarker(uid))});
  }
  const authFailed=()=>{ready=false;observedUid=null;++epoch;publish(false)};
  Promise.resolve().then(loadAuth).then(({auth:instance,onAuthStateChanged})=>{
    auth=instance;
    onAuthStateChanged(auth,user=>{observedUid=user?.uid??null;ready=true;refresh()},authFailed);
  }).catch(authFailed);
  events.addEventListener('storage',event=>{
    if(event.key===null||event.key?.startsWith(WORKSPACE_MARKER))refresh();
  });
  events.addEventListener('pageshow',refresh);
  events.addEventListener('online',refresh);
  events.addEventListener('ebs-owner-workspace-marker-ready',refresh);
}
// The menu, account popup and account page share one observer per page.
let started=false,last=false;
const subscribers=new Set();
export function subscribeOwnerWorkspaceShortcut(callback){
  subscribers.add(callback);callback(last);
  if(!started){
    started=true;
    watchOwnerWorkspaceShortcut(value=>{last=value;for(const listener of subscribers)listener(value)});
  }
  return()=>subscribers.delete(callback);
}
