import assert from 'node:assert/strict';
import {test} from 'node:test';
import {guidedLessons} from '../pali/study/guided-lessons.js';
import {notes} from '../pali/study/reading-notes.js';

test('the first lesson preserves its exact reviewed AN 5.57 excerpt and reader target',()=>{
 const lesson=guidedLessons.find(item=>item.id==='an557-aging');
 assert.ok(lesson);
 assert.equal(lesson.steps.length,6);
 assert.equal(new Set(lesson.steps.map(step=>step.id)).size,6);
 const source=notes['an5.57:1.3'];
 assert.ok(source.pi.includes(lesson.pali));
 assert.ok(source.en.includes(lesson.translation));
 assert.match(lesson.translationCredit,/Bhikkhu Sujato.*CC0/);
 assert.match(lesson.sourceNote,/Excerpt/);
 const reader=new URL(lesson.readerUrl,'https://earlybuddhismstudies.github.io/pali/study/');
 assert.equal(reader.searchParams.get('reading'),'an5.57:1.3');
 assert.equal(reader.hash,'#read');
 assert.equal(new URL(lesson.sourceUrl).hash,'#1.3');
 for(const step of lesson.steps){
  assert.equal(step.sourceSegment,'an5.57:1.3');
  assert.equal(step.choices.length,3);
  assert.equal(new Set(step.choices).size,3);
  assert.equal(step.choices.filter(choice=>choice===step.answer).length,1);
  assert.ok(step.teaching.length&&step.explanation);
  if(step.promptLanguage==='pi')assert.ok(source.pi.includes(step.prompt),step.id+' must use attested wording');
 }
});
