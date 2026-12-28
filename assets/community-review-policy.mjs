/* Private decision model. The authenticated backend, never submitted text,
   determines authority; a category only helps prioritize the review. */
export const reviewLabels=Object.freeze({
 pending:'Received — awaiting review',
 'under-investigation':'Under investigation',
 'awaiting-editorial-review':'Awaiting your decision',
 approved:'Approved — awaiting implementation',
 resolved:'Resolved',
 'closed-without-change':'Closed without change'
});
export const activeStatuses=Object.freeze(['pending','under-investigation','awaiting-editorial-review','approved']);
export function editorialLane(entry,verifiedOwnerUid){
 if(!verifiedOwnerUid||typeof entry?.uid!=='string')return 'unverified';
 if(entry.uid===verifiedOwnerUid)return 'owner';
 if(entry.status==='awaiting-editorial-review')return 'decision';
 if(entry.status==='approved')return 'approved';
 return 'visitor';
}
export function decisionPatch(entry,verifiedOwnerUid,decision,note=''){
 if(!verifiedOwnerUid||typeof entry?.uid!=='string'||entry.uid===verifiedOwnerUid||entry.status!=='awaiting-editorial-review')
  throw Error('This contribution is not awaiting an owner decision.');
 if(!['approve','decline'].includes(decision))throw Error('Unknown editorial decision.');
 const value=String(note).trim();
 if(value.length>1000)throw Error('The decision note is too long.');
 return {status:decision==='approve'?'approved':'closed-without-change',decisionNote:value};
}
// Only a recognized project URL, without private or external destinations.
export function safeStudyURL(value){
 try{
  const url=new URL(value);
  if(url.origin!=='https://earlybuddhismstudies.github.io'||url.username||url.password||url.search||url.pathname.includes('%')||
     /^\/(?:owner-workspace|account)\.html(?:\/|$)/i.test(url.pathname)||url.pathname.startsWith('/_'))return '';
  return url.href;
 }catch{return ''}
}
