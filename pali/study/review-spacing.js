import {reviewDelayMinutes} from '../../assets/pali-learning.js?v=course-foundations-2';

// Optional scheduling metadata accompanies an existing assessment record. It
// never creates a second skill ledger or changes historic course completion.
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const time=value=>Number.isFinite(value)&&value>=0;
const clock=value=>time(value)?value:Date.now();
const delay=streak=>reviewDelayMinutes(streak>0?'pass':'miss',streak)*60000;

export function normalizeReviewSpacing(raw){
 if(!object(raw)||raw.version!==1||!Number.isSafeInteger(raw.streak)||raw.streak<0||raw.streak>7||!time(raw.at)||!time(raw.due)||raw.due!==raw.at+delay(raw.streak))return null;
 return {version:1,streak:raw.streak,at:raw.at,due:raw.due};
}
export function nextReviewSpacing(previous,{correct,assisted=false,now=Date.now()}={}){
 const prior=normalizeReviewSpacing(previous),at=clock(now);
 const streak=correct===true&&assisted!==true?Math.min(7,(prior?.streak||0)+1):0;
 return {version:1,streak,at,due:at+delay(streak)};
}
export function reviewReady(spacing,now=Date.now()){
 const schedule=normalizeReviewSpacing(spacing);
 return !schedule||schedule.due<=clock(now);
}
export function reviewWaitText(due,now=Date.now()){
 if(!time(due))return 'when you return';
 const minutes=Math.ceil(Math.max(0,due-clock(now))/60000);
 if(minutes<1)return 'now';
 if(minutes===1)return 'in about a minute';
 if(minutes<60)return 'in about '+minutes+' minutes';
 const hours=Math.ceil(minutes/60);
 if(hours<24)return 'in about '+hours+' hour'+(hours===1?'':'s');
 const days=Math.ceil(hours/24);
 return 'in about '+days+' day'+(days===1?'':'s');
}
