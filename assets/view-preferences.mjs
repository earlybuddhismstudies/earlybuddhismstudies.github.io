import {createPreferences} from './view-preferences-core.mjs?v=1';
let storage;try{storage=window.localStorage}catch{}
export const preferences=createPreferences({storage});
window.addEventListener('storage',e=>preferences.external(e.key));
window.addEventListener('online',()=>{void preferences.retry()});
let lastVisible=Date.now();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastVisible>60000){lastVisible=Date.now();void preferences.retry()}});
import('./view-preferences-cloud.mjs?v=1').then(m=>m.connectPreferences(preferences)).catch(()=>{});
export function bindPreference(key,apply){return preferences.subscribe(key,apply)}
export function savePreference(key,value){return preferences.set(key,value)}
export function mountPreferenceStatus(element){
 return preferences.subscribeStatus((status,localOK)=>{
  const labels={guest:'Display settings saved on this browser.',loading:'Loading account display settings…',saving:'Saving display settings to your account…',synced:'Display settings synced to your account.',local:'Account settings sync unavailable; changes stay on this browser until sync is restored.'};
  element.textContent=localOK?labels[status]:(status==='synced'?'Display settings synced to your account. Local storage unavailable.':'Browser storage unavailable. Settings may be lost unless account sync succeeds.');
 });
}
