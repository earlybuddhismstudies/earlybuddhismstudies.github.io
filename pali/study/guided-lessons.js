// Source-based language lessons. These guided answers are lesson practice,
// not evidence of independent mastery of the shared vocabulary/grammar skills.
// Verified against SuttaCentral Bilara's published branch on 2026-12-20:
// Pāli: root/pli/ms/sutta/an/an5/an5.57_root-pli-ms.json
// Blob: 3168502b2f9d1f0ce7a6d6249b4396f4bce51191
// English: translation/en/sujato/sutta/an/an5/an5.57_translation-en-sujato.json
// Blob: 57f3519de85410d441eabe32a61b9f92d0bd7ef3
// https://github.com/suttacentral/bilara-data/tree/published
// EBS language explanations follow the reviewed an5.57:1.3 reading notes.
// The Pāli excerpt preserves the inner quotation's words and source spelling;
// explanatory component splits below do not replace the attested wording.

import {illnessLesson,deathLesson} from './guided-lessons-illness-death.js?v=1';
import {separationLesson,deedsLesson} from './guided-lessons-separation-deeds.js?v=1';
import {languageLessons} from './guided-lessons-language.js?v=1';
import {courseLessonIds} from './course-outline.js?v=language-only-1';
import {backgroundLessons} from './guided-lessons-background.js?v=1';
import {foundationLessons} from './guided-lessons-foundations.js?v=1';
import {deeperLessons} from './guided-lessons-deeper.js?v=1';

const sourceSegment = 'an5.57:1.3';

export const reflectionLessons = [{
 id: 'an557-aging',
 version: 1,
 title: 'Read the reflection on aging',
 shortTitle: 'Aging',
 completionText: 'You have worked through the reflection on aging.',
 reference: 'AN 5.57 · 1.3',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.3',
 readerUrl: '?reading=an5.57:1.3#read',
 sourceNote: 'Excerpt from the first reflection in AN 5.57. The full passage continues with the instruction to review it often.',
 pali: 'Jarādhammomhi, jaraṁ anatīto',
 translation: 'I am liable to grow old, I am not exempt from old age.',
 translationCredit: 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.',
 goal: 'Read the two parts of the reflection on aging.',
 recap: [
  'Jarādhammomhi brings together “subject to aging” and “I am”.',
  'Anatīto means “not gone beyond”; jaraṁ names old age.',
  'Both parts describe the same speaker: subject to aging and not exempt from it.'
 ],
 steps: [{
  id: 'aging-meaning',
  title: 'Recognise aging',
  teaching: [
   'Jarā means aging or old age.',
   'In this reflection, jaraṁ is the form that names old age.'
  ],
  question: 'What does jaraṁ refer to here?',
  prompt: 'jaraṁ',
  promptLanguage: 'pi',
  choices: ['Old age', 'Illness', 'Death'],
  answer: 'Old age',
  explanation: 'Jaraṁ names old age. You will also recognise jarā at the beginning of Jarādhammomhi.',
  sourceSegment
 }, {
  id: 'first-person',
  title: 'Find “I am”',
  teaching: [
   'Amhi means “I am”.',
   'In Jarādhammomhi it is joined to jarādhammo and appears as -mhi.'
  ],
  question: 'Who does this word describe?',
  prompt: 'Jarādhammomhi',
  promptLanguage: 'pi',
  choices: ['I', 'We', 'They'],
  answer: 'I',
  explanation: 'The verb amhi supplies “I am” even though a separate word for “I” does not appear. Jarādhammo + amhi gives the joined form Jarādhammomhi.',
  sourceSegment
 }, {
  id: 'opening-meaning',
  title: 'Read the opening',
  teaching: [
   'Jarādhammo means “subject to aging” in this passage.',
   'Together with amhi, it forms the first part of the reflection.'
  ],
  question: 'Which reading fits Jarādhammomhi?',
  prompt: 'Jarādhammomhi',
  promptLanguage: 'pi',
  choices: ['I am subject to aging.', 'I am already old.', 'I am free from aging.'],
  answer: 'I am subject to aging.',
  explanation: 'The expression describes being subject to aging. It does not specify how old the speaker is now. Sujato translates it as “I am liable to grow old”.',
  sourceSegment
 }, {
  id: 'negative',
  title: 'Notice “not”',
  teaching: [
   'Here, atīto has the sense “gone beyond”.',
   'An- makes this negative: anatīto, “not gone beyond”.'
  ],
  question: 'Which meaning keeps the negative?',
  prompt: 'anatīto',
  promptLanguage: 'pi',
  choices: ['Not gone beyond', 'Gone beyond', 'About to go beyond'],
  answer: 'Not gone beyond',
  explanation: 'An- adds “not” to atīto. Keep that negative when you read the clause.',
  sourceSegment
 }, {
  id: 'second-clause',
  title: 'Read the second part',
  teaching: [
   'Jaraṁ names what the speaker has not gone beyond.',
   'Read jaraṁ anatīto together as “not exempt from old age”.'
  ],
  question: 'Which reading fits this phrase?',
  prompt: 'jaraṁ anatīto',
  promptLanguage: 'pi',
  choices: ['I am not exempt from old age.', 'I have not yet grown old.', 'I will never grow old.'],
  answer: 'I am not exempt from old age.',
  explanation: 'The phrase describes the same speaker as the opening. Jaraṁ names old age, and anatīto says that the speaker has not gone beyond it.',
  sourceSegment
 }, {
  id: 'whole-reflection',
  title: 'Read the whole reflection',
  teaching: [
   'Read the reflection as two linked statements about the same speaker.',
   'Keep the “I am” of the opening and the negative in anatīto.'
  ],
  question: 'Which translation expresses both parts of the reflection?',
  prompt: 'Jarādhammomhi, jaraṁ anatīto',
  promptLanguage: 'pi',
  choices: [
   'I am liable to grow old, I am not exempt from old age.',
   'I am liable to grow old, but I am exempt from old age.',
   'They are liable to grow old, they are not exempt from old age.'
  ],
  answer: 'I am liable to grow old, I am not exempt from old age.',
  explanation: 'Jarādhammomhi says “I am liable to grow old”; jaraṁ anatīto says “I am not exempt from old age”. Both parts describe the same speaker.',
  sourceSegment
 }]
},illnessLesson,deathLesson,separationLesson,deedsLesson];

// Only the active language curriculum is exported. Older background sessions
// remain in profile storage without becoming exercises or course requirements.
const lessonsById=new Map([...backgroundLessons,...languageLessons,...foundationLessons,...reflectionLessons,...deeperLessons].map(lesson=>[lesson.id,lesson]));
export const guidedLessons=courseLessonIds.map(id=>{
 const lesson=lessonsById.get(id);
 if(!lesson)throw Error('Missing course unit: '+id);
 return lesson;
});
