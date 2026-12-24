// Introductory lessons based on the project's uploaded scholarly sources.
// Printed pages and one-based PDF pages were checked in those exact files.
// The linked public PDFs have matching pagination. Historical proposals remain
// attributed to their authors; these lessons do not reconstruct spoken Pāli.

const authenticityUrl = 'https://ocbs.org/wp-content/uploads/2015/09/authenticity.pdf';
const comparisonVolume1 = 'https://www.buddhismuskunde.uni-hamburg.de/pdf/5-personen/analayo/compstudyvol1.pdf';
const mindfulnessUrl = 'https://santifm.org/santipada/wp-content/uploads/2012/08/A_History_of_Mindfulness_Bhikkhu_Sujato.pdf';

const indianLanguage = {
 label: 'Sujato, A History of Mindfulness (2012), chapter 1, paragraph 16',
 url: `${mindfulnessUrl}#page=27`,
 note: 'Printed p. 15; uploaded PDF p. 27. Pāli is listed among Indian languages. This passage is not used to establish a language-family classification or a relationship of descent from Sanskrit.'
};
const indianSetting = {
 label: 'Sujato & Brahmali, The Authenticity of the Early Buddhist Texts, §1.1',
 url: `${authenticityUrl}#page=19`,
 note: 'Printed p. 13; uploaded PDF p. 19. The authors discuss the north Indian political setting depicted in the early texts. The lesson does not adopt a precise date for those texts.'
};
const transmittedLanguage = {
 label: 'Sujato & Brahmali, The Authenticity of the Early Buddhist Texts, §3.5',
 url: `${authenticityUrl}#page=61`,
 note: 'Printed pp. 55–56; uploaded PDF pp. 61–62. “Shared literary form shaped during transmission” is a plain-language paraphrase of the authors’ account of Pāli as partly artificial and possibly standardized across dialects. This is a scholarly reconstruction, not a sutta’s account of the language’s origin.'
};
const discourseCollections = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya (2011), vol. 1, Preface',
 url: `${comparisonVolume1}#page=19`,
 note: 'Printed p. xxi, including notes 3–4; uploaded PDF p. 19. Scope of the Pāli collection and the parallels used in the comparative study.'
};
const recitersAndReports = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya (2011), vol. 1, Preface',
 url: `${comparisonVolume1}#page=23`,
 note: 'Printed p. xxv, especially notes 12–13; uploaded PDF p. 23. Oral transmission and the distinction between a discourse’s report and certainty about a historical event.'
};
const repeatedPhrases = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya (2011), vol. 1, Introduction',
 url: `${comparisonVolume1}#page=42`,
 note: 'Printed pp. 16–17; uploaded PDF pp. 42–43. Repetition and recurring set phrases are discussed in relation to memorization and recitation. The read/recall/check sequence is an EBS learning exercise using these recurring phrases.'
};
const openingFormula = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya (2011), vol. 1, Introduction',
 url: `${comparisonVolume1}#page=40`,
 note: 'Printed p. 14; uploaded PDF p. 40. The opening formula referring to hearing and its relationship to oral transmission.'
};
const mn19Pali = {
 label: 'MN 19:1.1 · Mahāsaṅgīti Pāli',
 url: 'https://suttacentral.net/mn19/pli/ms#1.1',
 note: 'Exact opening of MN 19: Evaṁ me sutaṁ—.'
};
const mn19English = {
 label: 'MN 19:1.1 · English translation by Bhikkhu Sujato · CC0',
 url: 'https://suttacentral.net/mn19/en/sujato#1.1',
 note: 'Bhikkhu Sujato translates the opening as “So I have heard.”'
};

export const orientationLessons = [{
 id: 'pali-background',
 version: 1,
 shortTitle: 'Meet Pāli',
 title: 'Pāli and the early discourses',
 kind: 'introduction',
 goal: 'Meet the language and know what you will learn to read.',
 completionText: 'You are ready to begin reading the Pāli preserved in the early discourses.',
 recap: [
  'Pāli is an Indian language in which early Buddhist discourses have been preserved.',
  'You will learn the form of Pāli that has reached us in those texts.',
  'Begin with short passages, using a translation to support your reading.'
 ],
 sources: [indianLanguage, indianSetting, discourseCollections, transmittedLanguage, recitersAndReports],
 steps: [{
  id: 'meet-the-texts',
  title: 'What is Pāli?',
  teaching: [
   'Pāli is an Indian language in which many early Buddhist discourses have been preserved. These texts describe an ancient north Indian setting.',
   'The Pāli collections called Nikāyas will provide our short reading passages. You will learn to recognise their words and understand how their sentences work.'
  ],
  question: 'What is Pāli in this course?',
  choices: [
   'The Indian language of the source passages.',
   'The English translation of the source passages.',
   'The name of one individual discourse.'
  ],
  answer: 'The Indian language of the source passages.',
  explanation: 'Pāli is the language you will learn to read. A translation will help you approach the meaning of each source passage.',
  sources: [indianLanguage, indianSetting, discourseCollections]
 }, {
  id: 'transmitted-language',
  title: 'A language handed down',
  teaching: [
   'One scholarly account describes the Pāli we read as a shared literary form shaped during transmission. In plain terms, it is a form of language used to preserve and pass on texts.',
   'Standardization among different dialects is one proposed explanation of how this shared form developed.'
  ],
  question: 'What does “shared literary form” mean here?',
  choices: [
   'One handwriting style used in every manuscript.',
   'A form of the language used to transmit texts.',
   'An English summary of each discourse.'
  ],
  answer: 'A form of the language used to transmit texts.',
  explanation: 'The expression describes the language preserved in the texts. Its development through standardization is a scholarly explanation, not something you need to reconstruct before learning to read.',
  sources: [transmittedLanguage]
 }, {
  id: 'historical-language-question',
  title: 'What you will learn',
  teaching: [
   'We will learn the Pāli that has reached us in the texts. Its precise relationship to the Buddha’s spoken dialect remains a historical question.',
   'Your first task is practical: read short passages with a translation, then gradually understand the letters, words and sentences for yourself.'
  ],
  question: 'What is the reading goal of this course?',
  choices: [
   'Reconstruct the Buddha’s exact speaking voice.',
   'Read only modern English summaries.',
   'Understand the Pāli wording preserved in the texts.'
  ],
  answer: 'Understand the Pāli wording preserved in the texts.',
  explanation: 'The goal is to read the surviving Pāli with growing understanding. You can begin without settling every question about the language’s history.',
  sources: [transmittedLanguage, recitersAndReports]
 }]
}, {
 id: 'pali-transmission',
 version: 1,
 shortTitle: 'Hearing and repetition',
 title: 'From recitation to your reading',
 kind: 'introduction',
 goal: 'Recognise oral patterns and use short phrases in your learning.',
 completionText: 'You have recognised a first Pāli opening and a simple way to learn recurring phrases.',
 recap: [
  'The discourses were learned and passed on through recitation.',
  'Notice both a repeated framework and the words that change within it.',
  'Evaṁ me sutaṁ— opens MN 19: “So I have heard.” (Bhikkhu Sujato).',
  'Read a short phrase with its translation, return to the Pāli, then check its meaning.'
 ],
 sources: [recitersAndReports, repeatedPhrases, openingFormula, mn19Pali, mn19English],
 steps: [{
  id: 'oral-transmission',
  title: 'From hearing to recitation',
  teaching: [
   'Before the written texts we use today, the discourses were learned and passed on by reciters. They belonged to a setting of hearing, learning and recitation.',
   'This is what oral transmission means here: passing on the texts by voice and memory.'
  ],
  question: 'What does oral transmission mean here?',
  choices: [
   'Learning and passing on texts through recitation.',
   'Translating every phrase into written Chinese.',
   'Composing a new teaching at every performance.'
  ],
  answer: 'Learning and passing on texts through recitation.',
  explanation: 'The texts were preserved through learning and recitation. Their oral background helps explain some of the patterns you will meet on the page.',
  sources: [recitersAndReports]
 }, {
  id: 'repeated-frameworks',
  title: 'Why do phrases repeat?',
  teaching: [
   'Repeated passages and recurring set phrases helped with memorization and recitation. A repeated framework can remain steady while a few words change to fit the situation.',
   'As a learner, notice both the part that repeats and the words that change.'
  ],
  question: 'You meet a familiar phrase with one changed word. What should you do?',
  choices: [
   'Skip the whole phrase because it looks familiar.',
   'Read the repeated framework and check the changed word.',
   'Replace the changed word with the one you remember.'
  ],
  answer: 'Read the repeated framework and check the changed word.',
  explanation: 'Familiar wording can help you recognise the structure. Still read the actual words: even a small change may alter what this occurrence says.',
  sources: [repeatedPhrases]
 }, {
  id: 'textual-witnesses',
  title: 'Recognise a first opening',
  teaching: [
   'A common discourse opening refers to hearing. MN 19 begins with the short formula below, translated by Bhikkhu Sujato as “So I have heard.”',
   'For now, recognise the expression as a whole. You do not need to analyse its word endings yet.'
  ],
  question: 'What does this opening refer to?',
  prompt: 'Evaṁ me sutaṁ—',
  promptLanguage: 'pi',
  choices: [
   'Something the speaker is about to write.',
   'Something the speaker has forgotten.',
   'Something the speaker has heard.'
  ],
  answer: 'Something the speaker has heard.',
  explanation: '“So I have heard” introduces the discourse as something heard and passed on. You have now recognised one complete Pāli expression.',
  sourceSegment: 'mn19:1.1',
  sources: [openingFormula, mn19Pali, mn19English]
 }, {
  id: 'compare-before-judging',
  title: 'Learn one short phrase at a time',
  teaching: [
   'Use recurring phrases as small learning units. Read a source phrase with its translation, then look again at the Pāli and try to recall its meaning.',
   'Before moving on, check the printed wording and its meaning in the passage. This is our course practice for learning from the repeated patterns.'
  ],
  question: 'Which study sequence fits this practice?',
  choices: [
   'Read with the translation, return to the Pāli, then check the meaning.',
   'Skip repeated phrases and learn only isolated new words.',
   'Recite from memory without checking the wording or meaning.'
  ],
  answer: 'Read with the translation, return to the Pāli, then check the meaning.',
  explanation: 'Practise one manageable phrase in its context, then check it. Use the translation to support your reading and return to the actual Pāli words.',
  sources: [repeatedPhrases]
 }]
}];
