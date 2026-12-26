import {courseTracks,trackForLesson} from './course-outline.js?v=intermediate-1';
export const activeTrack=state=>courseTracks.find(t=>t.id===state?.courseTrack)||trackForLesson(state?.lessonId)||courseTracks[0];
export const trackLessons=(lessons,track)=>track.lessonIds.map(id=>lessons.find(l=>l.id===id)).filter(Boolean);
export function initializeCourseTrack(state){
 const track=activeTrack(state);
 state.courseTrack=track.id;
 if(!state.coursePreferred||typeof state.coursePreferred!=='object'||Array.isArray(state.coursePreferred))state.coursePreferred={};
 if(state.lessonId&&!track.lessonIds.includes(state.lessonId))state.lessonId=track.lessonIds.includes(state.coursePreferred[track.id])?state.coursePreferred[track.id]:null;
 return state;
}
export function selectCourseTrack(state,id){
 const track=courseTracks.find(t=>t.id===id);if(!track)return state;
 initializeCourseTrack(state);
 if(state.courseTrack===id)return state;
 const current=activeTrack(state);
 if(current.lessonIds.includes(state.lessonId))state.coursePreferred[current.id]=state.lessonId;
 state.courseTrack=id;
 state.lessonId=track.lessonIds.includes(state.coursePreferred[id])?state.coursePreferred[id]:null;
 return state;
}
