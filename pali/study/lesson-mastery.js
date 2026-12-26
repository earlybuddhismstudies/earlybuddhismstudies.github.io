// Local chapter practice. First-pass answers and independent shared skill records
// are never overwritten. Only unresolved questions recur, with a different
// option order each time; assisted answers cannot satisfy a question.
const eligible=(lesson,answers)=>lesson.steps.filter(s=>!answers[s.id]?.correct||answers[s.id]?.assisted);
const correct=(step,attempt)=>attempt?.selected===step.answer&&attempt.assisted!==true;
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const valid=(s,v)=>typeof v==='string'&&s.choices.includes(v);

export function normalizeLessonReview(lesson,answers,raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
 const results={},steps=eligible(lesson,answers);
 for(const step of steps){
  const r=own(raw.results,step.id);
  if(!r||!valid(step,r.selected)||!Number.isSafeInteger(r.attempts)||r.attempts<1)continue;
  results[step.id]={selected:r.selected,assisted:r.assisted===true,attempts:r.attempts};
 }
 const a=raw.active,s=steps.find(s=>s.id===a?.id);let active=null;
 if(s&&a.phase==='feedback'&&results[s.id]){
  active={id:s.id,phase:'feedback',selection:results[s.id].selected,assisted:results[s.id].assisted};
 }else if(s&&a.phase==='question'&&!correct(s,results[s.id])){
  active={id:s.id,phase:'question',selection:valid(s,a.selection)?a.selection:null,assisted:a.assisted===true};
 }
 return {results,active};
}
export function chapterPracticeProgress(lesson,session){
 const answers=session?.answers||{},review=normalizeLessonReview(lesson,answers,session?.review);
 const remaining=eligible(lesson,answers).filter(s=>!correct(s,review?.results[s.id]));
 return {total:lesson.steps.length,passed:lesson.steps.length-remaining.length,remaining:remaining.map(s=>s.id)};
}
export function nextChapterReview(lesson,session){
 if(session?.phase!=='complete')return session;
 const review=normalizeLessonReview(lesson,session.answers,session.review)||{results:{},active:null};
 const candidates=chapterPracticeProgress(lesson,session).remaining;
 // Rotate through unresolved questions, giving priority to those least repeated.
 const id=[...candidates].sort((a,b)=>(review.results[a]?.attempts||0)-(review.results[b]?.attempts||0))[0];
 return {...session,review:{...review,active:id?{id,phase:'question',selection:null,assisted:false}:null}};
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
export function submitChapterReview(lesson,session,assisted=false){
 const review=normalizeLessonReview(lesson,session.answers,session.review),a=review?.active;
 const step=lesson.steps.find(s=>s.id===a?.id);
 if(a?.phase!=='question'||!step||!valid(step,a.selection))return session;
 const withHelp=a.assisted||assisted;
 return {...session,review:{results:{...review.results,[a.id]:{selected:a.selection,assisted:withHelp,attempts:(review.results[a.id]?.attempts||0)+1}},active:{...a,assisted:withHelp,phase:'feedback'}}};
}
