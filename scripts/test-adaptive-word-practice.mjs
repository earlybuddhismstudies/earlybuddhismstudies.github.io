import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildAdaptiveWordPool,adaptiveWordSummary,nextAdaptiveWord,chooseWordContext,wordTaskOptions,maskWordContext,wordGlossesOverlap,hasAssessedWordMiss} from '../pali/study/adaptive-word-practice.js';
import {buildGuidedBanks,introducedSkills,skillAssessmentEvents,acceptsInflection,guidedReviewSummary} from '../pali/study/lesson-skill-map.js';
import {buildIntermediateBanks,buildAdvancedBanks} from '../pali/study/intermediate-word-banks.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {intermediateLessons} from '../pali/study/intermediate-course-data.js';
import {fullReadingLessons} from '../pali/study/advanced-course-data.js';
import {stage,record,historyFor,setManualMastery} from '../assets/pali-learning.js';
const root=fileURLToPath(new URL('../',import.meta.url));
globalThis.fetch=async input=>({ok:true,json:async()=>JSON.parse(await readFile(resolve(root,'.'+String(input).split('?')[0]),'utf8'))});
const {openStudy}=await import('../assets/pali-db.js');
const {curriculum,guidedLines}=await import('../pali/study/curriculum.js');
const db=await openStudy(),plan=await curriculum(db,db.lines);
const banks=new Map([...buildGuidedBanks(db,plan,guidedLines()),...buildIntermediateBanks(db,plan),...buildAdvancedBanks(db,plan)]);
const lessons=[...guidedLessons,...intermediateLessons,...fullReadingLessons];
const progress=lessons.map(lesson=>({lesson,completed:true,skipped:false}));
const pool=buildAdaptiveWordPool(progress,banks);
const simple=(id,kind='word')=>({id,kind,text:id,answer:id,contexts:[]});
const storage=()=>{
 const s={};Object.defineProperties(s,{getItem:{value:k=>s[k]??null},setItem:{value:(k,v)=>{s[k]=v}}});return s;
};

test('real course pool retains introduced skill IDs and only reviewed same-ID source contexts',()=>{
 const expected=introducedSkills(progress,banks).filter(x=>['word','meaning','form'].includes(x.kind));
 assert.deepEqual(pool.map(x=>x.id),expected.map(x=>x.id));assert.equal(pool.length,new Set(pool.map(x=>x.id)).size);assert.ok(pool.length>250);
 const anchors=[...banks.values()].flatMap(b=>b.rows);
 let multiple=0;
 for(const item of pool){
  if(!item.contexts.length)assert.equal(item.kind,'form');assert.equal(item.contexts.length,new Set(item.contexts.map(c=>c.key)).size);
  if(new Set(item.contexts.map(c=>c.ref.split(':')[0])).size>1)multiple++;
  for(const context of item.contexts){
   assert.equal(context.item.id,item.id);
   assert.ok(anchors.some(row=>row.ref===context.ref&&row.line===context.line&&[row.word,row.exact].some(x=>x===context.item)));
   assert.equal(context.surface,context.item.t.text);assert.equal(context.line,context.item.l);
   if(item.kind==='form'){assert.equal(item.id,'form:'+item.r+':'+item.tag+':type');assert.ok(plan.byId.has(item.choiceId));assert.ok(acceptsInflection(item,context.surface))}
   else assert.ok(plan.byId.has(item.id));
  }
 }
 assert.ok(multiple>30);
});

test('skipped and unstarted chapters stay excluded and optional practiced paradigms gain no invented attestation',()=>{
 const lesson=guidedLessons[0],bank=banks.get(lesson.id);
 const partial=lessons.map((l,i)=>({lesson:l,session:i===0?{}:null,completed:false,skipped:i===1}));
 assert.deepEqual(buildAdaptiveWordPool(partial,banks).map(x=>x.id),bank.items.map(x=>x.id));
 const optional=bank.rows.flatMap(row=>row.table).find(x=>!bank.items.some(y=>y.id===x.id));assert.ok(optional);
 const extended=buildAdaptiveWordPool(partial,banks,x=>x.id===optional.id);
 assert.equal(extended.length,bank.items.length+1);
 assert.deepEqual(extended.find(x=>x.id===optional.id).contexts,[]);
 assert.equal(chooseWordContext(extended.find(x=>x.id===optional.id)),null);
 assert.equal(buildAdaptiveWordPool(partial.map(x=>({...x,skipped:true})),banks,()=>true).length,0);
 const currentRefSet=new Set(bank.rows.map(x=>x.ref));
 for(const item of extended)for(const context of item.contexts)assert.ok(currentRefSet.has(context.ref));
});

test('source variants absent from a standalone paradigm do not create a misleading written cloze',()=>{
 const keys=['form:56:fut 1st sg:type','form:56:fut 3rd pl:type'];
 for(const id of keys){const item=pool.find(x=>x.id===id);assert.ok(item);assert.deepEqual(item.contexts,[]);assert.ok(item.variants.length)}
 const source=pool.filter(x=>x.kind!=='form').flatMap(x=>x.contexts);assert.ok(source.some(c=>c.surface==='bhavissāmī'));assert.ok(source.some(c=>c.surface==='bhavissantī'));
});

test('same headword rank cannot attach the wrong case or mood to written-form practice',()=>{
 const nom={id:'form:7:masc nom sg:type',choiceId:'form:7:masc nom sg:choose',r:7,tag:'masc nom sg',kind:'form',variants:['maggo']};
 const acc={id:'form:7:masc acc sg:type',choiceId:'form:7:masc acc sg:choose',r:7,tag:'masc acc sg',kind:'form',variants:['maggaṁ']};
 const l1={pi:'maggo sañjāyati.',id:'sc/a:1.1'},l2={pi:'taṁ maggaṁ bhāveti.',id:'sc/b:2.1'};
 const n={...nom,l:l1,t:{text:'maggo',j:0}},a={...acc,l:l2,t:{text:'maggaṁ',j:1}};
 const local=new Map([['unit',{items:[n,a],rows:[{ref:'a:1.1',surface:'maggo',line:l1,exact:n,table:[]},{ref:'b:2.1',surface:'maggaṁ',line:l2,exact:a,table:[]}]}]]);
 const actual=buildAdaptiveWordPool([{lesson:{id:'unit'},session:{}}],local);
 assert.deepEqual(actual[0].contexts.map(c=>c.ref),['a:1.1']);assert.deepEqual(actual[1].contexts.map(c=>c.ref),['b:2.1']);
});

test('due misses and reviews use existing evidence while cooldown, mastery and deferrals remain authoritative',()=>{
 const now=1000000,items=['new','studied','recognised','due','miss','manual','legacy','paused'].map(id=>simple(id));
 const ledger=new Map([
  ['studied',{studied:true,last:3}],['recognised',{attempts:1,streak:1,due:now+120000}],['due',{attempts:4,streak:2,due:5}],
  ['miss',{attempts:5,streak:0,due:6,last:now}],['manual',{attempts:9,streak:0,manualMastery:{at:7}}],['paused',{attempts:3,streak:0,due:8}]
 ]);
 const status=x=>stage(ledger.get(x.id),x.id==='legacy',now),deferred={paused:now+100};
 const summary=adaptiveWordSummary(items,status,ledger,deferred,'mixed',now);
 assert.equal(summary.total,8);assert.equal(summary.mastered,2);assert.equal(summary.paused,1);
 assert.equal(summary.waiting,1);assert.deepEqual(summary.waitingItems.map(x=>x.id),['recognised']);
 assert.ok(!summary.available.some(x=>x.id==='recognised'));
 assert.deepEqual(summary.weaknesses.map(x=>x.id),['miss']);assert.deepEqual(summary.due.map(x=>x.id),['due']);
 assert.equal(nextAdaptiveWord(items,{status,ledger,deferred,now}).id,'miss');
 assert.equal(nextAdaptiveWord(items,{status,ledger,deferred,previousId:'miss',now}).id,'due');
 assert.equal(nextAdaptiveWord([items[4]],{status,ledger,deferred,previousId:'miss',now}).id,'miss');
 assert.equal(nextAdaptiveWord(items.slice(5,7),{status,ledger,deferred,now}),null);
 assert.equal(hasAssessedWordMiss({attempts:1,streak:0,studied:true,last:100}),true);
 assert.equal(hasAssessedWordMiss({attempts:1,streak:1}),false);
 assert.equal(hasAssessedWordMiss({attempts:0,streak:0}),false);
 const forms=[...items,simple('typed','form'),simple('meaning','meaning')];
 assert.deepEqual(adaptiveWordSummary(forms,status,ledger,{},'forms',now).available.map(x=>x.id),['typed']);
 assert.ok(adaptiveWordSummary(forms,status,ledger,{},'words',now).available.every(x=>x.kind!=='form'));
});

test('later study does not clear an assessed miss; typed forms retain the existing recognition credit and profile scope',()=>{
 const original=globalThis.localStorage;globalThis.localStorage=storage();
 try{
  const uid='adaptive-words-test',item=pool.find(x=>x.kind==='word'),form=pool.find(x=>x.kind==='form');
  record(uid,item.id,'miss','Adaptive practice',10);record(uid,item.id,'study','Adaptive practice',100);
  const ledger=historyFor(uid),r=ledger.get(item.id);assert.equal(r.last,100);assert.equal(r.due,120010);assert.equal(hasAssessedWordMiss(r),true);
  const status=x=>stage(ledger.get(x.id),false,100);
  assert.equal(nextAdaptiveWord([item],{status,ledger,now:100}),null);
  assert.equal(nextAdaptiveWord([item],{status:x=>stage(ledger.get(x.id),false,r.due),ledger,now:r.due}).id,item.id);
  setManualMastery(uid,item.id,true,'Self-assessment',101);
  assert.equal(nextAdaptiveWord([item],{status:x=>stage(historyFor(uid).get(x.id)),ledger:historyFor(uid),now:101}),null);
  for(const e of skillAssessmentEvents(form,{correct:true,assisted:false}))record(uid,e.id,e.event,'Adaptive practice',102);
  assert.equal(historyFor(uid).get(form.id).streak,1);assert.equal(historyFor(uid).get(form.choiceId).streak,1);
  assert.equal(historyFor('another-profile').size,0);
  assert.deepEqual(skillAssessmentEvents(form,{correct:true,assisted:true}),[{id:form.id,event:'study'}]);
 }finally{globalThis.localStorage=original}
});

test('a two-item review pool waits instead of cycling A, B, A, B, while other introduced work remains available',()=>{
 const a=simple('a'),b=simple('b','form'),fresh=simple('fresh'),now=1000000;
 const ledger=new Map([['a',{attempts:1,streak:1,due:now+120000}],['b',{attempts:1,streak:0,due:now+121000}]]);
 const status=at=>item=>stage(ledger.get(item.id),false,at);
 const early=adaptiveWordSummary([a,b],status(now),ledger,{},'mixed',now);
 assert.deepEqual(early.available,[]);assert.deepEqual(early.review,[]);assert.equal(early.waiting,2);assert.equal(early.nextDue,now+120000);
 assert.equal(nextAdaptiveWord([a,b],{status:status(now),ledger,previousId:'b',now}),null);
 assert.equal(nextAdaptiveWord([a],{status:status(now),ledger,previousId:'a',now}),null);
 assert.equal(nextAdaptiveWord([a,b,fresh],{status:status(now),ledger,previousId:'b',now}),fresh);
 const guided=guidedReviewSummary([a,b,fresh],status(now),{},now);
 assert.deepEqual(guided.available,[fresh]);assert.deepEqual(guided.review,[]);assert.deepEqual(guided.fresh,[fresh]);assert.equal(guided.waiting,2);assert.equal(guided.paused,0);
 assert.equal(nextAdaptiveWord([a,b],{status:status(now+119999),ledger,now:now+119999}),null);
 assert.equal(nextAdaptiveWord([a,b],{status:status(now+120000),ledger,now:now+120000}),a);
 assert.equal(nextAdaptiveWord([a,b],{status:status(now+121000),ledger,now:now+121000}),b,'the due miss regains priority when its short interval ends');
});

test('next-review messaging includes spaced successes and respects longer explicit pauses',()=>{
 const now=1000000,items=['first','steady','manual','paused'].map(id=>simple(id));
 const ledger=new Map([
  ['first',{attempts:1,streak:1,due:now+120000}],['steady',{attempts:2,streak:2,due:now+480000}],
  ['manual',{attempts:1,streak:1,due:now+10000,manualMastery:{at:now}}],['paused',{attempts:1,streak:0,due:now+60000}]
 ]);
 const status=item=>stage(ledger.get(item.id),false,now),deferred={first:now+86400000,paused:now+86400000};
 const summary=adaptiveWordSummary(items,status,ledger,deferred,'mixed',now);
 assert.equal(summary.nextDue,now+480000);assert.equal(summary.mastered,2);assert.equal(summary.paused,2);assert.equal(summary.waiting,0);assert.deepEqual(summary.available,[]);
 assert.deepEqual(summary.scheduledItems.map(item=>item.id),['first','steady','paused']);
 assert.equal(adaptiveWordSummary([items[0]],status,ledger,deferred,'mixed',now).nextDue,now+86400000);
 const guided=guidedReviewSummary(items,status,deferred,now);assert.equal(guided.paused,2);assert.equal(guided.waiting,0);assert.deepEqual(guided.available,[]);
});

test('context rotation prefers another discourse, then another segment, with stable single-context fallback',()=>{
 const selected=pool.find(item=>new Set(item.contexts.map(c=>c.ref.split(':')[0])).size>1);assert.ok(selected);
 const first=chooseWordContext(selected),next=chooseWordContext(selected,first.key);
 assert.notEqual(first.ref.split(':')[0],next.ref.split(':')[0]);assert.equal(next.item.id,selected.id);
 const tiny={contexts:[{key:'a',ref:'mn19:1.1'},{key:'b',ref:'mn19:1.2'},{key:'c',ref:'mn19:1.2'}]};
 assert.equal(chooseWordContext(tiny,'b').key,'a');assert.equal(chooseWordContext({contexts:[tiny.contexts[0]]},'a').key,'a');
 assert.equal(chooseWordContext({contexts:[]}),null);assert.equal(chooseWordContext(selected,'unknown').key,first.key);
});

test('word options preserve authoritative headwords/glosses and reject rank aliases and overlapping alternatives',()=>{
 for(const item of pool.filter(x=>x.kind!=='form')){
  const context=chooseWordContext(item),{choices,targetId}=wordTaskOptions(item,pool,context);
  assert.equal(targetId,item.id);assert.ok(choices.some(x=>x.value===item.id));assert.ok(choices.length<=4);
  assert.equal(new Set(choices.map(x=>x.value)).size,choices.length);
  for(const option of choices){const other=pool.find(x=>x.id===option.value);assert.ok(other);assert.equal(option.label,option.headword+' — '+option.meaning);if(other.kind==='word'){assert.equal(option.headword,other.text);assert.equal(option.meaning,other.answer)}}
  const ranks=choices.map(x=>pool.find(y=>y.id===x.value).r).filter(x=>x!=null);assert.equal(ranks.length,new Set(ranks).size);
 }
 const target={id:'word:9',kind:'word',r:9,text:'kāya',answer:'body; physical body'},alias={...target,id:'alias',text:'other'},overlap={id:'word:10',kind:'word',r:10,text:'sarīra',answer:'physical body'},different={id:'word:11',kind:'word',r:11,text:'magga',answer:'path; road'};
 const {choices}=wordTaskOptions(target,[target,alias,overlap,different]);assert.deepEqual(new Set(choices.map(x=>x.value)),new Set([target.id,different.id]));
 assert.equal(wordTaskOptions(target,[target,alias,overlap]).choices.length,1);
 assert.equal(wordGlossesOverlap('mind; heart','heart / thought'),true);
});

test('written context masking preserves punctuation and spacing, removes all normalized standalone repetitions, and leaves compounds intact',()=>{
 const pi='“KAMMAṀ”, kammaṃ;\n  kammaṁ—kammassako kāmaṁ.  ';
 assert.equal(maskWordContext({surface:'kammaṁ',line:{pi}}),'“[…]”, […];\n  […]—kammassako kāmaṁ.  ');
 assert.equal(maskWordContext({surface:'āyusā',line:{pi:'Āyusā, āyusā; āyusāya.'}}),'[…], […]; āyusāya.');
 assert.equal(maskWordContext({surface:'',line:{pi}}),pi);assert.equal(maskWordContext(null),'');
 const context=chooseWordContext(pool.find(x=>x.kind==='form'&&x.contexts.length));
 const original=context.line.pi;assert.ok(maskWordContext(context).includes('[…]'));assert.equal(context.line.pi,original);
});


test('mixed mode alternates vocabulary and forms within a priority level while preserving miss and due priority',()=>{
 const previous=simple('previous'),word=simple('word'),meaning=simple('meaning','meaning'),form=simple('form','form');
 const items=[previous,word,meaning,form],ledger=new Map([['word',{seen:true,last:1}],['form',{seen:true,last:100}]]);
 const status=x=>x.id==='previous'?'Mastered':stage(ledger.get(x.id),false,1000);
 const selection={status,ledger,previousId:'previous',mode:'mixed',now:1000};
 assert.equal(nextAdaptiveWord(items,selection).id,'form');
 assert.equal(nextAdaptiveWord(items,{...selection,mode:'words'}).kind,'meaning');
 ledger.set('word',{attempts:1,streak:0,due:2});ledger.set('form',{attempts:3,streak:2,due:3});
 assert.equal(nextAdaptiveWord(items,selection).id,'word');
 ledger.set('word',{attempts:3,streak:2,due:2});ledger.set('form',{attempts:3,streak:2,due:3});
 assert.equal(nextAdaptiveWord(items,selection).id,'form');
 assert.equal(nextAdaptiveWord(items,{...selection,previousId:'form'}).id,'word');
});
