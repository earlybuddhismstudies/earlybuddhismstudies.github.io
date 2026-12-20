import {normalizeLessonSession} from './lesson-session.js';

const entry=(map,id)=>map&&typeof map==='object'&&!Array.isArray(map)&&Object.hasOwn(map,id)?map[id]:undefined;
const unfinished=row=>row.session&&row.session.phase!=='complete';

// Current-attempt progress and completion history remain separate during a replay.
export function lessonCourseProgress(lessons,sessions={},history={}){
 return lessons.map(lesson=>{
  const session=normalizeLessonSession(lesson,entry(sessions,lesson.id)),archived=entry(history,lesson.id);
  const completed=session?.phase==='complete'||Array.isArray(archived)&&archived.some(raw=>normalizeLessonSession(lesson,raw)?.phase==='complete');
  return {lesson,session,completed,submitted:Object.keys(session?.answers||{}).length,total:lesson.steps.length};
 });
}

export function recommendedLesson(lessons,sessions={},history={},preferredId){
 const progress=lessonCourseProgress(lessons,sessions,history);
 return (progress.find(row=>row.lesson.id===preferredId&&unfinished(row))
  ||progress.find(unfinished)
  ||progress.find(row=>!row.completed)
  ||progress.find(row=>row.lesson.id===preferredId)
  ||progress[0])?.lesson||null;
}

export function followingLesson(lessons,currentId){
 const index=lessons.findIndex(lesson=>lesson.id===currentId);
 return index<0?null:lessons[index+1]||null;
}
