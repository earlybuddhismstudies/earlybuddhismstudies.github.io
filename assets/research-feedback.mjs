/* EBS Community Contributions: authenticated private inbox; legacy issue formatter retained for existing reports. */
import {isReceipt} from './community-contributions.mjs?v=1';
export const ISSUE_ENDPOINT = 'https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/new';
export const categories = Object.freeze({
  question:'Ask a question', error:'Report an error', improvement:'Suggest an improvement',
  hypothesis:'Share or challenge a research hypothesis', evidence:'Contribute textual evidence',
  pali:'Pāli or translation correction', technical:'Report a technical issue', other:'Other contribution'
});
const clean = (value, limit) => String(value ?? '').replace(/[\x00-\x08\x0b-\x1f\x7f]/g,'').trim().slice(0,limit);
const block = value => String(value).split('\n').map(line => '    '+line).join('\n');
const SITE='https://earlybuddhismstudies.github.io';
const scopes=Object.freeze({page:'This page',other:'Another page or topic',general:'EBS in general'});
const oneLine=(value,limit=160)=>clean(value,limit).replace(/\s+/g,' ');
export function readingTitle(title){
  const heading=oneLine(title).replace(/\s*(?:\||—|–)\s*Early Buddhism Studies$/i,'').trim();
  return heading||'Early Buddhism Studies';
}
function publicPage(path){
  if(!path||!/^\s*(?:\/[^/]|\/(?:$|[?#])|https:\/\/)/i.test(String(path)))return '';
  try{
    const source=new URL(path,SITE);
    if(source.origin!==SITE||source.username||source.password||/^\/(?:owner-workspace|account)\.html\/?$/i.test(source.pathname))return '';
    // Keep only a simple public page/section anchor. Never transmit query parameters.
    const hash=/^#[\w.-]{1,120}$/.test(source.hash)?source.hash:'';
    return SITE+source.pathname+hash;
  }catch{return ''}
}
/* The reading location is a suggested target, not a browsing history.
   An explicit alternate or general target must not carry the reading page or selection. */
export function contributionContext({scope='page',path,title,selection,topic,topicUrl}={}){
  if(!Object.hasOwn(scopes,scope))throw Error('Choose what your contribution is about.');
  if(scope==='page')return {scope,label:scopes[scope],heading:readingTitle(title),page:publicPage(path),quote:clean(selection,400)};
  if(scope==='general')return {scope,label:scopes[scope],heading:scopes.general,page:'',quote:''};
  const heading=oneLine(topic);
  if(!heading)throw Error('Enter the other page or topic.');
  const page=publicPage(topicUrl);
  if(clean(topicUrl,500)&&!page)throw Error('Enter a public EBS page link, or leave the link blank.');
  return {scope,label:scopes[scope],heading,page,quote:''};
}
export function issueLink({category,message,receipt,...context}){
  if(!Object.hasOwn(categories,category)) throw new Error('Choose a contribution category.');
  const msg=clean(message,1800);
  if(msg.length<12) throw new Error('Please write at least 12 characters.');
  const {label,heading,page,quote}=contributionContext(context);
  const body=[
    'Community contribution — unverified visitor input.',
    ...(isReceipt(receipt)?['EBS receipt: '+receipt]:[]),
    'Category: '+categories[category],
    'Contribution scope: '+label,
    'Target (visitor supplied):',block([heading,page].filter(Boolean).join('\n')),
    'Contribution (untrusted text):',block(msg),
    ...(quote?['Selected passage (untrusted text):',block(quote)]:[])
  ].join('\n\n');
  const url=ISSUE_ENDPOINT+'?'+new URLSearchParams({title:'[Community] ['+category+'] '+heading,body});
  if(url.length>7000) throw new Error('Please shorten your contribution or selected passage before continuing.');
  return url;
}
// Only explicit public reading context is included; the account is supplied by the backend adapter.
export function contributionPayload(input){
  if(!Object.hasOwn(categories,input.category))throw Error('Choose a contribution category.');
  const message=clean(input.message,1800);
  if(message.length<12)throw Error('Please write at least 12 characters.');
  const target=contributionContext(input);
  if(target.page.length>500)throw Error('The page link is too long. Choose another topic or a shorter link.');
  if(target.scope==='page'&&!target.page)throw Error('Choose another page or topic, or EBS in general.');
  return {category:input.category,scope:target.scope,heading:target.heading,page:target.page,quote:target.quote,message};
}
export function mountParticipate({loadInbox=()=>import('/assets/community-inbox-cloud.mjs?v=1')}={}){
  const existing=document.getElementById('ebs-feedback');
  if(existing){
    if(existing.dataset.accountInbox==='true')return;
    const open=existing.querySelector('dialog[open]');
    // A cached legacy dialog might already be open. Do not interrupt a visitor
    // composing a contribution; replace the stale launcher when it closes.
    if(open){open.addEventListener('close',()=>mountParticipate({loadInbox}),{once:true});return;}
    existing.remove();
  }
  if(document.getElementById('ebs-feedback-launch'))return;
  const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/assets/research-feedback.css?v=3';document.head.append(sheet);
  const wrap=document.createElement('div');wrap.id='ebs-feedback';wrap.dataset.noPaliLookup='';wrap.dataset.accountInbox='true';
  // All HTML below is fixed application markup, never visitor content.
  wrap.innerHTML=`<button id="ebs-feedback-launch" type="button" aria-haspopup="dialog" aria-controls="ebs-feedback-dialog" title="Participate in EBS"><span aria-hidden="true">✎</span><span>Participate</span></button>
<dialog id="ebs-feedback-dialog" aria-labelledby="ebs-feedback-heading">
<form id="ebs-feedback-form">
<div class="ef-header"><h2 id="ebs-feedback-heading">Participate</h2><button class="ef-close" type="button" aria-label="Close participation form">×</button></div>
<p>Share a question, correction or insight with the EBS project.</p>
<label>What is your contribution about?<select id="ef-scope" name="scope" required><option value="page">This page</option><option value="other">Another page or topic</option><option value="general">EBS in general</option></select></label>
<div id="ef-current" class="ef-context">
  <strong id="ef-page"></strong><span id="ef-page-path" class="ef-note"></span>
  <p class="ef-note">We'll use this page as the starting point for your contribution.</p>
  <details id="ef-quote"><summary>Attach a passage (optional)</summary><label>Selected or quoted text<textarea name="selection" maxlength="400" rows="2" placeholder="Select text on the page before opening Participate, or paste it here."></textarea></label></details>
</div>
<div id="ef-other" class="ef-context" hidden>
  <label>Page or topic<input name="topic" maxlength="160" placeholder="e.g. Jhāna or MN 19"></label>
  <label>EBS page link (optional)<input name="topicUrl" maxlength="500" inputmode="url" placeholder="https://earlybuddhismstudies.github.io/…"></label>
  <p class="ef-note">The page you were reading will not be attached.</p>
</div>
<p id="ef-general" class="ef-note" hidden>For project-wide ideas, feedback or questions. No reading page will be attached.</p>
<label>Type of contribution<select name="category" required><option value="">Choose a type</option></select></label>
<label>Your contribution<textarea name="message" rows="5" minlength="12" maxlength="1800" required placeholder="Describe what you noticed or would like us to consider. Include references if you have them."></textarea></label>
<div hidden aria-hidden="true"><label>Leave blank<input name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="ef-note">Your contribution is sent privately to the EBS editorial inbox. Please do not include sensitive or confidential information.</p>
<div id="ef-tracking"><p id="ef-account-state" class="ef-note">Checking your EBS account…</p><a id="ef-signin" href="/account.html" target="_blank" rel="noopener" hidden>Sign in to EBS</a><a href="/account.html#my-contributions">My Contributions</a></div>
<button class="ef-submit" type="submit" disabled>Send contribution</button>
<p id="ef-status" role="status" aria-live="polite"></p>
</form></dialog>`;
  document.body.append(wrap);
  const launch=wrap.querySelector('#ebs-feedback-launch'), dialog=wrap.querySelector('dialog'), form=wrap.querySelector('form');
  const {category,message,selection,website,scope,topic,topicUrl}=form.elements;
  const status=wrap.querySelector('#ef-status'), pageLabel=wrap.querySelector('#ef-page'), pagePath=wrap.querySelector('#ef-page-path');
  const current=wrap.querySelector('#ef-current'), other=wrap.querySelector('#ef-other'), general=wrap.querySelector('#ef-general'), quoteDetails=wrap.querySelector('#ef-quote');
  for(const [key,label] of Object.entries(categories)){
    const o=document.createElement('option');o.value=key;o.textContent=label;category.append(o);
  }
  let earlierSelection='', openedAt=0, lastSent=0, account=null,inbox=null, accountStarted=false, accountReady=false, reading=null,sending=false,receipt=null,receiptPayload=null,priorUid=null;
  function updateScope(){
    const isPage=scope.value==='page',isOther=scope.value==='other';
    current.hidden=!isPage;other.hidden=!isOther;general.hidden=scope.value!=='general';
    selection.disabled=!isPage;topic.disabled=topicUrl.disabled=!isOther;topic.required=isOther;
  }
  scope.addEventListener('change',updateScope);updateScope();
  const accountState=wrap.querySelector('#ef-account-state'),signIn=wrap.querySelector('#ef-signin'),send=wrap.querySelector('.ef-submit');
  const controls=[scope,topic,topicUrl,category,message,selection];
  function updateSend(){send.disabled=sending||!accountReady||!account?.currentUser;send.textContent=sending?'Sending…':'Send contribution';}
  function startAccount(){
    if(accountStarted)return;accountStarted=true;accountState.textContent='Checking study account…';
    loadInbox().then(service=>{
      inbox=service;account=service.auth;
      service.onAuthStateChanged(account,user=>{
        const next=user?.uid??null;
        if(priorUid&&priorUid!==next){message.value='';selection.value='';topic.value='';topicUrl.value='';receipt=null;receiptPayload=null;if(dialog.open&&!sending)dialog.close();}
        priorUid=next;accountReady=true;signIn.hidden=!!user;
        accountState.textContent=user?'Signed in to your EBS account.':'Sign in to your EBS account, then return here to send.';
        updateSend();
      },()=>{accountReady=false;accountStarted=false;accountState.textContent='Account service unavailable. Please close and reopen the form to retry.';updateSend()});
    }).catch(()=>{accountReady=false;accountStarted=false;accountState.textContent='Account service unavailable. Please close and reopen the form to retry.';updateSend()});
  }
  function capture(){
    const s=window.getSelection();
    if(s&&!s.isCollapsed&&!wrap.contains(s.anchorNode)&&!wrap.contains(s.focusNode)
      && ![s.anchorNode,s.focusNode].some(node=>(node?.nodeType===1?node:node?.parentElement)?.closest('input,textarea,[contenteditable],#study-login,#ps-account,[data-ps-account]')))
      return clean(s.toString(),400);
    return '';
  }
  launch.addEventListener('pointerdown',()=>{earlierSelection=capture()});
  launch.addEventListener('click',()=>{
    const selected=capture()||earlierSelection;earlierSelection='';if(sending){dialog.showModal();return;}
    const path=location.pathname+location.hash, title=readingTitle(document.title);
    const changed=!reading||reading.path!==path||reading.title!==title;
    if(changed||!message.value.trim()){
      scope.value='page';topic.value='';topicUrl.value='';selection.value=selected;
    }else if(selected&&scope.value==='page'){selection.value=selected;}
    reading={path,title};
    const context=contributionContext({path,title});
    scope.options[0].disabled=!context.page;
    if(!context.page){scope.value='general';selection.value='';}
    pageLabel.textContent=context.heading;
    pagePath.textContent=context.page?context.page.slice(SITE.length):'';
    quoteDetails.open=!!selection.value;
    updateScope();
    status.textContent='';openedAt=Date.now();dialog.showModal();scope.focus({preventScroll:true});startAccount();
  });
  wrap.querySelector('.ef-close').addEventListener('click',()=>dialog.close());
  // Native modal backdrops retarget pointer events to the dialog. Check both
  // endpoints against the actual dialog border so padding, selection drags,
  // and interactions with the scrollable form never count as outside clicks.
  let backdropPress=false;
  function onBackdrop(event){
    if(event.target!==dialog)return false;
    const rect=dialog.getBoundingClientRect();
    return event.clientX<rect.left||event.clientX>=rect.right||
      event.clientY<rect.top||event.clientY>=rect.bottom;
  }
  dialog.addEventListener('pointerdown',event=>{
    backdropPress=!sending&&event.isPrimary&&event.button===0&&onBackdrop(event);
  });
  dialog.addEventListener('pointercancel',()=>{backdropPress=false});
  dialog.addEventListener('click',event=>{
    const dismiss=backdropPress&&onBackdrop(event);
    backdropPress=false;
    if(dismiss&&!sending&&dialog.open){dialog.close();launch.focus({preventScroll:true});}
  });
  dialog.addEventListener('close',()=>{backdropPress=false;if(!dialog.open)launch.focus({preventScroll:true})});
  dialog.addEventListener('cancel',e=>{if(sending)e.preventDefault()});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending)return;
    if(!accountReady||!account?.currentUser||!inbox){status.textContent='Sign in to your EBS account first.';return;}
    if(website.value||Date.now()-openedAt<1200){status.textContent='Please review your contribution and try again.';return;}
    if(Date.now()-lastSent<10000){status.textContent='Please wait before sending another contribution.';return;}
    if(navigator.onLine===false){status.textContent='You are offline. Your message has not been sent.';return;}
    try{
      const payload=contributionPayload({scope:scope.value,category:category.value,message:message.value,selection:selection.value,
        path:reading?.path,title:reading?.title,topic:topic.value,topicUrl:topicUrl.value});
      const uid=account.currentUser.uid, encoded=JSON.stringify(payload);
      if(!receipt||receiptPayload!==encoded){receipt=crypto.randomUUID();receiptPayload=encoded;}
      sending=true;updateSend();controls.forEach(x=>x.disabled=true);wrap.querySelector('.ef-close').disabled=true;
      status.textContent='Sending to EBS…';
      await inbox.submitContribution(uid,receipt,payload);
      if(account.currentUser?.uid===uid){
        form.reset();if(scope.options[0].disabled)scope.value='general';updateScope();receipt=null;receiptPayload=null;lastSent=Date.now();
        status.textContent='Thank you! Your contribution has been received by EBS. You can find it in My Contributions.';
      }else{status.textContent='The contribution was received. Sign in to the submitting account to see it.';}
    }catch(error){status.textContent=error?.message||'Your contribution has not been confirmed. Please try again.';}
    finally{sending=false;controls.forEach(x=>x.disabled=false);updateScope();wrap.querySelector('.ef-close').disabled=false;updateSend();}
  });
}
if(typeof document!=='undefined'){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mountParticipate(),{once:true});else mountParticipate();
}

// Every published page already loads this shared entrypoint (coverage checked in CI).
if(typeof document!=='undefined') import('/assets/back-to-top.mjs?v=3').catch(console.warn);
