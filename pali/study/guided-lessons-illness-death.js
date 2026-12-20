// Continuations of the AN 5.57 reading module. Preserve the aging lesson's
// existing version and learning record; these lessons have their own IDs.
// Source: SuttaCentral Bilara, published branch, checked 2026-12-20.
// Pāli: root/pli/ms/sutta/an/an5/an5.57_root-pli-ms.json
// Blob: 3168502b2f9d1f0ce7a6d6249b4396f4bce51191
// English: translation/en/sujato/sutta/an/an5/an5.57_translation-en-sujato.json
// Blob: 57f3519de85410d441eabe32a61b9f92d0bd7ef3
// https://github.com/suttacentral/bilara-data/tree/published
// EBS language explanations follow the reviewed an5.57:1.4 and 1.5 notes.
// Only the fully translated inner reflections are excerpted. Sujato's
// following ellipses stand for the repeated instruction, not missing words
// within these reflections. Component splits are explanatory, not source text.

const illnessSource = 'an5.57:1.4';
const deathSource = 'an5.57:1.5';
const translationCredit = 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.';

export const illnessLesson = {
 id: 'an557-illness',
 version: 1,
 title: 'Read the reflection on illness',
 shortTitle: 'Illness',
 reference: 'AN 5.57 · 1.4',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.4',
 readerUrl: '?reading=an5.57:1.4#read',
 sourceNote: 'Excerpt from the second reflection in AN 5.57. The repeated review instruction is written out in Pāli and abbreviated in the English source.',
 pali: 'Byādhidhammomhi, byādhiṁ anatīto',
 translation: 'I am liable to get sick, I am not exempt from sickness.',
 translationCredit,
 goal: 'Use the familiar pattern to read the reflection on illness.',
 completionText: 'You have worked through the reflection on illness.',
 recap: [
  'Byādhi means illness; byādhiṁ names it in the second part.',
  'Byādhidhammomhi uses the same “I am subject to …” pattern as the aging reflection.',
  'Byādhiṁ anatīto means “not exempt from sickness”.'
 ],
 steps: [{
  id: 'illness-word',
  title: 'Meet the new word',
  teaching: [
   'Byādhi means illness or sickness.',
   'The form byādhiṁ names sickness in this reflection.'
  ],
  question: 'What does byādhiṁ name?',
  prompt: 'byādhiṁ',
  promptLanguage: 'pi',
  choices: ['Sickness', 'Old age', 'Death'],
  answer: 'Sickness',
  explanation: 'Byādhiṁ names sickness. The aging reflection used jaraṁ; this reflection changes the noun to byādhiṁ.',
  sourceSegment: illnessSource
 }, {
  id: 'illness-opening',
  title: 'Reuse the familiar pattern',
  teaching: [
   'You have met the joined pattern -dhammomhi: “I am subject to …”.',
   'Here the opening byādhi- supplies illness.'
  ],
  question: 'Which reading fits this opening?',
  prompt: 'Byādhidhammomhi',
  promptLanguage: 'pi',
  choices: ['I am subject to illness.', 'I am subject to aging.', 'I am subject to death.'],
  answer: 'I am subject to illness.',
  explanation: 'Byādhidhammo means “subject to illness”; amhi supplies “I am”. Their joined form is Byādhidhammomhi.',
  sourceSegment: illnessSource
 }, {
  id: 'illness-susceptibility',
  title: 'Read what the opening says',
  teaching: [
   'Sujato translates this opening as “I am liable to get sick”.',
   'It describes being subject to illness without saying that the speaker is ill at this moment.'
  ],
  question: 'What does this wording describe?',
  prompt: 'Byādhidhammomhi',
  promptLanguage: 'pi',
  choices: ['Being subject to illness.', 'Being ill at this moment.', 'Having recovered from illness.'],
  answer: 'Being subject to illness.',
  explanation: '“Liable to get sick” expresses susceptibility. A report that someone is currently ill, or has recovered, would say something different.',
  sourceSegment: illnessSource
 }, {
  id: 'illness-second-clause',
  title: 'Carry the negative forward',
  teaching: [
   'Anatīto still means “not gone beyond”.',
   'Byādhiṁ names what the speaker has not gone beyond: sickness.'
  ],
  question: 'Which reading keeps both words?',
  prompt: 'byādhiṁ anatīto',
  promptLanguage: 'pi',
  choices: ['Not exempt from sickness.', 'Free from sickness.', 'Not exempt from old age.'],
  answer: 'Not exempt from sickness.',
  explanation: 'Keep both the noun byādhiṁ, “sickness”, and the negative in anatīto. Together they give “not exempt from sickness”.',
  sourceSegment: illnessSource
 }, {
  id: 'illness-repeated-word',
  title: 'Track the repeated word',
  teaching: [
   'Byādhi appears at the start of the joined word; byādhiṁ appears after the comma.',
   'The repeated noun keeps both parts on the same subject.'
  ],
  question: 'What do the two parts concern?',
  prompt: 'Byādhidhammomhi, byādhiṁ anatīto',
  promptLanguage: 'pi',
  choices: [
   'Both parts concern sickness.',
   'The first concerns sickness; the second aging.',
   'The first concerns aging; the second sickness.'
  ],
  answer: 'Both parts concern sickness.',
  explanation: 'The form of the noun changes with its role: byādhi is within the opening compound, while byādhiṁ names what has not been gone beyond. Both refer to sickness.',
  sourceSegment: illnessSource
 }, {
  id: 'illness-whole-reflection',
  title: 'Read the whole reflection',
  teaching: [
   'Read both parts together using the pattern from the aging lesson.',
   'Let the repeated byādhi keep the reflection focused on sickness.'
  ],
  question: 'Which translation fits the whole reflection?',
  prompt: 'Byādhidhammomhi, byādhiṁ anatīto',
  promptLanguage: 'pi',
  choices: [
   'I am liable to get sick, I am not exempt from sickness.',
   'I am liable to grow old, I am not exempt from old age.',
   'I am liable to get sick, but I am exempt from sickness.'
  ],
  answer: 'I am liable to get sick, I am not exempt from sickness.',
  explanation: 'Byādhidhammomhi supplies “I am liable to get sick”; byādhiṁ anatīto supplies “I am not exempt from sickness”. The same speaker is described in both parts.',
  sourceSegment: illnessSource
 }]
};

export const deathLesson = {
 id: 'an557-death',
 version: 1,
 title: 'Read the reflection on death',
 shortTitle: 'Death',
 reference: 'AN 5.57 · 1.5',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.5',
 readerUrl: '?reading=an5.57:1.5#read',
 sourceNote: 'Excerpt from the third reflection in AN 5.57. The repeated review instruction is written out in Pāli and abbreviated in the English source.',
 pali: 'Maraṇadhammomhi, maraṇaṁ anatīto',
 translation: 'I am liable to die, I am not exempt from death.',
 translationCredit,
 goal: 'Read the reflection on death, keeping its speaker and negative clear.',
 completionText: 'You have worked through the reflection on death.',
 recap: [
  'Maraṇa means death; maraṇaṁ names what the speaker has not gone beyond.',
  'Maraṇadhammomhi means “I am subject to death”.',
  'The second part keeps the same speaker: “I am not exempt from death”.'
 ],
 steps: [{
  id: 'death-word',
  title: 'Recognise the new subject',
  teaching: [
   'Maraṇa means death.',
   'The form maraṇaṁ replaces the words for aging and sickness used in the earlier reflections.'
  ],
  question: 'What does maraṇaṁ name?',
  prompt: 'maraṇaṁ',
  promptLanguage: 'pi',
  choices: ['Death', 'Sickness', 'Old age'],
  answer: 'Death',
  explanation: 'Maraṇaṁ names death. Recognising this noun distinguishes the third reflection from the first two.',
  sourceSegment: deathSource
 }, {
  id: 'death-opening',
  title: 'Apply the pattern again',
  teaching: [
   'Read maraṇadhammo as “subject to death”.',
   'The joined amhi again supplies “I am”.'
  ],
  question: 'Which reading fits Maraṇadhammomhi?',
  prompt: 'Maraṇadhammomhi',
  promptLanguage: 'pi',
  choices: ['I am liable to die.', 'I have died.', 'I will never die.'],
  answer: 'I am liable to die.',
  explanation: 'Maraṇadhammo + amhi gives Maraṇadhammomhi, “I am subject to death”. Sujato renders the opening as “I am liable to die”.',
  sourceSegment: deathSource
 }, {
  id: 'death-second-clause',
  title: 'Keep the negative',
  teaching: [
   'The second part uses the familiar anatīto, “not gone beyond”.',
   'Here maraṇaṁ tells you that the statement concerns death.'
  ],
  question: 'Which reading fits the second part?',
  prompt: 'maraṇaṁ anatīto',
  promptLanguage: 'pi',
  choices: ['I am not exempt from death.', 'I have gone beyond death.', 'I am not exempt from sickness.'],
  answer: 'I am not exempt from death.',
  explanation: 'Maraṇaṁ is death, and anatīto preserves the negative. Both are needed for “I am not exempt from death”.',
  sourceSegment: deathSource
 }, {
  id: 'death-same-speaker',
  title: 'Follow the same speaker',
  teaching: [
   'The opening already supplies “I am”.',
   'Carry that same speaker into the second part, where “I am” is understood.'
  ],
  question: 'Who is the second part still about?',
  prompt: 'Maraṇadhammomhi, maraṇaṁ anatīto',
  promptLanguage: 'pi',
  choices: ['The same speaker: I.', 'A different person: he.', 'A group: we.'],
  answer: 'The same speaker: I.',
  explanation: 'There is no change of speaker after the comma. Sujato makes the shared subject explicit by using “I am” in both parts.',
  sourceSegment: deathSource
 }, {
  id: 'death-timing',
  title: 'Stay with the wording',
  teaching: [
   'The reflection says “liable to die” and “not exempt from death”.',
   'This short statement gives no date or time.'
  ],
  question: 'What does the wording say about timing?',
  prompt: 'Maraṇadhammomhi, maraṇaṁ anatīto',
  promptLanguage: 'pi',
  choices: ['No time is specified.', 'It says “today”.', 'It says “tomorrow”.'],
  answer: 'No time is specified.',
  explanation: 'The words describe being subject to death and not exempt from it. Neither clause states when death will occur.',
  sourceSegment: deathSource
 }, {
  id: 'death-whole-reflection',
  title: 'Read the whole reflection',
  teaching: [
   'Read the complete reflection with the pattern you now recognise.',
   'Keep maraṇa as death, preserve the negative, and follow the same speaker through both parts.'
  ],
  question: 'Which translation fits the whole reflection?',
  prompt: 'Maraṇadhammomhi, maraṇaṁ anatīto',
  promptLanguage: 'pi',
  choices: [
   'I am liable to die, I am not exempt from death.',
   'I am liable to get sick, I am not exempt from sickness.',
   'I am liable to die, but I am exempt from death.'
  ],
  answer: 'I am liable to die, I am not exempt from death.',
  explanation: 'Maraṇadhammomhi supplies “I am liable to die”; maraṇaṁ anatīto supplies “I am not exempt from death”. This completes the third reflection.',
  sourceSegment: deathSource
 }]
};
