/* EBS Community Contributions: no credentials, no AI calls, native GitHub issue confirmation. */
import {isReceipt,rememberPrepared} from './community-contributions.mjs?v=1';
export const ISSUE_ENDPOINT = 'https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/new';
export const categories = Object.freeze({
  error:'Report an error', improvement:'Suggest an improvement',
  hypothesis:'Share or challenge a research hypothesis', evidence:'Contribute textual evidence',
  pali:'Pāli or translation correction', technical:'Report a technical issue', other:'Other contribution'
});
const clean = (value, limit) => String(value ?? '').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'').trim().slice(0,limit);
const block = value => String(value).split('\n').map(line => '    '+line).join('\n');
export function issueLink({category,message,path,title,selection,receipt}){
  if(!Object.hasOwn(categories,category)) throw new Error('Choose a contribution category.');
  const msg=clean(message,1800);
  if(msg.length<12) throw new Error('Please write at least 12 characters.');
  // Never transmit query parameters, arbitrary origins or account identifiers.
  const source=new URL(path,'https://earlybuddhismstudies.github.io');
  const hash=/^#[\w.-]{1,120}$/.test(source.hash)?source.hash:'';
  const page='https://earlybuddhismstudies.github.io'+source.pathname+hash;
  const heading=clean(title,160).replace(/\s+/g,' ');
  const quote=clean(selection,400);
  const body=[
    'Community contribution — unverified visitor input.',
    ...(isReceipt(receipt)?['EBS receipt: '+receipt]:[]),
    'Category: '+categories[category],
    'Page context (visitor supplied):',block(page+'\n'+heading),
    'Contribution (untrusted text):',block(msg),
    ...(quote?['Selected passage (untrusted text):',block(quote)]:[])
  ].join('\n\n');
  const url=ISSUE_ENDPOINT+'?'+new URLSearchParams({title:'[Community] ['+category+'] '+(heading||'EBS'),body});
  if(url.length>7000) throw new Error('Please shorten your contribution or selected passage before continuing.');
  return url;
}
function mount(){
  const existing=document.getElementById('ebs-feedback');
  if(existing){if(existing.querySelector('#ef-tracking')||existing.querySelector('dialog[open]'))return;existing.remove();}
  if(document.getElementById('ebs-feedback-launch'))return;
  const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/assets/research-feedback.css?v=2';document.head.append(sheet);
  const wrap=document.createElement('div');wrap.id='ebs-feedback';wrap.dataset.noPaliLookup='';
  // All HTML below is fixed application markup, never visitor content.
  wrap.innerHTML=`<button id="ebs-feedback-launch" type="button" aria-haspopup="dialog" aria-controls="ebs-feedback-dialog" title="Participate in EBS"><span aria-hidden="true">✎</span><span>Participate</span></button>
<dialog id="ebs-feedback-dialog" aria-labelledby="ebs-feedback-heading">
<form id="ebs-feedback-form">
<div class="ef-header"><h2 id="ebs-feedback-heading">Participate</h2><button class="ef-close" type="button" aria-label="Close participation form">×</button></div>
<p>Ask a question, share an interpretation or contribute textual evidence.</p>
<label>Category<select name="category" required><option value="">Choose a category</option></select></label>
<label>Your contribution<textarea name="message" rows="5" minlength="12" maxlength="1800" required placeholder="Include sutta references where possible."></textarea></label>
<div class="ef-context"><strong>Current page</strong><span id="ef-page"></span><label>Selected text (optional)<textarea name="selection" maxlength="400" rows="2"></textarea></label></div>
<div hidden aria-hidden="true"><label>Leave blank<input name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="ef-note">Contributions are public on GitHub. Do not include personal or confidential information. A GitHub account is required; you will review and submit your contribution there.</p>
<div id="ef-tracking"><a href="/account.html#my-contributions">My Contributions &amp; study account</a><p id="ef-account-state" class="ef-note"></p><label hidden id="ef-track-label"><input type="checkbox" name="track" checked> Track this contribution in My Contributions (this device)</label></div>
<button class="ef-submit" type="submit">Continue to GitHub</button>
<p id="ef-status" role="status" aria-live="polite"></p>
</form></dialog>`;
  document.body.append(wrap);
  const launch=wrap.querySelector('#ebs-feedback-launch'), dialog=wrap.querySelector('dialog'), form=wrap.querySelector('form');
  const {category,message,selection,website,track}=form.elements;
  const status=wrap.querySelector('#ef-status'), pageLabel=wrap.querySelector('#ef-page');
  for(const [key,label] of Object.entries(categories)){
    const o=document.createElement('option');o.value=key;o.textContent=label;category.append(o);
  }
  let earlierSelection='', openedAt=0, lastPrepared=0, account=null, accountStarted=false, accountReady=false;
  const accountState=wrap.querySelector('#ef-account-state'),trackLabel=wrap.querySelector('#ef-track-label');
  function startAccount(){
    if(accountStarted)return;accountStarted=true;accountState.textContent='Checking study account…';
    import('/assets/account-core.js?v=1').then(({auth,onAuthStateChanged})=>{
      account=auth;
      onAuthStateChanged(auth,user=>{
        accountReady=true;trackLabel.hidden=!user;
        accountState.textContent=user?'Signed in. Tracking uses a random public receipt, not your account ID.':'Sign in to your EBS study account if you want to track this contribution.';
      },()=>{accountReady=true;accountState.textContent='Account service unavailable; you can still continue to GitHub.'});
    }).catch(()=>{accountReady=true;accountState.textContent='Account service unavailable; you can still continue to GitHub.'});
  }
  function capture(){
    const s=window.getSelection();
    if(s&&!s.isCollapsed&&!wrap.contains(s.anchorNode)&&!wrap.contains(s.focusNode)
      && !s.anchorNode?.parentElement?.closest('input,textarea,[contenteditable],#study-login,#ps-account,[data-ps-account]'))
      earlierSelection=clean(s.toString(),400);
  }
  launch.addEventListener('pointerdown',capture);
  launch.addEventListener('click',()=>{
    capture(); selection.value=earlierSelection; earlierSelection='';
    pageLabel.textContent=document.title+' · '+location.pathname;
    status.textContent='';openedAt=Date.now();dialog.showModal();category.focus();startAccount();
  });
  wrap.querySelector('.ef-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>launch.focus());
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(website.value||Date.now()-openedAt<1200){status.textContent='Please review your contribution and try again.';return;}
    if(Date.now()-lastPrepared<10000){status.textContent='Please wait before preparing another contribution.';return;}
    try{
      const uid=accountReady&&track.checked?account?.currentUser?.uid:null;
      const receipt=uid&&typeof crypto.randomUUID==='function'?crypto.randomUUID():null;
      const url=issueLink({category:category.value,message:message.value,selection:selection.value,path:location.pathname+location.hash,title:document.title,receipt});
      let tracking='';
      if(receipt){try{rememberPrepared(uid,{receipt,title:document.title,category:categories[category.value],created:Date.now()});tracking=' The receipt is saved in My Contributions on this device.'}catch{tracking=' Tracking could not be saved on this device; you may follow the public issue by number.'}}
      else if(!accountReady)tracking=' Study-account tracking was not ready; you may follow the public issue by number.';
      // User explicitly chooses to open GitHub. Only GitHub can confirm receipt.
      const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
      link.click();lastPrepared=Date.now();
      status.textContent='Thank you for preparing your contribution. Please select Submit new issue on GitHub to send it for review. Your contribution has not yet been submitted here.'+tracking;
    }catch(error){status.textContent=error.message;}
  });
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
}

// Every published page already loads this shared entrypoint (coverage checked in CI).
if(typeof document!=='undefined') import('/assets/back-to-top.mjs?v=2').catch(console.warn);
