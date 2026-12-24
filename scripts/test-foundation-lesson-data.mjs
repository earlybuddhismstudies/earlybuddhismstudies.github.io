import assert from 'node:assert/strict';
import {test} from 'node:test';
import {foundationLessons} from '../pali/study/guided-lessons-foundations.js';
import {notes,readingKey} from '../pali/study/reading-notes.js';

// Selected offline fixtures from SuttaCentral Bilara's published branch.
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 Sujato English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 Sujato English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// Copied from the freshly fetched source objects, trimming only each segment's
// outer whitespace. Reading-unit joins are checked separately below.
const primary = {
 "mn19:1.1": {
  "pi": "Evaṁ me sutaṁ—",
  "en": "So I have heard."
 },
 "mn19:1.2": {
  "pi": "ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme.",
  "en": "At one time the Buddha was staying near Sāvatthī in Jeta’s Grove, Anāthapiṇḍika’s monastery."
 },
 "mn19:2.3": {
  "pi": "So kho ahaṁ, bhikkhave, yo cāyaṁ kāmavitakko yo ca byāpādavitakko yo ca vihiṁsāvitakko—",
  "en": "So I assigned sensual, malicious, and cruel thoughts"
 },
 "mn19:2.4": {
  "pi": "imaṁ ekaṁ bhāgamakāsiṁ;",
  "en": "to one class."
 },
 "mn19:3.3": {
  "pi": "‘uppanno kho me ayaṁ kāmavitakko.",
  "en": "‘This sensual thought has arisen in me."
 },
 "mn19:6.1": {
  "pi": "Yaññadeva, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, tathā tathā nati hoti cetaso.",
  "en": "Whatever a mendicant frequently thinks about and considers becomes their heart’s inclination."
 },
 "mn19:7.1": {
  "pi": "Seyyathāpi, bhikkhave, vassānaṁ pacchime māse saradasamaye kiṭṭhasambādhe gopālako gāvo rakkheyya.",
  "en": "Suppose it’s the last month of the rainy season, in autumn, when the crops grow closely together, and a cowherd must take care of the cattle."
 },
 "mn19:7.2": {
  "pi": "So tā gāvo tato tato daṇḍena ākoṭeyya paṭikoṭeyya sannirundheyya sannivāreyya.",
  "en": "He’d tap and poke them with his staff on this side and that to keep them in check."
 },
 "mn19:7.5": {
  "pi": "Evameva kho ahaṁ, bhikkhave, addasaṁ akusalānaṁ dhammānaṁ ādīnavaṁ okāraṁ saṅkilesaṁ, kusalānaṁ dhammānaṁ nekkhamme ānisaṁsaṁ vodānapakkhaṁ.",
  "en": "In the same way, I saw that unskillful qualities have the drawbacks of sordidness and corruption, and that skillful qualities have the benefit and cleansing power of renunciation."
 },
 "mn19:8.3": {
  "pi": "‘uppanno kho me ayaṁ nekkhammavitakko.",
  "en": "‘This thought of renunciation has arisen in me."
 },
 "mn19:8.4": {
  "pi": "So ca kho nevattabyābādhāya saṁvattati, na parabyābādhāya saṁvattati, na ubhayabyābādhāya saṁvattati, paññāvuddhiko avighātapakkhiko nibbānasaṁvattaniko’.",
  "en": "It doesn’t lead to hurting myself, hurting others, or hurting both. It nourishes wisdom, it’s on the side of freedom from distress, and it leads to extinguishment.’"
 },
 "mn19:8.7": {
  "pi": "Rattindivañcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.",
  "en": "all night and day, I see no danger that would come from that."
 },
 "mn19:8.8": {
  "pi": "Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya.",
  "en": "Still, thinking and considering for too long would tire my body."
 },
 "mn19:8.13": {
  "pi": "‘Mā me cittaṁ ūhaññī’ti.",
  "en": "So that my mind would not be stressed."
 },
 "mn19:12.2": {
  "pi": "‘etā gāvo’ti.",
  "en": "the cattle are there."
 },
 "mn19:12.4": {
  "pi": "‘ete dhammā’ti.",
  "en": "those things were there."
 },
 "mn19:13.1": {
  "pi": "Āraddhaṁ kho pana me, bhikkhave, vīriyaṁ ahosi asallīnaṁ, upaṭṭhitā sati asammuṭṭhā, passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ.",
  "en": "My energy was roused up and unflagging, my mindfulness was established and lucid, my body was tranquil and undisturbed, and my mind was immersed and unified in samādhi."
 },
 "mn19:26.1": {
  "pi": "Upamā kho me ayaṁ, bhikkhave, katā atthassa viññāpanāya.",
  "en": "I’ve made up this simile to make a point."
 },
 "mn19:26.13": {
  "pi": "Iti kho, bhikkhave, vivaṭo mayā khemo maggo sovatthiko pītigamanīyo, pihito kummaggo, ūhato okacaro, nāsitā okacārikā.",
  "en": "So, mendicants, I have opened up the safe, secure path to happiness and closed off the wrong path. And I have got rid of the male and female decoys."
 },
 "mn19:27.1": {
  "pi": "Yaṁ, bhikkhave, satthārā karaṇīyaṁ sāvakānaṁ hitesinā anukampakena anukampaṁ upādāya, kataṁ vo taṁ mayā.",
  "en": "Out of sympathy, I’ve done what a teacher should do who wants what’s best for their disciples."
 },
 "mn19:27.2": {
  "pi": "Etāni, bhikkhave, rukkhamūlāni, etāni suññāgārāni; jhāyatha, bhikkhave, mā pamādattha; mā pacchā vippaṭisārino ahuvattha. Ayaṁ vo amhākaṁ anusāsanī”ti.",
  "en": "Here are these roots of trees, and here are these empty huts. Practice absorption, mendicants! Don’t be negligent! Don’t regret it later! This is my instruction to you.”"
 },
 "an5.57:1.1": {
  "pi": "“Pañcimāni, bhikkhave, ṭhānāni abhiṇhaṁ paccavekkhitabbāni itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.",
  "en": "“Mendicants, a woman or a man, a layperson or a renunciate should often review these five subjects."
 },
 "an5.57:1.3": {
  "pi": "‘Jarādhammomhi, jaraṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.",
  "en": "‘I am liable to grow old, I am not exempt from old age.’ A woman or a man, a layperson or a renunciate should often review this."
 },
 "an5.57:1.4": {
  "pi": "‘Byādhidhammomhi, byādhiṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.",
  "en": "‘I am liable to get sick, I am not exempt from sickness.’ …"
 },
 "an5.57:1.8": {
  "pi": "Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—",
  "en": "I shall be the heir of whatever deeds I do, whether good or bad.’"
 },
 "an5.57:1.9": {
  "pi": "tassa dāyādo bhavissāmī’ti abhiṇhaṁ paccavekkhitabbaṁ itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.",
  "en": "A woman or a man, a layperson or a renunciate should often review this."
 },
 "an5.57:2.2": {
  "pi": "Atthi, bhikkhave, sattānaṁ yobbane yobbanamado, yena madena mattā kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti.",
  "en": "There are sentient beings who, intoxicated with the vanity of youth, do bad things by way of body, speech, and mind."
 },
 "an5.57:2.3": {
  "pi": "Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato yo yobbane yobbanamado so sabbaso vā pahīyati tanu vā pana hoti.",
  "en": "Reviewing this subject often, they entirely give up the vanity of youth, or at least reduce it."
 },
 "an5.57:7.2": {
  "pi": "‘na kho ahaññeveko jarādhammo jaraṁ anatīto, atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā jarādhammā jaraṁ anatītā’ti.",
  "en": "‘It’s not just me who is liable to grow old, not being exempt from old age. For all sentient beings grow old according to their nature, as long as they come and go, pass away and are reborn.’"
 },
 "an5.57:16.1": {
  "pi": "Nāhaṁ bhabbo etarahi,",
  "en": "Now I’m unable"
 },
 "an5.57:16.2": {
  "pi": "Kāmāni paṭisevituṁ;",
  "en": "to indulge in sensual pleasures;"
 }
};

const joins = {
 'an5.57:1.8-9': ['an5.57:1.8','an5.57:1.9'],
 'an5.57:16.1-2': ['an5.57:16.1','an5.57:16.2']
};
const joinedChildren = new Set(Object.values(joins).flat());
const units = [...Object.keys(primary).filter(id => !joinedChildren.has(id)), ...Object.keys(joins)];
const readerBase = new URL('https://earlybuddhism.example/pali/study/');
const expected = [
 ['pali-agreement', ['agreement-link-noun','agreement-plural','agreement-different-endings','agreement-object-boundary']],
 ['pali-pronouns', ['pronoun-subject-reference','pronoun-demonstrative','pronoun-first-person-context','pronoun-addressee']],
 ['pali-instrumental', ['instrumental-means','instrumental-agent','instrumental-reviewers','instrumental-different-stems']],
 ['pali-genitive', ['genitive-place-phrase','genitive-abstract-relation','genitive-plural-group','genitive-verbal-noun']],
 ['pali-negation', ['negation-statement','negation-word','negation-instruction','negation-scope']],
 ['pali-connectives', ['connective-noun-alternatives','connective-clause-alternatives','connective-coordination','connective-qualification']],
 ['pali-infinitives', ['infinitive-completion','infinitive-object','infinitive-sentence','infinitive-purpose-comparison']]
];

function sourceText(segment, language) {
 const parts = joins[segment] || [segment];
 return parts.map(id => {
  assert.ok(primary[id], 'Unpinned source: ' + id);
  return primary[id][language];
 }).join(' ');
}
function sourceUrl(segment) {
 const [text, part] = segment.split(':');
 return 'https://suttacentral.net/' + text + '/en/sujato#' + part.split('-')[0];
}
const unitByUrl = new Map(units.map(id => [sourceUrl(id), id]));

function text(value, label) {
 assert.equal(typeof value, 'string', label + ' must be text');
 assert.ok(value.trim(), label + ' must not be empty');
}
function lessonById(id) {
 const result = foundationLessons.find(lesson => lesson.id === id);
 assert.ok(result, 'Missing unit: ' + id);
 return result;
}
function stepById(id) {
 const result = foundationLessons.flatMap(lesson => lesson.steps).find(step => step.id === id);
 assert.ok(result, 'Missing step: ' + id);
 return result;
}
function checkSources(sources, label) {
 assert.ok(Array.isArray(sources) && sources.length, label + ' needs sources');
 assert.equal(new Set(sources.map(item => item.url)).size, sources.length, label + ' has duplicate citations');
 for (const citation of sources) {
  text(citation.label, label + '.label');
  text(citation.note, label + '.note');
  assert.ok(unitByUrl.has(citation.url), label + ' must cite a pinned early-text passage');
 }
}
function attested(value, sources, label) {
 text(value, label);
 assert.ok(sources.some(citation => sourceText(unitByUrl.get(citation.url), 'pi').includes(value)),
  label + ' must be an exact Pāli excerpt from a cited source');
}
function checkDepth(step) {
 assert.ok(Array.isArray(step.studyNotes) && step.studyNotes.length >= 1 && step.studyNotes.length <= 2,
  step.id + ' should have one or two optional study paragraphs');
 step.studyNotes.forEach((note, i) => {
  text(note, step.id + '.studyNotes[' + i + ']');
  assert.ok(note.length <= 450, step.id + ' study paragraph is too long');
 });
 if (step.examples) {
  assert.ok(step.examples.length >= 1 && step.examples.length <= 3);
  step.examples.forEach((example, i) => {
   attested(example.pali, step.sources, step.id + '.examples[' + i + '].pali');
   text(example.meaning, step.id + '.example.meaning');
   text(example.note, step.id + '.example.note');
   assert.match(example.note, /EBS ((structural )?reading aid|grammatical gloss)/, step.id + ' must distinguish editorial aids from the attributed translation');
  });
 }
 if (step.table) {
  const table = step.table;
  text(table.caption, step.id + '.table.caption');
  assert.ok(table.columns.length >= 2 && table.columns.length <= 3);
  table.columns.forEach(column => text(column, step.id + '.table.column'));
  assert.ok(table.rows.length >= 2 && table.rows.length <= 5);
  assert.ok(Array.isArray(table.paliColumns));
  assert.equal(new Set(table.paliColumns).size, table.paliColumns.length);
  table.paliColumns.forEach(index => assert.ok(Number.isInteger(index) && index >= 0 && index < table.columns.length));
  table.rows.forEach((row, i) => {
   assert.equal(row.length, table.columns.length, step.id + '.table row width');
   row.forEach(cell => text(cell, step.id + '.table.cell'));
   table.paliColumns.forEach(index => attested(row[index], step.sources, step.id + '.table.rows[' + i + '][' + index + ']'));
  });
 }
}

test('seven new foundation units keep distinct version-1 identities and 28 stable question IDs', () => {
 assert.deepEqual(foundationLessons.map(lesson => lesson.id), expected.map(([id]) => id));
 const allSteps = foundationLessons.flatMap(lesson => lesson.steps);
 assert.equal(allSteps.length, 28);
 assert.equal(new Set(allSteps.map(step => step.id)).size, 28);
 for (const [id, ids] of expected) {
  const lesson = lessonById(id);
  assert.equal(lesson.kind, 'language');
  assert.equal(lesson.version, 1);
  assert.deepEqual(lesson.steps.map(step => step.id), ids);
 }
});

test('the 31 pinned primary segments agree with all 29 reviewed reading units', () => {
 assert.equal(Object.keys(primary).length, 31);
 assert.equal(units.length, 29);
 for (const id of units) {
  assert.ok(notes[id], 'Missing reviewed note: ' + id);
  for (const language of ['pi','en']) assert.equal(notes[id][language], sourceText(id, language), id + ' ' + language);
 }
 for (const [unit, parts] of Object.entries(joins)) {
  for (const part of parts) assert.equal(readingKey(part), unit);
 }
});

for (const [id] of expected) test(id + ' has exact attributed excerpts, complete sources, and four usable questions', () => {
 const lesson = lessonById(id);
 for (const field of ['title','shortTitle','goal','completionText','reference','pali','translation','sourceNote','translationCredit']) text(lesson[field], id + '.' + field);
 assert.match(lesson.translationCredit, /Bhikkhu Sujato.*CC0/);
 assert.ok(units.includes(lesson.sourceSegment));
 assert.ok(sourceText(lesson.sourceSegment, 'pi').includes(lesson.pali), id + ' Pāli excerpt drifted');
 assert.ok(sourceText(lesson.sourceSegment, 'en').includes(lesson.translation), id + ' Sujato excerpt drifted');
 assert.equal(lesson.sourceUrl, sourceUrl(lesson.sourceSegment));
 const reader = new URL(lesson.readerUrl, readerBase);
 assert.equal(reader.origin, readerBase.origin);
 assert.equal(reader.pathname, readerBase.pathname);
 assert.equal(reader.searchParams.get('reading'), lesson.sourceSegment);
 assert.equal(reader.hash, '#read');
 assert.equal(lesson.recap.length, 3);
 lesson.recap.forEach(note => text(note, id + '.recap'));
 checkSources(lesson.sources, id + '.sources');
 assert.ok(lesson.sources.some(item => item.url === lesson.sourceUrl));
 assert.equal(lesson.steps.length, 4);
 for (const step of lesson.steps) {
  for (const field of ['id','title','question','prompt','answer','explanation']) text(step[field], step.id + '.' + field);
  assert.match(step.id, /^[a-z][a-z0-9-]+$/);
  assert.ok(Array.isArray(step.teaching) && step.teaching.length >= 1 && step.teaching.length <= 2);
  step.teaching.forEach(paragraph => {
   text(paragraph, step.id + '.teaching');
   assert.ok(paragraph.length <= 280, step.id + ' main teaching should remain short');
  });
  assert.equal(step.choices.length, 3);
  step.choices.forEach(choice => text(choice, step.id + '.choice'));
  const normalized = step.choices.map(choice => choice.normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase());
  assert.equal(new Set(normalized).size, 3, step.id + ' has duplicate choices');
  assert.equal(step.choices.filter(choice => choice === step.answer).length, 1, step.id + ' must have exactly one listed answer');
  assert.equal(step.promptLanguage, 'pi');
  assert.ok(units.includes(step.sourceSegment));
  assert.ok(sourceText(step.sourceSegment, 'pi').includes(step.prompt), step.id + ' prompt must preserve the attested wording');
  checkSources(step.sources, step.id + '.sources');
  assert.ok(step.sources.some(item => item.url === sourceUrl(step.sourceSegment)), step.id + ' needs its question source');
  for (const citation of step.sources) assert.ok(lesson.sources.some(item => item.url === citation.url), step.id + ' citation must also be on its unit overview');
  checkDepth(step);
 }
});

test('agreement and pronoun applications retain the reviewed contextual case analyses', () => {
 const row = (segment, form) => {
  const found = notes[segment].rows.find(item => item[0] === form);
  assert.ok(found, 'Missing reviewed form: ' + segment + ' ' + form);
  return found;
 };
 for (const form of ['samāhitaṁ','cittaṁ','ekaggaṁ']) assert.equal(row('mn19:13.1', form)[4], 'nt nom sg');
 for (const form of ['upaṭṭhitā','sati','asammuṭṭhā']) assert.equal(row('mn19:13.1', form)[4], 'fem nom sg');
 for (const form of ['passaddho','kāyo','asāraddho']) assert.equal(row('mn19:13.1', form)[4], 'masc nom sg');
 for (const form of ['etāni','suññāgārāni']) assert.equal(row('mn19:27.2', form)[4], 'nt nom pl');
 assert.equal(row('an5.57:7.2', 'jaraṁ')[4], 'fem acc sg');
 for (const form of ['sabbe','sattā','jarādhammā','anatītā']) assert.match(row('an5.57:7.2', form)[3], /nominative plural/);
 assert.equal(row('mn19:7.2', 'So')[4], 'masc nom sg');
 assert.equal(row('mn19:7.2', 'tā')[4], 'fem acc pl');
 assert.equal(row('mn19:3.3', 'ayaṁ')[4], 'masc nom sg');
 assert.match(row('mn19:8.13', 'me')[3], /genitive singular/);
 assert.match(row('mn19:27.2', 'vo')[3], /dative plural/);
 assert.match(row('mn19:27.2', 'amhākaṁ')[3], /first-person genitive plural/);
 assert.equal(stepById('agreement-object-boundary').answer, 'jaraṁ — old age');
 assert.equal(stepById('pronoun-addressee').answer, 'The mendicants addressed as “you”');
});

test('means, agents, genitives, and purpose forms match the reviewed constructions', () => {
 const analysis = (segment, form) => {
  const row = notes[segment].rows.find(item => item[0] === form);
  assert.ok(row, 'Missing reviewed form: ' + segment + ' ' + form);
  return row[3];
 };
 assert.match(analysis('mn19:7.2','daṇḍena'), /instrumental singular/);
 assert.match(analysis('mn19:26.13','mayā'), /instrumental singular/);
 for (const form of ['itthiyā','purisena','gahaṭṭhena','pabbajitena']) assert.match(analysis('an5.57:1.1', form), /instrumental singular/);
 for (const form of ['kāyena','vācāya','manasā']) assert.match(analysis('an5.57:2.2', form), /instrumental singular/);
 for (const [segment, form] of [['mn19:1.2','anāthapiṇḍikassa'],['mn19:6.1','cetaso'],['mn19:26.1','atthassa']]) assert.match(analysis(segment, form), /genitive singular/);
 for (const form of ['akusalānaṁ','dhammānaṁ']) assert.match(analysis('mn19:7.5', form), /genitive plural/);
 assert.match(analysis('mn19:26.1','viññāpanāya'), /dative singular purpose/);
 assert.equal(analysis('an5.57:16.1-2','paṭisevituṁ'), 'infinitive');
 assert.match(analysis('an5.57:16.1-2','Kāmāni'), /accusative plural/);
 assert.equal(stepById('infinitive-object').answer, 'The object of the infinitive');
});

test('negative scope and prohibitions are not reduced to an undifferentiated “not”', () => {
 const negative = notes['an5.57:1.4'].rows.find(row => row[0] === 'anatīto');
 assert.equal(negative[5], 'an + atīta');
 const prohibition = notes['mn19:27.2'].rows.find(row => row[0] === 'mā');
 assert.match(prohibition[3], /prohibitive/);
 const verb = notes['mn19:27.2'].rows.find(row => row[0] === 'ahuvattha');
 assert.equal(verb[4], 'aor 2nd pl');
 assert.equal(stepById('negation-scope').answer, 'That only I am subject to aging');
 assert.equal(stepById('negation-instruction').answer, 'Don’t regret it later!');
});

test('the complete infinitive clause and its English excerpt preserve the actual verse join', () => {
 const lesson = lessonById('pali-infinitives');
 assert.equal(lesson.pali, primary['an5.57:16.1'].pi + ' ' + primary['an5.57:16.2'].pi);
 assert.equal(lesson.translation, primary['an5.57:16.1'].en + ' ' + primary['an5.57:16.2'].en);
 const whole = stepById('infinitive-sentence');
 assert.equal(whole.prompt, lesson.pali);
 assert.equal(whole.answer, lesson.translation);
 const purpose = stepById('infinitive-purpose-comparison');
 assert.equal(purpose.sourceSegment, 'mn19:26.1');
 assert.equal(purpose.answer, 'Why the simile was made');
 assert.match(purpose.explanation, /dative noun form rather than an infinitive/);
});

test('no uncertain form or the contextually reviewed absolutive is used as a keyed infinitive', () => {
 const steps = foundationLessons.flatMap(lesson => lesson.steps);
 const assessed = steps.map(step => [step.prompt, step.answer, ...step.choices].join('\n')).join('\n');
 assert.doesNotMatch(assessed, /pajahameva|vinodameva|yvāssa|tassaṁ|abhibhosmi|Anivatti|daṭṭhu/u);
 const stored = JSON.stringify(foundationLessons);
 assert.doesNotMatch(stored, /<audio|audioUrl|midi|soundtrack/i);
});

