import {record} from '../../assets/pali-learning.js?v=course-activity-1';
import {reviewClock} from '../../assets/pali-review-schedule.js?v=course-activity-1';
import {skillAssessmentEvents} from './lesson-skill-map.js?v=course-activity-1';

// One completed exercise can update several existing skill IDs. Its receipt
// and post-submission count are shared by every alias in that assessment.
export function recordPracticeAssessment({uid,item,outcome,source='Course practice',ledger,activity,eventId,now=Date.now()}){
 if(!item?.id||!activity||typeof eventId!=='string'||!eventId)return {saved:false,context:reviewClock(now)};
 const receipt=activity.complete(eventId),context={now:reviewClock(now).now,completed:receipt.completed};
 let saved=receipt.saved;
 for(const event of skillAssessmentEvents(item,outcome)){
  const entry=record(uid,event.id,event.event,event.source||source,context,{completedAttempt:true,completionId:eventId});
  if(entry)ledger?.set(event.id,entry);else saved=false;
 }
 return {saved,context};
}

// Opening help is study, but it is not a completed intervening exercise.
export function recordSkillStudy({uid,item,source='Course practice',ledger,activity,now=Date.now()}){
 if(!item?.id)return false;
 const context=activity?activity.snapshot(reviewClock(now).now):reviewClock(now);
 const entry=record(uid,item.id,'study',source,context);
 if(entry)ledger?.set(item.id,entry);
 return !!entry;
}
