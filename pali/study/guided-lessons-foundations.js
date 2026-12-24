// Source-based foundations extending the existing guided course.
// Passage-specific analyses follow the reviewed reading-notes.js entries.
// Verified SuttaCentral Bilara published blobs:
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 Sujato English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 Sujato English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// https://github.com/suttacentral/bilara-data/tree/published
// Tables compare attested forms, not complete paradigms. Example meanings
// are explicitly labelled EBS reading aids rather than Sujato translations.
// The infinitive lesson uses paṭisevituṁ. It does not reclassify the reviewed
// absolutive daṭṭhu or score the uncertain forms abhibhosmi and Anivatti.

const credit = 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.';
const refs = (...segments) => segments.map(segment => {
 const [text, part] = segment.split(':');
 return {
  label: `${text.startsWith('mn') ? 'MN ' + text.slice(2) : 'AN ' + text.slice(2)} · ${part}`,
  url: `https://suttacentral.net/${text}/en/sujato#${part.split('-')[0]}`,
  note: 'Pāli and Sujato English; language explanations follow the EBS reviewed notes for this passage.'
 };
});

const cowherdPali = 'So tā gāvo tato tato daṇḍena ākoṭeyya paṭikoṭeyya sannirundheyya sannivāreyya.';
const cowherdEnglish = 'He’d tap and poke them with his staff on this side and that to keep them in check.';
const qualificationPali = 'Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya.';
const qualificationEnglish = 'Still, thinking and considering for too long would tire my body.';
const infinitivePali = 'Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ;';
const infinitiveEnglish = 'Now I’m unable to indulge in sensual pleasures;';

export const foundationLessons = [{
 id: 'pali-agreement',
 version: 1,
 kind: 'language',
 title: 'Match descriptions to their nouns',
 shortTitle: 'Agreement',
 goal: 'Use case, number, and grammatical gender to find which words belong together.',
 completionText: 'You have used agreement to connect descriptions with their nouns and separate an object from them.',
 reference: 'MN 19 · 13.1',
 sourceSegment: 'mn19:13.1',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#13.1',
 readerUrl: '?reading=mn19:13.1#read',
 pali: 'passaddho kāyo asāraddho',
 translation: 'my body was tranquil and undisturbed',
 translationCredit: credit,
 sourceNote: 'Excerpt from a sequence of descriptions in MN 19. The full sentence supplies “my” and “was”.',
 sources: refs('mn19:13.1', 'mn19:12.4', 'mn19:27.2', 'an5.57:1.1', 'an5.57:1.3', 'an5.57:7.2'),
 recap: [
  'Agreement links words by case, number, and grammatical gender.',
  'Agreeing words need not have identical endings: upaṭṭhitā belongs with sati.',
  'A noun with a different role can stand inside the phrase without joining its agreement pattern.'
 ],
 steps: [{
  id: 'agreement-link-noun',
  title: 'Find the noun being described',
  teaching: [
   'In passaddho kāyo, “tranquil body”, the description and noun are masculine nominative singular.',
   'Use the same method below: find the noun that the two descriptions belong to. Cittaṁ means “mind”.'
  ],
  question: 'Which noun is described by samāhitaṁ and ekaggaṁ?',
  prompt: 'samāhitaṁ cittaṁ ekaggaṁ',
  promptLanguage: 'pi',
  choices: ['cittaṁ — mind', 'kāyo — body', 'sati — mindfulness'],
  answer: 'cittaṁ — mind',
  explanation: 'Samāhitaṁ and ekaggaṁ describe cittaṁ. All three are neuter nominative singular in this sentence.',
  studyNotes: [
   'Grammatical gender is a category of the noun. Here kāya is masculine and citta is neuter; the descriptions take forms that agree with the noun they describe.',
   'The shared sentence has ahosi, “was”. English repeats “was” when translating the separate descriptions.'
  ],
  table: {
   caption: 'Two attested agreement groups in MN 19:13.1',
   columns: ['Pāli group', 'Analysis here'],
   paliColumns: [0],
   rows: [
    ['passaddho kāyo asāraddho', 'Masculine nominative singular'],
    ['samāhitaṁ cittaṁ ekaggaṁ', 'Neuter nominative singular']
   ]
  },
  sourceSegment: 'mn19:13.1',
  sources: refs('mn19:13.1')
 }, {
  id: 'agreement-plural',
  title: 'Carry agreement into a plural phrase',
  teaching: [
   'In AN 5.57, ṭhānāni and paccavekkhitabbāni are both neuter plural: the subjects “should be reviewed”.',
   'Etāni is a neuter plural form of “these”. Apply that clue to the new noun below, suññāgārāni, “empty huts”.'
  ],
  question: 'Which reading fits this agreement group?',
  prompt: 'etāni suññāgārāni',
  promptLanguage: 'pi',
  choices: ['Neuter plural: these empty huts', 'Feminine singular: this empty hut', 'Masculine singular: this person'],
  answer: 'Neuter plural: these empty huts',
  explanation: 'Both words are neuter nominative plural here. Etāni points to the several empty huts.',
  studyNotes: [
   'The same source sentence first has Etāni … rukkhamūlāni, “these roots of trees”, and then etāni suññāgārāni. The demonstrative keeps the same form with both neuter plural nouns.',
   'This is a reading of these phrases. An ending by itself does not establish a word’s case in every sentence.'
  ],
  examples: [{
   pali: 'ṭhānāni abhiṇhaṁ paccavekkhitabbāni',
   meaning: 'Subjects that should often be reviewed.',
   note: 'AN 5.57:1.1 · EBS reading aid. The noun and gerundive agree even with the adverb between them.'
  }],
  sourceSegment: 'mn19:27.2',
  sources: refs('an5.57:1.1', 'mn19:27.2')
 }, {
  id: 'agreement-different-endings',
  title: 'Look beyond identical letters',
  teaching: [
   'Agreement means matching grammatical features, not necessarily matching the last letters. Ete and dhammā are both masculine plural in ete dhammā.',
   'In the new phrase, sati is a feminine singular noun. Read the descriptions on either side with that noun.'
  ],
  question: 'How do the three words fit together here?',
  prompt: 'upaṭṭhitā sati asammuṭṭhā',
  promptLanguage: 'pi',
  choices: [
   'Both descriptions agree with feminine singular sati',
   'Sati is separate because it does not end in -ā',
   'The two descriptions make sati plural'
  ],
  answer: 'Both descriptions agree with feminine singular sati',
  explanation: 'Upaṭṭhitā and asammuṭṭhā describe sati. All are feminine nominative singular here, although the noun has a different ending.',
  studyNotes: ['The phrase is rendered “my mindfulness was established and lucid”. Sati supplies the noun, while upaṭṭhitā and asammuṭṭhā describe it.'],
  examples: [{
   pali: 'ete dhammā',
   meaning: 'These things.',
   note: 'MN 19:12.4 · EBS grammatical gloss. Ete and dhammā agree without having identical endings.'
  }],
  sourceSegment: 'mn19:13.1',
  sources: refs('mn19:12.4', 'mn19:13.1')
 }, {
  id: 'agreement-object-boundary',
  title: 'Separate a description from its object',
  teaching: [
   'The familiar reflection describes one speaker. AN 5.57 later expands it to sabbe sattā, “all beings”, using plural descriptions.',
   'A separate word naming what they have not gone beyond keeps its own role. Find it in the new phrase.'
  ],
  question: 'Which word is outside the plural agreement group?',
  prompt: 'sabbe sattā jarādhammā jaraṁ anatītā',
  promptLanguage: 'pi',
  choices: ['jaraṁ — old age', 'jarādhammā — subject to aging', 'anatītā — not gone beyond'],
  answer: 'jaraṁ — old age',
  explanation: 'Jaraṁ is the accusative singular object: old age is what the beings have not gone beyond. The surrounding plural descriptions refer to sattā.',
  studyNotes: [
   'Compare jarādhammo and anatīto in the singular clause with jarādhammā and anatītā in the plural clause. Jaraṁ remains singular because its grammatical job is different.',
   'English leaves the second “not gone beyond” implicit in this passage. The Pāli still expresses it with anatītā.'
  ],
  examples: [{
   pali: 'Jarādhammomhi, jaraṁ anatīto',
   meaning: 'I am subject to aging, not gone beyond old age.',
   note: 'AN 5.57:1.3 · EBS reading aid for the earlier singular construction.'
  }],
  sourceSegment: 'an5.57:7.2',
  sources: refs('an5.57:1.3', 'an5.57:7.2')
 }]
}, {
 id: 'pali-pronouns',
 version: 1,
 kind: 'language',
 title: 'Follow what pronouns refer to',
 shortTitle: 'Pronouns in context',
 goal: 'Track the speaker, the addressee, and previously mentioned people or things.',
 completionText: 'You have used both form and context to follow four pronoun relationships.',
 reference: 'MN 19 · 7.2',
 sourceSegment: 'mn19:7.2',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#7.2',
 readerUrl: '?reading=mn19:7.2#read',
 pali: cowherdPali,
 translation: cowherdEnglish,
 translationCredit: credit,
 sourceNote: 'A sentence in the cowherd simile in MN 19. The preceding sentence introduces the cowherd and the cattle.',
 sources: refs('mn19:7.1', 'mn19:7.2', 'mn19:8.4', 'mn19:3.3', 'mn19:12.2', 'mn19:1.1', 'mn19:8.13', 'mn19:27.1', 'mn19:27.2'),
 recap: [
  'A pronoun can carry an earlier noun into the next sentence: so resumes the cowherd.',
  'Ayaṁ points to the thought in one passage; me expresses “my” with cittaṁ in another.',
  'Vo marks the people addressed as “you” in the closing instruction. Interpret each form in its construction.'
 ],
 steps: [{
  id: 'pronoun-subject-reference',
  title: 'Look back for the subject',
  teaching: [
   'The preceding sentence says that a cowherd would guard the cattle. A pronoun can carry one of those participants into the next sentence.',
   'So is a masculine singular subject form here; tā gāvo is the plural object, the cattle.'
  ],
  question: 'Who does So refer to at the start of the next sentence?',
  prompt: 'So tā gāvo',
  promptLanguage: 'pi',
  choices: ['The cowherd', 'The cattle as a group', 'The staff'],
  answer: 'The cowherd',
  explanation: 'So resumes the singular cowherd who acts. Tā gāvo names the cattle he looks after.',
  studyNotes: ['Do not translate so as “he” before checking what it refers to. In other contexts a masculine noun for a thing can also be resumed by so.'],
  examples: [{
   pali: 'gopālako gāvo rakkheyya',
   meaning: 'A cowherd would guard the cattle.',
   note: 'MN 19:7.1 · EBS reading aid for the preceding clause.'
  }],
  sourceSegment: 'mn19:7.2',
  sources: refs('mn19:7.1', 'mn19:7.2', 'mn19:8.4')
 }, {
  id: 'pronoun-demonstrative',
  title: 'Find what “this” points to',
  teaching: [
   'A demonstrative points to a person or thing. You have seen etā gāvo, “these cattle”.',
   'Ayaṁ is a singular “this” in the sentence below. Find the noun that it identifies.'
  ],
  question: 'What does ayaṁ point to here?',
  prompt: 'uppanno kho me ayaṁ kāmavitakko',
  promptLanguage: 'pi',
  choices: ['The sensual thought that has arisen', 'The mendicants being addressed', 'The cowherd’s staff'],
  answer: 'The sensual thought that has arisen',
  explanation: 'Ayaṁ identifies kāmavitakko, the sensual thought. It is masculine nominative singular with that noun.',
  studyNotes: ['The translation renders the whole statement as “This sensual thought has arisen in me.” Me expresses the experiencer here; it does not replace the thought as the grammatical subject.'],
  examples: [{
   pali: 'etā gāvo',
   meaning: 'These cattle.',
   note: 'MN 19:12.2 · EBS grammatical gloss. The demonstrative is feminine plural with gāvo.'
  }],
  sourceSegment: 'mn19:3.3',
  sources: refs('mn19:12.2', 'mn19:3.3')
 }, {
  id: 'pronoun-first-person-context',
  title: 'Read me with its noun',
  teaching: [
   'Me is a short first-person form. In the opening “heard by me” it expresses the hearer; with a noun it can express “my”.',
   'In the phrase below, cittaṁ means “mind”. Work out the relationship rather than substituting “I” for me.'
  ],
  question: 'Which reading fits this phrase in the sentence?',
  prompt: 'me cittaṁ',
  promptLanguage: 'pi',
  choices: ['My mind', 'The mind addresses me', 'Our several minds'],
  answer: 'My mind',
  explanation: 'Me is genitive singular here and links the mind to the speaker: “my mind”.',
  studyNotes: ['The form me is genitive/dative in shape, but its contextual function varies. The question concerns MN 19:8.13, where the reviewed construction expresses “my mind”.'],
  table: {
   caption: 'The same short pronoun in two constructions',
   columns: ['Attested expression', 'Relation expressed here'],
   paliColumns: [0],
   rows: [['Evaṁ me sutaṁ', 'The hearer: “heard by me”'], ['me cittaṁ', 'The possessor: “my mind”']]
  },
  sourceSegment: 'mn19:8.13',
  sources: refs('mn19:1.1', 'mn19:8.13')
 }, {
  id: 'pronoun-addressee',
  title: 'Keep speaker and addressee distinct',
  teaching: [
   'In kataṁ vo taṁ mayā, the speaker has done something “for you”. Vo points to the people being addressed.',
   'Now apply that relationship to the closing instruction, where anusāsanī means “instruction”.'
  ],
  question: 'Who receives the instruction marked by vo?',
  prompt: 'Ayaṁ vo amhākaṁ anusāsanī',
  promptLanguage: 'pi',
  choices: ['The mendicants addressed as “you”', 'Only the speaker himself', 'The cattle in the simile'],
  answer: 'The mendicants addressed as “you”',
  explanation: 'Vo is dative plural here: “to you”. It distinguishes the people receiving the instruction from the speaker giving it.',
  studyNotes: ['Sujato renders the clause “This is my instruction to you.” The Pāli has the genitive plural form amhākaṁ for the speaker’s side of the relationship; the exercise does not require equating every Pāli plural with an English plural.'],
  examples: [{
   pali: 'kataṁ vo taṁ mayā',
   meaning: 'That has been done by me for you.',
   note: 'MN 19:27.1 · EBS reading aid, making the two pronoun roles explicit.'
  }],
  sourceSegment: 'mn19:27.2',
  sources: refs('mn19:27.1', 'mn19:27.2')
 }]
}, {
 id: 'pali-instrumental',
 version: 1,
 kind: 'language',
 title: 'Distinguish means from the person acting',
 shortTitle: 'The instrumental',
 goal: 'Read instrumental forms as means or agents according to the surrounding construction.',
 completionText: 'You have distinguished a tool, a channel of conduct, and a person acting in instrumental constructions.',
 reference: 'AN 5.57 · 1.1',
 sourceSegment: 'an5.57:1.1',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.1',
 readerUrl: '?reading=an5.57:1.1#read',
 pali: 'itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā',
 translation: 'a woman or a man, a layperson or a renunciate',
 translationCredit: credit,
 sourceNote: 'Excerpt naming who should review the subjects in AN 5.57. Pāli uses instrumental agents; the English translation presents them as the subject.',
 sources: refs('an5.57:1.1', 'an5.57:2.2', 'mn19:7.2', 'mn19:26.13', 'mn19:27.1'),
 recap: [
  'An instrumental can name a means, as daṇḍena names the staff.',
  'It can also name an agent: mayā is “by me” when the path is described as opened.',
  'Instrumental forms differ between noun families. Here kāyena, vācāya, and manasā all express a means or channel.'
 ],
 steps: [{
  id: 'instrumental-means',
  title: 'Find the means used',
  teaching: [
   'An instrumental form can name what is used to act: “with” or “by means of” something.',
   'In the cowherd sentence, keep the person acting, the cattle, and the staff separate.'
  ],
  question: 'Which expression names the means used?',
  prompt: 'So tā gāvo tato tato daṇḍena ākoṭeyya',
  promptLanguage: 'pi',
  choices: ['daṇḍena — with a staff', 'So — the cowherd', 'tā gāvo — those cattle'],
  answer: 'daṇḍena — with a staff',
  explanation: 'Daṇḍena is instrumental singular and names the staff used. So is the subject; tā gāvo is the object.',
  studyNotes: ['The grammatical form is instrumental, and the role here is means. The label alone does not require every instrumental to be a physical tool.'],
  sourceSegment: 'mn19:7.2',
  sources: refs('mn19:7.2')
 }, {
  id: 'instrumental-agent',
  title: 'Find an agent instead of a tool',
  teaching: [
   'When something is described as done, an instrumental can name who did it. Mayā is “by me”.',
   'In the new phrase, vivaṭo means “opened” and maggo means “path”.'
  ],
  question: 'Which reading gives mayā the right role?',
  prompt: 'vivaṭo mayā khemo maggo',
  promptLanguage: 'pi',
  choices: ['The speaker opened the safe path', 'The path opened the speaker', 'A staff opened the speaker'],
  answer: 'The speaker opened the safe path',
  explanation: 'The path is described as opened, and mayā names its agent: “by me”. English can express this with the active subject “I”.',
  studyNotes: ['The source continues with other things described as closed or removed. The reviewed analysis treats mayā as the instrumental agent, not as the grammatical subject of the Pāli clause.'],
  examples: [{
   pali: 'kataṁ vo taṁ mayā',
   meaning: 'That has been done by me for you.',
   note: 'MN 19:27.1 · EBS reading aid showing another instrumental agent.'
  }],
  sourceSegment: 'mn19:26.13',
  sources: refs('mn19:26.13', 'mn19:27.1')
 }, {
  id: 'instrumental-reviewers',
  title: 'Apply the agent reading to an instruction',
  teaching: [
   'AN 5.57 says that subjects should be reviewed. Itthiyā and purisena name agents: “by a woman” and “by a man”.',
   'The same construction continues with gahaṭṭha, “layperson”, and pabbajita, “renunciate”.'
  ],
  question: 'How do these people fit the reviewing instruction?',
  prompt: 'gahaṭṭhena vā pabbajitena vā',
  promptLanguage: 'pi',
  choices: ['Reviewed by a layperson or a renunciate', 'Two subjects that should be reviewed', 'The place where reviewing happens'],
  answer: 'Reviewed by a layperson or a renunciate',
  explanation: 'Both instrumental forms name people who should do the reviewing. They do not name the subjects to be reviewed.',
  studyNotes: ['Paccavekkhitabbāni, “should be reviewed”, agrees with the subjects, ṭhānāni. The instrumental agents form another part of the sentence. English recasts the agents as “a woman or a man … should review”.'],
  table: {
   caption: 'Instrumental agents in the same source sentence',
   columns: ['Attested form', 'Agent here'],
   paliColumns: [0],
   rows: [['itthiyā', 'By a woman'], ['purisena', 'By a man'], ['gahaṭṭhena', 'By a layperson'], ['pabbajitena', 'By a renunciate']]
  },
  sourceSegment: 'an5.57:1.1',
  sources: refs('an5.57:1.1')
 }, {
  id: 'instrumental-different-stems',
  title: 'Recognise different instrumental endings',
  teaching: [
   'In kāyena duccaritaṁ caranti, kāyena names the bodily channel of conduct. The verb and object mean “they engage in misconduct”.',
   'Apply that same relationship to vācāya, “by speech”, and manasā, “by mind”. The forms need not share one ending.'
  ],
  question: 'What do vācāya and manasā contribute to these clauses?',
  prompt: 'vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti',
  promptLanguage: 'pi',
  choices: ['Two channels of conduct: speech and mind', 'Two people who perform the action', 'Two times when the action happened'],
  answer: 'Two channels of conduct: speech and mind',
  explanation: 'Vācāya and manasā are instrumental singular forms here, parallel to kāyena. The Pāli repeats the verb and object for each channel.',
  studyNotes: ['The English translation gives “do bad things” once, then “by way of body, speech, and mind”. The same English words represent the repeated verb-and-object phrase in all three Pāli clauses.'],
  table: {
   caption: 'Three attested forms, one parallel role',
   columns: ['Pāli form', 'Reading here'],
   paliColumns: [0],
   rows: [['kāyena', 'By way of body'], ['vācāya', 'By way of speech'], ['manasā', 'By way of mind']]
  },
  sourceSegment: 'an5.57:2.2',
  sources: refs('an5.57:2.2')
 }]
}, {
 id: 'pali-genitive',
 version: 1,
 kind: 'language',
 title: 'Read relationships expressed by the genitive',
 shortTitle: 'The genitive',
 goal: 'Follow “of” relationships between people, places, qualities, and the content of an action.',
 completionText: 'You have read four genitive relationships without forcing all of them into simple ownership.',
 reference: 'MN 19 · 1.2',
 sourceSegment: 'mn19:1.2',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.2',
 readerUrl: '?reading=mn19:1.2#read',
 pali: 'jetavane anāthapiṇḍikassa ārāme',
 translation: 'in Jeta’s Grove, Anāthapiṇḍika’s monastery',
 translationCredit: credit,
 sourceNote: 'Place-phrase excerpt from the opening of MN 19. The lesson distinguishes the genitive relationship from the locative place forms.',
 sources: refs('mn19:1.2', 'mn19:6.1', 'mn19:7.5', 'mn19:26.1'),
 recap: [
  'Anāthapiṇḍikassa links a person to the monastery; ārāme gives the location.',
  'Cetaso relates an inclination to the mind, while akusalānaṁ dhammānaṁ names the qualities whose drawback is seen.',
  'A genitive can also supply the content of a verbal noun: the point that is made known.'
 ],
 steps: [{
  id: 'genitive-place-phrase',
  title: 'Give two endings different jobs',
  teaching: [
   'Anāthapiṇḍikassa is a genitive: “of Anāthapiṇḍika”. Ārāme is a locative: “in the monastery”.',
   'Read the two together, keeping the person’s relationship separate from the place of the stay.'
  ],
  question: 'Which reading preserves both relationships?',
  prompt: 'anāthapiṇḍikassa ārāme',
  promptLanguage: 'pi',
  choices: ['In Anāthapiṇḍika’s monastery', 'Anāthapiṇḍika is the person staying', 'The monastery addresses Anāthapiṇḍika'],
  answer: 'In Anāthapiṇḍika’s monastery',
  explanation: 'The genitive connects the monastery with Anāthapiṇḍika. The locative identifies where the Buddha was staying.',
  studyNotes: ['English can express a genitive with “of” or with an apostrophe: “Anāthapiṇḍika’s”. The grammatical relationship does not make Anāthapiṇḍika the subject of viharati.'],
  sourceSegment: 'mn19:1.2',
  sources: refs('mn19:1.2')
 }, {
  id: 'genitive-abstract-relation',
  title: 'Read an abstract relationship',
  teaching: [
   'A genitive also connects abstract things. Cetaso means “of the mind” or “of the heart” here.',
   'Nati means “inclination”. Find how the two words fit around the verb hoti, “is” or “becomes”.'
  ],
  question: 'What is related to the mind in this phrase?',
  prompt: 'nati hoti cetaso',
  promptLanguage: 'pi',
  choices: ['Its inclination', 'The location of a monastery', 'The people being addressed'],
  answer: 'Its inclination',
  explanation: 'Cetaso qualifies nati: the mind’s inclination. Nati is the grammatical subject of hoti in this part of the sentence.',
  studyNotes: ['Cetaso is a genitive singular form of cetas. Its ending differs from anāthapiṇḍikassa, but the form still expresses a genitive relationship in this passage.'],
  examples: [{
   pali: 'nati hoti cetaso',
   meaning: 'There is an inclination of the mind.',
   note: 'MN 19:6.1 · EBS structural reading aid; Sujato integrates this into “becomes their heart’s inclination”.'
  }],
  sourceSegment: 'mn19:6.1',
  sources: refs('mn19:6.1')
 }, {
  id: 'genitive-plural-group',
  title: 'Keep a plural group together',
  teaching: [
   'Akusalānaṁ and dhammānaṁ are genitive plural here. The adjective stays with its noun: “of unskillful qualities”.',
   'Ādīnavaṁ means “drawback”. Read the plural group as identifying what the drawback belongs to.'
  ],
  question: 'What does the drawback concern?',
  prompt: 'akusalānaṁ dhammānaṁ ādīnavaṁ',
  promptLanguage: 'pi',
  choices: ['Unskillful qualities', 'One cowherd', 'The place where a thought arose'],
  answer: 'Unskillful qualities',
  explanation: 'Akusalānaṁ dhammānaṁ is one genitive plural group. It qualifies the drawback seen by the speaker.',
  studyNotes: ['Dhamma is read as “quality” in this sentence. The plural case form here does not settle the meaning of dhamma in other passages.'],
  table: {
   caption: 'Genitives from three actual sentences',
   columns: ['Attested form or group', 'Relationship here'],
   paliColumns: [0],
   rows: [['anāthapiṇḍikassa', 'Of Anāthapiṇḍika'], ['cetaso', 'Of the mind'], ['akusalānaṁ dhammānaṁ', 'Of unskillful qualities']]
  },
  sourceSegment: 'mn19:7.5',
  sources: refs('mn19:1.2', 'mn19:6.1', 'mn19:7.5')
 }, {
  id: 'genitive-verbal-noun',
  title: 'Read the content of making something known',
  teaching: [
   'Viññāpanāya expresses the purpose “for making known”. Atthassa is the genitive “of the point” or “of the meaning”.',
   'With a verbal noun, a genitive can name what the action concerns.'
  ],
  question: 'What relationship does atthassa supply here?',
  prompt: 'atthassa viññāpanāya',
  promptLanguage: 'pi',
  choices: ['The point that is made known', 'The person who made the simile', 'The place where the simile was spoken'],
  answer: 'The point that is made known',
  explanation: 'Atthassa gives the content of making known. Sujato renders the purpose phrase naturally as “to make a point”.',
  studyNotes: ['A structural reading is “for the making known of the point”. The genitive relationship is not an assertion that the point owns something. Viññāpanāya itself is dative singular and supplies the purpose.'],
  examples: [{
   pali: 'katā atthassa viññāpanāya',
   meaning: 'Made for making the point known.',
   note: 'MN 19:26.1 · EBS reading aid showing the purpose of the simile.'
  }],
  sourceSegment: 'mn19:26.1',
  sources: refs('mn19:26.1')
 }]
}, {
 id: 'pali-negation',
 version: 1,
 kind: 'language',
 title: 'Keep track of what is being negated',
 shortTitle: 'Negation',
 goal: 'Distinguish a negative statement, a negative word, and a prohibition, then check their scope.',
 completionText: 'You have kept the negative in four different constructions and checked what each one applies to.',
 reference: 'MN 19 · 27.2',
 sourceSegment: 'mn19:27.2',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#27.2',
 readerUrl: '?reading=mn19:27.2#read',
 pali: 'mā pamādattha',
 translation: 'Don’t be negligent!',
 translationCredit: credit,
 sourceNote: 'Excerpt from the closing instruction of MN 19. The questions compare negative constructions in MN 19 and AN 5.57.',
 sources: refs('mn19:27.2', 'mn19:8.3', 'mn19:8.4', 'an5.57:1.3', 'an5.57:1.4', 'an5.57:7.2'),
 recap: [
  'Na negates a statement; an- is part of the negative word anatīto in the reflection.',
  'Mā marks a prohibition or warning in the closing instruction.',
  'In “not just me”, the negative rejects exclusiveness. It does not say that the speaker is exempt from aging.'
 ],
 steps: [{
  id: 'negation-statement',
  title: 'Keep the negative with the predicate',
  teaching: [
   'Na negates the statement that follows. Saṁvattati means “leads to” in this passage.',
   'Parabyābādhāya gives the result, “to harming others”. Combine the words without losing na.'
  ],
  question: 'Which reading preserves the negative?',
  prompt: 'na parabyābādhāya saṁvattati',
  promptLanguage: 'pi',
  choices: ['It does not lead to harming others', 'It leads to harming others', 'Others do not exist'],
  answer: 'It does not lead to harming others',
  explanation: 'Na negates saṁvattati in this clause. It does not turn the word for others into a claim that there are no other people.',
  studyNotes: ['The Pāli repeats the negative with three results: harming oneself, others, and both. English uses one “doesn’t lead to” for the three items. The subject in this passage is the thought of renunciation.'],
  sourceSegment: 'mn19:8.4',
  sources: refs('mn19:8.3', 'mn19:8.4')
 }, {
  id: 'negation-word',
  title: 'Apply a negative word to a new object',
  teaching: [
   'In anatīto, an- makes atīto, “gone beyond”, negative. The word can be read “not gone beyond” or, in this reflection, “not exempt”.',
   'Byādhiṁ names sickness. Use it as what the speaker has not gone beyond.'
  ],
  question: 'Which reading fits the phrase?',
  prompt: 'byādhiṁ anatīto',
  promptLanguage: 'pi',
  choices: ['Not exempt from sickness', 'Exempt from sickness', 'Sickness does not exist'],
  answer: 'Not exempt from sickness',
  explanation: 'The negative belongs inside anatīto. Byādhiṁ names its object, sickness; it is not itself negated out of existence.',
  studyNotes: ['Anatīto describes the speaker, while byādhiṁ is accusative singular. The same grammatical relationship appears with jaraṁ, old age, in the preceding reflection.'],
  sourceSegment: 'an5.57:1.4',
  sources: refs('an5.57:1.3', 'an5.57:1.4')
 }, {
  id: 'negation-instruction',
  title: 'Read a warning rather than a past report',
  teaching: [
   'Mā pamādattha means “Don’t be negligent!” Mā makes this an instruction to avoid an action.',
   'The next warning includes pacchā, “later”, and vippaṭisārino, “regretful”. Read the construction as a warning too.'
  ],
  question: 'What is the force of the next clause?',
  prompt: 'mā pacchā vippaṭisārino ahuvattha',
  promptLanguage: 'pi',
  choices: ['Don’t regret it later!', 'They did not regret it yesterday.', 'The speaker remembers past regret.'],
  answer: 'Don’t regret it later!',
  explanation: 'Mā gives the clause prohibitive force. It warns the listeners about later regret rather than reporting what happened earlier.',
  studyNotes: ['Pamādattha and ahuvattha are reviewed as aorist second-person plural forms used with mā. Their form does not make these prohibitions ordinary past-tense statements.'],
  examples: [{
   pali: 'mā pamādattha',
   meaning: 'Do not be negligent.',
   note: 'MN 19:27.2 · EBS reading aid for the first of the two warnings.'
  }],
  sourceSegment: 'mn19:27.2',
  sources: refs('mn19:27.2')
 }, {
  id: 'negation-scope',
  title: 'Check the reach of “not”',
  teaching: [
   'A negative can reject an exclusive claim without rejecting the rest of the statement.',
   'The joined expression ahaññeveko has the sense “just I alone”. Read na with that expression before interpreting the whole clause.'
  ],
  question: 'What claim does the opening negative reject?',
  prompt: 'na kho ahaññeveko jarādhammo jaraṁ anatīto',
  promptLanguage: 'pi',
  choices: ['That only I am subject to aging', 'That I am subject to aging at all', 'That anyone else can grow old'],
  answer: 'That only I am subject to aging',
  explanation: 'The sentence says it is not just the speaker who is liable to grow old. It continues by including all beings.',
  studyNotes: [
   'There are two negatives with different scopes: na rejects “just I alone”, while an- in anatīto keeps “not exempt from old age”. They do not cancel each other.',
   'The exact source spelling is ahaññeveko. The explanatory components describe its function without replacing the attested word.'
  ],
  sourceSegment: 'an5.57:7.2',
  sources: refs('an5.57:7.2')
 }]
}, {
 id: 'pali-connectives',
 version: 1,
 kind: 'language',
 title: 'Follow how phrases and clauses connect',
 shortTitle: 'Connectives',
 goal: 'Distinguish alternatives, coordination, and a qualification to what came before.',
 completionText: 'You have followed connections between noun phrases, whole clauses, and successive statements.',
 reference: 'MN 19 · 8.8',
 sourceSegment: 'mn19:8.8',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#8.8',
 readerUrl: '?reading=mn19:8.8#read',
 pali: qualificationPali,
 translation: qualificationEnglish,
 translationCredit: credit,
 sourceNote: 'A qualification within MN 19. Other questions compare the linking words in short passages from MN 19 and AN 5.57.',
 sources: refs('mn19:8.8', 'mn19:8.3', 'mn19:8.7', 'mn19:2.3', 'mn19:2.4', 'an5.57:1.1', 'an5.57:2.3'),
 recap: [
  'Vā can present alternatives between noun phrases or between whole clauses.',
  'Ca adds coordinated items; it does not make them alternatives like vā.',
  'Api ca kho introduces a qualification in MN 19:8.8. Read the surrounding statements to see what is being qualified.'
 ],
 steps: [{
  id: 'connective-noun-alternatives',
  title: 'Keep alternatives as whole phrases',
  teaching: [
   'Vā presents alternatives. It can follow each item, as in itthiyā vā purisena vā, “by a woman or a man”.',
   'Apply the pattern to the two people named below: a layperson and a renunciate.'
  ],
  question: 'Which reading keeps the connection made by vā?',
  prompt: 'gahaṭṭhena vā pabbajitena vā',
  promptLanguage: 'pi',
  choices: ['By a layperson or a renunciate', 'A layperson becoming a renunciate', 'A layperson belonging to a renunciate'],
  answer: 'By a layperson or a renunciate',
  explanation: 'Vā connects the two instrumental noun phrases as alternatives. It does not express a change of state or possession.',
  studyNotes: ['The repeated Pāli vā does not require repeating “or” after each English noun. Translate the relationship between the items.'],
  examples: [{
   pali: 'itthiyā vā purisena vā',
   meaning: 'By a woman or a man.',
   note: 'AN 5.57:1.1 · EBS reading aid for the first pair of alternatives.'
  }],
  sourceSegment: 'an5.57:1.1',
  sources: refs('an5.57:1.1')
 }, {
  id: 'connective-clause-alternatives',
  title: 'Find two alternative outcomes',
  teaching: [
   'Vā can also connect clauses. Find the verb in each alternative before combining them.',
   'Here pahīyati means “is given up”, sabbaso means “entirely”, and tanu … hoti means “becomes weaker”.'
  ],
  question: 'What are the two alternatives in this phrase?',
  prompt: 'sabbaso vā pahīyati tanu vā pana hoti',
  promptLanguage: 'pi',
  choices: ['Being given up entirely, or becoming weaker', 'Becoming weaker and then being given up entirely', 'Neither being given up nor becoming weaker'],
  answer: 'Being given up entirely, or becoming weaker',
  explanation: 'The two vā particles connect alternative outcomes. They do not by themselves establish a sequence of two events.',
  studyNotes: ['The subject in this passage is the vanity of youth. The English translation recasts the sentence actively: “they entirely give up … or at least reduce it”.'],
  table: {
   caption: 'The two attested alternatives',
   columns: ['Pāli phrase', 'Reading here'],
   paliColumns: [0],
   rows: [['sabbaso vā pahīyati', 'Is entirely given up'], ['tanu vā pana hoti', 'Or becomes weaker']]
  },
  sourceSegment: 'an5.57:2.3',
  sources: refs('an5.57:2.3')
 }, {
  id: 'connective-coordination',
  title: 'Add another member of a group',
  teaching: [
   'Ca coordinates items with the sense “and”. In this passage the speaker is listing kinds of thought in a group.',
   'Byāpādavitakko is a malicious thought and vihiṁsāvitakko a cruel thought. Look at how the repeated ca relates them.'
  ],
  question: 'What relationship does ca express between these items?',
  prompt: 'yo ca byāpādavitakko yo ca vihiṁsāvitakko',
  promptLanguage: 'pi',
  choices: ['Both kinds are added to the same list', 'One kind is offered instead of the other', 'The second kind is denied'],
  answer: 'Both kinds are added to the same list',
  explanation: 'Ca coordinates both thought types in the list. Vā would express an alternative; na would express a negative.',
  studyNotes: ['Earlier in the same sentence, cāyaṁ joins ca and ayaṁ. The joining changes the spelling but does not remove ca’s coordinating role.', 'The assignment to a group is completed in the next source segment. This question concerns only how the listed items are connected.'],
  examples: [{
   pali: 'yo cāyaṁ kāmavitakko',
   meaning: 'And this sensual thought.',
   note: 'MN 19:2.3 · EBS reading aid for the coordinating part; yo also belongs to the surrounding relative construction.'
  }],
  sourceSegment: 'mn19:2.3',
  sources: refs('mn19:2.3', 'mn19:2.4')
 }, {
  id: 'connective-qualification',
  title: 'Recognise a qualification',
  teaching: [
   'In the preceding line, the speaker says “I see no danger that would come from that”, referring to the kind of thinking just described.',
   'Now read the next sentence. Kāyo is “body”, and kilameyya means “would become tired”.'
  ],
  question: 'How does this sentence connect to the preceding statement?',
  prompt: qualificationPali,
  promptLanguage: 'pi',
  choices: ['It adds a qualification about becoming tired', 'It says the earlier statement was false', 'It offers a choice between two people'],
  answer: 'It adds a qualification about becoming tired',
  explanation: 'Api ca kho introduces the qualification: prolonged thinking and considering would tire the body. Sujato expresses the connection with “Still”.',
  studyNotes: ['Read the particles as a phrase in this context. Adding a qualification is different from denying everything in the preceding statement.', 'The preceding discussion concerns a thought of renunciation. The exercise follows the language of that passage rather than making a rule about every kind of thinking.'],
  examples: [{
   pali: 'neva tatonidānaṁ bhayaṁ samanupassāmi',
   meaning: 'I see no danger on that account.',
   note: 'MN 19:8.7 · EBS reading aid for the preceding statement.'
  }],
  sourceSegment: 'mn19:8.8',
  sources: refs('mn19:8.3', 'mn19:8.7', 'mn19:8.8')
 }]
}, {
 id: 'pali-infinitives',
 version: 1,
 kind: 'language',
 title: 'Read the action completed by an infinitive',
 shortTitle: 'Infinitives and purpose',
 goal: 'Read an infinitive with its object and the surrounding clause, then compare another way to express purpose.',
 completionText: 'You have read an infinitive construction and distinguished it from a dative purpose phrase.',
 reference: 'AN 5.57 · 16.1–16.2',
 sourceSegment: 'an5.57:16.1-2',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#16.1',
 readerUrl: '?reading=an5.57:16.1-2#read',
 pali: infinitivePali,
 translation: infinitiveEnglish,
 translationCredit: credit,
 sourceNote: 'Two joined verse lines from AN 5.57. The infinitive in the second line completes the statement begun in the first.',
 sources: refs('an5.57:16.1-2', 'an5.57:1.1', 'an5.57:1.8-9', 'mn19:26.1'),
 recap: [
  'Paṭisevituṁ supplies the action after bhabbo, “capable”.',
  'Kāmāni is the infinitive’s object; the speaker, time, and negative come from the surrounding clause.',
  'English “to” can also render a different construction: viññāpanāya is a dative of purpose in MN 19.'
 ],
 steps: [{
  id: 'infinitive-completion',
  title: 'Complete “capable of…”',
  teaching: [
   'An infinitive names an action, often rendered with English “to”. Paṭisevituṁ means “to indulge in” here.',
   'The adjective bhabbo means “capable”. Read the following action phrase as completing what the speaker is capable of.'
  ],
  question: 'Which completion does the phrase supply after bhabbo?',
  prompt: 'Kāmāni paṭisevituṁ',
  promptLanguage: 'pi',
  choices: ['To indulge in sensual pleasures', 'At the present time', 'The pleasures themselves are capable'],
  answer: 'To indulge in sensual pleasures',
  explanation: 'Paṭisevituṁ names the action and kāmāni names the sensual pleasures. The phrase completes the adjective, while the full sentence will tell us whether the speaker is capable.',
  studyNotes: ['The attested infinitive ends in -tuṁ. It does not itself specify “I” or “now”; those come from other words in the clause.', 'This example supplies a reading pattern, not a complete list of Pāli infinitive formations.'],
  sourceSegment: 'an5.57:16.1-2',
  sources: refs('an5.57:16.1-2')
 }, {
  id: 'infinitive-object',
  title: 'Keep the infinitive’s object',
  teaching: [
   'A verb can take an object even when it is an infinitive. Compare kammaṁ, the deed in “whatever deed I will do”.',
   'Here the action is paṭisevituṁ, “to indulge in”. Identify the role of the sensual pleasures, kāmāni.'
  ],
  question: 'What is the role of Kāmāni in this phrase?',
  prompt: 'Kāmāni paṭisevituṁ',
  promptLanguage: 'pi',
  choices: ['The object of the infinitive', 'The subject that is capable', 'The time when the action happens'],
  answer: 'The object of the infinitive',
  explanation: 'Kāmāni is accusative plural here, the object of paṭisevituṁ. The speaker supplies the understood person acting.',
  studyNotes: ['Kāmāni is analysed as an accusative plural in this construction. Compare ṭhānāni elsewhere, which is nominative plural. The visible ending alone is not enough to assign a word its sentence role.'],
  examples: [{
   pali: 'Yaṁ kammaṁ karissāmi',
   meaning: 'Whatever deed I will do.',
   note: 'AN 5.57:1.8 · EBS reading aid. Kammaṁ is the object of the finite verb karissāmi.'
  }],
  sourceSegment: 'an5.57:16.1-2',
  sources: refs('an5.57:16.1-2', 'an5.57:1.1', 'an5.57:1.8-9')
 }, {
  id: 'infinitive-sentence',
  title: 'Read across the verse break',
  teaching: [
   'The infinitive does not make a complete statement on its own. Nāhaṁ joins na and ahaṁ, giving the negative and the speaker; etarahi means “now”.',
   'Combine those words with bhabbo and the action in the second line.'
  ],
  question: 'Which reading preserves the complete statement?',
  prompt: infinitivePali,
  promptLanguage: 'pi',
  choices: [infinitiveEnglish, 'Now sensual pleasures are unable to indulge in me;', 'I have already indulged in sensual pleasures;'],
  answer: infinitiveEnglish,
  explanation: 'The negative makes bhabbo “unable”; ahaṁ supplies “I”, etarahi “now”, and the infinitive supplies the action. The line break does not end the construction.',
  studyNotes: ['Sujato’s “unable” combines the negative particle with the adjective. Paṭisevituṁ remains the infinitive “to indulge in”; it is not itself a negative verb form.'],
  sourceSegment: 'an5.57:16.1-2',
  sources: refs('an5.57:16.1-2')
 }, {
  id: 'infinitive-purpose-comparison',
  title: 'Check what English “to” represents',
  teaching: [
   'English “to” can translate a different Pāli construction too. Viññāpanāya is a dative purpose form, “for making known”.',
   'Read it with atthassa, “of the point”, after katā, “made”, in the sentence about a simile.'
  ],
  question: 'What does the phrase after katā explain?',
  prompt: 'katā atthassa viññāpanāya',
  promptLanguage: 'pi',
  choices: ['Why the simile was made', 'Who made the simile', 'How many similes were made'],
  answer: 'Why the simile was made',
  explanation: 'Atthassa viññāpanāya expresses the purpose: making the point known. Sujato renders it “to make a point”, although viññāpanāya is a dative noun form rather than an infinitive.',
  studyNotes: ['Work from the Pāli form and construction toward the English meaning. An English phrase beginning with “to” is not enough evidence to classify a Pāli word as an infinitive.'],
  table: {
   caption: 'Two attested constructions rendered with English “to”',
   columns: ['Pāli form', 'Grammatical function here'],
   paliColumns: [0],
   rows: [['paṭisevituṁ', 'Infinitive: the action after “capable”'], ['viññāpanāya', 'Dative noun: the purpose of making the simile']]
  },
  sourceSegment: 'mn19:26.1',
  sources: refs('an5.57:16.1-2', 'mn19:26.1')
 }]
}];
