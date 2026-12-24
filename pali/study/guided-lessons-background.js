// Additional background units; existing lesson IDs, versions, and answers are
// intentionally independent of this module.
// Book page references were checked against the uploaded PDFs:
// Authenticity: printed 9–10 / PDF 15–16 and printed 55–56 / PDF 61–62.
// Anālayo vol. 1: printed 1 / PDF 27, xxv / PDF 23, 14 / PDF 40,
// and 16–17 / PDF 42–43.
// Primary excerpts checked against the published Bilara files retrieved for
// this update. MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// English 315ea50f791636c19719fb23aad68e88510a4bb1. AN 5.57 Pāli
// 3168502b2f9d1f0ce7a6d6249b4396f4bce51191; English
// 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// Base notation, component splits, and grammatical tables are EBS analyses,
// not silently reconstructed quotations. No disputed morphology is scored.

const authenticityUrl = 'https://ocbs.org/wp-content/uploads/2015/09/authenticity.pdf';
const comparisonUrl = 'https://www.buddhismuskunde.uni-hamburg.de/pdf/5-personen/analayo/compstudyvol1.pdf';
const translationCredit = 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.';

const collectionsSource = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya, vol. 1, Introduction',
 url: `${comparisonUrl}#page=27`,
 note: 'Printed p. 1; PDF p. 27. The name, contents, and arrangement of the Majjhima-nikāya.'
};
const earlyTextsSource = {
 label: 'Sujato & Brahmali, The Authenticity of the Early Buddhist Texts, §0.1',
 url: `${authenticityUrl}#page=15`,
 note: 'Printed pp. 9–10; PDF pp. 15–16. The authors distinguish early discourse material from later textual literature.'
};
const oralSource = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya, vol. 1, Introduction',
 url: `${comparisonUrl}#page=40`,
 note: 'Printed pp. 14, 16–17; PDF pp. 40, 42–43. Opening formulas, sound patterns, repetition, and group recitation.'
};
const languageSource = {
 label: 'Sujato & Brahmali, The Authenticity of the Early Buddhist Texts, §3.5',
 url: `${authenticityUrl}#page=61`,
 note: 'Printed pp. 55–56; PDF pp. 61–62. Scholarly proposals about standardization, regional dialects, and the relationship between the language and its contents.'
};
const narrationSource = {
 label: 'Anālayo, A Comparative Study of the Majjhima-nikāya, vol. 1, Preface',
 url: `${comparisonUrl}#page=23`,
 note: 'Printed p. xxv, notes 12–13; PDF p. 23. The reciters’ presentation of the discourses and the distinction between a textual report and a historical event.'
};

function passageSources(text, first, range = first) {
 const name = text.startsWith('mn') ? `MN ${text.slice(2)}` : `AN ${text.slice(2)}`;
 return [{
  label: `${name} · ${range} · Pāli`,
  url: `https://suttacentral.net/${text}/pli/ms#${first}`,
  note: 'Mahāsaṅgīti edition. Grammatical explanations and component glosses are EBS passage analysis.'
 }, {
  label: `${name} · ${range} · English`,
  url: `https://suttacentral.net/${text}/en/sujato#${first}`,
  note: translationCredit
 }];
}

const mnOpeningSources = passageSources('mn19', '1.1', '1.1–1.6');
const pathSources = passageSources('an5.57', '7.3', '7.3–7.4');
const alternativesSources = passageSources('an5.57', '1.8');
const compoundSources = passageSources('an5.57', '1.7');

const pathArising = 'Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati.';
const pathArisingEnglish = 'When they review this subject often, the path is born in them.';
const pathCultivating = 'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.';
const pathCultivatingEnglish = 'They cultivate, develop, and make much of it.';

export const backgroundLessons = [{
 id: 'pali-language-history',
 version: 1,
 kind: 'introduction',
 shortTitle: 'The language and its texts',
 title: 'How the Pāli texts reached the reader',
 goal: 'Understand the collection, oral background, transmitted language, and voices of a discourse.',
 completionText: 'You can place a Pāli passage within its collection and recognise how it presents speech.',
 recap: [
  'A discourse belongs to a collection; MN 19 is one discourse in the Majjhima-nikāya.',
  'Fixed phrases, recurring sounds, and repetition belong to the texts’ oral background.',
  'The transmitted Pāli form and the Buddha’s exact spoken dialect are different historical questions.',
  'A discourse can combine narration, the main speaker’s words, and other participants’ replies.'
 ],
 sources: [collectionsSource, earlyTextsSource, oralSource, languageSource, narrationSource, ...mnOpeningSources],
 steps: [{
  id: 'history-discourse-collection',
  title: 'Place a discourse in its collection',
  teaching: [
   'A Nikāya is a collection of discourses. MN 19 identifies one discourse within the Majjhima-nikāya.',
   'Knowing the collection and discourse reference keeps a short exercise connected with the whole text.'
  ],
  question: 'What does MN 19 identify?',
  choices: [
   'Discourse 19 in the Majjhima-nikāya.',
   'The whole Majjhima-nikāya collection.',
   'A modern grammar book about Pāli.'
  ],
  answer: 'Discourse 19 in the Majjhima-nikāya.',
  explanation: 'MN names the collection; 19 identifies a discourse within it. You can return from an exercise to that discourse to read the surrounding passage.',
  studyNotes: [
   'Majjhima-nikāya means the middle-length collection. Anālayo describes its 152 discourses, arranged in fifteen chapters. The collection gives a home to many individual teachings and conversations.',
   'Keep three labels apart: Pāli names the language, Nikāya names a kind of collection, and a reference such as MN 19 identifies a particular discourse.',
   'A text’s being in Pāli is not by itself a label for its historical age. This course selects early discourses; Sujato and Brahmali distinguish that material from later textual literature.'
  ],
  table: {
   caption: 'Three labels used in the course',
   columns: ['Label', 'What it identifies'],
   rows: [
    ['Pāli', 'The language being studied'],
    ['Majjhima-nikāya', 'A collection of discourses'],
    ['MN 19', 'One discourse within that collection']
   ]
  },
  sources: [collectionsSource, earlyTextsSource, ...mnOpeningSources]
 }, {
  id: 'history-oral-patterns',
  title: 'Notice the oral shape of a written passage',
  teaching: [
   'The written discourses preserve recurring phrases and sound patterns. Anālayo connects these features with learning, remembering, and reciting the texts.',
   'The opening of MN 19 offers a small example: a familiar statement about hearing is followed by a familiar expression of time.'
  ],
  question: 'Why do stable phrases and recurring sounds matter for oral transmission?',
  choices: [
   'They require every reciter to invent new wording.',
   'They help people remember and recite shared wording.',
   'They prove the text was originally composed in writing.'
  ],
  answer: 'They help people remember and recite shared wording.',
  explanation: 'The oral setting helps explain the repeated form of the text. Anālayo also discusses group recitation, where participants need shared wording.',
  studyNotes: [
   'The two opening units each have five syllables. Anālayo also points out recurring sounds: evaṁ resembles ekaṁ, and sutaṁ and samayaṁ begin with s. Their shared final sound does not make all these words grammatically identical.',
   'The discourses use repetition at several levels: a phrase can recur within a sentence, a passage can recur within a discourse, and a familiar formula can recur across discourses.',
   'Recitation aimed to preserve wording. That purpose does not by itself establish that every surviving detail remained unchanged; careful reading still attends to the actual words of each passage.'
  ],
  examples: [{
   pali: 'Evaṁ me sutaṁ—',
   meaning: 'So I have heard.',
   note: `MN 19:1.1. ${translationCredit}`
  }, {
   pali: 'ekaṁ samayaṁ',
   meaning: 'At one time',
   note: `Opening phrase of MN 19:1.2; excerpt from Bhikkhu Sujato’s translation · CC0.`
  }],
  table: {
   caption: 'Two units in the opening, following Anālayo’s analysis',
   columns: ['Source phrase', 'Syllables', 'Total'],
   rows: [
    ['Evaṁ me sutaṁ—', '2 + 1 + 2', '5'],
    ['ekaṁ samayaṁ', '2 + 3', '5']
   ],
   paliColumns: [0]
  },
  sources: [oralSource, ...mnOpeningSources]
 }, {
  id: 'history-language-and-speech',
  title: 'Distinguish a transmitted form from a spoken dialect',
  teaching: [
   'One scholarly account explains the development of Pāli partly through standardization among different dialects: a shared form used to transmit texts.',
   'The surviving wording is available for us to study. Its precise relationship to the Buddha’s everyday speech remains a historical question.'
  ],
  question: 'Which statement keeps that distinction clear?',
  choices: [
   'Every surviving Pāli form must reproduce one speaker’s dialect exactly.',
   'The age of a language form gives the exact date of every teaching in it.',
   'We can study the transmitted wording without claiming it exactly reproduces the Buddha’s speech.'
  ],
  answer: 'We can study the transmitted wording without claiming it exactly reproduces the Buddha’s speech.',
  explanation: 'Learning the transmitted text does not require certainty about every stage of its language history. Keep a historical reconstruction distinct from the words the source actually preserves.',
  studyNotes: [
   'A shared literary form is a language form used to preserve and communicate texts. It need not coincide exactly with one person’s everyday regional speech.',
   'Sujato and Brahmali discuss standardization as a possible explanation of Pāli’s development. They also allow that the Buddha may have used different dialects. These are historical proposals, rather than a recovered record of his pronunciation.',
   'The same discussion distinguishes the age of the language’s form from the age of its contents. A proposal about how Pāli developed does not by itself settle when each teaching originated.'
  ],
  sources: [languageSource]
 }, {
  id: 'history-narration-and-speech',
  title: 'Recognise who is speaking',
  teaching: [
   'A discourse contains narration as well as quoted speech. In MN 19, the narrator introduces the Buddha’s words and also reports the mendicants’ reply.',
   'Bhagavā etadavoca is translated by Bhikkhu Sujato as “The Buddha said this:”. It introduces the speech that follows.'
  ],
  question: 'What is the function of this line?',
  prompt: 'Bhagavā etadavoca:',
  promptLanguage: 'pi',
  choices: [
   'The narrator introduces what the Buddha says.',
   'The mendicants give their reply.',
   'The Buddha addresses the mendicants with their name.'
  ],
  answer: 'The narrator introduces what the Buddha says.',
  explanation: 'This is a reporting line in the narrative frame. Reading the frame helps you connect the next words with the correct speaker.',
  studyNotes: [
   'The opening first reports the address, then gives the address, then reports a reply. The whole passage can therefore contain several voices even though it is one discourse.',
   'Anālayo explains that a phrase such as “the Buddha said” in his study describes what the discourse reports. It does not by itself establish the exact words of a historical speaking event.',
   'For reading practice, first identify the speaker and the reporting line. Then follow the quoted passage as that speaker’s words within the discourse.'
  ],
  examples: [{
   pali: 'Tatra kho bhagavā bhikkhū āmantesi:',
   meaning: 'There the Buddha addressed the mendicants,',
   note: `MN 19:1.3. Narration introducing the address. ${translationCredit}`
  }, {
   pali: '“bhikkhavo”ti.',
   meaning: '“Mendicants!”',
   note: `MN 19:1.4. The reported address. ${translationCredit}`
  }, {
   pali: '“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
   meaning: '“Venerable sir,” they replied.',
   note: `MN 19:1.5. The reply with its reporting words. ${translationCredit}`
  }],
  sourceSegment: 'mn19:1.6',
  sources: [narrationSource, ...mnOpeningSources]
 }]
}, {
 id: 'pali-language-map',
 version: 1,
 kind: 'introduction',
 shortTitle: 'How words build meaning',
 title: 'A first map of Pāli word forms',
 goal: 'Distinguish a base, a grammatical form, a connecting word, and a compound.',
 completionText: 'You have a map of four things to look for as you begin reading Pāli sentences.',
 recap: [
  'A base helps you recognise the same word across forms: magga- appears here as maggo and maggaṁ.',
  'Read a word’s ending together with its sentence: here maggo is a subject and maggaṁ an object.',
  'Short words contribute relationships: vā … vā presents alternatives in the example.',
  'A compound combines meanings within one word: kammadāyādo expresses an heir’s relationship to deeds.'
 ],
 sources: [...pathSources, ...alternativesSources, ...compoundSources],
 steps: [{
  id: 'map-base-and-form',
  title: 'Recognise a word across its forms',
  teaching: [
   'Maggo and maggaṁ both refer to the path in these adjacent sentences. We use magga- as the base when explaining the two forms.',
   'The base helps you recognise the word. The form found in the passage also carries grammatical information.'
  ],
  question: 'What does identifying the base magga- help you do?',
  choices: [
   'Replace every form in the source with magga-.',
   'Recognise the same word across different forms.',
   'Treat the two forms as unrelated vocabulary.'
  ],
  answer: 'Recognise the same word across different forms.',
  explanation: 'The shared base connects the forms with the meaning “path”. Keep the actual ending when reading the sentence.',
  studyNotes: [
   'A base is a form used for grammatical analysis. The hyphen in magga- marks it as a base in our explanation; it is not part of the quoted source.',
   'The final part of the base is reshaped in the actual forms: maggo ends in -o, while maggaṁ ends in -aṁ. Learn the attested form together with its use.',
   'The first sentence names the path explicitly. The next sentence refers to that same path again, although Sujato’s English uses “it”. One English word need not correspond to one visibly matching Pāli word.'
  ],
  examples: [{
   pali: pathArising,
   meaning: pathArisingEnglish,
   note: `AN 5.57:7.3. ${translationCredit}`
  }, {
   pali: pathCultivating,
   meaning: pathCultivatingEnglish,
   note: `AN 5.57:7.4. “It” refers back to the path. ${translationCredit}`
  }],
  table: {
   caption: 'EBS analysis: a base and two actual source forms',
   columns: ['Source form', 'Base used in analysis', 'Core meaning'],
   rows: [
    ['maggo', 'magga-', 'path'],
    ['maggaṁ', 'magga-', 'path']
   ],
   paliColumns: [0, 1]
  },
  sources: [...pathSources]
 }, {
  id: 'map-inflection-and-role',
  title: 'Read an ending with its sentence',
  teaching: [
   'In maggo sañjāyati, the path is what arises. In the next sentence, maggaṁ names what the person cultivates, develops, and makes much of.',
   'Changes of grammatical form are called inflection. Here the two forms help distinguish the subject from the object.'
  ],
  question: 'Which form names what is being cultivated in this sentence?',
  prompt: pathCultivating,
  promptLanguage: 'pi',
  choices: ['maggo', 'sañjāyati', 'maggaṁ'],
  answer: 'maggaṁ',
  explanation: 'Taṁ maggaṁ names the object of the three verbs. Maggo belongs to the preceding sentence, where the path is the subject of sañjāyati.',
  studyNotes: [
   'Subject and object name jobs within a sentence. Here maggo is nominative singular, the form used for the subject; maggaṁ is accusative singular, used for the object.',
   'The following table describes these two occurrences. It is not a rule that every word ending in -o or -aṁ must have this job in every sentence.',
   'Read both the form and the surrounding words. In the second sentence, one object goes with all three verbs: cultivating, developing, and making much of the path.'
  ],
  table: {
   caption: 'EBS grammatical analysis of AN 5.57:7.3–7.4',
   columns: ['Source form', 'Job here', 'Grammatical name'],
   rows: [
    ['maggo', 'The path is what arises', 'Nominative singular'],
    ['maggaṁ', 'The path is what is cultivated', 'Accusative singular']
   ],
   paliColumns: [0]
  },
  sourceSegment: 'an5.57:7.4',
  sources: [...pathSources]
 }, {
  id: 'map-small-connecting-words',
  title: 'Give short words their job',
  teaching: [
   'In kalyāṇaṁ vā pāpakaṁ vā, the two vā link alternatives: whether good or bad.',
   'A short connecting word can carry an important relationship even though it does not name a person, object, or action.'
  ],
  question: 'What would be lost if you ignored the two vā in this phrase?',
  prompt: 'kalyāṇaṁ vā pāpakaṁ vā',
  promptLanguage: 'pi',
  choices: [
   'The relationship of alternatives: good or bad.',
   'The first-person meaning “I”.',
   'The verb’s future meaning “will do”.'
  ],
  answer: 'The relationship of alternatives: good or bad.',
  explanation: 'Vā … vā presents the two alternatives. The words describing the deed and the words connecting those descriptions have different jobs.',
  studyNotes: [
   'Vā is a particle here: a short word contributing a connection. In this phrase it follows each alternative, while the English rendering uses “whether … or …”.',
   'Kalyāṇaṁ and pāpakaṁ describe kammaṁ, the deed named earlier in the sentence. The repeated -aṁ forms belong to that phrase; the repeated vā supplies the alternative relationship.',
   'You can now ask two separate questions: what does each word mean, and how are the words connected? Reading only the larger vocabulary words would miss part of the sentence.'
  ],
  examples: [{
   pali: 'kalyāṇaṁ vā pāpakaṁ vā',
   meaning: 'whether good or bad',
   note: 'AN 5.57:1.8. Phrase excerpt from Bhikkhu Sujato’s English translation · CC0.'
  }],
  table: {
   caption: 'EBS analysis of the alternatives in this phrase',
   columns: ['Source word', 'Contribution here'],
   rows: [
    ['kalyāṇaṁ', 'good: one description of the deed'],
    ['vā', 'marks an alternative'],
    ['pāpakaṁ', 'bad: the other description of the deed'],
    ['vā', 'marks the other alternative']
   ],
   paliColumns: [0]
  },
  sourceSegment: 'an5.57:1.8-9',
  sources: [...alternativesSources]
 }, {
  id: 'map-compound-meaning',
  title: 'Read a relationship inside one word',
  teaching: [
   'Kammadāyādo combines kamma, “deed”, with dāyāda, “heir”. Together the members express “heir to deeds” in this passage.',
   'This is a compound: several meaningful parts form one word.'
  ],
  question: 'Why can this one Pāli word need several words in an English explanation?',
  prompt: 'kammadāyādo',
  promptLanguage: 'pi',
  choices: [
   'A separate Pāli word meaning “to” has been lost.',
   'Its compound members express a relationship within one word.',
   'It contains the future verb meaning “I shall be”.'
  ],
  answer: 'Its compound members express a relationship within one word.',
  explanation: 'The two members contribute “deeds” and “heir”; their combination expresses the relationship. “To” in the English gloss explains that relationship.',
  studyNotes: [
   'The component labels in the table are grammatical explanations. Keep kammadāyādo when quoting the source; the split helps you understand the attested word.',
   'Compound analysis asks how the members build a meaning. Inflection asks about the grammatical form and use of the resulting word. One word can require both kinds of analysis.',
   'The final -o is the form used for “heir” here. The compound still has a grammatical form, just as the simpler maggo does. The later lessons will examine these patterns in more detail.'
  ],
  examples: [{
   pali: 'kammadāyādo',
   meaning: 'heir to deeds',
   note: 'AN 5.57:1.7. EBS contextual gloss. Sujato’s translation of the full statement includes “heir to my deeds”.'
  }],
  table: {
   caption: 'EBS component analysis of kammadāyādo',
   columns: ['Component in analysis', 'Contribution'],
   rows: [
    ['kamma', 'deed or deeds'],
    ['dāyāda', 'heir']
   ],
   paliColumns: [0]
  },
  sourceSegment: 'an5.57:1.7',
  sources: [...compoundSources]
 }]
}];
