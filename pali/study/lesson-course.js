import {normalizeLessonSession} from './lesson-session.js?v=course-foundations-2';

const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const entry=(map,id)=>object(map)&&Object.hasOwn(map,id)?map[id]:undefined;
const unfinished=row=>row.session&&(row.session.phase!=='complete'||!!row.session.review?.active||!!row.session.extended?.active);
const skipMarker=(lesson,skipped)=>{
 const marker=entry(skipped,lesson.id);
 return object(marker)&&Object.hasOwn(marker,'version')&&Object.hasOwn(marker,'at')
  &&lesson.version!=null&&marker.version===lesson.version&&Number.isFinite(marker.at)&&marker.at>=0;
};

// Current-attempt progress and completion history remain separate during a replay.
export function lessonCourseProgress(lessons,sessions={},history={},skipped={}){
 return lessons.map(lesson=>{
  const session=normalizeLessonSession(lesson,entry(sessions,lesson.id)),archived=entry(history,lesson.id);
  const completed=session?.phase==='complete'||Array.isArray(archived)&&archived.some(raw=>normalizeLessonSession(lesson,raw)?.phase==='complete');
  return {lesson,session,completed,skipped:!completed&&skipMarker(lesson,skipped),submitted:Object.keys(session?.answers||{}).length,total:lesson.steps.length};
 });
}

export function recommendedLesson(lessons,sessions={},history={},preferredId,skipped={}){
 const progress=lessonCourseProgress(lessons,sessions,history,skipped).filter(row=>!row.skipped);
 return (progress.find(row=>row.lesson.id===preferredId&&unfinished(row))
  ||progress.find(unfinished)
  ||progress.find(row=>!row.completed)
  ||progress.find(row=>row.lesson.id===preferredId)
  ||progress[0])?.lesson||null;
}

export function followingLesson(lessons,currentId,skipped={}){
 const index=lessons.findIndex(lesson=>lesson.id===currentId);
 return index<0?null:lessons.slice(index+1).find(lesson=>!skipMarker(lesson,skipped))||null;
}

// Skipping affects course navigation only; attempts and skill records are untouched.
export function skipLesson(lessons,skipped,id,now=Date.now()){
 const next=object(skipped)?{...skipped}:{},lesson=typeof id==='string'&&lessons.find(item=>item.id===id);
 if(!lesson||lesson.version==null||!Number.isFinite(now)||now<0)return next;
 return {...next,[id]:{version:lesson.version,at:now}};
}

export function restoreLesson(skipped,id){
 const next=object(skipped)?{...skipped}:{};
 if(typeof id==='string'&&Object.hasOwn(next,id))delete next[id];
 return next;
}
