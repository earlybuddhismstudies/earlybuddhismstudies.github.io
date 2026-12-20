import {initializeApp} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
// Apply the common site subtitle to older study pages without rewriting their registers.
for (const header of document.querySelectorAll('body > header')) {
  for (const child of header.childNodes) {
    if (child.nodeType === Node.TEXT_NODE) child.textContent = child.textContent.replace(/EARLY BUDDHIST TEXTS/gi, 'EARLY BUDDHISM STUDIES');
  }
}

// Normalize display branding on older pages without changing URLs or study data.
const studyBranding = value => value
  .replace(/EARLY BUDDHISM WIKI\s*\/\s*EARLY BUDDHISM STUDIES/gi, 'EARLY BUDDHISM STUDIES')
  .replace(/EARLY BUDDHISM WIKI/g, 'EARLY BUDDHISM STUDIES')
  .replace(/Early Buddhism Wiki/g, 'Early Buddhism Studies')
  .replace(/Pāli Wiki|Pāli Concepts(?! Studies)/gi, 'Pāli Concept Studies')
  .replace(/Wiki home/gi, 'Home');
document.title = studyBranding(document.title);
for (const el of document.querySelectorAll('header, .brand, .side-link, .study-breadcrumb, .concept-eyebrow, footer, h1')) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) walker.currentNode.textContent = studyBranding(walker.currentNode.textContent);
}
const auth=getAuth(initializeApp({apiKey:"AIzaSyA_xC9EKnjYa5MO1Jr04mOUXPuiyYVbpTM",authDomain:"early-buddhism-studies.firebaseapp.com",projectId:"early-buddhism-studies",storageBucket:"early-buddhism-studies.firebasestorage.app",messagingSenderId:"971498238940",appId:"1:971498238940:web:156fc46f66d00a2e54d519"}));
const bar=document.createElement('div');bar.style.cssText='position:sticky;top:0;z-index:10000;display:flex;justify-content:flex-end;align-items:center;gap:12px;padding:8px 16px;background:var(--ebs-paper,#fffdf8);color:var(--ebs-muted,#72675b);border-bottom:1px solid var(--ebs-line,#e6dac8);font:14px system-ui;flex-wrap:wrap';
const status=document.createElement('span');status.setAttribute('role','status');status.textContent='Checking account…';const link=document.createElement('a');link.href='/account.html';link.textContent='Log in';link.hidden=true;const button=document.createElement('button');button.textContent='Log out';button.hidden=true;button.style.cssText='font:inherit;padding:6px 12px;border:1px solid var(--ebs-control-edge,#cdb594);border-radius:999px;background:var(--ebs-tint,#faf4e9);color:var(--ebs-ochre,#85512c);cursor:pointer';bar.append(status,link,button);bar.dataset.psAccount='';document.body.prepend(bar);window.dispatchEvent(new Event('ps-account-ready'));
onAuthStateChanged(auth,user=>{window.ebsLearningProfile=user?'account-'+user.uid:'guest';status.textContent=user?'Signed in · '+user.email:'Guest mode';link.hidden=!!user;button.hidden=!user},()=>{status.textContent='Account service unavailable'});
export async function logoutStudyAccount(){button.disabled=true;try{const id=auth.currentUser?.uid;await signOut(auth);if(id)try{localStorage.removeItem('dhp-vocab-account-'+id)}catch(e){} }catch(e){status.textContent='Logout failed. Please retry.'}finally{button.disabled=false}}
button.onclick=logoutStudyAccount;

if(document.querySelector('.audio-pending[data-verse]'))import('./private-audio.js?v=4').then(m=>m.initPrivateAudio(auth)).catch(()=>{});

if(document.querySelector('#passage .word,.word-disclosure'))import('./shared-vocabulary.js?v=2').then(m=>m.initSharedVocabulary(auth)).catch(console.warn);

/* Mount the shared navigation once; safe when another page script also requests it. */
import('/assets/site-navigation.js?v=lotus-ink2').catch(()=>{});
