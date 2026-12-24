import assert from 'node:assert/strict';
import {test} from 'node:test';
import {deeperLessons} from '../pali/study/guided-lessons-deeper.js';
import {notes,readingKey} from '../pali/study/reading-notes.js';

// Independent offline fixtures retrieved from SuttaCentral Bilara's published
// branch. Only leading/trailing whitespace has been removed from each value.
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// These fixtures are deliberately independent of the lesson's data constants.
const primary = {
 "mn19:1.3": {
  "pi": "Tatra kho bhagavā bhikkhū āmantesi:",
  "en": "There the Buddha addressed the mendicants,"
 },
 "mn19:1.4": {
  "pi": "“bhikkhavo”ti.",
  "en": "“Mendicants!”"
 },
 "mn19:1.5": {
  "pi": "“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.",
  "en": "“Venerable sir,” they replied."
 },
 "mn19:1.6": {
  "pi": "Bhagavā etadavoca:",
  "en": "The Buddha said this:"
 },
 "mn19:2.1": {
  "pi": "“Pubbeva me, bhikkhave, sambodhā anabhisambuddhassa bodhisattasseva sato etadahosi:",
  "en": "“Mendicants, before my awakening—when I was still unawakened but intent on awakening—I thought:"
 },
 "mn19:2.2": {
  "pi": "‘yannūnāhaṁ dvidhā katvā dvidhā katvā vitakke vihareyyan’ti.",
  "en": "‘Why don’t I meditate by continually dividing my thoughts into two classes?’"
 },
 "mn19:6.2": {
  "pi": "Kāmavitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, pahāsi nekkhammavitakkaṁ, kāmavitakkaṁ bahulamakāsi, tassa taṁ kāmavitakkāya cittaṁ namati.",
  "en": "If they often think about and consider sensual thoughts, they’ve given up the thought of renunciation to cultivate sensual thought. Their mind inclines to sensual thoughts."
 },
 "mn19:7.1": {
  "pi": "Seyyathāpi, bhikkhave, vassānaṁ pacchime māse saradasamaye kiṭṭhasambādhe gopālako gāvo rakkheyya.",
  "en": "Suppose it’s the last month of the rainy season, in autumn, when the crops grow closely together, and a cowherd must take care of the cattle."
 },
 "mn19:8.5": {
  "pi": "Rattiñcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.",
  "en": "If I were to keep on thinking and considering this all night …"
 },
 "mn19:8.6": {
  "pi": "Divasañcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.",
  "en": "all day …"
 },
 "mn19:8.7": {
  "pi": "Rattindivañcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.",
  "en": "all night and day, I see no danger that would come from that."
 },
 "mn19:8.9": {
  "pi": "Kāye kilante cittaṁ ūhaññeyya.",
  "en": "And when the body is tired, the mind is stressed."
 },
 "mn19:8.11": {
  "pi": "So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.",
  "en": "So I stilled, settled, unified, and immersed my mind internally."
 },
 "mn19:23.2": {
  "pi": "Tassa me evaṁ jānato evaṁ passato kāmāsavāpi cittaṁ vimuccittha, bhavāsavāpi cittaṁ vimuccittha, avijjāsavāpi cittaṁ vimuccittha, vimuttasmiṁ vimuttamiti ñāṇaṁ ahosi:",
  "en": "Knowing and seeing like this, my mind was freed from the defilements of sensuality, desire to be reborn, and ignorance."
 },
 "mn19:25.2": {
  "pi": "Tamenaṁ mahāmigasaṅgho upanissāya vihareyya.",
  "en": "and a large herd of deer lived nearby."
 },
 "an5.57:11.2": {
  "pi": "atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā kammassakā kammadāyādā kammayoni kammabandhu kammapaṭisaraṇā, yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī’ti.",
  "en": "For all sentient beings shall be the owners of their deeds and heirs to their deeds, as long as they come and go, pass away and are reborn.’"
 },
 "an5.57:11.4": {
  "pi": "So taṁ maggaṁ āsevati bhāveti bahulīkaroti.",
  "en": "They cultivate, develop, and make much of it."
 },
 "an5.57:11.5": {
  "pi": "Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti, anusayā byantīhontīti.",
  "en": "By doing so, they give up the fetters and eliminate the underlying tendencies."
 },
 "an5.57:13.1": {
  "pi": "Ahañce taṁ jiguccheyyaṁ,",
  "en": "If I were to be disgusted"
 },
 "an5.57:13.2": {
  "pi": "evaṁ dhammesu pāṇisu;",
  "en": "with creatures whose nature is such,"
 },
 "an5.57:13.3": {
  "pi": "Na metaṁ patirūpassa,",
  "en": "it would not be appropriate for me,"
 },
 "an5.57:13.4": {
  "pi": "mama evaṁ vihārino.",
  "en": "since my life is just the same."
 },
 "an5.57:14.1": {
  "pi": "Sohaṁ evaṁ viharanto,",
  "en": "Living in such a way,"
 },
 "an5.57:14.2": {
  "pi": "ñatvā dhammaṁ nirūpadhiṁ;",
  "en": "I understood the truth without attachments."
 },
 "an5.57:15.3": {
  "pi": "Tassa me ahu ussāho,",
  "en": "Zeal sprang up in me"
 },
 "an5.57:15.4": {
  "pi": "Nibbānaṁ abhipassato.",
  "en": "as I looked to extinguishment."
 }
};

const joined = {
 'an5.57:13.1-2': ['an5.57:13.1','an5.57:13.2'],
 'an5.57:13.3-4': ['an5.57:13.3','an5.57:13.4'],
 'an5.57:14.1-2': ['an5.57:14.1','an5.57:14.2'],
 'an5.57:15.3-4': ['an5.57:15.3','an5.57:15.4']
};
const expected = [
 ['pali-quotation', ['mn19:1.3','mn19:1.4','mn19:1.5','mn19:1.6','mn19:2.1','mn19:2.2','mn19:23.2'], [
  'quotation-address-boundary','quotation-reply-speaker','quotation-inner-thought','quotation-full-iti'
 ]],
 ['pali-conditionals', ['an5.57:13.1-2','an5.57:13.3-4','mn19:7.1'], [
  'conditional-joined-if','conditional-optative-person','conditional-consequence','conditional-supposed-scene'
 ]],
 ['pali-absolutives', ['an5.57:14.1-2','mn19:2.2'], [
  'absolutive-accomplished-action','absolutive-object','absolutive-participle-contrast','absolutive-repeated-method'
 ]],
 ['pali-passive', ['mn19:8.9','mn19:8.11','an5.57:11.5'], [
  'passive-affected-subject','passive-active-comparison','passive-plural-subject','passive-separate-clauses'
 ]],
 ['pali-clause-workshop', ['mn19:6.2'], [
  'workshop-clause-condition','workshop-clause-actor','workshop-clause-contrasting-actions','workshop-clause-subject-change'
 ]],
 ['pali-translation-workshop', ['mn19:1.5','mn19:1.6','an5.57:11.4','mn19:8.5','mn19:8.6','mn19:8.7'], [
  'workshop-translation-order','workshop-translation-recipient','workshop-translation-pronoun','workshop-translation-compression'
 ]],
 ['pali-reading-checkpoint', ['an5.57:15.3-4','mn19:25.2','an5.57:11.2','mn19:23.2'], [
  'checkpoint-main-subject','checkpoint-finite-verb','checkpoint-relative-number','checkpoint-passive-transfer'
 ]]
];
const readerBase = new URL('https://earlybuddhism.example/pali/study/');
const text = (value,label) => {
 assert.equal(typeof value,'string',label+' must be text');
 assert.ok(value.trim(),label+' must not be empty');
};
const sourceText = (segment,language) => {
 const segments=joined[segment]||[segment];
 return segments.map(id=>{
  assert.ok(primary[id],'Missing independent fixture for '+id);
  return primary[id][language];
 }).join(' ');
};
const sourceUrl = segment => {
 const [id,part]=segment.split(':');
 return `https://suttacentral.net/${id}/en/sujato#${part.replace(/(\.\d+)-\d+$/,'$1')}`;
};
function citations(sources,allowed,label){
 assert.ok(Array.isArray(sources)&&sources.length,label+' needs accessible sources');
 assert.equal(new Set(sources.map(item=>item.url)).size,sources.length,label+' repeats a source');
 for(const item of sources){
  text(item.label,label+'.label');text(item.note,label+'.note');
  assert.ok(allowed.some(id=>item.url===sourceUrl(id)),label+' cites outside its verified scope');
 }
}
const lesson = id => {
 const found=deeperLessons.find(item=>item.id===id);
 assert.ok(found,'Missing unit '+id);return found;
};
const step = id => {
 const found=deeperLessons.flatMap(item=>item.steps).find(item=>item.id===id);
 assert.ok(found,'Missing question '+id);return found;
};
const row = (segment,form) => {
 const found=notes[segment]?.rows.find(item=>item[0]===form);
 assert.ok(found,'Missing reviewed form '+segment+' '+form);return found;
};

test('seven new version-1 units contain 28 distinct stable question IDs',()=>{
 assert.deepEqual(deeperLessons.map(item=>item.id),expected.map(([id])=>id));
 const ids=deeperLessons.flatMap(item=>item.steps.map(question=>question.id));
 assert.equal(ids.length,28);assert.equal(new Set(ids).size,28);
 for(const [id,,steps] of expected){
  assert.equal(lesson(id).version,1);assert.equal(lesson(id).kind,'language');
  assert.deepEqual(lesson(id).steps.map(item=>item.id),steps);
 }
});

test('reviewed prose and joined verses agree with independently fetched primary text',()=>{
 const rawJoined=new Set(Object.values(joined).flat());
 for(const [id,fixture] of Object.entries(primary)){
  if(rawJoined.has(id))continue;
  assert.ok(notes[id],'Missing reviewed passage '+id);
  for(const language of ['pi','en'])assert.equal(notes[id][language],fixture[language],id+' '+language);
 }
 for(const [id,parts] of Object.entries(joined)){
  for(const language of ['pi','en'])assert.equal(notes[id][language],sourceText(id,language),id+' '+language);
  for(const part of parts)assert.equal(readingKey(part),id);
 }
});

for(const [id,allowed] of expected)test(id+' preserves sources and exposes four usable questions',()=>{
 const unit=lesson(id);
 for(const field of ['title','shortTitle','goal','completionText','reference','sourceSegment','pali','translation','translationCredit','sourceNote'])text(unit[field],id+'.'+field);
 assert.match(unit.translationCredit,/Bhikkhu Sujato.*CC0/);
 assert.ok(allowed.includes(unit.sourceSegment));
 assert.ok(sourceText(unit.sourceSegment,'pi').includes(unit.pali),id+' changes its Pāli excerpt');
 assert.ok(sourceText(unit.sourceSegment,'en').includes(unit.translation),id+' changes its attributed English excerpt');
 assert.equal(unit.sourceUrl,sourceUrl(unit.sourceSegment));
 const destination=new URL(unit.readerUrl,readerBase);
 assert.equal(destination.origin,readerBase.origin);assert.equal(destination.pathname,readerBase.pathname);
 assert.equal(destination.searchParams.get('reading'),unit.sourceSegment);assert.equal(destination.hash,'#read');
 assert.equal(readingKey(unit.sourceSegment),unit.sourceSegment);
 assert.ok(notes[unit.sourceSegment]);
 assert.equal(unit.recap.length,3);unit.recap.forEach(value=>text(value,id+'.recap'));
 citations(unit.sources,allowed,id+'.sources');
 for(const question of unit.steps){
  for(const field of ['id','title','question','prompt','answer','explanation','sourceSegment'])text(question[field],question.id+'.'+field);
  assert.match(question.id,/^[a-z][a-z0-9-]+$/);
  assert.ok(question.teaching.length>=1&&question.teaching.length<=2);
  question.teaching.forEach(value=>{text(value,question.id+'.teaching');assert.ok(value.length<=280,question.id+' main teaching is too long')});
  assert.equal(question.choices.length,3);
  question.choices.forEach(value=>text(value,question.id+'.choice'));
  const choices=question.choices.map(value=>value.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase());
  assert.equal(new Set(choices).size,3,question.id+' repeats an answer option');
  assert.equal(question.choices.filter(value=>value===question.answer).length,1,question.id+' needs exactly one answer key');
  assert.ok(allowed.includes(question.sourceSegment));
  assert.ok(['pi','en'].includes(question.promptLanguage));
  assert.ok(sourceText(question.sourceSegment,question.promptLanguage).includes(question.prompt),question.id+' changes source wording');
  citations(question.sources,allowed,question.id+'.sources');
  assert.ok(question.sources.some(item=>item.url===sourceUrl(question.sourceSegment)),question.id+' lacks its exact source');
  assert.ok(unit.sources.some(item=>item.url===sourceUrl(question.sourceSegment)),question.id+' source is missing from the overview');
 }
});

test('deeper notes, examples and narrow tables remain readable and source-bound',()=>{
 for(const [id,allowed] of expected){
  const unit=lesson(id);
  for(const question of unit.steps){
   assert.ok(Array.isArray(question.studyNotes)&&question.studyNotes.length>=1&&question.studyNotes.length<=3);
   question.studyNotes.forEach(value=>{text(value,question.id+'.studyNotes');assert.ok(value.length<=500)});
   const cited=allowed.filter(segment=>question.sources.some(item=>item.url===sourceUrl(segment)));
   for(const example of question.examples||[]){
    for(const field of ['pali','meaning','note'])text(example[field],question.id+'.example.'+field);
    assert.ok(cited.some(segment=>sourceText(segment,'pi').includes(example.pali)),question.id+' invents an example or fails to cite it');
    assert.match(example.note,/EBS|Bhikkhu Sujato/);
    if(/Bhikkhu Sujato/.test(example.note))assert.ok(cited.some(segment=>sourceText(segment,'en').includes(example.meaning)),question.id+' changes an attributed translation');
   }
   if(question.table){
    const table=question.table;text(table.caption,question.id+'.table.caption');
    assert.ok(table.columns.length>=2&&table.columns.length<=3);
    table.columns.forEach(value=>text(value,question.id+'.table.column'));
    assert.ok(table.rows.length>=1);assert.equal(new Set(table.paliColumns||[]).size,(table.paliColumns||[]).length);
    for(const column of table.paliColumns||[])assert.ok(Number.isInteger(column)&&column>=0&&column<table.columns.length);
    for(const cells of table.rows){
     assert.equal(cells.length,table.columns.length);cells.forEach(value=>text(value,question.id+'.table.cell'));
     for(const column of table.paliColumns||[])assert.ok(cited.some(segment=>sourceText(segment,'pi').includes(cells[column])),question.id+' changes a Pāli table cell');
    }
   }
  }
  if(id!=='pali-reading-checkpoint')assert.ok(unit.steps.some(item=>item.examples?.length||item.table),id+' needs a worked comparison');
 }
});

test('quotation questions retain speaker and inner-report boundaries',()=>{
 assert.equal(row('mn19:1.4','bhikkhavo')[4],'masc voc pl');
 assert.equal(row('mn19:1.5','bhikkhū')[4],'masc nom pl');
 assert.equal(row('mn19:1.5','bhagavato')[4],'masc dat sg');
 assert.match(row('mn19:23.2','vimuttamiti')[3],/\+ iti/);
 assert.equal(step('quotation-reply-speaker').answer,'The mendicants, replying to the Buddha');
 assert.equal(step('quotation-inner-thought').answer,'The end of the quoted proposal within the Buddha’s account');
 assert.match(step('quotation-inner-thought').teaching[0],/1\.6 introduces/);
 assert.match(step('quotation-full-iti').studyNotes.join(' '),/does not render it separately/);
 assert.match(step('quotation-full-iti').examples[0].note,/EBS/);
});

test('conditional and absolutive contrasts match the reviewed forms without forcing one English pattern',()=>{
 assert.match(row('an5.57:13.1-2','jiguccheyyaṁ')[3],/optative first person singular/);
 assert.equal(row('mn19:7.1','rakkheyya')[4],'opt 3rd sg');
 assert.equal(step('conditional-optative-person').answer,'A hypothetical reaction by the speaker');
 assert.equal(step('conditional-consequence').answer,'It judges that reaction inappropriate for the speaker');
 assert.match(step('conditional-consequence').studyNotes.join(' '),/does not require deriving/);
 assert.match(row('an5.57:14.1-2','ñatvā')[3],/absolutive/);
 assert.match(row('an5.57:14.1-2','viharanto')[3],/present participle, nominative singular/);
 assert.match(row('mn19:2.2','katvā')[3],/absolutive/);
 assert.equal(step('absolutive-participle-contrast').answer,'viharanto');
 assert.equal(step('absolutive-repeated-method').answer,'Continual dividing as the method under consideration');
});

test('active, passive and multi-clause questions keep their subjects and objects distinct',()=>{
 assert.equal(row('mn19:8.9','cittaṁ')[4],'nt nom sg');
 assert.match(row('mn19:8.9','ūhaññeyya')[3],/passive optative/);
 assert.equal(row('mn19:8.11','cittaṁ')[4],'nt acc sg');
 assert.match(row('an5.57:11.5','saṁyojanāni')[3],/nominative plural/);
 assert.match(row('an5.57:11.5','pahīyanti')[3],/passive/);
 assert.equal(step('passive-active-comparison').answer,'It is the shared object of the speaker’s actions');
 assert.equal(step('passive-separate-clauses').answer,'The fetters are given up; the underlying tendencies come to an end');
 assert.equal(row('mn19:6.2','bhikkhave')[4],'masc voc pl');
 assert.equal(row('mn19:6.2','bhikkhu')[4],'masc nom sg');
 assert.equal(row('mn19:6.2','cittaṁ')[4],'nt nom sg');
 assert.equal(row('mn19:6.2','kāmavitakkāya')[4],'masc dat sg');
 assert.equal(step('workshop-clause-actor').answer,'The mendicant expressed by bhikkhu');
 assert.equal(step('workshop-clause-subject-change').answer,'Cittaṁ, the person’s mind');
});

test('translation compression is taught as a bounded comparison, not a missing-text reconstruction',()=>{
 const question=step('workshop-translation-compression');
 assert.equal(question.promptLanguage,'en');assert.equal(question.prompt,primary['mn19:8.5'].en);
 assert.match(primary['mn19:8.5'].en,/…$/u);
 const repeated='neva tatonidānaṁ bhayaṁ samanupassāmi';
 for(const id of ['mn19:8.5','mn19:8.6','mn19:8.7'])assert.ok(primary[id].pi.includes(repeated));
 assert.ok(primary['mn19:8.7'].en.includes('I see no danger that would come from that.'));
 assert.equal(question.answer,'Read 8.6–8.7 and locate the English continuation');
 assert.equal(step('workshop-translation-recipient').answer,'The reply is directed to the Buddha');
 assert.equal(step('workshop-translation-pronoun').answer,'Taṁ maggaṁ, the object shared by the three verbs');
});

test('checkpoint teaching supplies strategies without naming the target answers or parses',()=>{
 const unit=lesson('pali-reading-checkpoint');
 const keys=['ussāho — zeal','vihareyya','The actors and heirs are plural; the deed remains the shared reference','Subject: the mind was freed'];
 assert.deepEqual(unit.steps.map(item=>item.answer),keys);
 assert.equal(new Set(unit.steps.map(item=>item.sourceSegment)).size,4);
 const earlierPrompts=new Set(deeperLessons.filter(item=>item.id!==unit.id).flatMap(item=>item.steps.map(question=>question.prompt)));
 for(const question of unit.steps){
  assert.equal(earlierPrompts.has(question.prompt),false,question.id+' repeats an earlier scored prompt');
  assert.equal(question.examples,undefined);assert.equal(question.table,undefined);
  const teaching=[...question.teaching,...question.studyNotes].join(' ');
  assert.doesNotMatch(teaching,/ussāho|\bahu\b|abhipassato|vihareyya|upanissāya|mahāmigasaṅgho|karissanti|bhavissantī|dāyādā|vimuccittha|jānato|passato/u);
  assert.equal(teaching.includes(question.answer),false);
 }
 assert.match(row('an5.57:15.3-4','ussāho')[3],/nominative singular/);
 assert.equal(row('mn19:25.2','vihareyya')[4],'opt 3rd sg');
 assert.match(row('mn19:25.2','upanissāya')[3],/absolutive/);
 assert.equal(row('an5.57:11.2','karissanti')[4],'fut 3rd pl');
 assert.equal(row('an5.57:11.2','bhavissantī')[4],'fut 3rd pl');
 assert.equal(row('mn19:23.2','cittaṁ')[4],'nt nom sg');
 assert.match(row('mn19:23.2','vimuccittha')[3],/passive aorist/);
 assert.match(unit.sourceNote,/not mastery of all Pāli/);
});

test('scored Pāli excludes unresolved forms and abbreviation reconstruction',()=>{
 const prompts=deeperLessons.flatMap(unit=>unit.steps.filter(question=>question.promptLanguage==='pi').map(question=>question.prompt)).join('\n');
 assert.doesNotMatch(prompts,/pajahameva|vinodameva|yvāssa|tassaṁ|abhibhosmi|garaha[ṁṃ]|(?:^|\s)pe(?:\s|$)|…|\.{3}/u);
 const conditionQuestion=step('conditional-consequence');
 assert.ok(conditionQuestion.prompt.includes('patirūpassa'));
 assert.equal(conditionQuestion.question,'How does this passage relate to the preceding if-clause?');
 assert.doesNotMatch(conditionQuestion.choices.join(' '),/sandhi|genitive|deriv|optative/i);
});

