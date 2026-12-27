// Independent evidence per skill. Local, profile-scoped, never write legacy decks.
export const normalize=s=>String(s).trim().normalize('NFC').toLowerCase().replace(/ṁ/g,'ṃ');
export const formId=(rank,tag,mode='choose')=>'form:'+rank+':'+tag+':'+mode;
export const wordId=r=>'word:'+r;
export const grammarId=t=>'grammar:'+normalize(t.text)+':'+t.context[0].lemma+':'+t.context[0].grammar;
export const reviewDelayMinutes=(event,streak)=>event==='miss'?2:([0,2,8,30,120,1440,4320,10080][Math.min(7,Math.max(0,streak))]);
export const isWaitingForReview=status=>status==='Recognised'||status==='Cooling down';
const prefix=uid=>'ebs-skills-v1/'+uid+'/';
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
export function record(uid,id,event,source,now=Date.now()){
 if(!uid||!id)return;
 try{
  const k=prefix(uid)+id, x=JSON.parse(localStorage.getItem(k)||'{}');
  if(event==='seen'&&x.seen)return x;
  x.seen=true;x.source=source;x.last=now;
  if(event==='pass'||event==='miss'){
   delete x.manualMastery;
   x.attempts=(x.attempts||0)+1;
   x.streak=event==='pass'?(x.streak||0)+1:0;
   x.due=now+reviewDelayMinutes(event,x.streak)*60000;
   x.reviewScheduleVersion=2;
  }
  if(event==='study')x.studied=true;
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
export function historyFor(uid,now=Date.now()){
 const out=new Map(),pre=prefix(uid);
 try{for(const k of Object.keys(localStorage))if(k.startsWith(pre)){
  try{
   const id=k.slice(pre.length),stored=JSON.parse(localStorage.getItem(k));
   let x=migrateFirstReview(stored,id,now);
   if(x!==stored)try{localStorage.setItem(k,JSON.stringify(x))}catch{x=stored;globalThis.dispatchEvent?.(new Event('ebs-study-storage-error'))}
   out.set(id,x);
  }catch{}
 }}catch{}
 return out;
}
export function stage(x,prior=false,now=Date.now()){
 if(isManuallyMastered(x))return 'Mastered';
 if(x?.attempts){
  if(Number.isFinite(x.due)&&x.due>now)return x.streak>=2?'Mastered':x.streak===1?'Recognised':'Cooling down';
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
