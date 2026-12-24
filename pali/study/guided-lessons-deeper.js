// Contextual language analysis of reviewed MN 19 and AN 5.57 passages.
// Verified against SuttaCentral Bilara's published branch:
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 Sujato English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 Sujato English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// https://github.com/suttacentral/bilara-data/tree/published
// Joined verse lines retain the reader's single-space boundary. Component
// analyses and example glosses are EBS explanations, not replacement Pāli
// or additional translations attributed to Bhikkhu Sujato.

const credit = 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.';
const source = (segment, note = 'EBS contextual grammar follows the reviewed reading notes for this passage. Short study glosses are EBS explanations.') => {
 const [text, part] = segment.split(':');
 return {
  label: `${text.startsWith('mn') ? 'MN ' + text.slice(2) : 'AN ' + text.slice(2)} · ${part}`,
  url: `https://suttacentral.net/${text}/en/sujato#${part.replace(/(\.\d+)-\d+$/, '$1')}`,
  note
 };
};

const reply = '“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.';
const proposal = '‘yannūnāhaṁ dvidhā katvā dvidhā katvā vitakke vihareyyan’ti.';
const condition = 'Ahañce taṁ jiguccheyyaṁ, evaṁ dhammesu pāṇisu;';
const consequence = 'Na metaṁ patirūpassa, mama evaṁ vihārino.';
const verseAction = 'Sohaṁ evaṁ viharanto, ñatvā dhammaṁ nirūpadhiṁ;';
const tiredMind = 'Kāye kilante cittaṁ ūhaññeyya.';
const settlingMind = 'So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.';
const givingUp = 'Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti, anusayā byantīhontīti.';
const thoughtSequence = 'Kāmavitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, pahāsi nekkhammavitakkaṁ, kāmavitakkaṁ bahulamakāsi, tassa taṁ kāmavitakkāya cittaṁ namati.';
const zeal = 'Tassa me ahu ussāho, Nibbānaṁ abhipassato.';

export const deeperLessons = [{
 id: 'pali-quotation',
 version: 1,
 kind: 'language',
 title: 'Follow quotations and their speakers',
 shortTitle: 'Quotation and speakers',
 goal: 'Distinguish quoted words, the quotation marker, and the surrounding report.',
 completionText: 'You have followed a spoken reply, a remembered thought, and reported content marked by iti.',
 reference: 'MN 19 · 1.5',
 sourceSegment: 'mn19:1.5',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.5',
 readerUrl: '?reading=mn19:1.5#read',
 pali: reply,
 translation: '“Venerable sir,” they replied.',
 translationCredit: credit,
 sourceNote: 'The opening reply in MN 19. Later examples come from the Buddha’s account within the same discourse; a quoted thought does not introduce a new external speaker.',
 sources: [source('mn19:1.3'), source('mn19:1.4'), source('mn19:1.5'), source('mn19:1.6'), source('mn19:2.1'), source('mn19:2.2'), source('mn19:23.2')],
 recap: [
  'Ti and iti can mark the boundary of quoted or reported content.',
  'Use the surrounding reporting clause to identify who speaks or thinks.',
  'A quotation inside a speech can end while the surrounding speech continues.'
 ],
 steps: [{
  id: 'quotation-address-boundary',
  title: 'Separate the address from its marker',
  teaching: ['Bhikkhavo is the direct address, “mendicants!”. The following ti marks the end of that quotation.', 'Ti belongs to the reporting structure; it is not another person being addressed.'],
  studyNotes: [
   'The previous segment says that the Buddha addressed the mendicants. The vocative bhikkhavo supplies his addressed words; the particle ti closes them. Read the surrounding clause as well as the quotation marks.',
   'Modern punctuation helps display the boundary. The Pāli particle is part of the wording, so keep it when quoting the complete source segment.'
  ],
  table: {caption: 'The two jobs in this example', columns: ['Source form', 'Function here'], rows: [['bhikkhavo', 'Direct address: mendicants!'], ['ti', 'Marks the quotation boundary']], paliColumns: [0]},
  question: 'What does ti do after bhikkhavo?',
  prompt: '“bhikkhavo”ti.',
  promptLanguage: 'pi',
  choices: ['It marks the end of the quoted address', 'It names a second group of listeners', 'It makes bhikkhavo a future verb'],
  answer: 'It marks the end of the quoted address',
  explanation: 'Bhikkhavo is what the Buddha says to the mendicants. Ti marks the quotation boundary and has no separate spoken equivalent in Sujato’s “Mendicants!”.',
  sourceSegment: 'mn19:1.4',
  sources: [source('mn19:1.3'), source('mn19:1.4')]
 }, {
  id: 'quotation-reply-speaker',
  title: 'Read the report after the quotation',
  teaching: ['The words before ti give the reply. The words after it identify the people replying and the recipient.', 'Te bhikkhū is the plural subject of paccassosuṁ; bhagavato identifies the Buddha as recipient.'],
  studyNotes: [
   'Bhadante is a respectful address. It does not by itself tell us who speaks. The reporting clause resolves that question: the mendicants replied to the Buddha.',
   'Compare the preceding address. The Buddha speaks first, and the mendicants answer. Do not assign both quotations to the same speaker merely because they occur beside each other.'
  ],
  question: 'Who says Bhadante in this sentence?',
  prompt: reply,
  promptLanguage: 'pi',
  choices: ['The Buddha, addressing himself', 'The mendicants, replying to the Buddha', 'A new narrator whose identity is unstated'],
  answer: 'The mendicants, replying to the Buddha',
  explanation: 'Te bhikkhū is the subject of the plural reporting verb paccassosuṁ. Bhagavato gives the person to whom they reply. The quotation is their “Venerable sir”.',
  sourceSegment: 'mn19:1.5',
  sources: [source('mn19:1.4'), source('mn19:1.5')]
 }, {
  id: 'quotation-inner-thought',
  title: 'Keep an inner quotation inside the speech',
  teaching: ['MN 19:1.6 introduces the Buddha’s account. In 2.1 he introduces a thought from before his awakening.', 'The proposal in 2.2 is quoted inside that account. Its closing ti does not end the whole discourse.'],
  studyNotes: [
   'Etadahosi in 2.1 introduces what occurred to the speaker. The next segment gives the deliberation, rendered by Sujato as “Why don’t I meditate by continually dividing my thoughts into two classes?”.',
   'Keep two levels apart: the Buddha’s present account to the mendicants and the earlier thought reported within it. Closing the inner quotation does not transfer the following narration to the mendicants.'
  ],
  question: 'Which boundary does the final ti mark here?',
  prompt: proposal,
  promptLanguage: 'pi',
  choices: ['The end of the entire discourse', 'A change to the mendicants as narrators', 'The end of the quoted proposal within the Buddha’s account'],
  answer: 'The end of the quoted proposal within the Buddha’s account',
  explanation: 'The preceding etadahosi introduces a remembered thought. Ti closes that thought, while the Buddha’s account continues with how he divided his thoughts.',
  sourceSegment: 'mn19:2.2',
  sources: [source('mn19:1.6'), source('mn19:2.1'), source('mn19:2.2')]
 }, {
  id: 'quotation-full-iti',
  title: 'Recognise iti inside the joined spelling',
  teaching: ['The marker also appears as iti. The reviewed analysis reads vimuttamiti as vimuttaṁ + iti.', 'The following ñāṇaṁ ahosi reports knowledge; it is outside the content marked by iti.'],
  studyNotes: [
   'This is a grammatical analysis of the attested spelling vimuttamiti. Keep that spelling in the source passage rather than replacing it with the analytical components.',
   'The Pāli includes this knowledge formula at the end of MN 19:23.2. Sujato does not render it separately in that segment. The explanation here is an EBS contextual gloss, not an additional sentence attributed to his translation.'
  ],
  examples: [{pali: 'vimuttamiti ñāṇaṁ ahosi', meaning: 'There was knowledge: “freed”.', note: 'EBS contextual gloss of MN 19:23.2. The marker separates the reported content from the report about knowledge.'}],
  question: 'What does iti mark within vimuttamiti?',
  prompt: 'vimuttasmiṁ vimuttamiti ñāṇaṁ ahosi:',
  promptLanguage: 'pi',
  choices: ['The boundary of the reported content “freed”', 'A plural ending belonging to ñāṇaṁ', 'A future tense ending belonging to ahosi'],
  answer: 'The boundary of the reported content “freed”',
  explanation: 'Vimuttamiti contains the reported predicate and iti. Ñāṇaṁ ahosi then reports that knowledge occurred. The absence of a separate English phrase in this segment does not remove that Pāli construction.',
  sourceSegment: 'mn19:23.2',
  sources: [source('mn19:23.2')]
 }]
}, {
 id: 'pali-conditionals',
 version: 1,
 kind: 'language',
 title: 'Read conditions and possibilities',
 shortTitle: 'Conditions and the optative',
 goal: 'Recognise an if-clause and distinguish a hypothetical situation from a reported event.',
 completionText: 'You have connected a condition with its consequence and recognised an optative in a hypothetical scene.',
 reference: 'AN 5.57 · 13.1–13.2',
 sourceSegment: 'an5.57:13.1-2',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#13.1',
 readerUrl: '?reading=an5.57:13.1-2#read',
 pali: condition,
 translation: 'If I were to be disgusted with creatures whose nature is such,',
 translationCredit: credit,
 sourceNote: 'Two joined verse lines containing the condition. Its consequence follows in 13.3–13.4. This unit follows the relationship between the clauses while preserving their joined source wording.',
 sources: [source('an5.57:13.1-2'), source('an5.57:13.3-4'), source('mn19:7.1')],
 recap: [
  'Ahañce includes the first-person pronoun and ce, “if”.',
  'Jiguccheyyaṁ presents a hypothetical first-person reaction here.',
  'An optative can also occur in a supposed scene; do not require ce in every example.'
 ],
 steps: [{
  id: 'conditional-joined-if',
  title: 'Find the condition marker',
  teaching: ['Ahañce joins “I” with ce, “if”. The joining does not turn the condition into a statement that the reaction occurred.', 'Read on for the action being considered and the consequence that follows.'],
  studyNotes: ['The source writes Ahañce as one word. Its component analysis is a reading aid: a first-person pronoun joined to the conditional particle ce. Identify both jobs without rewriting the quoted spelling.'],
  question: 'What does ce contribute within Ahañce?',
  prompt: 'Ahañce',
  promptLanguage: 'pi',
  choices: ['An address to several listeners', 'An if-condition', 'The end of a quotation'],
  answer: 'An if-condition',
  explanation: 'Ce introduces the condition. Ahañce begins “if I”, and the following verb supplies the hypothetical reaction.',
  sourceSegment: 'an5.57:13.1-2',
  sources: [source('an5.57:13.1-2')]
 }, {
  id: 'conditional-optative-person',
  title: 'Read the reaction as hypothetical',
  teaching: ['Jiguccheyyaṁ is first person singular and optative. Here it means “I were to feel disgust”.', 'The form belongs to the if-clause; it does not report that the speaker actually felt disgust.'],
  studyNotes: ['Optative is the grammatical label for this form. In this context the condition and the verb work together to present a possible reaction for assessment. Avoid treating “would” or “were to” as a fixed translation for every optative in every passage.'],
  question: 'Which description fits jiguccheyyaṁ here?',
  prompt: 'jiguccheyyaṁ',
  promptLanguage: 'pi',
  choices: ['A completed past action by several people', 'A certain future event about someone else', 'A hypothetical reaction by the speaker'],
  answer: 'A hypothetical reaction by the speaker',
  explanation: 'Jiguccheyyaṁ is the speaker’s first-person optative in “if I were to be disgusted”. The sentence evaluates that imagined reaction rather than asserting it happened.',
  sourceSegment: 'an5.57:13.1-2',
  sources: [source('an5.57:13.1-2')]
 }, {
  id: 'conditional-consequence',
  title: 'Carry the condition into the next lines',
  teaching: ['The next two verse lines give the judgment: “it would not be appropriate for me, since my life is just the same.”', 'Keep this conclusion attached to the preceding “if I were to be disgusted”.'],
  studyNotes: [
   'The line break does not make the condition a complete independent claim. The first pair of lines supplies the hypothetical situation, and the second supplies its assessment.',
   'This question asks about the relationship of the clauses. It does not require deriving the internal formation of patirūpassa from its spelling.'
  ],
  table: {caption: 'Follow the verse across the line break', columns: ['Passage', 'Job in the sentence'], rows: [['AN 5.57:13.1–13.2', 'The hypothetical reaction'], ['AN 5.57:13.3–13.4', 'Its assessment and the stated reason']]},
  question: 'How does this passage relate to the preceding if-clause?',
  prompt: consequence,
  promptLanguage: 'pi',
  choices: ['It judges that reaction inappropriate for the speaker', 'It reports that the reaction certainly happened', 'It changes the subject to a different person’s future action'],
  answer: 'It judges that reaction inappropriate for the speaker',
  explanation: 'The consequence is “it would not be appropriate for me”. The stated reason concerns the speaker’s own similar circumstances. Read the condition and its assessment together.',
  sourceSegment: 'an5.57:13.3-4',
  sources: [source('an5.57:13.1-2'), source('an5.57:13.3-4')]
 }, {
  id: 'conditional-supposed-scene',
  title: 'Recognise a possibility without ce',
  teaching: ['MN 19 introduces a hypothetical cowherd with Seyyathāpi, rendered “Suppose”. Rakkheyya is third-person singular optative.', 'Here Sujato renders the cowherd’s task as “must take care of the cattle”.'],
  studyNotes: ['A conditional particle is not required in every hypothetical scene. The opening “Suppose” and the optative belong together here. The sentence is setting up a comparison, not reporting an identified cowherd’s completed action.'],
  examples: [{pali: 'gopālako gāvo rakkheyya', meaning: 'A cowherd would guard, or must look after, the cattle.', note: 'EBS contextual gloss within the supposed scene in MN 19:7.1.'}],
  question: 'What does rakkheyya express in this scene?',
  prompt: 'gopālako gāvo rakkheyya',
  promptLanguage: 'pi',
  choices: ['The Buddha’s report that he already guarded these cattle', 'What a cowherd would do in the supposed situation', 'A statement that all the cattle are speaking'],
  answer: 'What a cowherd would do in the supposed situation',
  explanation: 'The optative belongs to the hypothetical cowherd scene introduced by Seyyathāpi. Gopālako is the subject and gāvo the cattle being guarded.',
  sourceSegment: 'mn19:7.1',
  sources: [source('mn19:7.1')]
 }]
}, {
 id: 'pali-absolutives',
 version: 1,
 kind: 'language',
 title: 'Connect an action with what follows',
 shortTitle: 'Absolutives and participles',
 goal: 'Distinguish an absolutive from an agreeing participle, and read its relationship to the surrounding action.',
 completionText: 'You have compared an accomplished action with a participial description and a repeated action used as a method.',
 reference: 'AN 5.57 · 14.1–14.2',
 sourceSegment: 'an5.57:14.1-2',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#14.1',
 readerUrl: '?reading=an5.57:14.1-2#read',
 pali: verseAction,
 translation: 'Living in such a way, I understood the truth without attachments.',
 translationCredit: credit,
 sourceNote: 'Two opening lines of a verse that continues afterward. Sujato uses a finite English verb for ñatvā. The following Pāli verse contains forms whose derivation is not assessed here.',
 sources: [source('an5.57:14.1-2'), source('mn19:2.2')],
 recap: [
  'Ñatvā presents understanding as accomplished in the larger verse.',
  'Viharanto is an agreeing participle; ñatvā is an indeclinable action form.',
  'Read the whole construction: repeated katvā in MN 19 conveys a method of continual dividing.'
 ],
 steps: [{
  id: 'absolutive-accomplished-action',
  title: 'Recognise “having understood”',
  teaching: ['Ñatvā is an absolutive: “having understood”. Here it presents understanding as an action already accomplished.', 'Sujato expresses it with the English finite verb “I understood”.'],
  studyNotes: [
   'An absolutive is an indeclinable verb form: it does not take the case-and-number agreement of a participle such as viharanto. The relation between its action and the surrounding statement still has to be read in context.',
   '“Having understood” helps expose the Pāli construction. It is an EBS grammatical gloss, not a replacement for Sujato’s published English rendering of the verse.'
  ],
  question: 'Which description fits ñatvā in this verse?',
  prompt: 'ñatvā dhammaṁ nirūpadhiṁ',
  promptLanguage: 'pi',
  choices: ['A future promise to understand', 'An address to someone called Understanding', 'Understanding presented as accomplished'],
  answer: 'Understanding presented as accomplished',
  explanation: 'Ñatvā is the absolutive, “having understood”. It presents the action as accomplished in the larger verse; it is not a first-person future or a noun of address.',
  sourceSegment: 'an5.57:14.1-2',
  sources: [source('an5.57:14.1-2')]
 }, {
  id: 'absolutive-object',
  title: 'Keep the action’s object attached',
  teaching: ['Dhammaṁ is what is understood. Nirūpadhiṁ qualifies it and shares its accusative singular form.', 'The absolutive can have its own object even though it is not the sentence’s finite verb.'],
  studyNotes: ['Do not treat every word near the action form as describing the speaker. The two accusative forms belong together: dhammaṁ is the object, and nirūpadhiṁ describes it. The English renders the phrase as “the truth without attachments”.'],
  table: {caption: 'Follow the object within this phrase', columns: ['Source form', 'Job here'], rows: [['ñatvā', 'Having understood'], ['dhammaṁ', 'What is understood'], ['nirūpadhiṁ', 'Qualifies dhammaṁ']], paliColumns: [0]},
  question: 'What is the object of ñatvā here?',
  prompt: 'ñatvā dhammaṁ nirūpadhiṁ',
  promptLanguage: 'pi',
  choices: ['Dhammaṁ, qualified by nirūpadhiṁ', 'The speaker, named by Sohaṁ', 'Viharanto, the person being addressed'],
  answer: 'Dhammaṁ, qualified by nirūpadhiṁ',
  explanation: 'Dhammaṁ is the accusative object of understanding. Nirūpadhiṁ agrees with and qualifies it. Sohaṁ and viharanto belong to the description of the speaker in the preceding words.',
  sourceSegment: 'an5.57:14.1-2',
  sources: [source('an5.57:14.1-2')]
 }, {
  id: 'absolutive-participle-contrast',
  title: 'Compare the two verb-based forms',
  teaching: ['Viharanto, “living”, is a nominative singular present participle describing the speaker.', 'Ñatvā, “having understood”, supplies an action without taking that agreement ending.'],
  studyNotes: ['The English translation gives “Living in such a way, I understood …”. The two English expressions reflect different Pāli constructions. Identify the agreeing description and the accomplished action before trying to reproduce English word order.'],
  examples: [{pali: 'Sohaṁ evaṁ viharanto', meaning: 'I, living in this way', note: 'EBS contextual gloss. Viharanto describes the speaker.'}, {pali: 'ñatvā dhammaṁ nirūpadhiṁ', meaning: 'having understood the truth without attachments', note: 'EBS grammatical gloss of the following action phrase.'}],
  question: 'Which form agrees with the speaker as a nominative singular participle?',
  prompt: verseAction,
  promptLanguage: 'pi',
  choices: ['ñatvā', 'viharanto', 'dhammaṁ'],
  answer: 'viharanto',
  explanation: 'Viharanto is the present participle describing the “I” in Sohaṁ. Ñatvā is the absolutive, and dhammaṁ is the object of understanding.',
  sourceSegment: 'an5.57:14.1-2',
  sources: [source('an5.57:14.1-2')]
 }, {
  id: 'absolutive-repeated-method',
  title: 'Avoid a mechanical “first, then” reading',
  teaching: ['In MN 19, dvidhā katvā is repeated. The passage describes continually dividing thoughts into two classes as a way of meditating.', 'An absolutive’s relationship to the other action is not always exhausted by inserting “then”.'],
  studyNotes: [
   'Katvā is the absolutive of making or doing, and dvidhā means “in two”. In this construction the repetition matters: Sujato renders the repeated action as “by continually dividing”.',
   'Compare ñatvā in the verse. Both are absolutives, but a useful reading must preserve the particular relationship expressed in each passage rather than imposing the same English sequence on both.'
  ],
  question: 'What does the repeated dvidhā katvā contribute here?',
  prompt: proposal,
  promptLanguage: 'pi',
  choices: ['A report that two different people are meditating', 'A command for the listeners to stop thinking', 'Continual dividing as the method under consideration'],
  answer: 'Continual dividing as the method under consideration',
  explanation: 'The repeated absolutive expresses continual division into two classes within the proposed way of meditating. Reading only “first I divided once, then …” would lose the repeated method conveyed here.',
  sourceSegment: 'mn19:2.2',
  sources: [source('mn19:2.2')]
 }]
}, {
 id: 'pali-passive',
 version: 1,
 kind: 'language',
 title: 'Follow the subject through active and passive clauses',
 shortTitle: 'Active and passive',
 goal: 'Distinguish the grammatical subject from the person performing an action, using the whole clause.',
 completionText: 'You have checked the role of the mind in two constructions and separated two plural clauses.',
 reference: 'MN 19 · 8.9',
 sourceSegment: 'mn19:8.9',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#8.9',
 readerUrl: '?reading=mn19:8.9#read',
 pali: tiredMind,
 translation: 'And when the body is tired, the mind is stressed.',
 translationCredit: credit,
 sourceNote: 'One sentence from the discussion of thinking for too long in MN 19. The comparison with AN 5.57 concerns grammatical voice and clause structure.',
 sources: [source('mn19:8.9'), source('mn19:8.11'), source('an5.57:11.5')],
 recap: [
  'A passive clause can make the thing affected its grammatical subject.',
  'Cittaṁ can be nominative or accusative in these examples; the spelling alone does not settle its role.',
  'Keep the fetters and the underlying tendencies with their respective verbs in AN 5.57.'
 ],
 steps: [{
  id: 'passive-affected-subject',
  title: 'Find what undergoes the event',
  teaching: ['Ūhaññeyya is a passive optative: “would be stressed”. Cittaṁ, the mind, is its nominative singular subject.', 'Kāye kilante supplies the circumstance, “when the body is tired”.'],
  studyNotes: [
   'A grammatical subject need not be an agent performing an action. Here the mind is what would be stressed, and the body belongs to the preceding locative construction.',
   'Sujato renders the line as “the mind is stressed” within the linked hypothetical discussion. That English wording does not change the Pāli verb’s optative form.'
  ],
  question: 'What is the grammatical subject of ūhaññeyya?',
  prompt: tiredMind,
  promptLanguage: 'pi',
  choices: ['Cittaṁ—the mind that would be stressed', 'Kāye—the body as the object being acted upon', 'An unstated plural group of speakers'],
  answer: 'Cittaṁ—the mind that would be stressed',
  explanation: 'Cittaṁ is nominative singular here and goes with the passive verb. Kāye kilante is a separate locative construction describing the circumstance.',
  sourceSegment: 'mn19:8.9',
  sources: [source('mn19:8.9')]
 }, {
  id: 'passive-active-comparison',
  title: 'Recheck the same spelling in an active clause',
  teaching: ['A later sentence has ahaṁ, “I”, with four first-person verbs. Here cittaṁ is their shared accusative object.', 'The same written form has changed role because the construction has changed.'],
  studyNotes: ['The speaker stills, settles, unifies, and immerses the mind. In this active construction, ahaṁ supplies the subject and cittaṁ the object. Compare the earlier passive clause rather than assigning a fixed role to every word ending in -ṁ.'],
  table: {caption: 'The same noun in two constructions', columns: ['Attested wording', 'Role of cittaṁ'], rows: [['cittaṁ ūhaññeyya', 'Nominative subject of a passive verb'], ['cittaṁ saṇṭhapemi', 'Accusative object of a first-person verb']], paliColumns: [0]},
  question: 'How does cittaṁ function in this sentence?',
  prompt: settlingMind,
  promptLanguage: 'pi',
  choices: ['It is the person who speaks to the mendicants', 'It is the shared object of the speaker’s actions', 'It is a locative phrase meaning “in the mind”'],
  answer: 'It is the shared object of the speaker’s actions',
  explanation: 'Ahaṁ is the subject of the first-person verbs. Cittaṁ is the mind being stilled, settled, unified, and immersed. Here it is accusative, unlike cittaṁ in the preceding passive example.',
  sourceSegment: 'mn19:8.11',
  sources: [source('mn19:8.9'), source('mn19:8.11')]
 }, {
  id: 'passive-plural-subject',
  title: 'Recognise a plural passive',
  teaching: ['Pahīyanti means “are given up” here. Its plural subject is saṁyojanāni, the fetters.', 'The Pāli presents the fetters as what is given up, rather than as an agent giving something else up.'],
  studyNotes: ['Saṁyojanāni is neuter nominative plural, and pahīyanti is a third-person plural passive. Sujato uses the active English wording “they give up the fetters”; compare the conveyed event without copying the English subject back into the Pāli analysis.'],
  examples: [{pali: 'saṁyojanāni sabbaso pahīyanti', meaning: 'the fetters are completely given up', note: 'EBS grammatical gloss of the passive clause in AN 5.57:11.5.'}],
  question: 'What is the subject of pahīyanti in this clause?',
  prompt: 'saṁyojanāni sabbaso pahīyanti',
  promptLanguage: 'pi',
  choices: ['The path as an object being cultivated', 'The practitioner as an explicitly named agent', 'The fetters as the things being given up'],
  answer: 'The fetters as the things being given up',
  explanation: 'Saṁyojanāni is nominative plural and is the subject of the passive pahīyanti. It does not mean that the fetters themselves perform the act of giving up.',
  sourceSegment: 'an5.57:11.5',
  sources: [source('an5.57:11.5')]
 }, {
  id: 'passive-separate-clauses',
  title: 'Give each clause its own subject',
  teaching: ['After the passive clause comes anusayā byantīhontīti: the underlying tendencies come to an end.', 'Do not make anusayā an object of pahīyanti. It belongs with the following plural verb.'],
  studyNotes: [
   'The preceding genitive participles describe the person cultivating the path. Then the sentence has two main subject–verb groups: the fetters are given up, and the underlying tendencies come to an end.',
   'The final spelling byantīhontīti includes the quotation marker. Keep it in the source; the marker does not make the second noun an object of the first verb.'
  ],
  question: 'Which reading keeps the two main clauses distinct?',
  prompt: givingUp,
  promptLanguage: 'pi',
  choices: ['The fetters are given up; the underlying tendencies come to an end', 'The fetters give up the underlying tendencies', 'The path is the plural subject of both main verbs'],
  answer: 'The fetters are given up; the underlying tendencies come to an end',
  explanation: 'Saṁyojanāni goes with pahīyanti, while anusayā goes with byantīhontīti. The person and path in the opening participial construction do not replace these two main subjects.',
  sourceSegment: 'an5.57:11.5',
  sources: [source('an5.57:11.5')]
 }]
}, {
 id: 'pali-clause-workshop',
 version: 1,
 kind: 'language',
 title: 'Map a sentence with several clauses',
 shortTitle: 'Clause workshop',
 goal: 'Track a condition, related actions, and a change of subject through one complete attested sentence.',
 completionText: 'You have parsed the conditional opening, its shared actor, the contrasting actions, and the final subject.',
 reference: 'MN 19 · 6.2',
 sourceSegment: 'mn19:6.2',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#6.2',
 readerUrl: '?reading=mn19:6.2#read',
 pali: thoughtSequence,
 translation: 'If they often think about and consider sensual thoughts, they’ve given up the thought of renunciation to cultivate sensual thought. Their mind inclines to sensual thoughts.',
 translationCredit: credit,
 sourceNote: 'The complete MN 19:6.2 wording. This sentence describes a conditional pattern of thought; the questions concern how its participants and clauses are expressed.',
 sources: [source('mn19:6.2')],
 recap: [
  'The joined ce introduces the condition in the opening.',
  'Bhikkhu is the singular participant; bhikkhave is the address to the audience.',
  'The final cittaṁ is a new grammatical subject: the person’s mind inclines.'
 ],
 steps: [{
  id: 'workshop-clause-condition',
  title: 'Mark the conditional opening',
  teaching: ['Read for connections before translating every word. The joined ce in Kāmavitakkañce introduces the condition.', 'The first pair of verbs describes frequent thinking and considering. The sentence then continues with related actions and a final inclination.'],
  studyNotes: ['Separate the long sentence into manageable groups without changing its wording. A condition marker, a pair of finite verbs, and the later change of subject offer more reliable boundaries than guessing from the length of a phrase.'],
  question: 'What job does the opening through anuvicāreti perform?',
  prompt: 'Kāmavitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti,',
  promptLanguage: 'pi',
  choices: ['It gives the final result and ends the sentence', 'It states the condition of frequent thinking and considering', 'It quotes a reply by the mendicants'],
  answer: 'It states the condition of frequent thinking and considering',
  explanation: 'Ce supplies “if”. The first pair of verbs gives the conditioned activity; the following clauses continue the description rather than starting an unrelated story.',
  sourceSegment: 'mn19:6.2',
  sources: [source('mn19:6.2')]
 }, {
  id: 'workshop-clause-actor',
  title: 'Distinguish the participant from the audience',
  teaching: ['Bhikkhave is the direct address, while bhikkhu is nominative singular.', 'The singular participant is the one who thinks about and considers the thought.'],
  studyNotes: ['The Buddha addresses the mendicants while describing a mendicant in a conditional situation. The vocative audience and the nominative participant have related word forms but different jobs in this clause.'],
  question: 'Who performs the thinking and considering described here?',
  prompt: 'bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti',
  promptLanguage: 'pi',
  choices: ['The thought itself', 'The audience simply because it is being addressed', 'The mendicant expressed by bhikkhu'],
  answer: 'The mendicant expressed by bhikkhu',
  explanation: 'Bhikkhu is the nominative singular subject of the thinking and considering. Bhikkhave is a vocative address to the listeners and is not the subject of those verbs.',
  sourceSegment: 'mn19:6.2',
  sources: [source('mn19:6.2')]
 }, {
  id: 'workshop-clause-contrasting-actions',
  title: 'Keep each object with its verb',
  teaching: ['Pahāsi describes giving up; bahulamakāsi describes making something frequent or cultivating it.', 'The objects distinguish which kind of thought belongs with each action.'],
  studyNotes: ['In the reviewed analysis both verbal expressions contain third-person singular past forms. Their objects are different: one is nekkhammavitakkaṁ, the other kāmavitakkaṁ. Follow that contrast rather than making both verbs act on the nearest repeated noun.'],
  examples: [{pali: 'pahāsi nekkhammavitakkaṁ', meaning: 'has given up the thought of renunciation', note: 'EBS contextual gloss of the first action and its object.'}, {pali: 'kāmavitakkaṁ bahulamakāsi', meaning: 'has cultivated sensual thought', note: 'EBS contextual gloss of the contrasting action and its object.'}],
  question: 'Which pairing preserves the objects of the two actions?',
  prompt: 'pahāsi nekkhammavitakkaṁ, kāmavitakkaṁ bahulamakāsi',
  promptLanguage: 'pi',
  choices: ['Giving up the thought of renunciation and cultivating sensual thought', 'Giving up sensual thought and cultivating the thought of renunciation', 'Giving up both kinds of thought without cultivating either'],
  answer: 'Giving up the thought of renunciation and cultivating sensual thought',
  explanation: 'Nekkhammavitakkaṁ is the object of pahāsi; kāmavitakkaṁ belongs with bahulamakāsi. This is the contrast described within the conditional sentence.',
  sourceSegment: 'mn19:6.2',
  sources: [source('mn19:6.2')]
 }, {
  id: 'workshop-clause-subject-change',
  title: 'Notice the final change of subject',
  teaching: ['At the end, cittaṁ is the neuter nominative subject of namati, “inclines”.', 'Kāmavitakkāya gives the direction of that inclination. The person is now referred to by tassa, “of that person”.'],
  studyNotes: ['The main participant need not remain the grammatical subject throughout a long sentence. Here the wording moves from the mendicant’s actions to that person’s mind. An ending in -ṁ is not sufficient reason to call cittaṁ an object.'],
  table: {caption: 'The final clause', columns: ['Source wording', 'Function here'], rows: [['tassa', 'Of that person'], ['kāmavitakkāya', 'Toward sensual thought'], ['cittaṁ namati', 'The mind inclines']], paliColumns: [0]},
  question: 'What is the subject of the final verb namati?',
  prompt: 'tassa taṁ kāmavitakkāya cittaṁ namati.',
  promptLanguage: 'pi',
  choices: ['Kāmavitakkāya, because it names the direction', 'Cittaṁ, the person’s mind', 'Bhikkhave, the people being addressed'],
  answer: 'Cittaṁ, the person’s mind',
  explanation: 'Cittaṁ is nominative singular and is what inclines. Kāmavitakkāya is dative here, indicating the direction. Tassa relates the mind to the person described earlier.',
  sourceSegment: 'mn19:6.2',
  sources: [source('mn19:6.2')]
 }]
}, {
 id: 'pali-translation-workshop',
 version: 1,
 kind: 'language',
 title: 'Compare a translation with its Pāli wording',
 shortTitle: 'Translation workshop',
 goal: 'Recognise changes of word order, implicit relationships, pronoun choices, and compressed repetition.',
 completionText: 'You have checked how an English rendering can preserve a passage without mapping every word separately.',
 reference: 'MN 19 · 1.5',
 sourceSegment: 'mn19:1.5',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.5',
 readerUrl: '?reading=mn19:1.5#read',
 pali: reply,
 translation: '“Venerable sir,” they replied.',
 translationCredit: credit,
 sourceNote: 'The opening reply provides the first comparison. Other questions use the exact cited passages, including an English sentence spread across repeated MN 19 segments.',
 sources: [source('mn19:1.5'), source('mn19:1.6'), source('an5.57:11.4'), source('mn19:8.5'), source('mn19:8.6'), source('mn19:8.7')],
 recap: [
  'English order can differ from the order inside a joined Pāli expression.',
  'A recipient or repeated noun can be implicit or represented by a pronoun.',
  'Check neighboring segments when the translator compresses repeated wording.'
 ],
 steps: [{
  id: 'workshop-translation-order',
  title: 'Read the components before English order',
  teaching: ['Etadavoca contains “this” followed by “said”. Sujato renders the clause as “The Buddha said this:”.', 'The object follows the English verb even though its component precedes the Pāli verb.'],
  studyNotes: ['The reviewed analysis separates etad + avoca. This explains the clause without changing its source spelling. An English sequence that follows the Pāli components mechanically would obscure the ordinary English construction.'],
  examples: [{pali: 'Bhagavā etadavoca:', meaning: 'The Buddha said this:', note: 'Bhikkhu Sujato’s rendering of MN 19:1.6. The English reverses the order of the components inside etadavoca.'}],
  question: 'Which comparison correctly identifies the change of order?',
  prompt: 'Bhagavā etadavoca:',
  promptLanguage: 'pi',
  choices: ['The Buddha changes from subject in Pāli to object in English', 'The English omits the act of speaking entirely', 'The “this” component precedes “said” in Pāli but follows it in English'],
  answer: 'The “this” component precedes “said” in Pāli but follows it in English',
  explanation: 'Etad is the object and avoca the verb within etadavoca. “Said this” expresses those same jobs in English order; bhagavā remains the subject.',
  sourceSegment: 'mn19:1.6',
  sources: [source('mn19:1.6')]
 }, {
  id: 'workshop-translation-recipient',
  title: 'Notice a relationship left implicit',
  teaching: ['Bhagavato makes the recipient of the reply explicit: to the Buddha.', 'The English “they replied” leaves that recipient to the surrounding exchange.'],
  studyNotes: ['An implicit relationship has not necessarily been lost from the reader’s understanding. The preceding address establishes who is speaking to whom. Use that context, while still recognising the extra explicit wording in the Pāli.'],
  question: 'Which relationship is explicit in the Pāli but implicit in this English reply?',
  prompt: reply,
  promptLanguage: 'pi',
  choices: ['The reply is directed to the Buddha', 'The reply takes place in the future', 'The speaker is a single unnamed person'],
  answer: 'The reply is directed to the Buddha',
  explanation: 'Bhagavato supplies the recipient, “to the Buddha”. Sujato’s reply sentence relies on the surrounding exchange for that relationship.',
  sourceSegment: 'mn19:1.5',
  sources: [source('mn19:1.5')]
 }, {
  id: 'workshop-translation-pronoun',
  title: 'Recover the noun behind “it”',
  teaching: ['The Pāli names taṁ maggaṁ, “that path”, as the object of three verbs.', 'Sujato writes “They cultivate, develop, and make much of it.” The English pronoun avoids repeating the path named just before.'],
  studyNotes: [
   'The shared object belongs with all three actions: āsevati, bhāveti, and bahulīkaroti. Do not assign “it” to only the final verb or mistake the path for the person carrying out the actions.',
   'The Pāli subject and verbs are singular here. English “they” can refer to the same person without requiring plural Pāli verb forms.'
  ],
  question: 'What does the English “it” represent in this sentence?',
  prompt: 'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',
  promptLanguage: 'pi',
  choices: ['Only the verb bahulīkaroti', 'Taṁ maggaṁ, the object shared by the three verbs', 'So, the person performing the actions'],
  answer: 'Taṁ maggaṁ, the object shared by the three verbs',
  explanation: 'Taṁ maggaṁ is the path cultivated, developed, and made much of. English “it” resumes that same path rather than introducing a different object.',
  sourceSegment: 'an5.57:11.4',
  sources: [source('an5.57:11.4')]
 }, {
  id: 'workshop-translation-compression',
  title: 'Read past an abbreviated English segment',
  teaching: ['The Pāli at MN 19:8.5 contains the whole conditional sentence. The English begins it here and completes the repeated pattern in 8.7.', 'Use the neighboring segments before deciding that a Pāli phrase lacks an English counterpart.'],
  studyNotes: [
   'The night, day, and night-and-day versions each contain the Pāli main clause. Sujato expresses that main clause once, at 8.7, after the three English time expressions.',
   'A segment boundary is an editorial aid, not a promise of one-to-one translation. Preserve the Pāli repetitions and identify where the English renders their shared content.'
  ],
  examples: [{pali: 'neva tatonidānaṁ bhayaṁ samanupassāmi', meaning: 'I see no danger from that cause.', note: 'EBS contextual gloss. This clause occurs in MN 19:8.5–8.7; Sujato gives its English rendering at 8.7.'}],
  question: 'What should you do before aligning the rest of the Pāli at 8.5?',
  prompt: 'If I were to keep on thinking and considering this all night …',
  promptLanguage: 'en',
  choices: ['Delete the repeated Pāli clauses', 'Treat the ellipsis as a translation of each remaining word', 'Read 8.6–8.7 and locate the English continuation'],
  answer: 'Read 8.6–8.7 and locate the English continuation',
  explanation: 'The translation continues through the next two segments. Its “I see no danger that would come from that” appears at 8.7, while the corresponding Pāli main clause is already present at 8.5.',
  sourceSegment: 'mn19:8.5',
  sources: [source('mn19:8.5'), source('mn19:8.6'), source('mn19:8.7')]
 }]
}, {
 id: 'pali-reading-checkpoint',
 version: 1,
 kind: 'language',
 title: 'Apply your reading method to different passages',
 shortTitle: 'Reading checkpoint',
 goal: 'Apply clause, case, mood, and voice distinctions before opening the explanation.',
 completionText: 'You have checked four additional readings. Use the feedback to choose which constructions to revisit next.',
 reference: 'AN 5.57 · 15.3–15.4',
 sourceSegment: 'an5.57:15.3-4',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#15.3',
 readerUrl: '?reading=an5.57:15.3-4#read',
 pali: zeal,
 translation: 'Zeal sprang up in me as I looked to extinguishment.',
 translationCredit: credit,
 sourceNote: 'The checkpoint uses four attested excerpts. The short teaching supplies a reading strategy; the answer explanations supply the passage-specific analysis. Completion records this practice, not mastery of all Pāli.',
 sources: [source('an5.57:15.3-4'), source('mn19:25.2'), source('an5.57:11.2'), source('mn19:23.2')],
 recap: [
  'Separate the main subject and finite verb from surrounding participial phrases.',
  'Compare person and number across linked clauses rather than assigning one pattern to every word.',
  'Use the construction to distinguish identical-looking nominative and accusative forms.'
 ],
 steps: [{
  id: 'checkpoint-main-subject',
  title: 'Locate the event and its subject',
  teaching: ['First identify the finite verb. Then compare the surrounding noun forms and keep the participial phrase separate.', 'Choose an analysis before opening the explanation.'],
  studyNotes: ['A word’s English gloss alone does not determine its grammatical role. Check the form and the clause it belongs to; a person described by a participle need not be the subject of the main verb.'],
  question: 'Which word is the grammatical subject of ahu here?',
  prompt: zeal,
  promptLanguage: 'pi',
  choices: ['ussāho — zeal', 'me — for me', 'Nibbānaṁ — extinguishment'],
  answer: 'ussāho — zeal',
  explanation: 'Ussāho is nominative singular and is what arose. Abhipassato is a genitive participle describing the speaker; Nibbānaṁ is its object. The main event and the surrounding activity have different grammatical structures.',
  sourceSegment: 'an5.57:15.3-4',
  sources: [source('an5.57:15.3-4')]
 }, {
  id: 'checkpoint-finite-verb',
  title: 'Distinguish the finite verb from a related form',
  teaching: ['Look for the form that carries the clause’s person and mood. A nearby verb-derived expression may have a different job.', 'Use the patterns you have met, while keeping the new sentence intact.'],
  studyNotes: ['Compare an inflected verb with an absolutive rather than treating every action-related word as a separate finite clause. The subject can also be a collective noun even when its English meaning includes several animals.'],
  question: 'Which word is the finite verb of this sentence?',
  prompt: 'Tamenaṁ mahāmigasaṅgho upanissāya vihareyya.',
  promptLanguage: 'pi',
  choices: ['upanissāya', 'vihareyya', 'mahāmigasaṅgho'],
  answer: 'vihareyya',
  explanation: 'Vihareyya is a third-person singular optative, “would dwell”, with the herd as subject. Upanissāya is an absolutive expressing proximity or dependence here. The preceding sentence has introduced the marsh referred to by Tamenaṁ.',
  sourceSegment: 'mn19:25.2',
  sources: [source('mn19:25.2')]
 }, {
  id: 'checkpoint-relative-number',
  title: 'Track number across the linked clauses',
  teaching: ['Compare the verb endings and the relative–correlative link. Check which participants have changed number.', 'A plural participant does not make every noun or pronoun in the sentence plural.'],
  studyNotes: ['Keep the two questions separate: what links the clauses, and who performs the actions. A repeated noun can keep its own grammatical number while the actor changes from one person to several.'],
  question: 'How does this wording differ from the earlier first-person reflection?',
  prompt: 'yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī’ti.',
  promptLanguage: 'pi',
  choices: ['The deeds become the plural speakers', 'The future verbs become reports of completed past actions', 'The actors and heirs are plural; the deed remains the shared reference'],
  answer: 'The actors and heirs are plural; the deed remains the shared reference',
  explanation: 'Karissanti and bhavissantī are third-person plural futures, and dāyādā is plural. Yaṁ kammaṁ still introduces the deed resumed by tassa. The final long ī and quotation marker are retained from this source.',
  sourceSegment: 'an5.57:11.2',
  sources: [source('an5.57:11.2')]
 }, {
  id: 'checkpoint-passive-transfer',
  title: 'Resolve a familiar-looking noun from its construction',
  teaching: ['Use the verb’s voice and the surrounding phrases to identify the main subject.', 'Do not assign a case solely from an ending that can serve more than one role.'],
  studyNotes: ['Separate the person described by the opening participles from the main clause. Check which noun undergoes the event before deciding whether it functions as an object or as a passive subject.'],
  question: 'What role does cittaṁ have in this excerpt?',
  prompt: 'Tassa me evaṁ jānato evaṁ passato kāmāsavāpi cittaṁ vimuccittha',
  promptLanguage: 'pi',
  choices: ['Subject: the mind was freed', 'Object of an active verb: the speaker freed the mind', 'Location: in the mind'],
  answer: 'Subject: the mind was freed',
  explanation: 'Cittaṁ is neuter nominative singular, the subject of the passive aorist vimuccittha. Jānato and passato are genitive participles describing the speaker. Kāmāsavāpi supplies what the mind was freed from in this clause.',
  sourceSegment: 'mn19:23.2',
  sources: [source('mn19:23.2')]
 }]
}];
