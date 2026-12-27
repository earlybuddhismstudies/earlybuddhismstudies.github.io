import {grammarTopics,grammarTasks} from './adaptive-grammar-data.js?v=1';
import {normalizeLessonSession} from './lesson-session.js?v=course-foundations-2';
import {exercisesFor} from './lesson-exercise-bank.js?v=course-foundations-2';
import {normalizeTyped} from './lesson-extended.js?v=course-foundations-2';

// Explicit evidence map. Do not infer a grammatical weakness from a translation,
// a multi-construction task, or a lexical mistake. Only clearly targeted tasks
// are included. IDs are existing and never mutated by adaptive practice.
const targeted={
 roles:'map-inflection-and-role map-subject map-object sentence-find-subject noun-subject-number noun-object-number noun-same-spelling roles-plural workshop-clause-actor workshop-clause-subject-change checkpoint-main-subject intermediate-thoughts-q2 intermediate-clause-chain-q1 intermediate-clause-chain-q3 intermediate-independent-reading-q1 advanced-conjunction-q1 advanced-conjunction-q2 advanced-five-reflections-q2 advanced-thought-prose-q2 advanced-metta-verse-q2',
 agreement:'agreement-link-noun agreement-plural agreement-different-endings agreement-object-boundary agree-feminine agree-plural intermediate-discourse-q2 advanced-thought-prose-q1 age-transfer-plural',
 relative:'pronoun-subject-reference pronoun-demonstrative pronoun-first-person-context pronoun-addressee pron-subject pron-demonstrative relative-opening relative-return relative-correlate relative-transfer-correlates workshop-translation-pronoun intermediate-independent-reading-q3 advanced-conjunction-q3 advanced-right-view-q1 advanced-feeling-prose-verse-q2',
 instrumental:'instrumental-means instrumental-agent instrumental-reviewers instrumental-different-stems instr-tool instr-agent instr-channels intermediate-thoughts-q1 advanced-feeling-prose-verse-q1 advanced-salla-verse-q1 advanced-salla-verse-q3',
 genitive:'genitive-place-phrase genitive-abstract-relation genitive-plural-group genitive-verbal-noun gen-owner gen-mind advanced-feeling-prose-verse-q3',
 oblique:'sentence-find-place noun-location roles-location clause-direction death-transfer-locative intermediate-conditions-q2 advanced-path-analysis-q1 advanced-path-analysis-q2 advanced-metta-verse-q3',
 finite:'sentence-find-verb sentence-verb verb-present-person verb-past-plural verb-future-do verb-future-be tense-present tense-past tense-future tense-plural-future deeds-future-action deeds-future deeds-transfer-person checkpoint-number intermediate-training-q1 intermediate-training-q2 intermediate-conditions-q3 advanced-thought-prose-q3',
 mood:'conditional-joined-if conditional-optative-person conditional-consequence conditional-supposed-scene conditional-join conditional-optative conditional-transfer-person checkpoint-finite intermediate-reflection-q2 intermediate-irrealis-q1 intermediate-irrealis-q2 intermediate-irrealis-q3 intermediate-discourse-q1 intermediate-discourse-q3 advanced-five-reflections-q3 advanced-metta-verse-q1',
 infinitive:'infinitive-completion infinitive-object infinitive-sentence infinitive-purpose-comparison inf-verb',
 participle:'participle-main-event participle-form participle-agreement participle-whole-sentence participle-circumstance participle-transfer-cultivation intermediate-conditions-q1',
 absolutive:'absolutive-accomplished-action absolutive-object absolutive-participle-contrast absolutive-repeated-method absolutive-form absolutive-transfer-entering intermediate-reflection-q3 advanced-right-view-q3 advanced-path-analysis-q3',
 passive:'passive-affected-subject passive-active-comparison passive-plural-subject passive-separate-clauses passive-plural passive-transfer-singular checkpoint-passive-transfer intermediate-reflection-q1 intermediate-thoughts-q3 advanced-five-reflections-q1',
 negation:'negation-statement negation-word negation-instruction negation-scope neg-statement neg-warning',
 sandhi:'map-compound-meaning map-compound joining-these-five joining-first-person joining-compound-members joining-both-features join-five join-aging translation-joined advanced-salla-verse-q2',
 connective:'map-small-connecting-words connective-noun-alternatives connective-clause-alternatives connective-coordination connective-qualification connect-alternative quotation-address-boundary quotation-reply-speaker quotation-inner-thought quotation-full-iti quote-marker quote-iti advanced-right-view-q2'
};
export const evidenceTopics=Object.fromEntries(Object.entries(targeted).flatMap(([topic,ids])=>ids.split(' ').map(id=>[id,topic])));
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const date=v=>Number.isFinite(v)&&v>=0?v:0;
const taskById=new Map(grammarTasks.map(t=>[t.id,t]));
const sourceId=ref=>ref?.split(':')[0]||'';
const own=(o,k)=>object(o)&&Object.hasOwn(o,k)?o[k]:undefined;
const reviewDelay=3*86400000;
export function courseGrammarEvidence(lessons,sessions={},history={},skipped={}){
 const byTopic=Object.fromEntries(grammarTopics.map(t=>[t.id,[]]));
 for(const lesson of lessons){
  const skip=own(skipped,lesson.id);if(skip?.version===lesson.version&&Number.isFinite(skip.at)&&skip.at>=0)continue;
  const rawHistory=own(history,lesson.id),rawCurrent=own(sessions,lesson.id);
  const attempts=[...(Array.isArray(rawHistory)?rawHistory:[]),rawCurrent].map(raw=>normalizeLessonSession(lesson,raw)).filter(Boolean);
  if(!attempts.length)continue;
  const items=lesson.steps.map(step=>({id:step.id,ref:step.sourceSegment||step.sources?.[0]?.ref||lesson.sourceSegment,kind:'core',step}));
  for(const e of exercisesFor(lesson))if(!['order','compare','compose','analysis'].includes(e.kind))items.push({id:e.id,ref:e.ref,kind:'extended'});
  for(const item of items){
   const topic=evidenceTopics[item.id];if(!topic)continue;
   // Prefer the newest actual response (not a newly started blank session).
   let latest=null;
   for(const s of attempts){
    if(item.kind==='core'){
     const a=s.answers[item.id];if(!a)continue;
     const r=s.review?.results?.[item.id],weak=!a.correct||a.assisted;
     latest={weak,unresolved:weak&&!(r?.selected===item.step.answer&&!r.assisted),stamp:a.at,attempts:r?.attempts||0};
    }else{
     const r=s.extended?.results[item.id];if(!r)continue;
     latest={weak:r.correct!==true||r.assisted||r.attempts>1,unresolved:r.correct!==true||r.assisted,stamp:s.startedAt,attempts:r.attempts};
    }
   }
   if(latest)byTopic[topic].push({id:lesson.id+'/'+item.kind+'/'+item.id,ref:item.ref,...latest});
  }
 }
 return byTopic;
}
export function normalizeAdaptiveResponse(task,response){
 if(task.kind==='choice')return task.choices.includes(response)?response:'';
 return typeof response==='string'?response.slice(0,200):'';
}
export const gradeAdaptive=(task,response)=>task.kind==='choice'?response===task.answer:normalizeTyped(response,'pi')===normalizeTyped(task.answer,'pi');
export function normalizeAdaptive(raw){
 if(raw?.version!==1)return {version:1,results:{},active:null};
 const results={};
 for(const task of grammarTasks){
  const r=own(raw?.results,task.id);if(!object(r)||!Number.isSafeInteger(r.attempts)||r.attempts<1)continue;
  const response=normalizeAdaptiveResponse(task,r.response);if(!response.trim())continue;
  results[task.id]={response,correct:gradeAdaptive(task,response),assisted:r.assisted===true,attempts:r.attempts,at:date(r.at),key:typeof r.key==='string'?r.key.slice(0,16000):''};
 }
 const a=raw?.active,t=taskById.get(a?.id);let active=null;
 if(t&&a.phase==='question')active={id:t.id,phase:'question',response:normalizeAdaptiveResponse(t,a.response),assisted:a.assisted===true,key:typeof a.key==='string'?a.key.slice(0,16000):''};
 else if(t&&a.phase==='feedback'&&results[t.id]){const r=results[t.id];active={id:t.id,phase:'feedback',response:r.response,assisted:r.assisted,key:r.key}}
 return {version:1,results,active};
}
const unaided=r=>r?.correct===true&&!r.assisted;
// Key changes when a new weak course answer occurs. Earlier transfer attempts
// remain in the record but cannot discharge that new evidence automatically.
export const evidenceKey=entries=>entries.filter(e=>e.weak).map(e=>e.id+'@'+e.stamp+'#'+e.attempts).sort().join('|');
export function grammarProgress(evidence,raw,now=Date.now()){
 const {results}=normalizeAdaptive(raw);
 return grammarTopics.map(topic=>{
  const entries=evidence[topic.id]||[],weak=entries.filter(e=>e.weak),key=evidenceKey(entries);
  const attempted=topic.items.filter(t=>results[t.id]),passed=attempted.filter(t=>unaided(results[t.id])&&results[t.id].key===key);
  const sources=new Set(passed.map(t=>sourceId(t.ref)));
  const unresolved=attempted.filter(t=>!unaided(results[t.id]));
  const demonstrated=sources.size>=2&&passed.some(t=>t.kind==='type')&&unresolved.length===0;
  const lastPass=Math.max(0,...passed.map(t=>results[t.id].at));
  const due=demonstrated&&lastPass+reviewDelay<=now;
  const started=attempted.length>0;
  const need=unresolved.length>0||(!demonstrated&&(weak.length>0||started));
  const priority=unresolved.length*6+weak.filter(e=>e.unresolved).length*4+weak.length*2+(started?1:0);
  return {...topic,entries,weak,key,sources:[...sources],passed:passed.map(t=>t.id),unresolved:unresolved.map(t=>t.id),attempted:attempted.length,demonstrated,due,need,priority,nextDue:demonstrated?lastPass+reviewDelay:null};
 });
}
export function recommendGrammar(evidence,raw,now=Date.now()){
 const progress=grammarProgress(evidence,raw,now);
 return progress.filter(t=>t.need||t.due).sort((a,b)=>Number(b.need)-Number(a.need)||b.priority-a.priority||a.id.localeCompare(b.id))[0]||null;
}
export function chooseGrammarTask(topic,raw){
 const {results}=normalizeAdaptive(raw);
 // Do not use the exact source segment as the first transfer example if
 // another is available; seek different discourse and format, then weakest
 // unresolved examples. Successful repetitions cannot count as new sources.
 const failedRefs=new Set(topic.weak.map(e=>e.ref)),failedDiscourses=new Set(topic.weak.map(e=>sourceId(e.ref)));
 const fresh=topic.items.filter(t=>!results[t.id]||results[t.id].key!==topic.key);
 const passedTypes=new Set(topic.items.filter(t=>topic.passed.includes(t.id)).map(t=>t.kind));
 const score=t=>Number(!failedRefs.has(t.ref))*8+Number(!failedDiscourses.has(sourceId(t.ref)))*4+Number(!topic.sources.includes(sourceId(t.ref)))*3+Number(!passedTypes.has(t.kind))*2;
 const sort=(a,b)=>score(b)-score(a)||date(results[a.id]?.at)-date(results[b.id]?.at)||a.id.localeCompare(b.id);
 // Resolve a previous wrong response after testing another example; alternate
 // with fresh items rather than repeatedly presenting the same failed form.
 const unresolved=topic.items.filter(t=>topic.unresolved.includes(t.id)).sort((a,b)=>date(results[a.id]?.at)-date(results[b.id]?.at));
 const recent=topic.items.filter(t=>results[t.id]).sort((a,b)=>date(results[b.id]?.at)-date(results[a.id]?.at))[0];
 if(unresolved.length&&(!fresh.length||!topic.unresolved.includes(recent?.id)))return unresolved[0];
 return [...fresh].sort(sort)[0]||[...unresolved].sort(sort)[0]||[...topic.items].sort((a,b)=>date(results[a.id]?.at)-date(results[b.id]?.at)||sort(a,b))[0];
}
export function startAdaptive(evidence,raw,topicId,now=Date.now()){
 const state=normalizeAdaptive(raw);if(state.active)return state;
 const topic=topicId?grammarProgress(evidence,state,now).find(t=>t.id===topicId):recommendGrammar(evidence,state,now);
 if(!topic)return state;
 const task=chooseGrammarTask(topic,state);
 return {...state,active:{id:task.id,phase:'question',response:'',assisted:false,key:topic.key}};
}
export function selectAdaptive(raw,value){
 const state=normalizeAdaptive(raw),a=state.active,task=taskById.get(a?.id);
 if(a?.phase!=='question')return state;
 return {...state,active:{...a,response:normalizeAdaptiveResponse(task,value)}};
}
export function assistAdaptive(raw){
 const state=normalizeAdaptive(raw),a=state.active;
 if(a?.phase!=='question')return state;
 return {...state,active:{...a,assisted:true}};
}
export function submitAdaptive(raw,now=Date.now()){
 const state=normalizeAdaptive(raw),a=state.active,task=taskById.get(a?.id);
 if(a?.phase!=='question'||!a.response.trim())return state;
 const record={response:a.response,correct:gradeAdaptive(task,a.response),assisted:a.assisted,attempts:(state.results[a.id]?.attempts||0)+1,at:date(now),key:a.key};
 return {...state,results:{...state.results,[a.id]:record},active:{...a,phase:'feedback'}};
}
export function nextAdaptive(raw){const state=normalizeAdaptive(raw);return state.active?.phase==='feedback'?{...state,active:null}:state;}
export const adaptiveTask=id=>taskById.get(id)||null;
export function adaptiveChoiceOrder(task,attempts=0){
 if(task?.kind!=='choice')return [];
 const n=task.choices.length,shift=(Number(task.id.split('-').at(-1))+attempts)%n;
 return task.choices.slice(shift).concat(task.choices.slice(0,shift));
}
