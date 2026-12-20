// Source-based language lessons for the fourth and fifth reflections in AN 5.57.
// Full discourse checked in SuttaCentral Bilara's published source revisions:
// Pāli: root/pli/ms/sutta/an/an5/an5.57_root-pli-ms.json
// Blob: 3168502b2f9d1f0ce7a6d6249b4396f4bce51191
// English: translation/en/sujato/sutta/an/an5/an5.57_translation-en-sujato.json
// Blob: 57f3519de85410d441eabe32a61b9f92d0bd7ef3
// Reviewed EBS notes: an5.57:1.6, an5.57:1.7 and an5.57:1.8-9.
// Inner reflections are quoted without their surrounding quotation marks or
// following review instruction. Explanatory splits never replace source words.
// The fifth reflection retains all five compounds and the entire action clause,
// including the source's long final ī in bhavissāmī before the quotation marker.

const separationSegment = 'an5.57:1.6';
const separationPali = 'Sabbehi me piyehi manāpehi nānābhāvo vinābhāvo';
const separationEnglish = 'I must be parted and separated from all I hold dear and beloved.';

export const separationLesson = {
 id: 'an557-separation',
 version: 1,
 shortTitle: 'Separation',
 title: 'Read the reflection on separation',
 completionText: 'You have worked through the fourth reflection, on separation.',
 reference: 'AN 5.57 · 1.6',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.6',
 readerUrl: '?reading=an5.57:1.6#read',
 sourceNote: 'Complete inner reflection from AN 5.57:1.6. The following instruction to review it often is outside this excerpt.',
 pali: separationPali,
 translation: separationEnglish,
 translationCredit: 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.',
 goal: 'Read the reflection on separation from all one holds dear and beloved.',
 recap: [
  'Sabbehi means “from all” in this sentence.',
  'Me refers to the speaker; piyehi manāpehi describes what is dear and beloved.',
  'Nānābhāvo vinābhāvo names parting and separation. The English translation expresses this with “be parted and separated”.'
 ],
 steps: [{
  id: 'separation-dear',
  title: 'Recognise what is dear',
  teaching: [
   'Piyehi describes what is dear. Manāpehi describes what is beloved here.',
   'The two words belong together in this reflection.'
  ],
  question: 'What do these two words describe here?',
  prompt: 'piyehi manāpehi',
  promptLanguage: 'pi',
  choices: ['What is dear and beloved', 'What is good and bad', 'What is old and young'],
  answer: 'What is dear and beloved',
  explanation: 'Piyehi manāpehi describes what is dear and beloved to the speaker. The rest of the sentence will say something about separation from it.',
  sourceSegment: separationSegment
 }, {
  id: 'separation-all',
  title: 'Notice “from all”',
  teaching: [
   'Sabbehi means “from all” in this sentence.',
   'Here the ending -ehi belongs to the expression naming what there is separation from.'
  ],
  question: 'Which reading fits Sabbehi here?',
  prompt: 'Sabbehi',
  promptLanguage: 'pi',
  choices: ['From all', 'From only some', 'From none'],
  answer: 'From all',
  explanation: 'Sabbehi includes all of what the speaker holds dear and beloved. In this context the ending expresses separation: “from all”.',
  sourceSegment: separationSegment
 }, {
  id: 'separation-speaker',
  title: 'Keep the speaker in view',
  teaching: [
   'Me is a form of the first-person pronoun. It refers to the speaker.',
   'Sujato expresses this personal perspective in the words “I hold dear and beloved”.'
  ],
  question: 'Whose perspective does me express here?',
  prompt: 'me',
  promptLanguage: 'pi',
  choices: ['The speaker’s own', 'Another person’s', 'A group speaking as “we”'],
  answer: 'The speaker’s own',
  explanation: 'Me refers to the person making the reflection. The phrase concerns what is dear and beloved to that speaker.',
  sourceSegment: separationSegment
 }, {
  id: 'separation-pair',
  title: 'Read parting and separation',
  teaching: [
   'Nānābhāvo and vinābhāvo are two nouns naming parting and separation.',
   'The English translation uses passive verbs: “be parted and separated”.'
  ],
  question: 'What does this pair name?',
  prompt: 'nānābhāvo vinābhāvo',
  promptLanguage: 'pi',
  choices: ['Parting and separation', 'Meeting and staying together', 'Giving and receiving'],
  answer: 'Parting and separation',
  explanation: 'The Pāli pair names parting and separation. English expresses the same statement with “I must be parted and separated”.',
  sourceSegment: separationSegment
 }, {
  id: 'separation-phrase',
  title: 'Read the opening as a phrase',
  teaching: [
   'Read Sabbehi me piyehi manāpehi as one connected phrase.',
   'It names all the speaker holds dear and beloved: what the separation is from.'
  ],
  question: 'Which reading keeps both “all” and the speaker’s own perspective?',
  prompt: 'Sabbehi me piyehi manāpehi',
  promptLanguage: 'pi',
  choices: [
   'From all I hold dear and beloved',
   'From only some I hold dear and beloved',
   'From all that someone else holds dear and beloved'
  ],
  answer: 'From all I hold dear and beloved',
  explanation: 'Sabbehi supplies “from all”; me gives the speaker’s perspective; piyehi manāpehi describes what is dear and beloved.',
  sourceSegment: separationSegment
 }, {
  id: 'separation-whole-reflection',
  title: 'Read the whole reflection',
  teaching: [
   'The opening phrase names what is dear and beloved to the speaker.',
   'The final pair states parting and separation. Bring the two parts together.'
  ],
  question: 'Which translation expresses the whole reflection?',
  prompt: separationPali,
  promptLanguage: 'pi',
  choices: [
   separationEnglish,
   'I must remain with all I hold dear and beloved.',
   'I must be parted and separated only from what I dislike.'
  ],
  answer: separationEnglish,
  explanation: 'The reflection includes all the speaker holds dear and beloved and states parting and separation from it. This is Sujato’s translation of the complete inner reflection.',
  sourceSegment: separationSegment
 }]
};

const deedsOpeningSegment = 'an5.57:1.7';
const deedsActionSegment = 'an5.57:1.8-9';
const deedsSourceSegments = [deedsOpeningSegment, deedsActionSegment];
const deedsPaliParts = [
 'Kammassakomhi, kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo.',
 'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī'
];
const deedsEnglishParts = [
 'I am the owner of my deeds and heir to my deeds. Deeds are my womb, my relative, and my refuge.',
 'I shall be the heir of whatever deeds I do, whether good or bad.'
];

export const deedsLesson = {
 id: 'an557-deeds',
 version: 1,
 shortTitle: 'Deeds',
 title: 'Read the reflection on deeds',
 completionText: 'You have worked through the complete fifth reflection, on one’s own deeds.',
 reference: 'AN 5.57 · 1.7–1.9',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.7',
 readerUrl: '?reading=an5.57:1.7#read',
 sourceSegments: deedsSourceSegments,
 sourceNote: 'Complete fifth reflection, spanning AN 5.57:1.7–1.9. The following instruction to review it often is outside this excerpt. In Sutta Reading, continue to the next reading unit for the final sentence.',
 pali: deedsPaliParts.join(' '),
 paliParts: deedsPaliParts,
 translation: deedsEnglishParts.join(' '),
 translationParts: deedsEnglishParts,
 translationCredit: 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.',
 goal: 'Read all five descriptions of one’s deeds and the sentence about inheriting whatever one does.',
 recap: [
  'Kammassakomhi and kammadāyādo describe the speaker as owner of and heir to their deeds.',
  'Kammayoni, kammabandhu and kammapaṭisaraṇo give the remaining three descriptions: deeds as womb, relative and refuge.',
  'Karissāmi means “I will do”; kalyāṇaṁ vā pāpakaṁ vā includes good or bad deeds.',
  'Tassa points back to the deed just mentioned. Dāyādo bhavissāmī completes the statement: “I shall be the heir”.'
 ],
 steps: [{
  id: 'deeds-owner',
  title: 'Recognise “I am” again',
  teaching: [
   'The opening word again contains amhi, “I am”, joined into its ending.',
   'Sujato translates Kammassakomhi as “I am the owner of my deeds”.'
  ],
  question: 'Which reading fits the opening word?',
  prompt: 'Kammassakomhi',
  promptLanguage: 'pi',
  choices: ['I am the owner of my deeds.', 'Someone else owns my deeds.', 'I have no deeds of my own.'],
  answer: 'I am the owner of my deeds.',
  explanation: 'The opening describes one’s deeds as one’s own and includes the verb “I am”. This is the first of five expressions beginning with kamma in this passage.',
  sourceSegment: deedsOpeningSegment
 }, {
  id: 'deeds-heir',
  title: 'Add “heir”',
  teaching: [
   'Kamma appears again in kammadāyādo.',
   'Dāyādo means “heir”. Here the speaker describes themselves as heir to their deeds.'
  ],
  question: 'What does kammadāyādo add to the reflection?',
  prompt: 'kammadāyādo',
  promptLanguage: 'pi',
  choices: ['I am the heir to my deeds.', 'My deeds are my womb.', 'My deeds are my refuge.'],
  answer: 'I am the heir to my deeds.',
  explanation: 'Dāyādo supplies “heir”. It is joined to kamma, so the expression continues the first-person statement as “heir to my deeds”.',
  sourceSegment: deedsOpeningSegment
 }, {
  id: 'deeds-three-descriptions',
  title: 'Read the other three descriptions',
  teaching: [
   'Yoni, bandhu and paṭisaraṇa are rendered “womb”, “relative” and “refuge” here.',
   'Each is joined to kamma. Read the changing second members in their order.'
  ],
  question: 'Which translation follows these three words in order?',
  prompt: 'kammayoni kammabandhu kammapaṭisaraṇo',
  promptLanguage: 'pi',
  choices: [
   'Deeds are my womb, my relative, and my refuge.',
   'Deeds are my womb, my refuge, and my relative.',
   'Deeds are my relative, my womb, and my refuge.'
  ],
  answer: 'Deeds are my womb, my relative, and my refuge.',
  explanation: 'The order is kammayoni, kammabandhu, kammapaṭisaraṇo: deeds as womb, relative and refuge. This completes the five descriptions in the opening of the reflection.',
  sourceSegment: deedsOpeningSegment
 }, {
  id: 'deeds-future-action',
  title: 'Read what I will do',
  teaching: [
   'Karissāmi is a first-person future: “I will do”. Kammaṁ names the deed.',
   'Yaṁ kammaṁ karissāmi means “whatever deed I will do”. In the full English sentence, Sujato uses “whatever deeds I do”.'
  ],
  question: 'Which reading identifies both the person and the future form?',
  prompt: 'karissāmi',
  promptLanguage: 'pi',
  choices: ['I will do', 'I already did', 'They will do'],
  answer: 'I will do',
  explanation: 'Karissāmi is “I will do”. It is part of the phrase beginning Yaṁ kammaṁ, which introduces whatever deed the speaker will do.',
  sourceSegment: deedsActionSegment
 }, {
  id: 'deeds-good-or-bad',
  title: 'Read both alternatives',
  teaching: [
   'Kalyāṇaṁ and pāpakaṁ describe the deed as good or bad.',
   'The repeated vā introduces the alternatives: “whether good or bad”.'
  ],
  question: 'Which alternatives are included here?',
  prompt: 'kalyāṇaṁ vā pāpakaṁ vā',
  promptLanguage: 'pi',
  choices: ['Whether good or bad', 'Only good', 'Only bad'],
  answer: 'Whether good or bad',
  explanation: 'Both alternatives are included. The two adjectives describe the deed introduced by yaṁ kammaṁ; vā … vā links the alternatives.',
  sourceSegment: deedsActionSegment
 }, {
  id: 'deeds-whole-reflection',
  title: 'Complete the reflection',
  teaching: [
   'Tassa points back to yaṁ kammaṁ, the deed just mentioned. Dāyādo repeats “heir”; bhavissāmī means “I shall be”.',
   'The final sentence completes the reflection on one’s own deeds: whatever the speaker does, whether good or bad, they shall be its heir.'
  ],
  question: 'How does the final sentence complete the reflection?',
  prompt: deedsPaliParts.join(' '),
  promptLanguage: 'pi',
  choices: [
   deedsEnglishParts[1],
   'I shall be the heir only of my good deeds.',
   'Someone else shall be the heir of all the deeds I do.'
  ],
  answer: deedsEnglishParts[1],
  explanation: 'The final sentence refers back to whatever deeds the speaker does and includes both good and bad. Sujato translates it: “I shall be the heir of whatever deeds I do, whether good or bad.” The source prints bhavissāmī with a long final ī before the following quotation marker.',
  sourceSegment: deedsActionSegment,
  sourceSegments: deedsSourceSegments
 }]
};
