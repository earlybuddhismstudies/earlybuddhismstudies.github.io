import {nextGap} from '../../assets/pali-learning.js?v=course-foundations-2';

const DAY=86400000;
const isDeferred=(id,deferred,now)=>Number.isFinite(deferred?.[id])&&deferred[id]>now;

// Pauses affect queue selection only; they never change a learning record.
export function nextCourseItem(items,status,deferred={},skip,now=Date.now()){
 return nextGap(items.filter(item=>!isDeferred(item.id,deferred,now)),status,skip);
}

export function postponeCourseItems(deferred,items,now=Date.now()){
 const next={...deferred},until=now+DAY;
 if(!Number.isFinite(until))return next;
 for(const item of items)if(typeof item?.id==='string'&&item.id)next[item.id]=until;
 return next;
}

export function resumeCourseItems(deferred,items){
 const next={...deferred};
 for(const item of items)if(typeof item?.id==='string'&&item.id)delete next[item.id];
 return next;
}

export function deferredCourseItems(items,deferred,now=Date.now()){
 return items.filter(item=>isDeferred(item.id,deferred,now));
}
