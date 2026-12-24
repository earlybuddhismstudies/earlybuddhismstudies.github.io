// EBS language teaching based on reviewed passage-specific reading notes.
// Examples checked against SuttaCentral Bilara's published branch:
// MN 19 Pāli a2ba4fe312fee317c6ac433aefb6d19ee1160226;
// MN 19 Sujato English 315ea50f791636c19719fb23aad68e88510a4bb1;
// AN 5.57 Pāli 3168502b2f9d1f0ce7a6d6249b4396f4bce51191;
// AN 5.57 Sujato English 57f3519de85410d441eabe32a61b9f92d0bd7ef3.
// https://github.com/suttacentral/bilara-data/tree/published
// Roman spelling explanations also follow the existing EBS alphabet guide.
// Component splits and short glosses are EBS explanations, not substituted
// source text or additional translations attributed to Bhikkhu Sujato.

const credit = 'English translation by Bhikkhu Sujato · SuttaCentral · CC0.';
const source = (segment, note = 'Language analysis follows the EBS reviewed reading notes for this passage.') => {
 const [text, part] = segment.split(':');
 return {
  label: `${text.startsWith('mn') ? 'MN ' + text.slice(2) : 'AN ' + text.slice(2)} · ${part}`,
  url: `https://suttacentral.net/${text}/en/sujato#${part.split('-')[0]}`,
  note
 };
};
const alphabet = section => ({
 label: 'EBS alphabet guide',
 url: `/pali/alphabet.html#${section}`,
 note: 'Practical conventions for reading Roman-script Pāli; not a reconstruction of the Buddha’s accent.'
});

const relativePali = 'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī';
const relativeEnglish = 'I shall be the heir of whatever deeds I do, whether good or bad.';
const participlePali = 'Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino pahitattassa viharato uppajjati kāmavitakko.';
const participleEnglish = 'Then, as I meditated—diligent, keen, and resolute—a sensual thought arose.';

export const languageLessons = [{
 id: 'pali-sounds',
 version: 1,
 kind: 'language',
 title: 'Read the spelling',
 shortTitle: 'Spelling and sounds',
 goal: 'Notice vowel length, the nasal sign, aspiration, and doubled consonants in real words.',
 completionText: 'You have checked the spelling features used in the next reading lessons.',
 reference: 'MN 19 · 1.1',
 sourceSegment: 'mn19:1.1',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.1',
 readerUrl: '?reading=mn19:1.1#read',
 pali: 'Evaṁ me sutaṁ—',
 translation: 'So I have heard.',
 translationCredit: credit,
 sourceNote: 'The opening formula of MN 19, with word examples from MN 19 and AN 5.57. The spelling explanations concern the Roman letters used in these editions.',
 sources: [source('mn19:1.1'), source('mn19:1.2'), source('an5.57:1.8-9'), alphabet('alphabet')],
 recap: [
  'The line in ā marks a long vowel; it does not mark stress.',
  'The nasal sign ṁ is also written ṃ in other Roman-script editions.',
  'Keep bh distinct from b, and doubled mm distinct from a single m.'
 ],
 steps: [{
  id: 'sounds-long-vowel',
  title: 'Notice a long vowel',
  teaching: ['The line above ā is a macron. It marks a long a, while a is short.', 'In bhagavā, only the final vowel has this line.'],
  question: 'Which vowel is marked as long?',
  prompt: 'bhagavā',
  promptLanguage: 'pi',
  choices: ['The final ā', 'The first a', 'The middle a'],
  answer: 'The final ā',
  explanation: 'The final ā is written long. The macron marks vowel length, not extra stress.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2'), alphabet('vowels')]
 }, {
  id: 'sounds-nasal-sign',
  title: 'Recognise the nasal sign',
  teaching: ['The final ṁ is a nasal sign. Some editions write the same sign as ṃ, with the dot below.', 'Keep the spelling of the source you are reading.'],
  question: 'Which part of Evaṁ is the nasal sign?',
  prompt: 'Evaṁ',
  promptLanguage: 'pi',
  choices: ['The final ṁ', 'The initial E', 'The letter v'],
  answer: 'The final ṁ',
  explanation: 'The final ṁ marks the nasal ending here. Both ṁ and ṃ occur in Roman-script Pāli editions.',
  sourceSegment: 'mn19:1.1',
  sources: [source('mn19:1.1'), alphabet('other')]
 }, {
  id: 'sounds-aspiration',
  title: 'Read bh together',
  teaching: ['At the start of bhagavā, bh writes one aspirated consonant: b with a breathy release.', 'Read this pair together; the h does not start a separate syllable.'],
  question: 'What does the opening bh represent?',
  prompt: 'bhagavā',
  promptLanguage: 'pi',
  choices: ['B with a breathy release', 'Two separate syllables', 'An ordinary b with a silent h'],
  answer: 'B with a breathy release',
  explanation: 'Here bh is the aspirated partner of b. This description concerns the consonant spelling bh, not every h in a word.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2'), alphabet('consonants')]
 }, {
  id: 'sounds-double-consonant',
  title: 'Keep a doubled consonant',
  teaching: ['In kammaṁ, the middle mm is doubled. Give the consonant more duration instead of lengthening the preceding a.', 'The final ṁ is the nasal sign you have just met.'],
  question: 'Which consonant is doubled in the middle?',
  prompt: 'kammaṁ',
  promptLanguage: 'pi',
  choices: ['mm', 'kk', 'ṁṁ'],
  answer: 'mm',
  explanation: 'The spelling has two ordinary m letters in the middle. Preserve that double consonant and the distinct nasal sign at the end.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9'), alphabet('reading')]
 }]
}, {
 id: 'pali-sentence',
 version: 1,
 kind: 'language',
 title: 'Find the shape of a sentence',
 shortTitle: 'A simple sentence',
 goal: 'Find what happens, who does it, and where, without translating every word separately.',
 completionText: 'You can identify the verb, the subject, and the place in this opening clause.',
 reference: 'MN 19 · 1.2',
 sourceSegment: 'mn19:1.2',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.2',
 readerUrl: '?reading=mn19:1.2#read',
 pali: 'bhagavā sāvatthiyaṁ viharati',
 translation: 'the Buddha was staying near Sāvatthī',
 translationCredit: credit,
 sourceNote: 'Clause excerpt from the opening of MN 19. The full sentence also gives the time and the particular monastery.',
 sources: [source('mn19:1.2')],
 recap: [
  'Viharati supplies the action or state: staying.',
  'Bhagavā is the subject: the person who is staying.',
  'Sāvatthiyaṁ gives the place. English arranges these parts differently.'
 ],
 steps: [{
  id: 'sentence-find-verb',
  title: 'Find what happens',
  teaching: ['A verb tells us an action or state. Here viharati means “stays” or “dwells”.', 'Sujato uses “was staying” when translating this narrative.'],
  question: 'What job does viharati do?',
  prompt: 'viharati',
  promptLanguage: 'pi',
  choices: ['It tells us about staying', 'It names a person', 'It names a city'],
  answer: 'It tells us about staying',
  explanation: 'Viharati is the verb. It tells us what the person in the clause is doing.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }, {
  id: 'sentence-find-subject',
  title: 'Find who is staying',
  teaching: ['The subject is the person or thing the verb tells us about.', 'Bhagavā refers to the Buddha in this passage.'],
  question: 'Who is staying?',
  prompt: 'bhagavā sāvatthiyaṁ viharati',
  promptLanguage: 'pi',
  choices: ['The Buddha', 'Sāvatthī', 'The monastery'],
  answer: 'The Buddha',
  explanation: 'Bhagavā is the subject of viharati. The clause tells us where the Buddha was staying.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }, {
  id: 'sentence-find-place',
  title: 'Find the place',
  teaching: ['Sāvatthī is the place name. Here its form sāvatthiyaṁ supplies the location.', 'Sujato renders it as “near Sāvatthī”.'],
  question: 'What does sāvatthiyaṁ add to the clause?',
  prompt: 'sāvatthiyaṁ',
  promptLanguage: 'pi',
  choices: ['Where the Buddha was staying', 'Who was staying', 'When the Buddha will leave'],
  answer: 'Where the Buddha was staying',
  explanation: 'Sāvatthiyaṁ gives the location. The subject and the verb are supplied by the other two words.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }, {
  id: 'sentence-read-clause',
  title: 'Put the parts together',
  teaching: ['Keep the person, the place, and the verb together.', 'The English translation puts “was staying” before “near Sāvatthī”.'],
  question: 'Which reading fits this clause?',
  prompt: 'bhagavā sāvatthiyaṁ viharati',
  promptLanguage: 'pi',
  choices: ['the Buddha was staying near Sāvatthī', 'the Buddha was leaving Sāvatthī', 'Sāvatthī was visiting the Buddha'],
  answer: 'the Buddha was staying near Sāvatthī',
  explanation: 'Bhagavā supplies “the Buddha”, viharati “was staying”, and sāvatthiyaṁ “near Sāvatthī”.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }]
}, {
 id: 'pali-noun-roles',
 version: 1,
 kind: 'language',
 title: 'See what nouns are doing',
 shortTitle: 'Case and number',
 goal: 'Use noun forms and context to distinguish a subject, an object, and a place.',
 completionText: 'You have read singular and plural noun forms in their sentence roles.',
 reference: 'MN 19 · 1.3',
 sourceSegment: 'mn19:1.3',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.3',
 readerUrl: '?reading=mn19:1.3#read',
 pali: 'Tatra kho bhagavā bhikkhū āmantesi',
 translation: 'There the Buddha addressed the mendicants',
 translationCredit: credit,
 sourceNote: 'Clause excerpt from the opening exchange in MN 19. The following reply lets us compare the roles of the same word bhikkhū.',
 sources: [source('mn19:1.2'), source('mn19:1.3'), source('mn19:1.5')],
 recap: [
  'In the address, bhagavā is nominative singular and bhikkhū is accusative plural.',
  'In the reply, te bhikkhū is nominative plural. The same spelling can have a different role.',
  'Jetavane is locative singular: it gives a place.'
 ],
 steps: [{
  id: 'noun-subject-number',
  title: 'One person as subject',
  teaching: ['Case is a name for a noun’s grammatical form and its role in a phrase.', 'Here bhagavā is nominative singular: one person, the Buddha, is the subject of “addressed”.'],
  question: 'Which description fits bhagavā here?',
  prompt: 'Tatra kho bhagavā bhikkhū āmantesi',
  promptLanguage: 'pi',
  choices: ['One subject: the Buddha', 'Several people being addressed', 'The place of the conversation'],
  answer: 'One subject: the Buddha',
  explanation: 'Bhagavā is nominative singular in this clause. It names the one who addressed the mendicants.',
  sourceSegment: 'mn19:1.3',
  sources: [source('mn19:1.3')]
 }, {
  id: 'noun-object-number',
  title: 'Several people as object',
  teaching: ['An object can name who or what an action is directed toward.', 'Here bhikkhū is accusative plural: the mendicants are the people addressed.'],
  question: 'What role does bhikkhū have in this clause?',
  prompt: 'bhagavā bhikkhū āmantesi',
  promptLanguage: 'pi',
  choices: ['Plural object: the people addressed', 'Singular subject: the speaker', 'A location: where they stayed'],
  answer: 'Plural object: the people addressed',
  explanation: 'The Buddha addresses the mendicants. Bhikkhū is the plural object of āmantesi in this sentence.',
  sourceSegment: 'mn19:1.3',
  sources: [source('mn19:1.3')]
 }, {
  id: 'noun-same-spelling',
  title: 'Check the next sentence',
  teaching: ['Now the mendicants reply. Te bhikkhū, “those mendicants”, is the subject of paccassosuṁ, “replied”.', 'The spelling bhikkhū is unchanged, but here it is nominative plural. Read the surrounding sentence.'],
  question: 'What role do the mendicants have in this reply?',
  prompt: 'te bhikkhū bhagavato paccassosuṁ',
  promptLanguage: 'pi',
  choices: ['They are the plural subject', 'They are still the object of “addressed”', 'They name the location'],
  answer: 'They are the plural subject',
  explanation: 'Te bhikkhū names the people who replied. A familiar spelling does not by itself fix the case or the role in every sentence.',
  sourceSegment: 'mn19:1.5',
  sources: [source('mn19:1.3'), source('mn19:1.5')]
 }, {
  id: 'noun-location',
  title: 'Recognise a place form',
  teaching: ['The opening also gives jetavane, “in Jeta’s Grove”.', 'This is locative singular: a case form used here to express the place of the stay.'],
  question: 'What does jetavane express here?',
  prompt: 'jetavane',
  promptLanguage: 'pi',
  choices: ['A location: in Jeta’s Grove', 'A person being addressed', 'Several people replying'],
  answer: 'A location: in Jeta’s Grove',
  explanation: 'Jetavane gives a location within the sentence about where the Buddha was staying.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }]
}, {
 id: 'pali-person-tense',
 version: 1,
 kind: 'language',
 title: 'Read who and when in a verb',
 shortTitle: 'Person and tense',
 goal: 'Recognise present, past, and future forms while keeping track of who acts.',
 completionText: 'You have compared four attested verb forms and their subjects.',
 reference: 'MN 19 · 1.5',
 sourceSegment: 'mn19:1.5',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#1.5',
 readerUrl: '?reading=mn19:1.5#read',
 pali: '“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
 translation: '“Venerable sir,” they replied.',
 translationCredit: credit,
 sourceNote: 'The reply in MN 19, compared with verb forms in the opening and in AN 5.57. English tense need not reproduce the Pāli grammatical tense word for word.',
 sources: [source('mn19:1.2'), source('mn19:1.5'), source('an5.57:1.8-9')],
 recap: [
  'Viharati is present, third person singular; Sujato renders the narrative as “was staying”.',
  'Paccassosuṁ is a past form with a plural subject: “they replied”.',
  'Karissāmi and bhavissāmī are first-person singular futures in this reflection.'
 ],
 steps: [{
  id: 'verb-present-person',
  title: 'Read a present form',
  teaching: ['In viharati, the ending -ti marks third person singular: one subject, here the Buddha.', 'The Pāli form is present. English uses “was staying” because this is a narrative.'],
  question: 'Which grammatical description fits viharati here?',
  prompt: 'viharati',
  promptLanguage: 'pi',
  choices: ['Present · third person singular', 'Future · first person singular', 'Past · third person plural'],
  answer: 'Present · third person singular',
  explanation: 'Viharati is a present form with the singular subject bhagavā. The English narrative tense does not change the Pāli form.',
  sourceSegment: 'mn19:1.2',
  sources: [source('mn19:1.2')]
 }, {
  id: 'verb-past-plural',
  title: 'Read a plural past form',
  teaching: ['Paccassosuṁ is a past form, called an aorist. Its subject is te bhikkhū, “those mendicants”.', 'The verb is third person plural: they replied.'],
  question: 'Which reading keeps both the time and the person?',
  prompt: 'paccassosuṁ',
  promptLanguage: 'pi',
  choices: ['Past · they replied', 'Future · I will reply', 'Present · he replies'],
  answer: 'Past · they replied',
  explanation: 'The plural mendicants are the speakers, and paccassosuṁ describes their reply in the past.',
  sourceSegment: 'mn19:1.5',
  sources: [source('mn19:1.5')]
 }, {
  id: 'verb-future-do',
  title: 'Read “I will do”',
  teaching: ['In AN 5.57, karissāmi is a first-person singular future: “I will do”.', 'The verb itself tells us “I”; this clause does not need a separate first-person pronoun.'],
  question: 'Which reading fits this verb form?',
  prompt: 'karissāmi',
  promptLanguage: 'pi',
  choices: ['Future · I will do', 'Past · they did', 'Present · he does'],
  answer: 'Future · I will do',
  explanation: 'Karissāmi is the speaker’s future action. Sujato uses “whatever deeds I do” when translating the whole linked sentence.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }, {
  id: 'verb-future-be',
  title: 'Recognise a second future',
  teaching: ['The same passage uses bhavissāmī, “I shall be”. It too is first person singular and future.', 'The final ī is the spelling at this quotation boundary; keep it when quoting this source.'],
  question: 'Which reading fits bhavissāmī here?',
  prompt: 'bhavissāmī',
  promptLanguage: 'pi',
  choices: ['Future · I shall be', 'Past · they were', 'Present · she is'],
  answer: 'Future · I shall be',
  explanation: 'Both karissāmi and bhavissāmī refer to the same “I”. Their different verb stems express doing and being.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }]
}, {
 id: 'pali-sandhi-compounds',
 version: 1,
 kind: 'language',
 title: 'Unpack joined words',
 shortTitle: 'Sandhi and compounds',
 goal: 'Distinguish sound joining from the meaningful members of a compound.',
 completionText: 'You can look for both sound joins and compound members in an attested word.',
 reference: 'AN 5.57 · 1.3',
 sourceSegment: 'an5.57:1.3',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.3',
 readerUrl: '?reading=an5.57:1.3#read',
 pali: 'Jarādhammomhi',
 translation: 'I am liable to grow old',
 translationCredit: credit,
 sourceNote: 'Opening-word excerpt from the first reflection in AN 5.57. The component splits in this lesson explain the wording; they do not replace the source spelling.',
 sources: [source('an5.57:1.1'), source('an5.57:1.3'), source('an5.57:1.7')],
 recap: [
  'Sandhi describes sound changes at a join, as in pañca + imāni → Pañcimāni.',
  'A compound combines meaningful members, as in kamma + dāyāda, “heir to deeds”.',
  'Jarādhammomhi contains a compound and the joined verb amhi. Both kinds of analysis can apply.'
 ],
 steps: [{
  id: 'joining-these-five',
  title: 'See a sound join',
  teaching: ['Pañcimāni brings together pañca, “five”, and imāni, “these”.', 'The sounds change at the join. This kind of joining is called sandhi.'],
  question: 'Which two meanings come together here?',
  prompt: 'Pañcimāni',
  promptLanguage: 'pi',
  choices: ['Five + these', 'I + am', 'Deeds + heir'],
  answer: 'Five + these',
  explanation: 'Pañca + imāni gives Pañcimāni, “these five”, in the opening of AN 5.57.',
  sourceSegment: 'an5.57:1.1',
  sources: [source('an5.57:1.1')]
 }, {
  id: 'joining-first-person',
  title: 'Find the joined verb',
  teaching: ['Jarādhammomhi joins jarādhammo, “subject to aging”, with amhi, “I am”.', 'Amhi appears as -mhi in the joined spelling.'],
  question: 'What does the joined amhi contribute?',
  prompt: 'Jarādhammomhi',
  promptLanguage: 'pi',
  choices: ['I am', 'They were', 'You will be'],
  answer: 'I am',
  explanation: 'The ending here contains a first-person verb. Read the whole expression as a statement about the speaker.',
  sourceSegment: 'an5.57:1.3',
  sources: [source('an5.57:1.3')]
 }, {
  id: 'joining-compound-members',
  title: 'Read a compound',
  teaching: ['Kammadāyādo is a compound: kamma, “deed”, and dāyāda, “heir”.', 'Together the members express “heir to deeds” in this passage.'],
  question: 'Which relationship does the compound express?',
  prompt: 'kammadāyādo',
  promptLanguage: 'pi',
  choices: ['Heir to deeds', 'A deed without an heir', 'Someone who has no deeds'],
  answer: 'Heir to deeds',
  explanation: 'Read the members together. Kamma supplies the deeds, and dāyādo supplies “heir” in this sentence.',
  sourceSegment: 'an5.57:1.7',
  sources: [source('an5.57:1.7')]
 }, {
  id: 'joining-both-features',
  title: 'Use both kinds of analysis',
  teaching: ['Jarādhammo is itself a compound, with the sense “subject to aging” here.', 'Jarādhammomhi then joins that compound to amhi. A word can contain both a compound and sandhi.'],
  question: 'Which description accounts for the whole word?',
  prompt: 'Jarādhammomhi',
  promptLanguage: 'pi',
  choices: ['A compound joined to “I am”', 'Only a verb meaning “I age”', 'Two unrelated words with no join'],
  answer: 'A compound joined to “I am”',
  explanation: 'The compound jarādhammo and the verb amhi have different jobs. Their joined source spelling is Jarādhammomhi.',
  sourceSegment: 'an5.57:1.3',
  sources: [source('an5.57:1.3')]
 }]
}, {
 id: 'pali-relative-clauses',
 version: 1,
 kind: 'language',
 title: 'Follow a sentence across its clauses',
 shortTitle: 'Relative clauses',
 goal: 'Keep the link between yaṁ and tassa while reading the words between them.',
 completionText: 'You have followed a relative clause into its matching main clause.',
 reference: 'AN 5.57 · 1.8–1.9',
 sourceSegment: 'an5.57:1.8-9',
 sourceUrl: 'https://suttacentral.net/an5.57/en/sujato#1.8',
 readerUrl: '?reading=an5.57:1.8-9#read',
 pali: relativePali,
 translation: relativeEnglish,
 translationCredit: credit,
 sourceNote: 'Sentence excerpt from the fifth reflection in AN 5.57. It joins source segments 1.8 and 1.9 and stops before the closing quotation marker and review instruction.',
 sources: [source('an5.57:1.8-9')],
 recap: [
  'Yaṁ kammaṁ introduces “whatever deed”; tassa returns to that same deed.',
  'Kalyāṇaṁ vā pāpakaṁ vā supplies the alternatives “good or bad”.',
  'Pāli starts with the relative clause. Sujato’s English puts “I shall be the heir” first.'
 ],
 steps: [{
  id: 'relative-opening',
  title: 'Notice the opening link',
  teaching: ['Yaṁ is a relative word: here it introduces “whatever deed I will do”.', 'Keep that deed in mind until the matching tassa later in the sentence.'],
  question: 'What does this opening introduce?',
  prompt: 'Yaṁ kammaṁ karissāmi',
  promptLanguage: 'pi',
  choices: ['Whatever deed I will do', 'Only a deed already completed', 'The person who receives a deed'],
  answer: 'Whatever deed I will do',
  explanation: 'Yaṁ goes with kammaṁ, and karissāmi supplies “I will do”. This relative clause introduces the deed discussed in the rest of the sentence.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }, {
  id: 'relative-return',
  title: 'Find what tassa returns to',
  teaching: ['Tassa means “of that” here. It picks up the deed introduced by yaṁ kammaṁ.', 'Tassa dāyādo bhavissāmī is “I shall be the heir of that”.'],
  question: 'What does tassa refer back to?',
  prompt: 'tassa dāyādo bhavissāmī',
  promptLanguage: 'pi',
  choices: ['The deed introduced by yaṁ kammaṁ', 'A different person introduced later', 'Only the word for “good”'],
  answer: 'The deed introduced by yaṁ kammaṁ',
  explanation: 'Yaṁ and tassa link the clauses. Tassa resumes the same deed instead of introducing a new participant.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }, {
  id: 'relative-middle',
  title: 'Read the words between',
  teaching: ['Kalyāṇaṁ means “good” and pāpakaṁ “bad” here. Vā … vā presents alternatives: “whether … or …”.', 'These words describe the deed without breaking the link between yaṁ and tassa.'],
  question: 'What does this middle phrase add?',
  prompt: 'kalyāṇaṁ vā pāpakaṁ vā',
  promptLanguage: 'pi',
  choices: ['Whether the deed is good or bad', 'Whether the speaker is alone', 'Whether the deed has no result'],
  answer: 'Whether the deed is good or bad',
  explanation: 'Both alternatives concern the deed. Read on to tassa to complete the linked sentence.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }, {
  id: 'relative-whole-sentence',
  title: 'Read the linked sentence',
  teaching: ['Follow “whatever deed I will do” through “good or bad” to “I shall be its heir”.', 'Sujato’s English places the main clause first while keeping the same connection.'],
  question: 'Which translation preserves the link between the clauses?',
  prompt: relativePali,
  promptLanguage: 'pi',
  choices: [relativeEnglish, 'I shall do whatever deeds I inherit, whether good or bad.', 'I shall be the heir of good deeds only.'],
  answer: relativeEnglish,
  explanation: 'The deed introduced by yaṁ kammaṁ is what tassa refers to. Both karissāmi and bhavissāmī refer to the speaker.',
  sourceSegment: 'an5.57:1.8-9',
  sources: [source('an5.57:1.8-9')]
 }]
}, {
 id: 'pali-participles',
 version: 1,
 kind: 'language',
 title: 'Separate the main event from its setting',
 shortTitle: 'Participial phrases',
 goal: 'Recognise a participial phrase and connect it with the person it describes.',
 completionText: 'You have distinguished the main event from a surrounding participial construction.',
 reference: 'MN 19 · 3.1',
 sourceSegment: 'mn19:3.1',
 sourceUrl: 'https://suttacentral.net/mn19/en/sujato#3.1',
 readerUrl: '?reading=mn19:3.1#read',
 pali: participlePali,
 translation: participleEnglish,
 translationCredit: credit,
 sourceNote: 'The full sentence at MN 19:3.1. Read the main event together with the phrase describing its circumstances.',
 sources: [source('mn19:3.1')],
 recap: [
  'Uppajjati gives the main event; kāmavitakko is its subject.',
  'Viharato is a present participle linked with mayhaṁ: “as I meditated”.',
  'The genitive descriptions belong to the meditator, while the thought is the subject of the main verb.'
 ],
 steps: [{
  id: 'participle-main-event',
  title: 'Find the main event first',
  teaching: ['Uppajjati means “arises”. Kāmavitakko, “a sensual thought”, is its subject.', 'Sujato renders this narrative present as “a sensual thought arose”.'],
  question: 'What is the main event in this sentence?',
  prompt: 'viharato uppajjati kāmavitakko',
  promptLanguage: 'pi',
  choices: ['A sensual thought arose', 'The mendicants replied', 'The speaker will leave'],
  answer: 'A sensual thought arose',
  explanation: 'The main verb is uppajjati and its subject is kāmavitakko. The preceding viharato belongs to a different construction.',
  sourceSegment: 'mn19:3.1',
  sources: [source('mn19:3.1')]
 }, {
  id: 'participle-form',
  title: 'Recognise the participle',
  teaching: ['A participle is a verb-based form that can describe a person or thing. Viharato is a present participle of viharati.', 'Here it is genitive singular, linked with mayhaṁ, “of me”; the phrase means “as I meditated”.'],
  question: 'What does viharato contribute here?',
  prompt: 'viharato',
  promptLanguage: 'pi',
  choices: ['The circumstance: as I meditated', 'The main event: a thought arose', 'A future promise: I will meditate'],
  answer: 'The circumstance: as I meditated',
  explanation: 'The participial construction supplies the circumstances of the main event. Viharato is not the main finite verb of this sentence.',
  sourceSegment: 'mn19:3.1',
  sources: [source('mn19:3.1')]
 }, {
  id: 'participle-agreement',
  title: 'Attach the descriptions correctly',
  teaching: ['Appamattassa, ātāpino, and pahitattassa describe the speaker as diligent, keen, and resolute.', 'These genitive forms belong with mayhaṁ and viharato in the same construction.'],
  question: 'Who do these descriptions belong to?',
  prompt: 'appamattassa ātāpino pahitattassa viharato',
  promptLanguage: 'pi',
  choices: ['The speaker who was meditating', 'The sensual thought that arose', 'The mendicants being addressed'],
  answer: 'The speaker who was meditating',
  explanation: 'The descriptions concern the meditator. Kāmavitakko is a separate nominative form and the subject of uppajjati.',
  sourceSegment: 'mn19:3.1',
  sources: [source('mn19:3.1')]
 }, {
  id: 'participle-whole-sentence',
  title: 'Read both layers together',
  teaching: ['Keep two parts in view: the speaker’s circumstances and the thought that arose.', 'English can express the participial construction with “as I meditated”.'],
  question: 'Which reading connects each phrase to the right subject?',
  prompt: participlePali,
  promptLanguage: 'pi',
  choices: [participleEnglish, 'Then, as the mendicants meditated, a sensual thought arose.', 'Then I will meditate—diligent, keen, and resolute—after a sensual thought arises.'],
  answer: participleEnglish,
  explanation: 'Mayhaṁ and the genitive descriptions concern the speaker who was meditating. Uppajjati kāmavitakko supplies the main event: a sensual thought arose.',
  sourceSegment: 'mn19:3.1',
  sources: [source('mn19:3.1')]
 }]
}];
