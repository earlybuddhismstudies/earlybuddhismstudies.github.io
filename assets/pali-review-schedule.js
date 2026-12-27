// Spacing is independent of mastery. Early intervals measure completed OTHER
// exercises; only the later intervals measure elapsed calendar time.
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const time=value=>Number.isFinite(value)&&value>=0;
const count=value=>Number.isSafeInteger(value)&&value>=0;
const exerciseGap=streak=>[2,3,8,20][streak];
const dayGap=streak=>[1,3,7][streak-4]*86400000;
const legacyGap=streak=>(streak===0?2:[0,2,8,30,120,1440,4320,10080][streak])*60000;

export function reviewClock(value=Date.now()){
 return {now:time(object(value)?value.now:value)?(object(value)?value.now:value):Date.now(),completed:object(value)&&count(value.completed)?value.completed:0};
}
export function normalizeReviewSpacing(raw){
 if(!object(raw)||!Number.isSafeInteger(raw.streak)||!time(raw.at))return null;
 if(raw.version===1){
  if(raw.streak<0||raw.streak>7||!time(raw.due)||raw.due!==raw.at+legacyGap(raw.streak))return null;
  return {version:1,streak:raw.streak,at:raw.at,due:raw.due};
 }
 if(raw.version!==2||raw.streak<0||raw.streak>6)return null;
 if(raw.streak<4){
  if(!count(raw.anchor)||!count(raw.after)||raw.after!==raw.anchor+exerciseGap(raw.streak))return null;
  return {version:2,streak:raw.streak,at:raw.at,anchor:raw.anchor,after:raw.after};
 }
 if(!time(raw.due)||raw.due!==raw.at+dayGap(raw.streak))return null;
 return {version:2,streak:raw.streak,at:raw.at,due:raw.due};
}
export function migrateReviewSpacing(raw,context=Date.now()){
 const prior=normalizeReviewSpacing(raw);if(!prior||prior.version===2)return prior;
 const clock=reviewClock(context);
 if(prior.streak>=5)return {version:2,streak:prior.streak-1,at:prior.at,due:prior.due};
 const streak=Math.min(3,prior.streak);
 return {version:2,streak,at:prior.at,anchor:clock.completed,after:clock.completed+exerciseGap(streak)};
}
export function nextReviewSpacing(previous,{correct,assisted=false,now=Date.now(),completed}={}){
 const clock=reviewClock(now);if(count(completed))clock.completed=completed;
 const prior=migrateReviewSpacing(previous,clock),streak=correct===true&&assisted!==true?Math.min(6,(prior?.streak||0)+1):0;
 return streak<4?{version:2,streak,at:clock.now,anchor:clock.completed,after:clock.completed+exerciseGap(streak)}:{version:2,streak,at:clock.now,due:clock.now+dayGap(streak)};
}
export function reviewRemainingExercises(raw,context=Date.now()){
 const spacing=normalizeReviewSpacing(raw);if(spacing?.version!==2||spacing.streak>=4)return null;
 return Math.max(0,spacing.after-reviewClock(context).completed);
}
export function reviewCalendarDue(raw){
 const spacing=normalizeReviewSpacing(raw);
 return spacing&&(spacing.version===2?spacing.streak>=4:spacing.streak>=5)?spacing.due:null;
}
export function reviewReady(raw,context=Date.now()){
 const spacing=normalizeReviewSpacing(raw);if(!spacing)return true;
 const remaining=reviewRemainingExercises(spacing,context);if(remaining!==null)return remaining===0;
 const due=reviewCalendarDue(spacing);
 // A valid old minute record needs a one-time migration. Elapsed minutes must
 // never be mistaken for intervening work, even before that migration runs.
 return due!==null&&due<=reviewClock(context).now;
}
export function reviewWaitText(scheduleOrDue,context=Date.now()){
 const remaining=reviewRemainingExercises(scheduleOrDue,context);
 if(remaining!==null)return remaining===0?'now':'after '+remaining+' other exercise'+(remaining===1?'':'s');
 const due=time(scheduleOrDue)?scheduleOrDue:reviewCalendarDue(scheduleOrDue);
 if(due===null||!time(due))return 'after other practice';
 const distance=due-reviewClock(context).now;if(distance<=0)return 'now';
 if(distance<86400000)return 'in less than a day';
 const days=Math.ceil(distance/86400000);return 'in about '+days+' day'+(days===1?'':'s');
}
