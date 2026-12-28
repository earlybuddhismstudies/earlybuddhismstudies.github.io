import {reviewLabels,safeStudyURL} from './community-review-policy.mjs?v=1';
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
const groups=[
 ['decision','Needs your decision','These visitor contributions require your approval before implementation.'],
 ['owner','Your direct requests','Your own authenticated requests are handled without an additional editorial approval.'],
 ['approved','Approved for implementation','You have authorized these proposals; they remain open until the work is actually verified.'],
 ['visitor','Visitor submissions','Routine, independently verified corrections may be handled directly. Other proposals are reviewed first.']
];
export function mountCommunityEditor(section,auth,onAuthStateChanged,loadInbox){
 let uid=null,epoch=0;
 const title=make('h2','Participate · Editorial inbox');
 const intro=make('p','Private to the project owner. A submission is not a published finding.','mc-intro');
 const refresh=make('button','Refresh editorial inbox');refresh.type='button';
 const notice=make('p','','mc-meta');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
 const list=make('div','','mc-editor-list');
 section.replaceChildren(title,intro,refresh,notice,list);section.hidden=true;
 const active=(id,gen)=>uid===id&&epoch===gen&&auth.currentUser?.uid===id;
 function render(items,id,gen,service){
  list.replaceChildren();
  for(const [lane,label,description] of groups){
   const entries=items.filter(x=>x.lane===lane),group=make('section','','mc-editor-group');
   group.append(make('h3',label+' ('+entries.length+')'),make('p',description,'mc-meta'));
   for(const entry of entries){
    const card=make('article','','mc-card'),head=make('div','','mc-card-top');
    head.append(make('h4',entry.title),make('span',reviewLabels[entry.status]??'Review required','mc-badge'));card.append(head);
    if(entry.created)card.append(make('p',new Date(entry.created).toLocaleDateString()+' · '+entry.category,'mc-meta'));
    const url=safeStudyURL(entry.page);
    if(url){const a=make('a','Read the related EBS page');a.href=url;card.append(a);}
    if(entry.quote)card.append(make('blockquote',entry.quote));
    card.append(make('p',entry.message,'mc-reply-text'));
    if(entry.reply){const box=make('div','','mc-reply');box.append(make('h4','Editorial assessment'),make('p',entry.reply,'mc-reply-text'));card.append(box);}
    if(entry.decisionNote)card.append(make('p','Decision note: '+entry.decisionNote,'mc-meta'));
    if(lane==='decision'){
     const form=make('div','','mc-editor-decision'),label=make('label','Decision note (optional)'),note=make('textarea');note.maxLength=1000;note.rows=2;label.append(note);form.append(label);
     const actions=make('div','','mc-actions'),approve=make('button','Approve for implementation'),decline=make('button','Decline');
     approve.type=decline.type='button';actions.append(approve,decline);form.append(actions);card.append(form);
     const decide=async decision=>{
      if(!active(id,gen)||approve.disabled)return;
      approve.disabled=decline.disabled=true;
      notice.textContent='Saving your decision…';
      try{
       await service.recordOwnerDecision(id,entry.receipt,decision,note.value);
       if(active(id,gen)){notice.textContent=decision==='approve'?'Approved. Waiting for verified implementation.':'Closed without change.';await check();}
      }catch{if(active(id,gen)){notice.textContent='The decision could not be saved. Refresh and retry.';approve.disabled=decline.disabled=false;}}
     };
     approve.onclick=()=>decide('approve');decline.onclick=()=>decide('decline');
    }
    group.append(card);
   }
   list.append(group);
  }
 }
 async function check(){
  const id=uid,gen=++epoch;
  list.replaceChildren();section.hidden=true;notice.textContent='';if(!id)return;
  try{
   const service=await loadInbox();
   if(!active(id,gen)||typeof service.isCommunityOwner!=='function'||!await service.isCommunityOwner(id)||!active(id,gen))return;
   section.hidden=false;refresh.disabled=true;notice.textContent='Checking the private editorial inbox…';
   const items=await service.listEditorialContributions(id);
   if(!active(id,gen))return;
   render(items,id,gen,service);
   notice.textContent=items.length>=200?'Showing up to 200 open contributions. Refresh after handling a batch.':items.length?'':'No open contributions in the private inbox.';
  }catch{if(active(id,gen)&&!section.hidden)notice.textContent='The editorial inbox could not be checked. Refresh and try again.';}
  finally{if(active(id,gen))refresh.disabled=false;}
 }
 refresh.onclick=check;
 onAuthStateChanged(auth,user=>{++epoch;uid=user?.uid??null;section.hidden=true;list.replaceChildren();notice.textContent='';if(uid)void check();},()=>{++epoch;uid=null;section.hidden=true;list.replaceChildren();notice.textContent='';});
}
