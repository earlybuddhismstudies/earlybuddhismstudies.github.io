// Worked reading extensions for existing Foundation units. All Pāli examples
// are contiguous excerpts of the reviewed MN 19 / AN 5.57 source segments in
// reading-notes.js. English glosses and explanations are EBS teaching aids.
// These sections add no lesson IDs, assessment records or completion gates.
export const foundationWorkshops={
 'pali-sounds':{
  title:'From noticing letters to accurate recall',
  paragraphs:[
   'Use a short source word to practise a complete spelling check. Recognising its meaning is only the first step: the written answer must also preserve the features inside the word and at its ending.'
  ],
  sections:[{
   title:'1. Untangle the consonant groups',
   paragraphs:[
    'In bhikkhū, identify bh at the beginning, kkh in the middle and ū at the end. The middle sequence contains k followed by kh; the h belongs to the second consonant’s spelling. Compare pabbajitena: bb is a doubled b without an h. Check doubling and aspiration separately. A long word can contain both, and noticing one feature does not account for the other.'
   ],
   examples:[
    {pali:'bhikkhū',ref:'mn19:1.5',gloss:'The mendicants.',note:'Word excerpt from the report of their reply.'},
    {pali:'pabbajitena',ref:'an5.57:1.1',gloss:'By a renunciate.',note:'Word excerpt from the opening instruction.'}
   ],
   refs:['mn19:1.5','an5.57:1.1']
  },{
   title:'2. Check the inside before the ending',
   paragraphs:[
    'In byādhiṁ, the long ā occurs inside the word and the nasal sign comes last. In maraṇaṁ, the dot beneath ṇ and the final ṁ mark two different features. A check limited to the last character would miss an error inside either word. Point to each marked letter, then name what distinguishes it: vowel length, consonant identity or the final nasal sign.'
   ],
   examples:[
    {pali:'byādhiṁ',ref:'an5.57:1.4',gloss:'Sickness.',note:'Word excerpt from the sickness reflection.'},
    {pali:'maraṇaṁ',ref:'an5.57:1.5',gloss:'Death.',note:'Word excerpt from the death reflection.'}
   ],
   refs:['an5.57:1.4','an5.57:1.5']
  },{
   title:'3. Return to a short passage',
   paragraphs:[
    'Copy the opening below, cover it and write it again. The first and last words end in the nasal sign; the middle word does not. Compare your answer word by word, preserving the spaces. If one feature is missing, identify that feature before another attempt. The aim is to recover the actual printed sequence, rather than a familiar visual outline.'
   ],
   examples:[{pali:'Evaṁ me sutaṁ',ref:'mn19:1.1',gloss:'Thus I have heard.',note:'Opening excerpt; the source punctuation is omitted.'}],
   refs:['mn19:1.1']
  }],
  takeaway:'For each written answer, check consonant groups, internal vowel marks and the ending in that order.'
 },
 'pali-language-map':{
  title:'From a dictionary meaning to a sentence role',
  paragraphs:[
   'Build a short reading record with three entries: the exact form, its meaning here and its job in the phrase. Comparing related passages shows which information stays constant and which changes.'
  ],
  sections:[{
   title:'1. Keep the noun while checking the verb',
   paragraphs:[
    'Both excerpts contain kammaṁ, a deed that is done. The verb changes: karissāmi identifies the speaker as the person who will act, while karissanti refers to plural beings in the surrounding passage. The noun’s spelling alone cannot tell you who acts. Record its meaning, then read the verb before choosing English “I” or “they”.'
   ],
   examples:[
    {pali:'Yaṁ kammaṁ karissāmi',ref:'an5.57:1.8-9',gloss:'Whatever deed I will do.',note:'Excerpt from the individual reflection.'},
    {pali:'yaṁ kammaṁ karissanti',ref:'an5.57:11.2',gloss:'Whatever deed they will do.',note:'Excerpt from its extension to all beings.'}
   ],
   refs:['an5.57:1.8-9','an5.57:11.2']
  },{
   title:'2. Give the small words a job',
   paragraphs:[
    'The two descriptions below concern the deed. Read each description together with the vā that follows it, then join the pair as alternatives. Your reading record therefore needs more than two adjective meanings: it must preserve the relationship expressed by vā. Omitting that small word would lose the explicit “or”, even if the remaining vocabulary were familiar.'
   ],
   examples:[{pali:'kalyāṇaṁ vā pāpakaṁ vā',ref:'an5.57:1.8-9',gloss:'Good or bad.',note:'Excerpt describing the deed in the reflection.'}],
   refs:['an5.57:1.8-9']
  },{
   title:'3. Find a relationship inside one word',
   paragraphs:[
    'Compare the compound kammadāyādo with the separate phrase tassa dāyādo. The compound includes the relationship to deeds; in the phrase, tassa points back to the deed already mentioned. Both describe an heir in relation to something. Keep the complete source expression in your notes alongside the headword dāyāda. Splitting a compound into dictionary entries is useful only when you also recover the relationship between its parts.'
   ],
   examples:[
    {pali:'kammadāyādo',ref:'an5.57:1.7',gloss:'Heir to deeds.',note:'Compound excerpt.'},
    {pali:'tassa dāyādo',ref:'an5.57:1.8-9',gloss:'Heir to that.',note:'Phrase excerpt; “that” refers to the deed.'}
   ],
   refs:['an5.57:1.7','an5.57:1.8-9']
  }],
  takeaway:'A useful vocabulary note preserves the source form, its contextual meaning and the words or components that complete its relationship.'
 },
 'pali-sentence':{
  title:'Read a longer clause without losing its structure',
  paragraphs:[
   'Use a simple role map as a sentence grows: identify the action, its participant and any object, then add circumstances. The next examples show how several words can fill one role and several verbs can share the same participants.'
  ],
  sections:[{
   title:'1. Find the shared object of several verbs',
   paragraphs:[
    'Locate āsevati, bhāveti and bahulīkaroti in the passage below. All three are finite verbs here. So supplies their subject, while taṁ maggaṁ supplies their shared object: that path. Read the verbs as three things the same person does with the same path. You do not need to invent a new subject or object when moving from one verb to the next.'
   ],
   examples:[{pali:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',ref:'an5.57:7.4',gloss:'That person cultivates, develops and makes much of that path.',note:'Complete source segment; English is an EBS reading aid.'}],
   refs:['an5.57:7.4']
  },{
   title:'2. Keep circumstances together',
   paragraphs:[
    'Return to the opening of MN 19. Ekaṁ samayaṁ sets the time; it does not introduce another person performing viharati. In the location phrase, anāthapiṇḍikassa identifies whose monastery is meant. Keep it with ārāme rather than attaching it to the person who stays there. The grove and monastery locate the same stay; the sentence does not describe movement between them.'
   ],
   examples:[
    {pali:'ekaṁ samayaṁ',ref:'mn19:1.2',gloss:'At one time.',note:'Time-expression excerpt.'},
    {pali:'jetavane anāthapiṇḍikassa ārāme',ref:'mn19:1.2',gloss:'In Jeta’s Grove, in Anāthapiṇḍika’s monastery.',note:'Location-phrase excerpt.'}
   ],
   refs:['mn19:1.2']
  },{
   title:'3. Check your translation against the roles',
   paragraphs:[
    'After making an English draft, return to the Pāli and point to the evidence for each participant and action. In the path passage, an English sentence making the path perform the actions would reverse the relation. In the opening narrative, making the monastery the subject would do the same. Revise the role map first; polishing the English cannot repair a mistaken subject or object.',
    'Apply the same check to the opening dialogue. In the first report, bhagavā performs āmantesi, “addressed”, with bhikkhū as the people addressed. In the reply, te bhikkhū is the plural subject of paccassosuṁ, “replied”, and bhagavato identifies the recipient. Match each reporting verb to its actor before trying to recall its spelling.'
   ],
   examples:[
    {pali:'bhagavā bhikkhū āmantesi',ref:'mn19:1.3',gloss:'The Buddha addressed the mendicants.',note:'Excerpt from the address report.'},
    {pali:'te bhikkhū bhagavato paccassosuṁ',ref:'mn19:1.5',gloss:'Those mendicants replied to the Buddha.',note:'Excerpt from the reply report.'}
   ],
   refs:['an5.57:7.4','mn19:1.2','mn19:1.3','mn19:1.5']
  }],
  takeaway:'Read related words as a group, and check which subject and object continue across a sequence of verbs.'
 },
 'pali-noun-roles':{
  title:'Resolve a form with more than one possible role',
  paragraphs:[
   'When a form could serve more than one function, compare complete constructions. The same spelling can support different roles, while different spellings can refer to the same person. The verb helps you decide.'
  ],
  sections:[{
   title:'1. Ask what undergoes the main event',
   paragraphs:[
    'In the first passage, ūhaññeyya expresses the mind’s being troubled or stressed. Cittaṁ is the subject undergoing that event. Kāye kilante gives the circumstance: when the body is tired. Although that circumstance comes first, the main statement concerns what happens to the mind. Here the ending of cittaṁ does not make it an object.'
   ],
   examples:[{pali:'Kāye kilante cittaṁ ūhaññeyya.',ref:'mn19:8.9',gloss:'When the body is tired, the mind would become troubled.',note:'Complete source segment; English is an EBS reading aid.'}],
   refs:['mn19:8.9']
  },{
   title:'2. Find an explicit actor in the next construction',
   paragraphs:[
    'Now locate ahaṁ, “I”, in the second passage. The speaker settles and collects the mind; cittaṁ is the object of those actions. Its written form has not changed, but its relationship to the verbs has. Put the two passages side by side and explain the difference in ordinary English before naming the cases: the mind undergoes stress in one, and the speaker works with the mind in the other.'
   ],
   examples:[{pali:'So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.',ref:'mn19:8.11',gloss:'I settle the mind internally, bringing it to steadiness, unity and collectedness.',note:'Complete source segment; the gloss condenses the verbal sequence.'}],
   refs:['mn19:8.9','mn19:8.11']
  },{
   title:'3. Follow a person through a change of role',
   paragraphs:[
    'In the opening conversation, bhagavā names the Buddha who addresses the mendicants. In their reply, bhagavato identifies the recipient. The person is the same; the grammatical role has changed. Conversely, bhikkhū keeps its spelling while changing from the people addressed to the people replying. These two contrasts show why recognising a person or a word meaning is not enough to assign a sentence role.'
   ],
   examples:[
    {pali:'bhagavā bhikkhū āmantesi',ref:'mn19:1.3',gloss:'The Buddha addressed the mendicants.',note:'Excerpt from the first report.'},
    {pali:'te bhikkhū bhagavato paccassosuṁ',ref:'mn19:1.5',gloss:'Those mendicants replied to the Buddha.',note:'Excerpt from the reply report.'}
   ],
   refs:['mn19:1.3','mn19:1.5']
  }],
  takeaway:'Resolve an ambiguous ending with the verb, the other participants and the complete construction, then assign its case in that context.'
 },
 'pali-agreement':{
  title:'Follow agreement across an entire phrase',
  paragraphs:[
   'Practise agreement as a way to assemble a statement. First identify what is being described, then find every description belonging to it. Nearby words may have other functions and need not interrupt the grammatical connection.'
  ],
  sections:[{
   title:'1. Connect descriptions separated by other words',
   paragraphs:[
    'Find vīriyaṁ, energy, in the first clause. Āraddhaṁ and asallīnaṁ both describe it, although other words come between them. Ahosi supplies the past-tense frame, while bhikkhave addresses the listeners. Reading only adjacent pairs would miss the first description’s connection with energy. Begin with the noun, then gather both descriptions before making an English sentence.'
   ],
   examples:[{pali:'Āraddhaṁ kho pana me, bhikkhave, vīriyaṁ ahosi asallīnaṁ',ref:'mn19:13.1',gloss:'My energy was aroused and unflagging.',note:'First-clause excerpt.'}],
   refs:['mn19:13.1']
  },{
   title:'2. Check number as well as gender',
   paragraphs:[
    'In samāhitaṁ cittaṁ ekaggaṁ, the noun and both descriptions are neuter singular. In etāni suññāgārāni, the demonstrative and noun are neuter plural. Calling both groups neuter is therefore only part of the analysis. Record singular or plural too, and preserve that difference in English. A shared grammatical gender does not make forms interchangeable between the two groups.'
   ],
   examples:[
    {pali:'samāhitaṁ cittaṁ ekaggaṁ',ref:'mn19:13.1',gloss:'The mind was collected and unified.',note:'Clause excerpt within the passage’s past-tense frame.'},
    {pali:'etāni suññāgārāni',ref:'mn19:27.2',gloss:'These empty huts.',note:'Noun-group excerpt.'}
   ],
   refs:['mn19:13.1','mn19:27.2']
  },{
   title:'3. Keep an object separate from the agreeing group',
   paragraphs:[
    'Compare the reflection about one speaker with its extension to all beings. Anatīto becomes anatītā to describe the plural beings. Jaraṁ remains the object naming old age; it does not become plural merely because more beings are mentioned. In the larger group, sabbe sattā, jarādhammā and anatītā concern those beings. Keeping the separate object in view prevents you from treating every word between agreeing forms as another description.'
   ],
   examples:[
    {pali:'jaraṁ anatīto',ref:'an5.57:1.3',gloss:'Not exempt from old age.',note:'Excerpt describing the individual speaker.'},
    {pali:'sabbe sattā jarādhammā jaraṁ anatītā',ref:'an5.57:7.2',gloss:'All beings are subject to aging, not exempt from old age.',note:'Excerpt with plural descriptions and the same object.'}
   ],
   refs:['an5.57:1.3','an5.57:7.2']
  }],
  takeaway:'Find the noun, gather its descriptions and check their case, number and gender; account separately for any embedded object.'
 },
 'pali-negation':{
  title:'Check what each negative actually changes',
  paragraphs:[
   'Work through a negative passage in two passes: identify each negative expression, then state the claim or action within its scope. The next examples provide checks for omissions, mistaken time reference and an overbroad interpretation.'
  ],
  sections:[{
   title:'1. Preserve the negative across parallel predicates',
   paragraphs:[
    'The two clauses below repeat both na and saṁvattati. One denies leading to harm for others; the other denies leading to harm for both oneself and others. If your English combines the outcomes after one “does not lead to”, check that both remain inside its scope. A fluent translation that accidentally makes the second outcome positive would lose the parallel structure.'
   ],
   examples:[{pali:'na parabyābādhāya saṁvattati, na ubhayabyābādhāya saṁvattati',ref:'mn19:8.4',gloss:'It does not lead to harming others or to harming both oneself and others.',note:'Two-clause excerpt from the assessment of a thought of renunciation.'}],
   refs:['mn19:8.4']
  },{
   title:'2. Read a warning in its time frame',
   paragraphs:[
    'In the closing instruction, the second mā introduces another warning, and pacchā points to later regret. Preserve both the instruction and that later time reference. The clause is not a report that the listeners regretted something in the past. Compare the two warnings as instructions addressed to the same listeners, even though their verbs and remaining vocabulary differ.'
   ],
   examples:[{pali:'mā pamādattha; mā pacchā vippaṭisārino ahuvattha',ref:'mn19:27.2',gloss:'Do not be negligent; do not come to regret it later.',note:'Excerpt containing both warnings.'}],
   refs:['mn19:27.2']
  },{
   title:'3. Let the continuation settle the scope',
   paragraphs:[
    'Write two separate notes beside the aging passage. The outer na rejects “only I”; the an- inside anatīto retains “not exempt”. The continuation extends the description to all beings. Those two negatives do not cancel, because they affect different parts of the statement. If your draft says that the speaker is exempt from aging, compare it with the shared description in the continuation and revise the scope.'
   ],
   examples:[
    {pali:'na kho ahaññeveko jarādhammo jaraṁ anatīto',ref:'an5.57:7.2',gloss:'It is not only I who am subject to aging and not exempt from old age.',note:'Opening-clause excerpt.'},
    {pali:'sabbe sattā jarādhammā jaraṁ anatītā',ref:'an5.57:7.2',gloss:'All beings are subject to aging, not exempt from old age.',note:'Excerpt from the same statement’s continuation.'}
   ],
   refs:['an5.57:7.2']
  }],
  takeaway:'Preserve every negative, identify its scope and check the surrounding statement before deciding how to place English “not”.'
 }
};
