import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
// Apply the common site subtitle to older study pages without rewriting their registers.
for (const header of document.querySelectorAll('body > header')) {
  for (const child of header.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) child.textContent = child.textContent.replace(/EARLY BUDDHIST TEXTS/gi, 'EARLY BUDDHISM STUDIES');
  }
}
const auth=getAuth(initializeApp({apiKey:"AIzaSyCSs7FulDDcRZHBNkJbLg32M0liNkHPglI",authDomain:"early-buddhism-wiki.firebaseapp.com",projectId:"early-buddhism-wiki",storageBucket:"early-buddhism-wiki.firebasestorage.app",messagingSenderId:"964303535912",appId:"1:964303535912:web:16d40c6b0b5b45c8e51a1d"}));
const bar=document.createElement('div');bar.style.cssText='position:sticky;top:0;z-index:10000;display:flex;justify-content:flex-end;align-items:center;gap:12px;padding:8px 16px;background:#fffdf8;color:#304c3d;border-bottom:1px solid #ddd7c8;font:14px system-ui;flex-wrap:wrap';
const status=document.createElement('span');status.setAttribute('role','status');status.textContent='Checking account…';const link=document.createElement('a');link.href='/dhammapada-vocabulary.html#accountpanel';link.textContent='Log in';link.hidden=true;const button=document.createElement('button');button.textContent='Log out';button.hidden=true;button.style.cssText='font:inherit;padding:6px 12px;border:1px solid #aebda8;border-radius:8px;background:#fffdf8;color:#304c3d;cursor:pointer';bar.append(status,link,button);document.body.prepend(bar);
onAuthStateChanged(auth,user=>{status.textContent=user?'Signed in · '+user.email:'Guest mode';link.hidden=!!user;button.hidden=!user},()=>{status.textContent='Account service unavailable'});
button.onclick=async()=>{button.disabled=true;try{const id=auth.currentUser?.uid;await signOut(auth);if(id)try{localStorage.removeItem('dhp-vocab-account-'+id)}catch(e){} }catch(e){status.textContent='Logout failed. Please retry.'}finally{button.disabled=false}};

if(document.querySelector('.audio-pending[data-verse]'))import('./private-audio.js?v=4').then(m=>m.initPrivateAudio(auth)).catch(()=>{});
