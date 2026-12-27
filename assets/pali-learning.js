// Independent evidence per skill. Local, profile-scoped, never write legacy decks.
import {reviewClock,normalizeReviewSpacing,migrateReviewSpacing,nextReviewSpacing,reviewReady} from './pali-review-schedule.js?v=course-activity-1';
export const normalize=s=>String(s).trim().normalize('NFC').toLowerCase().replace(/ṁ/g,'ṃ');
export const formId=(rank,tag,mode='choose')=>'form:'+rank+':'+tag+':'+mode;
export const wordId=r=>'word:'+r;
export const grammarId=t=>'grammar:'+normalize(t.text)+':'+t.context[0].lemma+':'+t.context[0].grammar;
export const reviewDelayMinutes=(event,streak)=>event==='miss'?2:([0,2,8,30,120,1440,4320,10080][Math.min(7,Math.max(0,streak))]);
export const isWaitingForReview=status=>status==='Recognised'||status==='Cooling down';
const prefix=uid=>'ebs-skills-v1/'+uid+'/';
const counted=context=>context!==null&&typeof context==='object'&&Number.isSafeInteger(context.completed)&&context.completed>=0;
const validTime=value=>Number.isFinite(value)&&value>=0;
// Self-assessment is a reversible overlay, separate from assessed attempts.
export const isManuallyMastered=x=>Number.isFinite(x?.manualMastery?.at);
export function setManualMastery(uid,id,mastered,source='Self-assessment',now=Date.now()){
 if(!uid||!id)return;
 try{
  const k=prefix(uid)+id, x=JSON.parse(localStorage.getItem(k)||'{}');
  if(mastered){
   if(!Number.isFinite(now))return;
   if(isManuallyMastered(x))return x;
   x.manualMastery={at:now,source};
  }else delete x.manualMastery;
  localStorage.setItem(k,JSON.stringify(x));return x;
 }catch{globalThis.dispatchEvent?.(new Event('ebs-study-storage-error'))}
}
export function record(uid,id,event,source,now=Date.now(),options={}){
 if(!uid||!id)return;
 try{
  const k=prefix(uid)+id, x=JSON.parse(localStorage.getItem(k)||'{}');
  const completionId=options.completedAttempt===true&&typeof options.completionId==='string'&&options.completionId.length>0&&options.completionId.length<=240?options.completionId:null;
  const validCompletion=value=>typeof value==='string'&&value.length>0&&value.length<=240;
  const applied=new Set([...(Array.isArray(x.appliedPracticeCompletions)?x.appliedPracticeCompletions:[]),x.lastPracticeCompletion].filter(validCompletion));
  if(completionId&&applied.has(completionId))return x;
  if(event==='seen'&&x.seen)return x;
  const context=reviewClock(now),useCount=counted(now);
  const previous=useCount?normalizeReviewSpacing(migrateCourseReview(x,id,context).reviewSpacing):null;
  x.seen=true;x.source=source;x.last=context.now;
  if(event==='pass'||event==='miss'){
   delete x.manualMastery;
   x.attempts=(x.attempts||0)+1;
   x.streak=event==='pass'?(x.streak||0)+1:0;
   // Keep the published time field for older consumers of the shared ledger.
   // Count-aware course views use reviewSpacing instead of this compatibility date.
   x.due=context.now+reviewDelayMinutes(event,x.streak)*60000;
   x.reviewScheduleVersion=2;
   if(useCount)x.reviewSpacing=nextReviewSpacing(previous,{correct:event==='pass',now:context});
   else delete x.reviewSpacing;
  }
  if(event==='study'){
   x.studied=true;
   // Revealing an explanation is study, but only a completed helped response
   // restarts review. It does not invent an assessed miss or alter old attempts.
   if(useCount&&options.completedAttempt===true)x.reviewSpacing=nextReviewSpacing(previous,{correct:false,assisted:true,now:context});
  }
  if(completionId&&['pass','miss','study'].includes(event)){
   // Keep applied tokens so a stale A callback cannot replay after a newer B.
   // Each alias remembers its own writes, allowing an interrupted pair to finish.
   applied.add(completionId);x.appliedPracticeCompletions=[...applied];x.lastPracticeCompletion=completionId;
  }
  localStorage.setItem(k,JSON.stringify(x));return x;
 }catch{globalThis.dispatchEvent?.(new Event('ebs-study-storage-error'))}
}
// Old first-pass word/form records used a day-long delay. Shorten only their
// remaining wait, once, from this load. `last` can reflect later reading and
// must never be treated as the assessment time. Keep all evidence unchanged.
function migrateFirstReview(x,id,now){
 if(!/^(word|meaning|form):/.test(id)||x?.reviewScheduleVersion>=2||isManuallyMastered(x)||x?.attempts!==1||x.streak!==1||!Number.isFinite(x.due)||!Number.isFinite(now))return x;
 const due=now+reviewDelayMinutes('pass',1)*60000;
 return x.due>due?{...x,due,reviewScheduleVersion:2}:x;
}
// Persist an anchor once. A later visit, source opening or five-minute pause
// must never move that anchor or stand in for completed intervening exercises.
function migrateCourseReview(x,id,context){
 if(!x||typeof x!=='object'||Array.isArray(x)||isManuallyMastered(x))return x;
 const existing=normalizeReviewSpacing(x.reviewSpacing);
 if(existing?.version===2)return x;
 let prior=existing;
 if(!prior&&x.reviewScheduleVersion===2&&Number.isSafeInteger(x.streak)&&x.streak>=0&&x.attempts>0&&validTime(x.due)){
  const streak=Math.min(7,x.streak),at=x.due-reviewDelayMinutes(streak?'pass':'miss',streak)*60000;
  if(validTime(at))prior={version:1,streak,at,due:x.due};
 }
 if(prior){
  const spacing=migrateReviewSpacing(prior,context);
  return spacing?{...x,reviewSpacing:spacing}:x;
 }
 // The obsolete first-pass day delay is known, but its last timestamp may
 // describe later reading. Anchor its first counted interval at this migration.
 if(/^(word|meaning|form):/.test(id)&&x.reviewScheduleVersion!==2&&x.attempts===1&&x.streak===1&&validTime(x.due)){
  return {...x,reviewSpacing:nextReviewSpacing(null,{correct:true,now:context})};
 }
 // Unknown or already mature historical schedules retain their actual dates.
 return x;
}
export function historyFor(uid,now=Date.now()){
 const out=new Map(),pre=prefix(uid);
 try{for(const k of Object.keys(localStorage))if(k.startsWith(pre)){
  try{
   const id=k.slice(pre.length),stored=JSON.parse(localStorage.getItem(k));
   let x=counted(now)?migrateCourseReview(stored,id,reviewClock(now)):migrateFirstReview(stored,id,now);
   if(x!==stored)try{localStorage.setItem(k,JSON.stringify(x))}catch{x=stored;globalThis.dispatchEvent?.(new Event('ebs-study-storage-error'))}
   out.set(id,x);
  }catch{}
 }}catch{}
 return out;
}
export function stage(x,prior=false,now=Date.now()){
 if(isManuallyMastered(x))return 'Mastered';
 const context=reviewClock(now),spacing=counted(now)?normalizeReviewSpacing(x?.reviewSpacing):null;
 if(spacing){
  if(reviewReady(spacing,context))return 'Review due';
  return spacing.streak>=2?'Mastered':spacing.streak===1?'Recognised':'Cooling down';
 }
 if(x?.attempts){
  if(Number.isFinite(x.due)&&x.due>context.now)return x.streak>=2?'Mastered':x.streak===1?'Recognised':'Cooling down';
  if(x.streak>=1)return 'Review due';
  return 'Review due';
 }
 return prior?'Mastered':x?.studied?'Studied':x?.seen?'Encountered':'Unseen';
}
export function nextGap(items,status,skip){
 const gaps=items.filter(x=>status(x)!=='Mastered');
 const eligible=gaps.filter(x=>!isWaitingForReview(status(x)));
 return eligible.find(x=>x.id!==skip&&status(x)==='Review due')||
 eligible.find(x=>x.id!==skip)||eligible[0];
}
