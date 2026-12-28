/* Device-local shortcut only. The encrypted document remains protected
   independently of whether a link is rendered. Never put owner IDs in source. */
export const WORKSPACE_MARKER='ebs-private-workspace-v1:';
export function watchOwnerWorkspaceShortcut(setVisible,{
  getStorage=()=>window.localStorage,
  loadAuth=()=>import('/assets/account-core.js?v=1'),
  events=window
}={}){
  let currentAuth=null,observedUid=null,ready=false,loading=false,subscribed=false,visible=false;
  setVisible(false);
  function publish(value){
    const next=!!value;
    if(next!==visible){visible=next;setVisible(next)}
  }
  function anyMarker(){
    try{
      const storage=getStorage();
      for(let i=0;i<storage.length;i++){
        const key=storage.key(i);
        if(key?.startsWith(WORKSPACE_MARKER)&&storage.getItem(key)==='1')return true;
      }
    }catch{}
    return false;
  }
  function apply(){
    try{
      const uid=currentAuth?.currentUser?.uid;
      publish(ready&&uid&&uid===observedUid&&getStorage().getItem(WORKSPACE_MARKER+uid)==='1');
    }catch{publish(false)}
  }
  function refresh(){
    if(!anyMarker()){publish(false);return}
    if(subscribed){apply();return}
    if(loading)return;
    loading=true;
    Promise.resolve().then(loadAuth).then(({auth,onAuthStateChanged})=>{
      currentAuth=auth;
      onAuthStateChanged(auth,user=>{
        observedUid=user?.uid??null;ready=true;apply();
      },()=>{
        observedUid=null;ready=false;publish(false);
      });
      subscribed=true;
    }).catch(()=>{
      ready=false;observedUid=null;publish(false);
    }).finally(()=>{loading=false});
  }
  events.addEventListener('storage',event=>{
    if(event.key===null||event.key?.startsWith(WORKSPACE_MARKER))refresh();
  });
  events.addEventListener('pageshow',refresh);
  events.addEventListener('ebs-owner-workspace-marker-ready',refresh);
  refresh();
}
