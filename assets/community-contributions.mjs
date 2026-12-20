/* Per-account, device-local receipts. Public GitHub reads only; no auth token or account data leaves EBS. */
export const ISSUE_ROOT='https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/';
const API='https://api.github.com/repos/earlybuddhismstudies/earlybuddhismstudies.github.io/issues';
const PREFIX='ebs-community-v1:';
export const isReceipt=x=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
export const validNumber=x=>Number.isSafeInteger(x)&&x>0;
export function parseIssueNumber(value){
  const raw=String(value).trim();
  if(/^\d+$/.test(raw)){const n=Number(raw);return validNumber(n)?n:null}
  try{
    const u=new URL(raw);
    if(u.origin!=='https://github.com'||u.search||u.hash)return null;
    const m=/^\/earlybuddhismstudies\/earlybuddhismstudies\.github\.io\/issues\/(\d+)\/?$/.exec(u.pathname);
    return m&&validNumber(Number(m[1]))?Number(m[1]):null;
  }catch{return null}
}
function normalize(x){
  if(!x||typeof x!=='object'||!isReceipt(x.receipt)&&!validNumber(x.number))return null;
  return {receipt:isReceipt(x.receipt)?x.receipt:null,number:validNumber(x.number)?x.number:null,
    title:String(x.title??'Contribution').slice(0,200),category:String(x.category??'').slice(0,80),
    created:Number.isFinite(x.created)?x.created:0};
}
export function readEntries(uid, storage=globalThis.localStorage){
  if(!uid)return [];
  const raw=storage.getItem(PREFIX+uid);
  if(!raw)return [];
  const data=JSON.parse(raw);
  if(!Array.isArray(data))throw Error('Saved contribution data is not readable.');
  return data.map(normalize).filter(Boolean).slice(0,100);
}
export function saveEntries(uid,entries, storage=globalThis.localStorage){
  if(!uid)throw Error('Sign in before tracking contributions.');
  if(entries.length>100)throw Error('Remove an older tracked item before adding another.');
  storage.setItem(PREFIX+uid,JSON.stringify(entries.map(normalize).filter(Boolean)));
}
export function rememberPrepared(uid,entry,storage=globalThis.localStorage){
  const entries=readEntries(uid,storage);
  if(!isReceipt(entry.receipt))throw Error('Invalid contribution receipt.');
  if(entries.some(x=>x.receipt===entry.receipt))return;
  saveEntries(uid,[normalize(entry),...entries],storage);
}
export function receiptOf(issue){
  if(!issue||issue.pull_request||typeof issue.title!=='string'||!issue.title.startsWith('[Community] '))return null;
  // Match exactly the fixed standalone line, not the indented visitor input.
  const matches=[...String(issue.body??'').matchAll(/^EBS receipt: ([0-9a-f-]{36})$/gm)];
  return matches.length===1&&isReceipt(matches[0][1])?matches[0][1]:null;
}
export function isContribution(issue){
  return !!issue&&!issue.pull_request&&validNumber(issue.number)&&/^\[(Community|Vocabulary)\](?: |$)/.test(String(issue.title??''));
}
export function matchReceipt(entry,issues){
  if(!isReceipt(entry.receipt))return null;
  const matches=issues.filter(x=>isContribution(x)&&receiptOf(x)===entry.receipt);
  return matches.length===1?matches[0]:null;
}
export function editorialComments(comments){
  return Array.isArray(comments)?comments.filter(c=>c&&['OWNER','MEMBER','COLLABORATOR'].includes(c.author_association)&&typeof c.body==='string'&&/^EBS review status:\s*(pending|under-investigation|awaiting-editorial-review|resolved|closed-without-change)\s*$/im.test(c.body)).map(c=>({
    date:String(c.updated_at??c.created_at??''),text:c.body.slice(0,12000),
    id:validNumber(c.id)?c.id:null
  })).sort((a,b)=>a.date.localeCompare(b.date)):[]; 
}
export function statusOf(issue,replies=[]){
  if(!issue)return 'Not yet linked to GitHub';
  const recent=replies.at(-1),match=recent?.text.match(/^EBS review status:\s*(pending|under-investigation|awaiting-editorial-review|resolved|closed-without-change)\s*$/im);
  if(issue.state==='closed'){
    if(match?.[1]==='resolved')return 'Resolved';
    if(match?.[1]==='closed-without-change')return 'Closed without change';
    return 'Closed on GitHub';
  }
  if(match?.[1]==='awaiting-editorial-review')return 'Awaiting editorial decision';
  if(match?.[1]==='under-investigation')return 'Under investigation';
  return 'Awaiting review';
}
async function publicGet(url){
  const r=await fetch(url,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
  if(!r.ok)throw Error(r.status===403||r.status===429?'GitHub has limited public requests. Please try again later.':'GitHub data is temporarily unavailable ('+r.status+').');
  return r.json();
}
export async function fetchRecentIssues(){
  // Bounded discovery: older reports can be linked explicitly by issue number.
  const all=[];
  for(let page=1;page<=3;page++){
    const batch=await publicGet(API+'?state=all&sort=created&direction=desc&per_page=100&page='+page);
    if(!Array.isArray(batch))throw Error('Unexpected GitHub response.');
    all.push(...batch.filter(isContribution));
    if(batch.length<100)break;
  }
  return all;
}
export async function fetchIssue(number){
  if(!validNumber(number))throw Error('Invalid GitHub issue number.');
  const issue=await publicGet(API+'/'+number);
  if(!isContribution(issue))throw Error('This is not an EBS Community or Vocabulary issue.');
  return issue;
}
export async function fetchReplies(issue){
  if(!issue.comments)return [];
  const pages=Math.ceil(Number(issue.comments)/100);
  if(!Number.isFinite(pages)||pages<1)return [];
  const last=await publicGet(API+'/'+issue.number+'/comments?per_page=100&page='+pages);
  return editorialComments(last);
}
