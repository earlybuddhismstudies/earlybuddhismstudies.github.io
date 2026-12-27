// Adaptive selection of existing course vocabulary and written-form skills.
// This module never writes the ledger, creates IDs, or assigns mastery.
import {introducedSkills,uniqueSkills,acceptsInflection} from './lesson-skill-map.js?v=course-activity-1';
import {normalize,isWaitingForReview,isManuallyMastered} from '../../assets/pali-learning.js?v=course-activity-1';
import {reviewClock,normalizeReviewSpacing,reviewReady,reviewRemainingExercises,reviewCalendarDue} from '../../assets/pali-review-schedule.js?v=course-activity-1';

const kinds=new Set(['word','meaning','form']);
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const entry=(ledger,id)=>ledger instanceof Map?ledger.get(id):own(ledger,id);
const finite=v=>Number.isFinite(v)&&v>=0;
const discourse=ref=>String(ref||'').split(':')[0];
const matchesMode=(item,mode)=>mode==='forms'?item.kind==='form':mode==='words'?item.kind==='word'||item.kind==='meaning':kinds.has(item.kind);
const paused=(item,deferred,now)=>finite(own(deferred,item.id))&&deferred[item.id]>now;
export const hasAssessedWordMiss=record=>Number.isFinite(record?.attempts)&&record.attempts>0&&record.streak===0;

/** Existing introduced IDs, plus their eligible, reviewed source occurrences.
 * Optional paradigm cells remain eligible after practice but have no invented
 * context. Only an exact stable ID match can attach an occurrence to a form. */
export function buildAdaptiveWordPool(progress,banks,hasPractised=()=>false){
 const items=introducedSkills(progress,banks,hasPractised).filter(x=>kinds.has(x.kind));
 const contexts=new Map(items.map(item=>[item.id,new Map()]));
 for(const row of progress){
  if(row.skipped||!row.session&&!row.completed)continue;
  const bank=banks.get(row.lesson.id);if(!bank)continue;
  for(const anchor of bank.rows){
   for(const item of [anchor.word,anchor.exact]){
    const group=item&&contexts.get(item.id);if(!group)continue;
    const line=anchor.line||item.l,surface=anchor.surface||item.t?.text;
    if(typeof anchor.ref!=='string'||typeof surface!=='string'||!surface.trim()||typeof line?.pi!=='string')continue;
    // A reviewed before-ti spelling can identify the paradigm cell without
    // being one of its accepted standalone forms. Keep that cell available as
    // dictionary practice, but do not use an incompatible source-form cloze.
    if(item.kind==='form'&&!acceptsInflection(item,surface))continue;
    // Keep source, token and reviewed analysis together; no spelling lookup.
    const key=JSON.stringify([anchor.ref,normalize(surface),item.t?.j??null]);
    if(!group.has(key))group.set(key,{key,ref:anchor.ref,surface,line,item,meaning:anchor.meaning,grammar:anchor.grammar,lemma:anchor.lemma});
   }
  }
 }
 return items.map(item=>({...item,contexts:[...contexts.get(item.id).values()]}));
}

/** Available/review/fresh arrays and numeric counts for the selected mode.
 * status() is authoritative: manual/legacy mastery is excluded before ledger
 * heuristics. A study event may update last but never clears an assessed miss. */
export function adaptiveWordSummary(pool,status,ledger,deferred={},mode='mixed',now=Date.now()){
 const clock=reviewClock(now),at=clock.now,useCount=typeof now==='object'&&now!==null;
 const schedule=item=>useCount?normalizeReviewSpacing(entry(ledger,item.id)?.reviewSpacing):null;
 const items=uniqueSkills(pool.filter(item=>matchesMode(item,mode)));
 const masteredItems=items.filter(item=>status(item)==='Mastered');
 const remaining=items.filter(item=>status(item)!=='Mastered');
 const pausedItems=remaining.filter(item=>paused(item,deferred,at));
 const waitingItems=remaining.filter(item=>!paused(item,deferred,at)&&isWaitingForReview(status(item)));
 const available=remaining.filter(item=>!paused(item,deferred,at)&&!isWaitingForReview(status(item)));
 const weaknesses=available.filter(item=>hasAssessedWordMiss(entry(ledger,item.id)));
 const due=available.filter(item=>!weaknesses.includes(item)&&status(item)==='Review due');
 const recognised=waitingItems.filter(item=>status(item)==='Recognised');
 const studied=available.filter(item=>!weaknesses.includes(item)&&!due.includes(item)&&status(item)==='Studied');
 const review=[...weaknesses,...due];
 const fresh=available.filter(item=>!review.includes(item)&&!studied.includes(item));
 const scheduledItems=items.filter(item=>{
  const record=entry(ledger,item.id),spacing=schedule(item);
  return !isManuallyMastered(record)&&(spacing?!reviewReady(spacing,clock):record?.attempts>0&&finite(record.due)&&record.due>at);
 });
 const dates=scheduledItems.map(item=>{
  const spacing=schedule(item),due=spacing?reviewCalendarDue(spacing):entry(ledger,item.id).due;
  return Math.max(finite(due)?due:0,paused(item,deferred,at)?deferred[item.id]:0);
 }).filter(due=>due>at);
 dates.push(...pausedItems.filter(item=>!scheduledItems.includes(item)).map(item=>deferred[item.id]));
 const nextDue=dates.length?Math.min(...dates):null;
 const distances=scheduledItems.filter(item=>!paused(item,deferred,at)).map(item=>reviewRemainingExercises(schedule(item),clock)).filter(n=>Number.isSafeInteger(n)&&n>0);
 const nextExercises=distances.length?Math.min(...distances):null;
 return {mode,total:items.length,available,weaknesses,due,recognised,studied,fresh,review,mastered:masteredItems.length,paused:pausedItems.length,waiting:waitingItems.length,masteredItems,pausedItems,waitingItems,scheduledItems,nextDue,nextExercises};
}

/** Choose from the shared eligible pool: due misses, other due reviews, study,
 * then new items. Scheduled reviews never bypass their delay, even in a tiny
 * pool. Stable pool ordering resolves ties. Returns an item or null. */
export function nextAdaptiveWord(pool,{status,ledger,deferred={},mode='mixed',previousId,now=Date.now()}){
 const summary=adaptiveWordSummary(pool,status,ledger,deferred,mode,now);
 let candidates=summary.available;
 if(candidates.some(item=>item.id!==previousId))candidates=candidates.filter(item=>item.id!==previousId);
 const level=item=>summary.weaknesses.includes(item)?0:summary.due.includes(item)?1:summary.studied.includes(item)?2:3;
 const previous=pool.find(item=>item.id===previousId);
 // Mix vocabulary and written forms only within the same evidence priority.
 const sameKind=item=>mode==='mixed'&&previous&&((item.kind==='form')===(previous.kind==='form'))?1:0;
 const date=item=>{
  const record=entry(ledger,item.id),spacing=typeof now==='object'&&now!==null?normalizeReviewSpacing(record?.reviewSpacing):null;
  // Count-based tasks are ordered by their actual scheduling assessment, not
  // by a compatibility minute deadline. Later reading can update `last`.
  if(spacing)return reviewCalendarDue(spacing)??spacing.at;
  return finite(record?.due)?record.due:finite(record?.last)?record.last:0;
 };
 return candidates.map((item,index)=>({item,index})).sort((a,b)=>level(a.item)-level(b.item)||sameKind(a.item)-sameKind(b.item)||date(a.item)-date(b.item)||a.index-b.index)[0]?.item||null;
}

/** Prefer another discourse, then another segment, then another occurrence.
 * A form with no reviewed occurrence returns null (dictionary-only practice). */
export function chooseWordContext(item,previousKey){
 const contexts=item?.contexts||[];if(!contexts.length)return null;
 const prior=contexts.find(context=>context.key===previousKey);if(!prior)return contexts[0];
 return contexts.find(context=>discourse(context.ref)!==discourse(prior.ref))||
  contexts.find(context=>context.ref!==prior.ref)||contexts.find(context=>context.key!==prior.key)||prior;
}

const stopwords=new Set('a an the to of in on for by with and or is are was were be being been as at from that this these those it its one someone something person act action'.split(' '));
const glossTokens=text=>new Set(String(text||'').normalize('NFC').toLowerCase().match(/[\p{L}\p{M}]+/gu)?.filter(word=>!stopwords.has(word)&&word.length>1)||[]);
const plain=text=>String(text||'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim();
const phrases=text=>String(text||'').split(/[;·/]|\s+or\s+/iu).map(plain).filter(Boolean);
/** Conservative lexical-overlap exclusion, not automatic semantic validation.
 * Headword labels make the identification explicit even for broad glosses. */
export function wordGlossesOverlap(a,b){
 const pa=plain(a),pb=plain(b);if(!pa||!pb)return true;
 if(pa===pb)return true;
 const aa=phrases(a),bb=new Set(phrases(b));if(aa.some(p=>bb.has(p)))return true;
 const x=glossTokens(a),y=glossTokens(b);if(!x.size||!y.size)return true;
 const common=[...x].filter(word=>y.has(word)).length;
 return common>=Math.min(x.size,y.size)*.6;
}
function wordOption(item,context){
 if(!['word','meaning'].includes(item?.kind))return null;
 const headword=item.kind==='word'?item.text:context?.lemma||item.t?.context?.[0]?.lemma;
 const meaning=item.kind==='word'?item.answer:context?.meaning||item.answer;
 if(typeof headword!=='string'||!headword.trim()||typeof meaning!=='string'||!meaning.trim())return null;
 return {value:item.id,label:headword+' — '+meaning,headword,meaning};
}

/** Return {choices,targetId} for vocabulary recognition. Each choice identifies
 * an existing headword plus its existing dictionary/contextual gloss. Exclude
 * the same rank/headword and strongly overlapping glosses, including overlap
 * between distractors. Fewer than two choices must be treated as study only. */
export function wordTaskOptions(item,pool,context){
 const target=wordOption(item,context);if(!target)return {choices:[],targetId:item?.id||null};
 const options=[target],seen=new Set([item.id]),rank=item.r;
 for(const other of pool){
  if(seen.has(other.id)||other.kind==='form'||rank!=null&&other.r===rank)continue;
  const otherContext=chooseWordContext(other),option=wordOption(other,otherContext);if(!option)continue;
  if(options.some(selected=>normalize(selected.headword)===normalize(option.headword)||wordGlossesOverlap(selected.meaning,option.meaning)))continue;
  // Different aliases of the same selected rank are not distinct alternatives.
  if(other.r!=null&&options.some(selected=>pool.find(candidate=>candidate.id===selected.value)?.r===other.r))continue;
  options.push(option);seen.add(other.id);if(options.length===4)break;
 }
 // Deterministic rotation keeps the answer from always occupying the first slot.
 const shift=[...item.id].reduce((sum,c)=>sum+c.codePointAt(0),0)%options.length;
 return {choices:options.slice(shift).concat(options.slice(0,shift)),targetId:item.id};
}

/** Mask every standalone occurrence of the reviewed surface without changing
 * punctuation, spacing, source lineation, or any other character. Unicode
 * decomposition, case and the equivalent ṁ/ṃ spellings are accepted. */
export function maskWordContext(context){
 const text=context?.line?.pi;if(typeof text!=='string')return '';
 const surface=normalize(context?.surface||'');if(!surface)return text;
 return text.replace(/[\p{L}\p{M}]+/gu,word=>normalize(word)===surface?'[…]':word);
}
