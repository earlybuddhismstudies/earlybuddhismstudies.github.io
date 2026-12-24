import assert from 'node:assert/strict';
import {test} from 'node:test';
import {reflectionLessons as guidedLessons} from '../pali/study/guided-lessons.js';
import {notes,combineSegments,readingKey} from '../pali/study/reading-notes.js';

const courseSources = [
 ['an557-aging',['an5.57:1.3']],
 ['an557-illness',['an5.57:1.4']],
 ['an557-death',['an5.57:1.5']],
 ['an557-separation',['an5.57:1.6']],
 ['an557-deeds',['an5.57:1.7','an5.57:1.8-9']]
];
const readerBase = new URL('https://earlybuddhismstudies.github.io/pali/study/');
const actionSegment = 'an5.57:1.8-9';

// Trimmed primary-source fragments, independently checked in official Bilara:
// Pāli blob 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// Sujato English blob 57f3519de85410d441eabe32a61b9f92d0bd7ef3 (CC0).
// https://github.com/suttacentral/bilara-data/tree/published
// Preserve the boundary after vā— and the long ī before the quotation marker.
const primaryDeeds = {
 pi: {
  'an5.57:1.7':'‘Kammassakomhi, kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo.',
  'an5.57:1.8':'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—',
  'an5.57:1.9':'tassa dāyādo bhavissāmī’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.'
 },
 en: {
  'an5.57:1.7':'‘I am the owner of my deeds and heir to my deeds. Deeds are my womb, my relative, and my refuge.',
  'an5.57:1.8':'I shall be the heir of whatever deeds I do, whether good or bad.’',
  'an5.57:1.9':'A woman or a man, a layperson or a renunciate should often review this.'
 }
};

function lessonById(id){
 const lesson=guidedLessons.find(item=>item.id===id);
 assert.ok(lesson,'Missing lesson: '+id);
 return lesson;
}
function sourceText(ids,language){
 return ids.map(id=>{
  assert.ok(notes[id],'Missing reviewed source: '+id);
  if(id===actionSegment){
   // The reader inserts one space when combining original segments 1.8/1.9.
   // Only that known boundary is removed in the displayed Pāli excerpt.
   const first=primaryDeeds[language]['an5.57:1.8'];
   const last=primaryDeeds[language]['an5.57:1.9'];
   assert.equal(notes[id][language],first+' '+last,'Reviewed joined source drifted: '+language);
   return first+(language==='pi'?'':' ')+last;
  }
  return notes[id][language];
 }).join(' ');
}
function innerReflection(ids,language){
 const text=sourceText(ids,language),start=text.indexOf('‘');
 const end=text.indexOf(language==='pi'?'’ti':'’',start+1);
 assert.equal(start,0,'The selected source must begin the inner reflection');
 assert.ok(end>start,'The selected source must contain the complete closing quotation');
 return text.slice(start+1,end);
}
function nonemptyText(value,label){
 assert.equal(typeof value,'string',label+' must be text');
 assert.ok(value.trim(),label+' must not be empty');
}

test('the reading stage preserves all five reflections in order and 30 distinct questions',()=>{
 assert.deepEqual(guidedLessons.map(lesson=>lesson.id),courseSources.map(([id])=>id));
 const steps=guidedLessons.flatMap(lesson=>lesson.steps);
 assert.equal(steps.length,30);
 assert.equal(new Set(steps.map(step=>step.id)).size,30);
});

test('aging keeps the version-1 identity and step IDs used by saved sessions',()=>{
 const lesson=lessonById('an557-aging');
 assert.equal(lesson.version,1);
 assert.deepEqual(lesson.steps.map(step=>step.id),[
  'aging-meaning','first-person','opening-meaning','negative','second-clause','whole-reflection'
 ]);
});

for(const [id,segments] of courseSources)test(id+' preserves source excerpts, navigation and six valid questions',()=>{
 const lesson=lessonById(id);
 assert.ok(Number.isInteger(lesson.version)&&lesson.version>0);
 for(const field of ['title','shortTitle','completionText','goal','sourceNote','translationCredit'])nonemptyText(lesson[field],id+'.'+field);
 assert.match(lesson.translationCredit,/Bhikkhu Sujato.*CC0/);
 assert.match(lesson.sourceNote,/excerpt/i);
 assert.ok(Array.isArray(lesson.recap)&&lesson.recap.length>=3);
 lesson.recap.forEach((text,index)=>nonemptyText(text,id+'.recap['+index+']'));
 assert.equal(lesson.pali,innerReflection(segments,'pi'),id+' must retain every source word and diacritic');
 assert.equal(lesson.translation,innerReflection(segments,'en'),id+' must retain the exact Sujato excerpt');

 const source=new URL(lesson.sourceUrl),reader=new URL(lesson.readerUrl,readerBase);
 assert.equal(source.origin,'https://suttacentral.net');
 assert.equal(source.pathname,'/an5.57/en/sujato');
 assert.equal(source.hash,'#'+segments[0].split(':')[1]);
 assert.equal(reader.origin,readerBase.origin);
 assert.equal(reader.pathname,readerBase.pathname);
 assert.equal(reader.searchParams.get('reading'),segments[0]);
 assert.equal(reader.hash,'#read');
 if(lesson.sourceSegments)assert.deepEqual(lesson.sourceSegments,segments);

 assert.equal(lesson.steps.length,6);
 for(const step of lesson.steps){
  for(const field of ['id','title','question','prompt','answer','explanation'])nonemptyText(step[field],id+'.'+field);
  assert.ok(Array.isArray(step.teaching)&&step.teaching.length>=1&&step.teaching.length<=2,step.id+' needs one or two short teaching paragraphs');
  step.teaching.forEach(text=>nonemptyText(text,step.id+'.teaching'));
  assert.equal(step.choices.length,3,step.id+' needs three choices');
  step.choices.forEach(choice=>nonemptyText(choice,step.id+'.choices'));
  const choices=step.choices.map(choice=>choice.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase());
  assert.equal(new Set(choices).size,3,step.id+' must not repeat an option');
  assert.equal(step.choices.filter(choice=>choice===step.answer).length,1,step.id+' needs exactly one keyed answer');
  assert.ok(['pi','en'].includes(step.promptLanguage),step.id+' must declare its prompt language');
  assert.ok(segments.includes(step.sourceSegment),step.id+' must identify a source within this reflection');
  const stepSources=step.sourceSegments||[step.sourceSegment];
  assert.ok(stepSources.includes(step.sourceSegment));
  assert.equal(new Set(stepSources).size,stepSources.length);
  assert.deepEqual(stepSources,segments.filter(segment=>stepSources.includes(segment)),step.id+' must keep its source segments in order');
  const language=step.promptLanguage==='pi'?'pi':'en';
  assert.ok(sourceText(stepSources,language).includes(step.prompt),step.id+' must use attested wording from its declared sources');
 }
 const final=lesson.steps.at(-1);
 assert.equal(final.prompt,lesson.pali,id+' must finish by presenting the complete reflection');
 assert.equal(final.answer,lesson.translationParts?.at(-1)||lesson.translation,id+' final answer must match its cited translation');
});

test('the deeds lesson retains both reading units and the exact original 1.8/1.9 join',()=>{
 const lesson=lessonById('an557-deeds');
 assert.equal(readingKey('an5.57:1.8'),actionSegment);
 assert.equal(readingKey('an5.57:1.9'),actionSegment);
 const combined=combineSegments('an5.57',primaryDeeds.pi,primaryDeeds.en);
 assert.deepEqual(Object.keys(combined.pi),['an5.57:1.7',actionSegment]);
 assert.equal(combined.pi[actionSegment],notes[actionSegment].pi);
 assert.equal(combined.en[actionSegment],notes[actionSegment].en);
 assert.equal(notes['an5.57:1.7'].pi,primaryDeeds.pi['an5.57:1.7']);
 assert.equal(notes['an5.57:1.7'].en,primaryDeeds.en['an5.57:1.7']);

 const actionPali=(primaryDeeds.pi['an5.57:1.8']+primaryDeeds.pi['an5.57:1.9']).split('’ti')[0];
 const expectedPaliParts=[primaryDeeds.pi['an5.57:1.7'].slice(1),actionPali];
 const expectedEnglishParts=[primaryDeeds.en['an5.57:1.7'].slice(1),primaryDeeds.en['an5.57:1.8'].slice(0,-1)];
 assert.deepEqual(lesson.paliParts,expectedPaliParts);
 assert.deepEqual(lesson.translationParts,expectedEnglishParts);
 assert.equal(lesson.pali,expectedPaliParts.join(' '));
 assert.equal(lesson.translation,expectedEnglishParts.join(' '));
 assert.match(lesson.pali,/bhavissāmī$/u);
 assert.deepEqual(lesson.steps.at(-1).sourceSegments,['an5.57:1.7',actionSegment]);
 assert.equal(lesson.steps.at(-1).sourceSegment,actionSegment);
});
