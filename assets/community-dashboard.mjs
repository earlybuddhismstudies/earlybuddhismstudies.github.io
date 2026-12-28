import {mountCommunityEditor} from './community-editor.mjs?v=1';
import {readEntries,saveEntries,parseIssueNumber,matchReceipt,receiptOf,fetchRecentIssues,fetchIssue,fetchReplies,statusOf,ISSUE_ROOT} from './community-contributions.mjs?v=1';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
function issueAnchor(number,label){
  const a=make('a',label);a.href=ISSUE_ROOT+number;a.target='_blank';a.rel='noopener noreferrer';return a;
}
function mountInbox(section,auth,onAuthStateChanged,loadInbox){
  const area=section.querySelector('#mc-inbox'),notice=area.querySelector('[role=status]'),list=area.querySelector('.mc-inbox-list'),refresh=area.querySelector('button');
  let generation=0,uid=null;
  const labels={pending:'Awaiting review','under-investigation':'Under investigation','awaiting-editorial-review':'Awaiting editorial decision',approved:'Approved — awaiting implementation',resolved:'Resolved','closed-without-change':'Closed without change'};
  async function check(){
    const id=uid,gen=++generation;list.replaceChildren();if(!id)return;
    const valid=()=>uid===id&&gen===generation&&auth.currentUser?.uid===id;
    refresh.disabled=true;notice.textContent='Checking your EBS submissions…';
    try{
      const service=await loadInbox(),items=await service.listContributions(id);
      if(!valid())return;
      notice.textContent=items.length>=200?'Showing up to 200 submissions.':items.length?'':'No contributions sent from this account yet.';
      for(const entry of items){
        const card=make('article','','mc-card'),top=make('div','','mc-card-top');
        top.append(make('h3',entry.title),make('span',labels[entry.status]??'Received','mc-badge'));card.append(top);
        if(entry.created)card.append(make('p',new Date(entry.created).toLocaleDateString(),'mc-meta'));
        if(entry.reply){const box=make('div','','mc-reply');box.append(make('h4','Editorial response'),make('p',entry.reply,'mc-reply-text'));card.append(box);}
        if(entry.status==='closed-without-change'&&entry.decisionNote)card.append(make('p',entry.decisionNote,'mc-reply-text'));
        list.append(card);
      }
    }catch{if(valid())notice.textContent='Your EBS inbox is temporarily unavailable. Please try Refresh submissions.';}
    finally{if(valid())refresh.disabled=false;}
  }
  refresh.onclick=check;
  onAuthStateChanged(auth,user=>{++generation;uid=user?.uid??null;list.replaceChildren();notice.textContent='';area.hidden=!uid;if(uid)void check();},()=>{++generation;uid=null;area.hidden=true;list.replaceChildren();notice.textContent='';});
}
export function mountContributions(section,auth,onAuthStateChanged,{loadInbox=()=>import('./community-inbox-cloud.mjs?v=2')}={}){
  if(!section||section.dataset.mounted)return;
  section.dataset.mounted='true';
  section.innerHTML='<h2>My Contributions</h2><p class="mc-intro">Contributions sent through Participate are saved to your EBS account and reviewed privately by the project.</p><div id="mc-inbox"><div class="mc-actions"><button type="button">Refresh submissions</button></div><p role="status" aria-live="polite"></p><div class="mc-inbox-list"></div></div><details><summary>Previously tracked public GitHub issues</summary><p class="mc-meta">Older public reports can still be followed on this device. These are separate from private EBS submissions.</p><div class="mc-actions"><button type="button" id="mc-refresh">Refresh status</button></div><p id="mc-status" role="status" aria-live="polite"></p><form id="mc-add"><label for="mc-number">Follow an existing EBS issue</label><div class="mc-add-row"><input id="mc-number" type="text" placeholder="Issue number or GitHub issue link" maxlength="250" required><button type="submit">Follow</button></div></form><div id="mc-list"></div></details>';
  const editor=make('section','','mc-editor');editor.hidden=true;editor.id='editorial-inbox';section.prepend(editor);
  mountCommunityEditor(editor,auth,onAuthStateChanged,loadInbox);
  mountInbox(section,auth,onAuthStateChanged,loadInbox);
  const list=section.querySelector('#mc-list'),notice=section.querySelector('#mc-status'),refresh=section.querySelector('#mc-refresh'),form=section.querySelector('#mc-add'),field=section.querySelector('#mc-number');
  let uid=null,epoch=0,entries=[],cache=new Map(),busy=false,activeNumber=null;
  const isCurrent=(id,gen)=>uid===id&&epoch===gen&&auth.currentUser?.uid===id;
  function show(message){notice.textContent=message}
  function key(e){return e.receipt||'issue-'+e.number}
  function render(){
    list.replaceChildren();
    if(!entries.length){list.append(make('p','No older public issues tracked on this device.','mc-empty'));return}
    for(const entry of entries){
      const k=key(entry),card=make('article','','mc-card'),data=cache.get(k),issue=data?.issue,replies=data?.replies??[];
      const top=make('div','','mc-card-top'),heading=make('h3',issue?.title||entry.title||'Contribution');
      top.append(heading,make('span',data?.error?'Status unavailable':!issue&&entry.number?'Linked — status not checked':statusOf(issue,replies),'mc-badge'));card.append(top);
      if(entry.category)card.append(make('p',entry.category,'mc-meta'));
      if(entry.receipt&&!entry.number)card.append(make('p','The report was prepared on EBS. Submit it on GitHub to complete it. If already submitted, it may not yet be linked here.','mc-meta'));
      if(data?.error)card.append(make('p',data.error,'mc-meta'));
      if(issue){
        card.append(make('p','GitHub issue #'+issue.number,'mc-meta'));
        if(replies.length){
          const reply=replies.at(-1),box=make('div','','mc-reply');
          box.append(make('h4','Latest EBS editorial response'),make('p',reply.text.replace(/^EBS review status:.*$/im,'').trim()||'Review status updated.','mc-reply-text'));
          if(reply.date)box.append(make('p',reply.date.slice(0,10),'mc-meta'));
          card.append(box);
        }else card.append(make('p','No marked EBS editorial response yet. The public issue contains the full discussion.','mc-meta'));
      }
      const actions=make('div','','mc-actions');
      if(entry.number)actions.append(issueAnchor(entry.number,'Open issue & follow up'));
      if(entry.number){const check=make('button','Check status');check.type='button';check.disabled=busy||activeNumber===entry.number;check.onclick=()=>loadOne(entry);actions.append(check)}
      const remove=make('button','Stop tracking');remove.type='button';remove.disabled=busy;remove.onclick=()=>{
        if(!uid)return;
        try{entries=readEntries(uid).filter(x=>key(x)!==k);saveEntries(uid,entries);cache.delete(k);render();show('Removed from this device. The public GitHub issue is unchanged.')}catch(e){show(e.message)}
      };actions.append(remove);card.append(actions);list.append(card);
    }
    refresh.disabled=busy;
  }
  async function loadOne(entry,gen=epoch,id=uid){
    if(!entry.number||!isCurrent(id,gen))return;
    activeNumber=entry.number;
    try{const issue=await fetchIssue(entry.number),replies=await fetchReplies(issue);if(isCurrent(id,gen))cache.set(key(entry),{issue,replies});}
    catch(e){if(isCurrent(id,gen))cache.set(key(entry),{error:e.message});}
    finally{if(isCurrent(id,gen)){activeNumber=null;render()}}
  }
  async function update(){
    if(!uid||busy)return;
    const id=uid,gen=epoch;busy=true;refresh.disabled=true;show('Checking public GitHub issues…');
    try{
      entries=readEntries(id);
      const pending=entries.filter(x=>x.receipt&&!x.number);
      if(pending.length){
        const issues=await fetchRecentIssues();
        if(!isCurrent(id,gen))return;
        const bindings=new Map(pending.map(e=>[e.receipt,matchReceipt(e,issues)]).filter(x=>x[1]).map(([r,i])=>[r,i.number]));
        const current=readEntries(id).map(e=>bindings.has(e.receipt)?{...e,number:bindings.get(e.receipt)}:e);
        saveEntries(id,current);entries=current;
      }
      if(!isCurrent(id,gen))return;
      render();
      // Keep public API use bounded. Older reports have an individual Check status action.
      for(const entry of entries.filter(e=>e.number).slice(0,5)){
        if(!isCurrent(id,gen))return;
        await loadOne(entry,gen,id);
      }
      if(isCurrent(id,gen))show('Status checked for the five newest linked issues, or fewer if available. Use Check status for older reports. GitHub discovery checks up to 300 recent issues; older issues can be followed by number.');
    }catch(e){if(isCurrent(id,gen))show(e.message);}
    finally{if(isCurrent(id,gen)){busy=false;render();refresh.disabled=false}}
  }
  refresh.onclick=update;
  form.onsubmit=async ev=>{
    ev.preventDefault();if(!uid||busy)return;
    const number=parseIssueNumber(field.value);if(!number){show('Enter a valid issue number or a link to this EBS repository.');return}
    const id=uid,gen=epoch;busy=true;render();show('Checking public issue…');
    try{
      const issue=await fetchIssue(number);if(!isCurrent(id,gen))return;
      entries=readEntries(id);
      if(!entries.some(x=>x.number===number)){
        const receipt=receiptOf(issue),existing=receipt&&entries.find(x=>x.receipt===receipt);
        if(existing)existing.number=number;else entries.unshift({number,receipt:null,title:issue.title,category:'Followed public issue',created:Date.now()});saveEntries(id,entries)
      }
      const entry=entries.find(x=>x.number===number);field.value='';show('Issue followed on this device.');
      await loadOne(entry,gen,id);
    }catch(e){if(isCurrent(id,gen))show(e.message)}
    finally{if(isCurrent(id,gen)){busy=false;render()}}
  };
  onAuthStateChanged(auth,user=>{
    ++epoch; uid=user?.uid??null; entries=[];cache.clear();busy=false;activeNumber=null;field.value='';list.replaceChildren();show('');section.hidden=!uid;
    if(!uid)return;
    try{entries=readEntries(uid);render();if(entries.length)update()}catch(e){show(e.message)}
  },()=>{++epoch;uid=null;list.replaceChildren();section.hidden=true;});
  window.addEventListener('storage',e=>{if(uid&&e.key==='ebs-community-v1:'+uid&&!busy){try{entries=readEntries(uid);render()}catch(error){show(error.message)}}});
}
