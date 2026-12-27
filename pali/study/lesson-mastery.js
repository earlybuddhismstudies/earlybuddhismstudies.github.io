import {normalizeReviewSpacing,nextReviewSpacing,reviewReady,reviewRemainingExercises,reviewCalendarDue} from './review-spacing.js?v=course-activity-1';
// First-pass answers and independent shared skill records are never overwritten.
// Unresolved questions wait before retrying. Reviews of already-passed questions
// are optional and cannot reopen the historical first practice round.
const correct=(step,attempt)=>attempt?.selected===step.answer&&attempt.assisted!==true;
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const valid=(s,v)=>typeof v==='string'&&s.choices.includes(v);
const time=value=>Number.isFinite(value)&&value>=0;
const difficultyIndex=record=>record?.hadDifficulty===true&&Number.isSafeInteger(record.difficultyAttempt)&&record.difficultyAttempt>=0&&record.difficultyAttempt<=record.attempts?record.difficultyAttempt:null;
const currentCorrect=(step,answers,result)=>correct(step,result||answers[step.id]);
function spacingFor(step,answers,result){
 // A legacy review has no assessment timestamp: never infer one from the
 // earlier first-pass answer or from a later visit to the chapter.
 if(result)return normalizeReviewSpacing(result.spacing);
 const first=answers[step.id];
 if(!valid(step,first?.selected)||!time(first.at))return null;
 return normalizeReviewSpacing(first.spacing)||{version:1,streak:correct(step,first)?1:0,at:first.at,due:first.at+120000};
}
const nextDate=dates=>dates.length?Math.min(...dates):null;

export function normalizeLessonReview(lesson,answers,raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const results={},steps=lesson.steps.filter(step=>valid(step,answers[step.id]?.selected));
 for(const step of steps){
  const r=own(raw.results,step.id);
  if(!r||!valid(step,r.selected)||!Number.isSafeInteger(r.attempts)||r.attempts<1)continue;
  const candidate=normalizeReviewSpacing(r.spacing),spacing=candidate&&((candidate.streak>0)===correct(step,r))?candidate:null;
  // Previously only first-pass gaps had review records. An optional review of
  // a first-pass success must carry the new, validated scheduling metadata.
  if(correct(step,answers[step.id])&&!spacing)continue;
  const difficultyAttempt=difficultyIndex(r);
  results[step.id]={selected:r.selected,assisted:r.assisted===true,attempts:r.attempts,...(spacing?{spacing}:{}),...(r.hadDifficulty===true?{hadDifficulty:true,...(difficultyAttempt!==null?{difficultyAttempt}:{})}:{})};
 }
 const a=raw.active,s=steps.find(s=>s.id===a?.id);let active=null;
 if(s&&a.phase==='feedback'&&results[s.id]){
  active={id:s.id,phase:'feedback',selection:results[s.id].selected,assisted:results[s.id].assisted,...(a.spaced===true?{spaced:true}:{})};
 }else if(s&&a.phase==='question'&&(!currentCorrect(s,answers,results[s.id])||a.spaced===true&&spacingFor(s,answers,results[s.id]))){
  active={id:s.id,phase:'question',selection:valid(s,a.selection)?a.selection:null,assisted:a.assisted===true,...(a.spaced===true?{spaced:true}:{})};
 }
 return {results,active};
}
export function chapterPracticeProgress(lesson,session,now=Date.now()){
 const answers=session?.answers||{},review=normalizeLessonReview(lesson,answers,session?.review);
 const remaining=[],available=[],waiting=[],dueReview=[],scheduledReview=[],dates=[],requiredDates=[],counts=[],requiredCounts=[];
 for(const step of lesson.steps){
  const result=review?.results[step.id],spacing=spacingFor(step,answers,result),passed=currentCorrect(step,answers,result),ready=reviewReady(spacing,now);
  const due=reviewCalendarDue(spacing),distance=reviewRemainingExercises(spacing,now);
  if(!passed){remaining.push(step.id);(ready?available:waiting).push(step.id);if(!ready){if(due!==null)requiredDates.push(due);if(distance!==null)requiredCounts.push(distance)}}
  else if(spacing)(ready?dueReview:scheduledReview).push(step.id);
  if(spacing&&!ready){if(due!==null)dates.push(due);if(distance!==null)counts.push(distance)}
 }
 return {total:lesson.steps.length,passed:lesson.steps.length-remaining.length,remaining,available,waiting,dueReview,scheduledReview,nextDue:nextDate(dates),nextRequiredDue:nextDate(requiredDates),nextExercises:nextDate(counts),nextRequiredExercises:nextDate(requiredCounts)};
}
export function nextChapterReview(lesson,session,now=Date.now(),options={}){
 if(session?.phase!=='complete'||session.extended?.active)return session;
 const review=normalizeLessonReview(lesson,session.answers,session.review)||{results:{},active:null};
 if(review.active?.phase==='question')return session;
 const includePassed=options.includePassed??review.active?.spaced===true;
 const progress=chapterPracticeProgress(lesson,session,now);
 // Complete new/unfinished learning first. Spaced reviews of passed questions
 // enter only when explicitly selected; a recent error never bypasses its wait.
 const fresh=[...progress.available].sort((a,b)=>(review.results[a]?.attempts||0)-(review.results[b]?.attempts||0));
 const due=includePassed?[...progress.dueReview].sort((a,b)=>spacingFor(lesson.steps.find(s=>s.id===a),session.answers,review.results[a]).at-spacingFor(lesson.steps.find(s=>s.id===b),session.answers,review.results[b]).at):[];
 const id=fresh[0]||due[0];
 return {...session,review:{...review,active:id?{id,phase:'question',selection:null,assisted:false,...(includePassed?{spaced:true}:{})}:null}};
}
export function selectChapterReview(lesson,session,choice){
 const review=normalizeLessonReview(lesson,session.answers,session.review),a=review?.active;
 const step=lesson.steps.find(s=>s.id===a?.id);
 if(a?.phase!=='question'||!step||!valid(step,choice))return session;
 return {...session,review:{...review,active:{...a,selection:choice}}};
}
export function assistChapterReview(lesson,session){
 const review=normalizeLessonReview(lesson,session.answers,session.review),a=review?.active;
 if(a?.phase!=='question')return session;
 return {...session,review:{...review,active:{...a,assisted:true}}};
}
export function submitChapterReview(lesson,session,assisted=false,now=Date.now()){
 const review=normalizeLessonReview(lesson,session.answers,session.review),a=review?.active;
 const step=lesson.steps.find(s=>s.id===a?.id);
 if(a?.phase!=='question'||!step||!valid(step,a.selection))return session;
 if(!reviewReady(spacingFor(step,session.answers,review.results[a.id]),now))return session;
 const withHelp=a.assisted||assisted;
 const prior=review.results[a.id],attempts=(prior?.attempts||0)+1,miss=a.selection!==step.answer||withHelp;
 const hadDifficulty=!correct(step,session.answers[a.id])||prior?.hadDifficulty===true||!!prior&&!correct(step,prior)||miss;
 const difficultyAttempt=miss?attempts:difficultyIndex(prior)??prior?.attempts??0;
 const spacing=nextReviewSpacing(spacingFor(step,session.answers,prior),{correct:a.selection===step.answer,assisted:withHelp,now});
 return {...session,review:{results:{...review.results,[a.id]:{selected:a.selection,assisted:withHelp,attempts,spacing,...(hadDifficulty?{hadDifficulty:true,difficultyAttempt}:{})}},active:{...a,assisted:withHelp,phase:'feedback'}}};
}
