// Integration with the actual EBS deck, contextual reader and paradigms.
// No network or new progress store is necessary.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
globalThis.fetch=async input=>{
 const path=String(input).split('?')[0];assert.ok(path.startsWith('/'));
 const data=await readFile(resolve(root,'.'+path),'utf8');
 return {ok:true,json:async()=>JSON.parse(data)};
};
const {openStudy}=await import('../assets/pali-db.js');
const {curriculum,guidedLines}=await import('../pali/study/curriculum.js');
const {guidedLessons}=await import('../pali/study/guided-lessons.js');
const {stage,record,wordId,formId,historyFor,setManualMastery}=await import('../assets/pali-learning.js');
const {lessonAnchors,buildGuidedBanks,typedFormItem,uniqueSkills,acceptsInflection,skillAssessmentEvents,introducedSkills,guidedReviewSummary}=await import('../pali/study/lesson-skill-map.js');
const db=await openStudy(),plan=await curriculum(db,db.lines),banks=buildGuidedBanks(db,plan,guidedLines());
const all=uniqueSkills([...banks.values()].flatMap(b=>b.items));
test('all 27 units have word banks using all selected reviewed source occurrences and existing skill IDs',()=>{
 assert.deepEqual([...banks.keys()].sort(),guidedLessons.map(l=>l.id).sort());
 assert.equal(Object.values(lessonAnchors).flat().reduce((n,[,...f])=>n+f.length,0),184);
 let linked=0,exact=0,tableCount=0;
 for(const [id,b] of banks){
  assert.equal(b.missing.length,0,id);assert.ok(b.rows.length>=4,id);
  assert.equal(b.items.length,new Set(b.items.map(x=>x.id)).size);
  for(const row of b.rows){
   assert.ok(row.meaning&&row.grammar&&row.lemma&&row.line.tokens.some(t=>t.text===row.surface),id);
   if(row.word){linked++;assert.ok(plan.byId.has(row.word.id));if(row.word.kind==='word')assert.equal(row.word.id,wordId(row.word.r))}
   if(row.exact){exact++;assert.ok(plan.byId.has(row.exact.choiceId));assert.equal(row.exact.id,formId(row.exact.r,row.exact.tag,'type'));assert.ok(row.table.some(x=>x.id===row.exact.id))}
   if(row.table.length){tableCount++;assert.ok(row.table.every(x=>x.variants.length&&plan.byId.has(x.choiceId)))}
  }
 }
 assert.equal(linked,184);assert.equal(exact,63);assert.equal(tableCount,105);assert.equal(all.length,164);
});
test('written inflections use the dedicated existing typed key and only unaided correct production also records recognition',()=>{
 const exact=all.find(x=>x.mode==='type'&&x.variants.some(v=>/[ṃṁ]/u.test(v)));
 assert.ok(exact);const answer=exact.variants.find(v=>/[ṃṁ]/u.test(v));
 assert.equal(acceptsInflection(exact,answer.replace(/ṃ/g,'ṁ')),true);
 assert.equal(acceptsInflection(exact,answer+'a'),false);
 assert.equal(acceptsInflection(exact,''),false);
 assert.deepEqual(skillAssessmentEvents(exact,{correct:true,assisted:false}),[{id:exact.id,event:'pass'},{id:exact.choiceId,event:'pass',source:'Typed inflection'}]);
 assert.deepEqual(skillAssessmentEvents(exact,{correct:true,assisted:true}),[{id:exact.id,event:'study'}]);
 assert.deepEqual(skillAssessmentEvents(exact,{correct:false,assisted:false}),[{id:exact.id,event:'miss'}]);
 const ordinary=plan.byId.get(exact.choiceId);
 assert.equal(typedFormItem(ordinary).id,exact.id);
 assert.deepEqual(skillAssessmentEvents(ordinary,{correct:true,assisted:false}),[{id:ordinary.id,event:'pass'}]);
});
test('introduced review is deduplicated; skipped and unstarted chapters are not forced; optional paradigm cells join only after use',()=>{
 const l=guidedLessons[0],bank=banks.get(l.id);
 const chosen=bank.rows.flatMap(r=>r.table).find(x=>!bank.items.some(y=>y.id===x.id));
 assert.ok(chosen);
 const progress=guidedLessons.map((lesson,i)=>({lesson,session:i===0?{}:null,completed:false,skipped:i===1}));
 assert.deepEqual(introducedSkills(progress,banks),bank.items);
 const later=introducedSkills(progress,banks,x=>x.id===chosen.id);
 assert.equal(later.length,bank.items.length+1);assert.ok(later.some(x=>x.id===chosen.id));
 assert.equal(introducedSkills(progress.map(x=>({...x,skipped:true})),banks).length,0);
 const whole=introducedSkills(guidedLessons.map(lesson=>({lesson,completed:true})),banks);
 assert.equal(whole.length,all.length);
});
test('the existing profile ledger schedules recall, misses and manual mastery without duplicating lesson progress',()=>{
 const storage={};Object.defineProperties(storage,{
  getItem:{value:k=>storage[k]??null},setItem:{value:(k,v)=>{storage[k]=v}}
 });globalThis.localStorage=storage;
 const uid='course-bank-test',other='other-profile',item=all.find(x=>x.kind==='word'),form=all.find(x=>x.mode==='type'),now=1000000,day=86400000;
 const status=(x,t=now)=>stage(historyFor(uid).get(x.id),false,t);
 assert.equal(status(item),'Unseen');
 record(uid,item.id,'pass','Course word bank',now);assert.equal(status(item),'Recognised');
 record(uid,item.id,'pass','Course word bank',now+1);assert.equal(status(item),'Mastered');
 assert.equal(status(item,now+3*day+1),'Review due');
 const summary=guidedReviewSummary([item,item,form],x=>status(x,now+3*day+1),{},now+3*day+1);
 assert.deepEqual(summary.review.map(x=>x.id),[item.id]);assert.deepEqual(summary.fresh.map(x=>x.id),[form.id]);assert.equal(summary.total,2);
 const paused=guidedReviewSummary([item,form],x=>status(x,now+3*day+1),{[item.id]:now+4*day},now+3*day+1);
 assert.equal(paused.review.length,0);assert.equal(paused.paused,1);
 record(uid,item.id,'miss','Course word bank',now+4*day);assert.equal(status(item,now+4*day),'Cooling down');
 setManualMastery(uid,item.id,true,'Self-assessment',now+4*day);assert.equal(status(item),'Mastered');
 setManualMastery(uid,item.id,false);assert.equal(status(item),'Cooling down');
 assert.equal(historyFor(other).size,0);
 for(const e of skillAssessmentEvents(form,{correct:true,assisted:false}))record(uid,e.id,e.event,'Typed inflection',now);
 assert.equal(historyFor(uid).get(form.id).streak,1);assert.equal(historyFor(uid).get(form.choiceId).streak,1);
 assert.equal(Object.keys(storage).some(k=>k.includes('lessonSessions')),false);
});
