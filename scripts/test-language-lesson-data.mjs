import assert from 'node:assert/strict';
import {test} from 'node:test';
import {languageLessons} from '../pali/study/guided-lessons-language.js';
import {notes,readingKey} from '../pali/study/reading-notes.js';

// Offline source fixtures copied from SuttaCentral Bilara's published branch.
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 Sujato English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 Sujato English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// Only source-file leading/trailing whitespace has been removed. Internal
// spelling, punctuation and diacritics are retained. The joined reading unit
// is checked separately against its two original segments below.
const primary = {
 'mn19:1.1': {
  pi: 'Evaṁ me sutaṁ—',
  en: 'So I have heard.'
 },
 'mn19:1.2': {
  pi: 'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme.',
  en: 'At one time the Buddha was staying near Sāvatthī in Jeta’s Grove, Anāthapiṇḍika’s monastery.'
 },
 'mn19:1.3': {
  pi: 'Tatra kho bhagavā bhikkhū āmantesi:',
  en: 'There the Buddha addressed the mendicants,'
 },
 'mn19:1.5': {
  pi: '“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
  en: '“Venerable sir,” they replied.'
 },
 'mn19:3.1': {
  pi: 'Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino pahitattassa viharato uppajjati kāmavitakko.',
  en: 'Then, as I meditated—diligent, keen, and resolute—a sensual thought arose.'
 },
 'an5.57:1.1': {
  pi: '“Pañcimāni, bhikkhave, ṭhānāni abhiṇhaṁ paccavekkhitabbāni itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.',
  en: '“Mendicants, a woman or a man, a layperson or a renunciate should often review these five subjects.'
 },
 'an5.57:1.3': {
  pi: '‘Jarādhammomhi, jaraṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.',
  en: '‘I am liable to grow old, I am not exempt from old age.’ A woman or a man, a layperson or a renunciate should often review this.'
 },
 'an5.57:1.7': {
  pi: '‘Kammassakomhi, kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo.',
  en: '‘I am the owner of my deeds and heir to my deeds. Deeds are my womb, my relative, and my refuge.'
 },
 'an5.57:1.8': {
  pi: 'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—',
  en: 'I shall be the heir of whatever deeds I do, whether good or bad.’'
 },
 'an5.57:1.9': {
  pi: 'tassa dāyādo bhavissāmī’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.',
  en: 'A woman or a man, a layperson or a renunciate should often review this.'
 }
};

const joinedSegment = 'an5.57:1.8-9';
const readerBase = new URL('https://earlybuddhism.example/pali/study/');
const expected = [
 ['pali-sounds', ['mn19:1.1','mn19:1.2',joinedSegment], [
  'sounds-long-vowel','sounds-nasal-sign','sounds-aspiration','sounds-double-consonant'
 ]],
 ['pali-sentence', ['mn19:1.2'], [
  'sentence-find-verb','sentence-find-subject','sentence-find-place','sentence-read-clause'
 ]],
 ['pali-noun-roles', ['mn19:1.2','mn19:1.3','mn19:1.5'], [
  'noun-subject-number','noun-object-number','noun-same-spelling','noun-location'
 ]],
 ['pali-person-tense', ['mn19:1.2','mn19:1.5',joinedSegment], [
  'verb-present-person','verb-past-plural','verb-future-do','verb-future-be'
 ]],
 ['pali-sandhi-compounds', ['an5.57:1.1','an5.57:1.3','an5.57:1.7'], [
  'joining-these-five','joining-first-person','joining-compound-members','joining-both-features'
 ]],
 ['pali-relative-clauses', [joinedSegment], [
  'relative-opening','relative-return','relative-middle','relative-whole-sentence'
 ]],
 ['pali-participles', ['mn19:3.1'], [
  'participle-main-event','participle-form','participle-agreement','participle-whole-sentence'
 ]]
];

function sourceText(segment, language) {
 if (segment === joinedSegment) {
  return primary['an5.57:1.8'][language] + (language === 'pi' ? '' : ' ') + primary['an5.57:1.9'][language];
 }
 assert.ok(primary[segment], 'Missing pinned primary source: ' + segment);
 return primary[segment][language];
}
function sourceUrl(segment) {
 const [text, part] = segment.split(':');
 return `https://suttacentral.net/${text}/en/sujato#${part.split('-')[0]}`;
}
function nonempty(value, label) {
 assert.equal(typeof value, 'string', label + ' must be text');
 assert.ok(value.trim(), label + ' must not be empty');
}
function checkSources(sources, allowed, label) {
 assert.ok(Array.isArray(sources) && sources.length, label + ' must expose sources');
 assert.equal(new Set(sources.map(item => item.url)).size, sources.length, label + ' must not repeat links');
 for (const citation of sources) {
  nonempty(citation.label, label + '.label');
  if (citation.note !== undefined) nonempty(citation.note, label + '.note');
  const url = new URL(citation.url, readerBase);
  assert.equal(url.protocol, 'https:');
  if (url.origin === readerBase.origin) {
   assert.equal(url.pathname, '/pali/alphabet.html');
   assert.ok(['#alphabet','#vowels','#consonants','#other','#reading'].includes(url.hash));
  } else {
   assert.ok(allowed.some(segment => citation.url === sourceUrl(segment)), label + ' must cite its actual passage');
  }
 }
}
function getLesson(id) {
 const lesson = languageLessons.find(item => item.id === id);
 assert.ok(lesson, 'Missing lesson: ' + id);
 return lesson;
}

test('the language sequence keeps seven stable version-1 identities and 28 distinct questions', () => {
 assert.deepEqual(languageLessons.map(lesson => lesson.id), expected.map(([id]) => id));
 const ids = languageLessons.flatMap(lesson => lesson.steps.map(step => step.id));
 assert.equal(ids.length, 28);
 assert.equal(new Set(ids).size, 28);
 for (const [id,, stepIds] of expected) {
  const lesson = getLesson(id);
  assert.equal(lesson.version, 1);
  assert.equal(lesson.kind, 'language');
  assert.deepEqual(lesson.steps.map(step => step.id), stepIds, id + ' saved step IDs must remain stable');
 }
});

test('reviewed source text still agrees with the pinned primary witnesses', () => {
 for (const [segment, text] of Object.entries(primary)) {
  if (['an5.57:1.8','an5.57:1.9'].includes(segment)) continue;
  assert.ok(notes[segment], 'Missing reviewed note: ' + segment);
  for (const language of ['pi','en']) assert.equal(notes[segment][language], text[language], segment + ' ' + language);
 }
 for (const language of ['pi','en']) {
  assert.equal(notes[joinedSegment][language], primary['an5.57:1.8'][language] + ' ' + primary['an5.57:1.9'][language]);
 }
 assert.equal(readingKey('an5.57:1.8'), joinedSegment);
 assert.equal(readingKey('an5.57:1.9'), joinedSegment);
});

for (const [id, allowed] of expected) test(id + ' has sourced excerpts, working destinations, and four valid questions', () => {
 const lesson = getLesson(id);
 for (const field of ['title','shortTitle','goal','completionText','reference','pali','translation','sourceNote','translationCredit']) nonempty(lesson[field], id + '.' + field);
 assert.match(lesson.translationCredit, /Bhikkhu Sujato.*CC0/);
 assert.ok(allowed.includes(lesson.sourceSegment));
 assert.ok(sourceText(lesson.sourceSegment, 'pi').includes(lesson.pali), id + ' must preserve its exact Pāli excerpt');
 assert.ok(sourceText(lesson.sourceSegment, 'en').includes(lesson.translation), id + ' must preserve its exact Sujato excerpt');
 assert.equal(lesson.sourceUrl, sourceUrl(lesson.sourceSegment));
 const reader = new URL(lesson.readerUrl, readerBase);
 assert.equal(reader.origin, readerBase.origin);
 assert.equal(reader.pathname, readerBase.pathname);
 assert.equal(reader.searchParams.get('reading'), lesson.sourceSegment);
 assert.equal(reader.hash, '#read');
 assert.ok(Array.isArray(lesson.recap) && lesson.recap.length === 3);
 lesson.recap.forEach((text, index) => nonempty(text, id + '.recap[' + index + ']'));
 checkSources(lesson.sources, allowed, id + '.sources');
 assert.equal(lesson.steps.length, 4);
 for (const step of lesson.steps) {
  for (const field of ['id','title','question','prompt','answer','explanation']) nonempty(step[field], step.id + '.' + field);
  assert.match(step.id, /^[a-z][a-z0-9-]+$/);
  assert.ok(Array.isArray(step.teaching) && step.teaching.length >= 1 && step.teaching.length <= 2);
  step.teaching.forEach(text => {
   nonempty(text, step.id + '.teaching');
   assert.ok(text.length <= 280, step.id + ' teaching should fit a short paragraph');
  });
  assert.equal(step.choices.length, 3);
  step.choices.forEach(choice => nonempty(choice, step.id + '.choice'));
  const normalized = step.choices.map(choice => choice.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase());
  assert.equal(new Set(normalized).size, 3, step.id + ' repeats an answer option');
  assert.equal(step.choices.filter(choice => choice === step.answer).length, 1, step.id + ' needs exactly one answer key');
  assert.ok(['pi','en'].includes(step.promptLanguage));
  assert.ok(allowed.includes(step.sourceSegment), step.id + ' cites a passage outside the reviewed lesson scope');
  const language = step.promptLanguage === 'pi' ? 'pi' : 'en';
  assert.ok(sourceText(step.sourceSegment, language).includes(step.prompt), step.id + ' prompt must be attested verbatim in its source');
  checkSources(step.sources, allowed, step.id + '.sources');
  assert.ok(step.sources.some(item => item.url === sourceUrl(step.sourceSegment)), step.id + ' needs its exact primary-source link');
  assert.ok(lesson.sources.some(item => item.url === sourceUrl(step.sourceSegment)), step.id + ' source should be available on the unit overview');
 }
});

test('the central grammatical contrasts match the passage-specific reviewed analyses', () => {
 const row = (segment, form) => {
  const found = notes[segment].rows.find(item => item[0] === form);
  assert.ok(found, 'Missing reviewed form: ' + segment + ' ' + form);
  return found;
 };
 assert.equal(row('mn19:1.2','bhagavā')[4], 'masc nom sg');
 assert.equal(row('mn19:1.3','bhikkhū')[4], 'masc acc pl');
 assert.equal(row('mn19:1.5','bhikkhū')[4], 'masc nom pl');
 assert.match(row('mn19:1.2','jetavane')[3], /locative singular/);
 assert.equal(row('mn19:1.2','viharati')[4], 'pr 3rd sg');
 assert.equal(row('mn19:1.5','paccassosuṁ')[4], 'aor 3rd pl');
 assert.equal(row(joinedSegment,'karissāmi')[4], 'fut 1st sg');
 assert.equal(row(joinedSegment,'bhavissāmī')[4], 'fut 1st sg');
 assert.equal(row('an5.57:1.1','Pañcimāni')[5], 'pañca + imāni');
 assert.equal(row('an5.57:1.3','Jarādhammomhi')[5], 'jarā + dhammo + amhi');
 assert.equal(row('an5.57:1.7','kammadāyādo')[5], 'kamma + dāyāda');
 assert.equal(row('mn19:3.1','mayhaṁ')[4], '1st gen sg');
 assert.match(row('mn19:3.1','viharato')[3], /present participle.*genitive singular/);
 assert.equal(row('mn19:3.1','uppajjati')[4], 'pr 3rd sg');
 assert.equal(row('mn19:3.1','kāmavitakko')[4], 'masc nom sg');
});

test('the advanced lessons finish on the complete attested sentence with its attributed translation', () => {
 for (const id of ['pali-relative-clauses','pali-participles']) {
  const lesson = getLesson(id), last = lesson.steps.at(-1);
  assert.equal(last.prompt, lesson.pali);
  assert.equal(last.answer, lesson.translation);
 }
 const relative = getLesson('pali-relative-clauses');
 assert.equal(relative.pali, sourceText(joinedSegment, 'pi').split('’ti')[0]);
 assert.match(relative.pali, /vā—tassa/u, 'Preserve the direct primary-source segment join');
 assert.match(relative.pali, /bhavissāmī$/u, 'Preserve the attested long ī at the quotation boundary');
 assert.equal(getLesson('pali-participles').pali, primary['mn19:3.1'].pi);
 const prompts = languageLessons.flatMap(lesson => lesson.steps.map(step => step.prompt)).join('\n');
 assert.doesNotMatch(prompts, /pajahameva|vinodameva|yvāssa|tassaṁ/u, 'Do not score unresolved MN 19 forms');
});

test('each spelling explanation cites its relevant alphabet section as well as an authentic word', () => {
 const lesson = getLesson('pali-sounds');
 const sections = ['vowels','other','consonants','reading'];
 lesson.steps.forEach((step, index) => {
  assert.ok(step.sources.some(item => item.url === '/pali/alphabet.html#' + sections[index]));
 });
});
