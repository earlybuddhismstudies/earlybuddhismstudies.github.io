import assert from 'node:assert/strict';
import {test} from 'node:test';
import {foundationWorkshops} from '../pali/study/lesson-foundation-workshops.js';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {notes} from '../pali/study/reading-notes.js';
import {exerciseSourceUrl} from '../pali/study/lesson-exercise-bank.js';

const expected=[
 'pali-sounds','pali-language-map','pali-sentence',
 'pali-noun-roles','pali-agreement','pali-negation'
];
const examples=Object.values(foundationWorkshops).flatMap(workshop=>workshop.sections.flatMap(section=>section.examples||[]));
const nonempty=(value,label)=>assert.ok(typeof value==='string'&&value.trim(),label+' must contain text');

test('worked reading extends the existing first six Foundation lessons',()=>{
 assert.deepEqual(Object.keys(foundationWorkshops),expected);
 assert.deepEqual(guidedLessons.slice(0,6).map(lesson=>lesson.id),expected);
 for(const id of expected){
  const lesson=guidedLessons.find(item=>item.id===id);
  assert.ok(lesson&&lesson.steps.length,id+' must remain an existing assessed language unit');
  const workshop=foundationWorkshops[id];
  nonempty(workshop.title,id+'.title');
  nonempty(workshop.takeaway,id+'.takeaway');
  assert.ok(workshop.paragraphs.length,id+' needs an introduction');
  workshop.paragraphs.forEach(paragraph=>nonempty(paragraph,id+'.paragraph'));
  assert.equal(workshop.sections.length,3,id+' has three worked reading sections');
  for(const section of workshop.sections){
   nonempty(section.title,id+'.section.title');
   assert.ok(section.paragraphs.length,id+' needs explanatory prose');
   section.paragraphs.forEach(paragraph=>nonempty(paragraph,id+'.section.paragraph'));
  }
 }
});

test('all 28 Pāli examples are exact contiguous excerpts of their reviewed source passages',()=>{
 assert.equal(examples.length,28);
 for(const example of examples){
  nonempty(example.pali,example.ref+'.pali');
  nonempty(example.gloss,example.ref+'.gloss');
  nonempty(example.note,example.ref+'.note');
  assert.ok(notes[example.ref]?.pi,example.ref+' must resolve to a reviewed primary passage');
  assert.ok(notes[example.ref].pi.includes(example.pali),example.ref+' must attest the exact printed example: '+example.pali);
 }
});

test('every explanatory section cites its passages and includes the sources of its examples',()=>{
 for(const [id,workshop] of Object.entries(foundationWorkshops))for(const section of workshop.sections){
  assert.ok(section.refs?.length,id+' / '+section.title+' needs source references');
  assert.equal(new Set(section.refs).size,section.refs.length,id+' has a duplicate section citation');
  for(const ref of section.refs)assert.ok(notes[ref]?.pi,ref+' must resolve to source Pāli');
  for(const example of section.examples||[])assert.ok(section.refs.includes(example.ref),example.ref+' must be included among its section sources');
 }
});

test('all workshop citations resolve to the canonical first source segment, including joined reader units',()=>{
 const refs=new Set(Object.values(foundationWorkshops).flatMap(workshop=>workshop.sections.flatMap(section=>section.refs)));
 for(const ref of refs){
  const [discourse,segment]=ref.split(':'),url=new URL(exerciseSourceUrl(ref));
  assert.equal(url.origin,'https://suttacentral.net');
  assert.equal(url.pathname,'/'+discourse+'/pli/ms');
  assert.equal(url.hash,'#'+segment.split(/[-–]/)[0],ref+' must point to a real source segment anchor');
 }
 assert.equal(new URL(exerciseSourceUrl('an5.57:1.8-9')).hash,'#1.8');
});
