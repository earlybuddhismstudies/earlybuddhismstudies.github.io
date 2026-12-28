import {exercisesFor} from './lesson-exercise-bank.js?v=course-connections-1';
import {normalizeReviewSpacing,nextReviewSpacing,reviewReady,reviewRemainingExercises,reviewCalendarDue} from './review-spacing.js?v=course-activity-1';
// Additional exercises use their own record. They never alter old chapter answers,
// historic completion, or the independent vocabulary/grammar skill record.
export const EXTENDED_VERSION=1;
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(o,k)=>object(o)&&Object.hasOwn(o,k)?o[k]:undefined;
const text=v=>typeof v==='string'&&v.length<=2000?v:'';
const difficultyIndex=record=>record?.hadDifficulty===true&&Number.isSafeInteger(record.difficultyAttempt)&&record.difficultyAttempt>=0&&record.difficultyAttempt<=record.attempts?record.difficultyAttempt:null;
// Accept canonical Unicode, case, punctuation at the edges, spacing and the
// two Roman nasal-sign spellings. Do not strip phonemic diacritics (ā, ṇ, etc.).
export const normalizeTyped=(v,language='pi')=>String(v??'').normalize('NFC').toLowerCase().replace(/ṃ/g,'ṁ').replace(/[‘’“”]/g,"'").replace(/^\s*['"\p{P}]+|['"\p{P}]+\s*$/gu,'').replace(/\s+/gu,' ').trim();
// Free translation, composition and grammatical analysis are self-reviewed. Slot production reuses the
// validated array response format without changing the saved schema.
export const selfReviewedExercise=e=>e.kind==='compare'||e.kind==='compose'||e.kind==='analysis';
export const slottedExercise=e=>e.kind==='cloze'||e.kind==='build';
const checkedIndices=(v,n)=>Array.isArray(v)&&v.length<=n&&v.every(x=>Number.isInteger(x)&&x>=0&&x<n)&&new Set(v).size===v.length?v.slice():[];
export function normalizeExerciseResponse(exercise,value){
 if(slottedExercise(exercise))return exercise.blanks.map((_,i)=>text(Array.isArray(value)?value[i]:null));
 if(exercise.kind==='order')return checkedIndices(value,exercise.parts.length);
 if(exercise.kind==='match'){
  const n=exercise.pairs.length;return Array.from({length:n},(_,i)=>Array.isArray(value)&&Number.isInteger(value?.[i])&&value[i]>=0&&value[i]<n?value[i]:null);
 }
 return text(value);
}
export function readyToSubmit(exercise,response){
 const r=normalizeExerciseResponse(exercise,response);
 if(slottedExercise(exercise))return r.every(x=>!!x.trim());
 if(exercise.kind==='order')return r.length===exercise.parts.length;
 if(exercise.kind==='match')return r.every(x=>x!==null)&&new Set(r).size===exercise.pairs.length;
 return !!r.trim();
}
export function gradeExercise(exercise,response){
 const r=normalizeExerciseResponse(exercise,response);
 if(!readyToSubmit(exercise,r)||selfReviewedExercise(exercise))return null;
 if(slottedExercise(exercise))return r.every((x,i)=>normalizeTyped(x)===normalizeTyped(exercise.blanks[i].answer));
 if(exercise.kind==='order')return r.every((x,i)=>exercise.parts[x]===exercise.parts[i]);
 if(exercise.kind==='match')return r.every((x,i)=>x===i);
 return exercise.answers.some(a=>normalizeTyped(a,exercise.language)===normalizeTyped(r,exercise.language));
}
export function normalizeExtended(lesson,raw){
 if(!object(raw)||raw.version!==EXTENDED_VERSION)return null;
 const exercises=exercisesFor(lesson),results={};
 for(const exercise of exercises){
  const record=own(raw.results,exercise.id);if(!object(record)||!Number.isSafeInteger(record.attempts)||record.attempts<1)continue;
  const response=normalizeExerciseResponse(exercise,record.response);
  if(!readyToSubmit(exercise,response))continue;
  const correct=gradeExercise(exercise,response);
  const candidate=selfReviewedExercise(exercise)?null:normalizeReviewSpacing(record.spacing),spacing=candidate&&((candidate.streak>0)===(correct===true&&record.assisted!==true))?candidate:null;
  const difficultyAttempt=difficultyIndex(record);
  results[exercise.id]={response,correct,assisted:record.assisted===true,attempts:record.attempts,...(selfReviewedExercise(exercise)?{reviewed:record.reviewed===true}:{}),...(spacing?{spacing}:{}),...(!selfReviewedExercise(exercise)&&record.hadDifficulty===true?{hadDifficulty:true,...(difficultyAttempt!==null?{difficultyAttempt}:{})}:{})};
 }
 const a=raw.active,exercise=exercises.find(e=>e.id===a?.id);let active=null;
 if(exercise&&a.phase==='feedback'&&results[exercise.id]){
  const r=results[exercise.id];active={id:exercise.id,phase:'feedback',response:r.response,assisted:r.assisted,...(a.spaced===true&&!selfReviewedExercise(exercise)?{spaced:true}:{})};
 }else if(exercise&&a.phase==='question'&&(!passed(exercise,results[exercise.id])||a.spaced===true&&!selfReviewedExercise(exercise)&&results[exercise.id]?.spacing)){
  active={id:exercise.id,phase:'question',response:normalizeExerciseResponse(exercise,a.response),assisted:a.assisted===true,...(a.spaced===true&&!selfReviewedExercise(exercise)?{spaced:true}:{})};
 }
 return {version:EXTENDED_VERSION,results,active};
}
const passed=(e,r)=>!!r&&((selfReviewedExercise(e)?r.reviewed===true:r.correct===true&&r.assisted===false));
export function extendedProgress(lesson,session,now=Date.now()){
 const exercises=exercisesFor(lesson),results=normalizeExtended(lesson,session?.extended)?.results||{};
 const assessed=exercises.filter(e=>!selfReviewedExercise(e)),comparisons=exercises.filter(e=>selfReviewedExercise(e));
 const remaining=exercises.filter(e=>!passed(e,results[e.id])).map(e=>e.id);
 const available=remaining.filter(id=>reviewReady(results[id]?.spacing,now)),waiting=remaining.filter(id=>!reviewReady(results[id]?.spacing,now));
 const scheduled=assessed.filter(e=>passed(e,results[e.id])&&results[e.id]?.spacing);
 const dueReview=scheduled.filter(e=>reviewReady(results[e.id].spacing,now)).map(e=>e.id),scheduledReview=scheduled.filter(e=>!reviewReady(results[e.id].spacing,now)).map(e=>e.id);
 const dates=[...waiting,...scheduledReview].map(id=>reviewCalendarDue(results[id].spacing)).filter(Number.isFinite),requiredDates=waiting.map(id=>reviewCalendarDue(results[id].spacing)).filter(Number.isFinite);
 const counts=[...waiting,...scheduledReview].map(id=>reviewRemainingExercises(results[id].spacing,now)).filter(Number.isFinite),requiredCounts=waiting.map(id=>reviewRemainingExercises(results[id].spacing,now)).filter(Number.isFinite);
 return {total:exercises.length,assessed:assessed.length,correct:assessed.filter(e=>passed(e,results[e.id])).length,comparisons:comparisons.length,reviewed:comparisons.filter(e=>passed(e,results[e.id])).length,remaining,available,waiting,dueReview,scheduledReview,nextDue:dates.length?Math.min(...dates):null,nextRequiredDue:requiredDates.length?Math.min(...requiredDates):null,nextExercises:counts.length?Math.min(...counts):null,nextRequiredExercises:requiredCounts.length?Math.min(...requiredCounts):null};
}
export function nextExtended(lesson,session,now=Date.now(),options={}){
 if(session?.phase!=='complete'||session.review?.active)return session;
 const extended=normalizeExtended(lesson,session.extended)||{version:EXTENDED_VERSION,results:{},active:null};
 if(extended.active?.phase==='question')return session;
 const includePassed=options.includePassed??extended.active?.spaced===true,progress=extendedProgress(lesson,session,now);
 const candidates=[...progress.available].sort((a,b)=>(extended.results[a]?.attempts||0)-(extended.results[b]?.attempts||0));
 const due=includePassed?[...progress.dueReview].sort((a,b)=>extended.results[a].spacing.at-extended.results[b].spacing.at):[];
 const id=candidates[0]||due[0];
 const e=exercisesFor(lesson).find(e=>e.id===id);
 return {...session,extended:{...extended,active:e?{id,phase:'question',response:normalizeExerciseResponse(e,null),assisted:false,...(includePassed&&!selfReviewedExercise(e)?{spaced:true}:{})}:null}};
}
// Open a particular unfinished task without resetting the existing record.
export function chooseExtendedExercise(lesson,session,id,now=Date.now(),options={}){
 if(session?.phase!=='complete'||session.review?.active)return session;
 const ext=normalizeExtended(lesson,session.extended)||{version:EXTENDED_VERSION,results:{},active:null};
 if(ext.active)return session;
 const e=exercisesFor(lesson).find(x=>x.id===id);
 const progress=extendedProgress(lesson,session,now);
 if(!e||!progress.available.includes(id)&&!(options.includePassed===true&&progress.dueReview.includes(id)))return session;
 return {...session,extended:{...ext,active:{id,phase:'question',response:normalizeExerciseResponse(e,null),assisted:false,...(options.includePassed===true&&!selfReviewedExercise(e)?{spaced:true}:{})}}};
}
export function selectExtended(lesson,session,value){
 const ext=normalizeExtended(lesson,session?.extended),a=ext?.active,e=exercisesFor(lesson).find(e=>e.id===a?.id);
 if(a?.phase!=='question'||!e)return session;
 return {...session,extended:{...ext,active:{...a,response:normalizeExerciseResponse(e,value)}}};
}
export function assistExtended(lesson,session){
 const ext=normalizeExtended(lesson,session?.extended),a=ext?.active;
 if(a?.phase!=='question'||a.assisted)return session;
 return {...session,extended:{...ext,active:{...a,assisted:true}}};
}
export function submitExtended(lesson,session,now=Date.now()){
 const ext=normalizeExtended(lesson,session?.extended),a=ext?.active,e=exercisesFor(lesson).find(e=>e.id===a?.id);
 if(a?.phase!=='question'||!e||!readyToSubmit(e,a.response))return session;
 if(!reviewReady(ext.results[e.id]?.spacing,now))return session;
 const prior=ext.results[e.id],correct=gradeExercise(e,a.response),spacing=selfReviewedExercise(e)?null:nextReviewSpacing(prior?.spacing,{correct,assisted:a.assisted,now});
 const attempts=(prior?.attempts||0)+1,miss=correct!==true||a.assisted;
 const hadDifficulty=!selfReviewedExercise(e)&&(miss||prior?.hadDifficulty===true||!!prior&&(prior.correct!==true||prior.assisted||!prior.spacing&&prior.attempts>1));
 const difficultyAttempt=miss?attempts:difficultyIndex(prior)??prior?.attempts??0;
 const record={response:a.response,correct,assisted:a.assisted,attempts,...(selfReviewedExercise(e)?{reviewed:false}:{}),...(spacing?{spacing}:{}),...(hadDifficulty?{hadDifficulty:true,difficultyAttempt}:{})};
 return {...session,extended:{...ext,results:{...ext.results,[a.id]:record},active:{...a,phase:'feedback'}}};
}
// A free response may be revised after seeing the comparison. It is
// explicitly assisted and remains unscored; no original core data changes.
export function reviseExtended(lesson,session){
 const ext=normalizeExtended(lesson,session?.extended),a=ext?.active,e=exercisesFor(lesson).find(e=>e.id===a?.id);
 if(a?.phase!=='feedback'||!e||!selfReviewedExercise(e)||ext.results[e.id]?.reviewed)return session;
 return {...session,extended:{...ext,active:{...a,phase:'question',assisted:true}}};
}
export function advanceExtended(lesson,session,now=Date.now(),options={}){
 const ext=normalizeExtended(lesson,session?.extended),a=ext?.active,e=exercisesFor(lesson).find(e=>e.id===a?.id);
 if(a?.phase!=='feedback'||!e)return session;
 if(selfReviewedExercise(e))session={...session,extended:{...ext,results:{...ext.results,[a.id]:{...ext.results[a.id],reviewed:true}}}};
 return nextExtended(lesson,session,now,{includePassed:options.includePassed??a.spaced===true});
}
export function pauseExtended(session){
 return session?.extended?{...session,extended:{...session.extended,active:null}}:session;
}
// Stable shuffle per attempt. Option values stay attached to their underlying
// token index, including repeated tokens; answers compare the displayed text.
export function exerciseOrder(n,seed=0){
 const items=Array.from({length:n},(_,i)=>i);
 if(n<2)return items;
 const shift=(seed%(n-1))+1;return items.slice(shift).concat(items.slice(0,shift));
}
