// Selected vocabulary and inflection anchors in the EBS reviewed reader.
// A source segment and exact surface identify each occurrence. The reader,
// contextual analyses, ranked deck, and inflection table remain authoritative.
// This layer contains no independent dictionary or progress record.
import {readingKey} from './reading-notes.js?v=course-reviews-3';
import {normalize,wordId,formId,isWaitingForReview} from '../../assets/pali-learning.js?v=course-foundations-2';

export const lessonAnchors={
 'pali-sounds':[['mn19:1.1','Evaṁ','sutaṁ'],['mn19:1.2','bhagavā'],['mn19:1.5','bhikkhū'],['an5.57:1.5','maraṇaṁ'],['an5.57:1.8','kammaṁ']],
 'pali-language-map':[['an5.57:7.3','maggo','sañjāyati'],['an5.57:7.4','maggaṁ','āsevati'],['an5.57:1.7','kammadāyādo'],['mn19:8.9','cittaṁ']],
 'pali-sentence':[['mn19:1.2','bhagavā','samayaṁ','viharati','ārāme'],['mn19:1.3','bhikkhū','āmantesi']],
 'pali-noun-roles':[['mn19:1.3','bhikkhū'],['mn19:1.5','bhikkhū'],['an5.57:7.3','maggo'],['an5.57:7.4','maggaṁ'],['mn19:1.2','ārāme'],['mn19:8.9','cittaṁ']],
 'pali-agreement':[['mn19:13.1','kāyo','sati','cittaṁ','vīriyaṁ','ekaggaṁ'],['an5.57:7.2','sabbe','sattā']],
 'pali-negation':[['mn19:8.4','na','saṁvattati','parabyābādhāya'],['an5.57:1.3','anatīto'],['mn19:27.2','mā','pamādattha']],
 'pali-pronouns':[['mn19:7.2','So','tā','gāvo'],['mn19:3.3','ayaṁ'],['mn19:8.13','me'],['mn19:27.2','vo']],
 'pali-instrumental':[['mn19:7.2','daṇḍena'],['an5.57:1.1','itthiyā','purisena'],['an5.57:2.2','kāyena','vācāya','manasā']],
 'pali-genitive':[['mn19:6.1','cetaso'],['mn19:7.5','akusalānaṁ','dhammānaṁ','kusalānaṁ'],['mn19:26.1','atthassa'],['mn19:1.2','anāthapiṇḍikassa']],
 'pali-person-tense':[['mn19:1.2','viharati'],['mn19:1.3','āmantesi'],['mn19:1.5','paccassosuṁ'],['an5.57:1.8','karissāmi'],['an5.57:1.9','bhavissāmī'],['an5.57:11.2','karissanti','bhavissantī']],
 'pali-infinitives':[['an5.57:16.2','Kāmāni','paṭisevituṁ'],['an5.57:16.1','bhabbo','etarahi'],['mn19:26.1','atthassa','viññāpanāya']],
 'pali-sandhi-compounds':[['an5.57:1.1','Pañcimāni'],['an5.57:1.3','Jarādhammomhi'],['an5.57:1.4','Byādhidhammomhi'],['an5.57:1.7','kammadāyādo','kammabandhu','kammapaṭisaraṇo']],
 'pali-connectives':[['an5.57:1.1','vā','gahaṭṭhena','pabbajitena'],['an5.57:2.3','sabbaso','pana','tanu','hoti']],
 'pali-quotation':[['mn19:1.4','bhikkhavo','ti'],['mn19:1.5','Bhadante','paccassosuṁ'],['mn19:2.2','vihareyyan'],['mn19:23.2','vimuttamiti']],
 'an557-aging':[['an5.57:1.3','Jarādhammomhi','jaraṁ','anatīto'],['an5.57:7.2','sabbe','sattā','jarādhammā','anatītā']],
 'an557-illness':[['an5.57:1.4','Byādhidhammomhi','byādhiṁ'],['an5.57:8.1','byādhidhammā'],['an5.57:3.2','ārogye','ārogyamado'],['an5.57:3.3','paccavekkhato']],
 'an557-death':[['an5.57:1.5','Maraṇadhammomhi','maraṇaṁ'],['an5.57:9.1','maraṇadhammā'],['an5.57:4.2','jīvite','jīvitamado'],['an5.57:6.4','duccaritaṁ']],
 'an557-separation':[['an5.57:1.6','Sabbehi','piyehi','manāpehi','nānābhāvo','vinābhāvo'],['an5.57:5.2','piyesu','manāpesu'],['an5.57:10.1','sattānaṁ']],
 'an557-deeds':[['an5.57:1.7','Kammassakomhi','kammadāyādo','kammayoni'],['an5.57:1.8','kammaṁ','kalyāṇaṁ','pāpakaṁ','karissāmi'],['an5.57:11.2','karissanti','dāyādā','bhavissantī']],
 'pali-relative-clauses':[['an5.57:1.8','Yaṁ','kammaṁ'],['an5.57:1.9','tassa'],['an5.57:2.3','yo','so','yobbanamado'],['mn19:6.1','Yaññadeva','tathā']],
 'pali-conditionals':[['an5.57:13.1','Ahañce','jiguccheyyaṁ'],['mn19:7.1','gopālako','rakkheyya'],['mn19:7.2','sannivāreyya'],['mn19:8.5','anuvicāreyyaṁ','samanupassāmi']],
 'pali-participles':[['mn19:3.1','viharato','uppajjati','kāmavitakko'],['an5.57:14.1','viharanto'],['an5.57:7.5','āsevato','bhāvayato','bahulīkaroto']],
 'pali-absolutives':[['mn19:2.2','katvā','vitakke'],['an5.57:14.2','ñatvā','dhammaṁ'],['mn19:14.1','upasampajja','vihāsiṁ','jhānaṁ']],
 'pali-passive':[['an5.57:6.4','duccaritaṁ','pahīyati'],['an5.57:7.5','saṁyojanāni','pahīyanti'],['mn19:8.9','ūhaññeyya'],['mn19:23.2','vimuccittha','vimuttasmiṁ']],
 'pali-clause-workshop':[['mn19:6.2','Kāmavitakkañce','bhikkhave','bhikkhu','pahāsi'],['mn19:11.4','avihiṁsāvitakkāya','cittaṁ','namati']],
 'pali-translation-workshop':[['mn19:13.1','vīriyaṁ','ahosi','sati','kāyo','cittaṁ'],['an5.57:7.4','maggaṁ','āsevati'],['mn19:7.5','addasaṁ']],
 'pali-reading-checkpoint':[['an5.57:11.3','maggo','sañjāyati'],['an5.57:11.5','saṁyojanāni','anusayā'],['mn19:25.2','upanissāya','vihareyya'],['mn19:25.7','vivareyya','pidaheyya','kummaggaṁ']]
};

export function uniqueSkills(items){const seen=new Map();for(const item of items)if(item&&!seen.has(item.id))seen.set(item.id,item);return [...seen.values()]}
export function typedFormItem(item){
 return item?.kind==='form'?{...item,id:formId(item.r,item.tag,'type'),choiceId:item.id,mode:'type'}:null;
}
export function acceptsInflection(item,value){
 return typeof value==='string'&&value.trim()!==''&&item.variants.some(v=>normalize(v)===normalize(value));
}
export function skillAssessmentEvents(item,{correct,assisted}){
 const events=[{id:item.id,event:assisted?'study':correct?'pass':'miss'}];
 if(item.mode==='type'&&item.choiceId&&correct&&!assisted)events.push({id:item.choiceId,event:'pass',source:'Typed inflection'});
 return events;
}
// Reuse exact, reviewed contextual analyses; never obtain a headword merely
// by guessing among identical surface spellings. Unmapped anchors stay in the
// word bank for reading, but are not given a fabricated skill or progress ID.
export function buildGuidedBanks(db,plan,lines){
 const byLine=new Map(lines.map(l=>[l.id,l])),byRank=new Map(),banks=new Map();
 for(const item of plan.byId.values())if(item.kind==='form'){
  if(!byRank.has(item.r))byRank.set(item.r,[]);
  byRank.get(item.r).push(item);
 }
 for(const [id,anchors] of Object.entries(lessonAnchors)){
  const rows=[],missing=[];
  for(const [ref,...forms] of anchors){
   const line=byLine.get('sc/'+readingKey(ref));
   for(const surface of forms){
    const t=line?.tokens.find(t=>normalize(t.text)===normalize(surface)&&t.context?.length===1&&t.context[0].review?.status!=='abbreviation');
    if(!t){missing.push({ref,surface});continue}
    const c=t.context[0],r=db.rank(t);
    const baseWord=r?plan.byId.get(wordId(r)):plan.contextualItem(line,t);
    const word=baseWord?{...baseWord,l:line,t,guideContext:c.meaning}:null;
    // Exact inflection practice is included only when the reviewed reading
    // identifies one compatible paradigm cell, not a homographic possibility.
    const candidates=plan.formsOf(t),exact=candidates.length===1?{...typedFormItem(candidates[0]),l:line,t}:null;
    const table=r?(byRank.get(r)||[]).map(typedFormItem):[];
    rows.push({ref,surface:t.text,lemma:c.lemma,meaning:c.meaning,grammar:c.grammar,line,word,exact,table});
   }
  }
  banks.set(id,{rows,missing,items:uniqueSkills(rows.flatMap(r=>[r.word,r.exact]))});
 }
 return banks;
}
// No new counters, dates or marks: the profile's existing skill state and
// 24-hour deferrals are the sole source of review eligibility.
export function introducedSkills(progress,banks,hasPractised=()=>false){
 return uniqueSkills(progress.filter(row=>!row.skipped&&(row.session||row.completed)).flatMap(row=>{
  const bank=banks.get(row.lesson.id);if(!bank)return [];
  // Optional paradigm cells join the schedule only after a learner has
  // actually begun them. Do not unleash the whole dictionary on a beginner.
  return [...bank.items,...bank.rows.flatMap(r=>r.table.filter(hasPractised))];
 }));
}
export function guidedReviewSummary(items,status,deferred={},now=Date.now()){
 const ordered=uniqueSkills(items);
 const unresolved=ordered.filter(x=>status(x)!=='Mastered');
 const unpaused=unresolved.filter(x=>!(Number.isFinite(deferred?.[x.id])&&deferred[x.id]>now));
 const waitingItems=unpaused.filter(x=>isWaitingForReview(status(x)));
 const gaps=unpaused.filter(x=>!isWaitingForReview(status(x)));
 const review=gaps.filter(x=>['Review due','Practising'].includes(status(x)));
 return {total:ordered.length,mastered:ordered.filter(x=>status(x)==='Mastered').length,available:gaps,review,fresh:gaps.filter(x=>!review.includes(x)),paused:unresolved.length-unpaused.length,waiting:waitingItems.length,waitingItems};
}
