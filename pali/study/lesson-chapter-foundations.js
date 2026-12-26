// The first fourteen language chapters: extended teaching notes and tables of
// attested forms. The tables are deliberately selective, not complete paradigms.
// Primary witnesses: MN 19 and AN 5.57, SuttaCentral MS Pāli (Bilara published).
// Explanations and short glosses are pedagogical EBS notes.
export const foundationChapters={
 'pali-sounds':{
  title:'A working alphabet for reading',
  paragraphs:[
   'In the Roman editions used by this course, a macron is part of the spelling: ā, ī and ū mark long vowels, contrasted with a, i and u. The mark is not an accent of emphasis. When copying a passage, first check vowels, then consonants, then any final nasal sign. Read bhagavā slowly: bha-ga-vā. The first h is attached to b as an aspirated consonant. In ordinary Roman text a letter h can also occur independently; distinguish the digraph from a separate sound.',
   'Pāli uses dots and other marks on consonants as well. In maraṇaṁ, the ṇ is different from n, while the final ṁ is a nasal sign. In ñatvā, ñ is the initial consonant and ā is long. These features are not interchangeable. The two spellings ṁ and ṃ conventionally represent the nasal sign; the source edition here uses ṁ. You can use the keyboard provided in practice instead of changing your device keyboard.',
   'The study convention is to keep the edition’s actual words and diacritics. Modern punctuation and capitalisation assist reading and do not determine the sound of the word. The pronunciation guidance does not establish how the Buddha or every ancient reciter pronounced a text. For a fuller inventory use the separate Alphabet and pronunciation reference.'
  ],
  table:['Printed example','Feature to notice','Reading cue',[
   ['bhagavā','bh; final ā','aspirated b, long final vowel','mn19:1.2'],
   ['Evaṁ','final ṁ','nasal sign','mn19:1.1'],
   ['kammaṁ','mm; final ṁ','double m and a separate nasal sign','an5.57:1.8'],
   ['maraṇaṁ','ṇ; final ṁ','retroflex n and nasal sign','an5.57:1.5'],
   ['ñatvā','ñ; final ā','distinct consonant; long vowel','an5.57:14.2'],
   ['bhikkhū','bh, kkh, ū','aspiration, double-consonant spelling, long vowel','mn19:1.5']
  ]],
  links:[{label:'Full alphabet and pronunciation',url:'/pali/alphabet.html'}],
  takeaway:'Read, copy, then cover the printed word and write it from memory. Check every diacritic instead of relying on the visual outline of the word.'
 },
 'pali-language-map':{
  title:'How a Pāli word carries information',
  paragraphs:[
   'A headword in a dictionary is a point of entry, not always the form printed in a discourse. In AN 5.57, the expressions maggo sañjāyati and so taṁ maggaṁ āsevati describe a path in different grammatical positions. The underlying word is magga, but -o and -aṁ may mark different roles. Copy the full form into your notes, then write the likely headword beside it. In this way you retain the grammatical evidence while learning the vocabulary.',
   'A noun or adjective can carry case, number and gender; a finite verb can identify its participant, number, time or mood. Particles such as vā perform a different job: they connect alternatives without having to act as nouns or verbs. A compound can place a meaningful relationship inside a single lexical expression. Kammadāyādo is not a list of unrelated nouns; it describes an heir in relation to deeds. The dictionary meaning and the construction are both needed.',
   'When you meet a new sentence, mark three levels: (1) exact source spelling; (2) likely word or expression; (3) role in the clause. Do not equate every final -aṁ with an object: the neuter cittaṁ is a subject in MN 19:8.9 but an object in MN 19:8.11. Read the nearby verb and agreement before settling the analysis.'
  ],
  table:['Form in the text','Word class or role','Contextual gloss',[
   ['maggo','nominative singular noun','path (subject)','an5.57:7.3'],
   ['maggaṁ','accusative singular noun','path (object)','an5.57:7.4'],
   ['karissāmi','first-person singular future','I will do','an5.57:1.8'],
   ['vā','particle','or','an5.57:1.8'],
   ['kammadāyādo','compound','heir to deeds','an5.57:1.7'],
   ['cittaṁ','neuter nominative singular','mind that undergoes stress','mn19:8.9']
  ]],
  takeaway:'Keep a vocabulary card for the base and another note for the form you actually encounter. Morphology and clause analysis are complementary.'
 },
 'pali-sentence':{
  title:'Finding the grammatical centre of a sentence',
  paragraphs:[
   'English often places the subject before the verb; Pāli can arrange the same relationships differently. Start with the finite verb. In the first narrative sentence of MN 19, viharati supplies the action or state of staying. Bhagavā is the participant, and sāvatthiyaṁ gives the place. Jetavane and anāthapiṇḍikassa ārāme further locate the scene. The sentence begins with ekaṁ samayaṁ, “at one time”, setting the occasion rather than introducing another participant.',
   'Study the clause in layers. First read only bhagavā viharati as a grammatical core. These are selected words, not a quotation of a continuous source phrase. Now put the original order back: bhagavā sāvatthiyaṁ viharati. Finally read the full introductory sentence. You can say “was staying” in natural English while recognising viharati as a Pāli present form. Keep the distinction between analysis and translation.',
   'In the next clause āmantesi gives the past action of addressing and bhikkhū gives its object. A place phrase is not an object of the verb merely because it follows the subject. Label the function before translating and check whether a supposed object is semantically plausible.'
  ],
  table:['Source word or phrase','Function','Short English gloss',[
   ['ekaṁ samayaṁ','time expression','at one time','mn19:1.2'],
   ['bhagavā','subject','the Buddha','mn19:1.2'],
   ['sāvatthiyaṁ','locative place','near Sāvatthī','mn19:1.2'],
   ['viharati','finite verb','stays','mn19:1.2'],
   ['jetavane','locative place','in Jeta’s Grove','mn19:1.2'],
   ['anāthapiṇḍikassa ārāme','genitive + locative','in Anāthapiṇḍika’s monastery','mn19:1.2'],
   ['bhikkhū','object of addressing','mendicants','mn19:1.3']
  ]],
  takeaway:'Find the finite verb, ask who acts or undergoes the event, then add objects and circumstances. Translate the finished relation, not the source order mechanically.'
 },
 'pali-noun-roles':{
  title:'Case, number and the role of a noun',
  paragraphs:[
   'Case is a grammatical form that helps signal a noun’s relationship to nearby words. Nominative often identifies a subject, accusative often an object, and locative a place or circumstance. Number distinguishes singular and plural. These are starting points, not fixed English translation formulas. For many nouns, an ending changes between the subject and object; for some forms the spelling can be identical. You must still examine the verb and context.',
   'The dialogue in MN 19 is an excellent elementary example. In bhagavā bhikkhū āmantesi the Buddha is the nominative singular subject, and bhikkhū is the accusative plural object. In te bhikkhū bhagavato paccassosuṁ the mendicants themselves reply. Here bhikkhū is nominative plural, with te and the plural verb. Compare the two sentences aloud; the participants reverse their roles although the spelling of bhikkhū is unchanged.',
   'A contrasting pair appears in AN 5.57: maggo is the subject of sañjāyati, and maggaṁ is the object of āsevati, bhāveti and bahulīkaroti. This is a useful attested example of the masculine a-stem contrast -o/-aṁ. Do not apply those two endings to every noun class. The group jetavane anāthapiṇḍikassa ārāme combines location forms with a genitive relationship. A single sentence can require several cases at once.'
  ],
  table:['Attested form','Case and number in context','Role',[
   ['bhagavā','nominative singular','speaker addressing others','mn19:1.3'],
   ['bhikkhū','accusative plural','people addressed','mn19:1.3'],
   ['te bhikkhū','nominative plural','people replying','mn19:1.5'],
   ['maggo','nominative singular','path arising','an5.57:7.3'],
   ['maggaṁ','accusative singular','path being cultivated','an5.57:7.4'],
   ['jetavane','locative singular','location','mn19:1.2'],
   ['ārāme','locative singular','monastery as location','mn19:1.2']
  ]],
  links:[{label:'Explore the inflection reference',url:'/pali/inflections/'}],
  takeaway:'Ask “who does what to whom?” before naming a case. In passive constructions this question changes: the subject can undergo the action rather than perform it.'
 },
 'pali-agreement':{
  title:'Reading adjective–noun groups',
  paragraphs:[
   'Grammatical gender, number and case are features that help connect an adjective or participial description to its noun. The four parallel clauses of MN 19:13.1 offer a small comparative laboratory. Vīriyaṁ, cittaṁ, sati and kāyo each have descriptions. Read one group at a time and notice which description belongs with which noun; then compare the four groups. Not every noun and adjective have the same visible letters even when their grammatical features agree.',
   'The masculine singular kāyo is described by passaddho and asāraddho. The neuter cittaṁ is described by samāhitaṁ and ekaggaṁ. The feminine sati is described by upaṭṭhitā and asammuṭṭhā. These are attested nominative groups. The text does not repeat a finite verb after every group; ahosi contributes the frame of the passage. Avoid treating the three descriptions as separate statements about unrelated objects.',
   'In AN 5.57:7.2, the expression sabbe sattā jarādhammā jaraṁ anatītā combines agreement and object relations. Sabbe sattā and the descriptions jarādhammā and anatītā are masculine plural; jaraṁ is a separate accusative object of anatītā. The object can occur between agreeing forms. Separating noun groups is therefore more reliable than linking every adjacent word with a similar suffix.'
  ],
  table:['Attested noun group','Features','Relation',[
   ['passaddho kāyo asāraddho','masculine nominative singular','body and its two descriptions','mn19:13.1'],
   ['upaṭṭhitā sati asammuṭṭhā','feminine nominative singular','mindfulness and its descriptions','mn19:13.1'],
   ['samāhitaṁ cittaṁ ekaggaṁ','neuter nominative singular','mind and its descriptions','mn19:13.1'],
   ['etāni suññāgārāni','neuter nominative plural','these empty huts','mn19:27.2'],
   ['sabbe sattā jarādhammā','masculine nominative plural','all beings subject to aging','an5.57:7.2']
  ]],
  takeaway:'Group forms by grammatical function, not by identical spelling alone. The table shows selected attested forms, not a full adjective paradigm.'
 },
 'pali-negation':{
  title:'Negatives, prohibitions and scope',
  paragraphs:[
   'A negative may apply to an action, a description, or a more complex part of a statement. In MN 19:8.4 na appears in repeated parallel clauses. In na parabyābādhāya saṁvattati, the verb saṁvattati still denotes leading to an outcome; na denies that this outcome follows. Read the full predicate and ask which statement is being denied.',
   'A negative prefix belongs inside a word. The reflection jaraṁ anatīto combines the noun jaraṁ with anatīto, “not gone beyond”. The separate noun continues to identify aging. MN 19:27.2 has a further form, mā, in a warning against negligence and regret. It is not simply a narrative statement that nobody was negligent. Preserve distinctions of statement, description and instruction.',
   'A longer construction can have a narrower scope than the first words suggest. Na kho ahaññeveko jarādhammo jaraṁ anatīto denies the speaker’s being the only one liable to aging, not the liability itself. The following atha kho clause makes the broader reference explicit. When you translate an isolated negative phrase, look at enough surrounding text to avoid reversing its intended meaning.'
  ],
  table:['Attested wording','Negative feature','What is negated',[
   ['na parabyābādhāya saṁvattati','na','leading to harm for others','mn19:8.4'],
   ['jaraṁ anatīto','an- in anatīto','being beyond aging','an5.57:1.3'],
   ['mā pamādattha','mā','negligence (prohibition)','mn19:27.2'],
   ['na kho ahaññeveko','na … only I','exclusivity of the speaker','an5.57:7.2'],
   ['Nāhaṁ bhabbo etarahi','na joined to ahaṁ','the speaker’s present ability','an5.57:16.1']
  ]],
  takeaway:'Underline the negative and bracket its scope. Re-read the surrounding clause before deciding what the English “not” modifies.'
 },
 'pali-pronouns':{
  title:'Tracking reference across clauses',
  paragraphs:[
   'Pronouns refer to people and things already present in the discourse, point to something being discussed, or distinguish the speaker and audience. Their interpretation depends on number, case and what has been introduced. The cowherd comparison in MN 19:7.1 introduces gopālako and gāvo. The next sentence begins So tā gāvo: so resumes the cowherd, and tā goes with the cattle. First connect the pronouns to their referents, then translate.',
   'Short forms me and vo should not automatically be translated by the same English word in every context. Me can accompany a noun, as in me cittaṁ, or express another relation involving the speaker. In Ayaṁ vo amhākaṁ anusāsanī, vo gives the recipients of the instruction, and amhākaṁ the possessive relationship. The English natural translation can use “my instruction to you”; analyse the printed Pāli independently of the translator’s pronoun choice.',
   'The relative yaṁ and correlative tassa connect clauses rather than introducing two independent objects. You will study these in more detail later. For now, keep a list of participants and draw an arrow for every pronoun whose referent is not immediately evident. Where the source leaves a referent implicit, note uncertainty rather than inventing a participant.'
  ],
  table:['Form','Contextual relationship','Gloss',[
   ['so','resumes the cowherd','he','mn19:7.2'],
   ['tā gāvo','demonstrative with plural noun','those cattle','mn19:7.2'],
   ['ayaṁ kāmavitakko','demonstrative with thought','this sensual thought','mn19:3.3'],
   ['me cittaṁ','speaker and mind','my mind','mn19:8.13'],
   ['vo','recipients of instruction','to you (plural)','mn19:27.2'],
   ['amhākaṁ','genitive plural','our','mn19:27.2'],
   ['tassa','resumes yaṁ kammaṁ','of that deed','an5.57:1.9']
  ]],
  takeaway:'Track who is speaking, who is addressed, and what a pronoun resumes. Do not assign a referent purely by proximity.'
 },
 'pali-instrumental':{
  title:'Means, agents and channels of action',
  paragraphs:[
   'Instrumental forms can identify a tool or means, an agent in a passive or obligation construction, or a channel through which an action is carried out. The word “with” may convey a tool; “by” may convey an agent. The morphology alone does not choose between these relationships. Ask whether the noun names the one doing the action or something used to do it.',
   'MN 19:7.2 shows daṇḍena, “with a staff”, while MN 19:26.13 shows mayā, “by me”, with the opened path as the grammatical subject. The same kind of agent relationship is expressed by the forms in AN 5.57:1.1: itthiyā, purisena, gahaṭṭhena and pabbajitena identify the people who should review the subjects. Do not mistake them for the things being reviewed.',
   'Compare kāyena, vācāya and manasā in AN 5.57:2.2. All name channels of action in the corresponding clause, though their written endings differ. Kāyena, purisena and daṇḍena illustrate a common -ena pattern; vācāya and manasā show why learning only that ending would be insufficient. This table is a set of attested examples, not a complete declension table.'
  ],
  table:['Attested form','Instrumental role','Gloss',[
   ['daṇḍena','tool','with a staff','mn19:7.2'],
   ['mayā','agent','by me','mn19:26.13'],
   ['purisena','agent of reviewing','by a man','an5.57:1.1'],
   ['itthiyā','agent of reviewing','by a woman','an5.57:1.1'],
   ['kāyena','channel','by body','an5.57:2.2'],
   ['vācāya','channel','by speech','an5.57:2.2'],
   ['manasā','channel','by mind','an5.57:2.2']
  ]],
  takeaway:'Identify the main predicate and distinguish the means from the grammatical or semantic agent. A different English preposition may best express the same case in a different construction.'
 },
 'pali-genitive':{
  title:'Genitive relationships and grouped forms',
  paragraphs:[
   'Possession is only one possible genitive relationship. The case may qualify a noun, connect a quality with its bearer, specify the content of an action or identify a group whose qualities are being discussed. In anāthapiṇḍikassa ārāme, the genitive modifies the locative noun. Both forms together participate in the description of the place where the Buddha was staying.',
   'In nati hoti cetaso, the inclination is the subject and cetaso relates it to the mind or heart. English may express that relation by a possessive pronoun or “of”. In akusalānaṁ dhammānaṁ ādīnavaṁ, both the adjective and noun are genitive plural with the selected object ādīnavaṁ. Read the genitive group together rather than translating two unrelated “of” phrases. The same passage also has kusalānaṁ dhammānaṁ as another group.',
   'Genitive and dative functions can share a form. Bhagavato in the reply is the recipient of the action, not an ordinary possessive modifier. What matters in reading is whether the word depends on a noun, receives something, or participates in another relationship. Treat the endings -ssa and -ānaṁ below as contextual examples of forms; they are not enough on their own to establish the grammatical role.'
  ],
  table:['Attested form','Relation','Gloss',[
   ['anāthapiṇḍikassa','genitive singular qualifying ārāme','Anāthapiṇḍika’s','mn19:1.2'],
   ['cetaso','genitive singular qualifying nati','of the mind','mn19:6.1'],
   ['akusalānaṁ dhammānaṁ','genitive plural group','of unskillful qualities','mn19:7.5'],
   ['kusalānaṁ dhammānaṁ','genitive plural group','of skillful qualities','mn19:7.5'],
   ['atthassa','genitive dependent on viññāpanāya','of the point or meaning','mn19:26.1'],
   ['bhagavato','recipient in reply','to the Buddha','mn19:1.5']
  ]],
  takeaway:'Identify what the genitive depends on. Distinguish morphology from syntactic function, especially when a dative and genitive have the same visible form.'
 },
 'pali-person-tense':{
  title:'Finite verbs: person, number and time',
  paragraphs:[
   'As in the sentence chapter, begin with the finite verb, but now examine its grammatical form. Person tells us how the subject relates to the speaker: first person is the speaker, second person the addressee, and third person another participant. Number distinguishes singular and plural. A verb’s suffix and stem often give clues, but the contextual subject and the complete construction remain important.',
   'In MN 19:1.2, viharati is a third-person singular present form. MN 19:1.5 uses paccassosuṁ as a third-person plural past, whose subject is te bhikkhū. In AN 5.57:1.8–1.9, karissāmi and bhavissāmī are first-person futures. The long final ī in bhavissāmī is retained in the source spelling before the quotation boundary. Later in the discourse, sabbe sattā introduces a plural reference and the parallel verbs karissanti and bhavissantī occur. Compare the two forms without changing the quoted spelling.',
   'A useful distinction is grammatical tense versus the tense that sounds natural in translation. Viharati can be rendered “was staying” in an introductory narrative. Likewise the relative clause yaṁ kammaṁ karissāmi may be rendered in natural English with “whatever deeds I do” even though the source form is future. Translation should communicate the context rather than mechanically matching suffixes.'
  ],
  table:['Attested form','Person/number/tense','Short gloss',[
   ['viharati','3rd singular present','stays','mn19:1.2'],
   ['āmantesi','3rd singular past','addressed','mn19:1.3'],
   ['paccassosuṁ','3rd plural past','they replied','mn19:1.5'],
   ['karissāmi','1st singular future','I will do','an5.57:1.8'],
   ['bhavissāmī','1st singular future (source spelling)','I shall be','an5.57:1.9'],
   ['karissanti','3rd plural future','they will do','an5.57:11.2'],
   ['bhavissantī','3rd plural future (source spelling)','they shall be','an5.57:11.2']
  ]],
  takeaway:'The table compares real forms, not complete conjugations. Identify the stem and person/number with the subject; keep grammatical tense separate from the English narrative tense.'
 },
 'pali-infinitives':{
  title:'An action within a larger construction',
  paragraphs:[
   'A non-finite form need not supply all the information of an independent verb. An infinitive can identify the action that another expression refers to. In the two verse lines of AN 5.57:16.1–2, the expression nāhaṁ bhabbo etarahi frames the infinitive paṭisevituṁ. Bhabbo conveys capacity or suitability, and the negative makes this a statement of inability. Kāmāni is the accusative plural object of the infinitive; neither is the subject of a new finite clause.',
   'Read this syntax in both directions. The speaker and the negative frame the ability and the infinitive gives the action. The action in turn governs its object. The line break between etarahi and kāmāni does not end the construction. In a verse, the grammatical unit may cross line boundaries. When translating, retain both the frame and the object.',
   'English “to” is an unreliable guide to Pāli morphology. MN 19:26.1 has katā atthassa viññāpanāya, naturally “made to make a point”. Viññāpanāya is a dative noun form expressing purpose, not a Pāli infinitive. Distinguish the form paṭisevituṁ from the noun-based purpose expression even when the English translation uses a similar construction.'
  ],
  table:['Attested form','Function','Short gloss',[
   ['Nāhaṁ','negative + speaker','I am not','an5.57:16.1'],
   ['bhabbo','description of capacity','capable','an5.57:16.1'],
   ['etarahi','time adverb','now','an5.57:16.1'],
   ['kāmāni','accusative plural object','sensual pleasures','an5.57:16.2'],
   ['paṭisevituṁ','infinitive','to indulge in','an5.57:16.2'],
   ['atthassa viññāpanāya','genitive + dative purpose noun','to make a point','mn19:26.1']
  ]],
  takeaway:'Find the expression of ability or purpose, then identify the non-finite form’s object and understood actor. Do not classify a word solely by its English equivalent.'
 },
 'pali-sandhi-compounds':{
  title:'Separating joined forms without altering the text',
  paragraphs:[
   'A reader may encounter two words joined at a boundary, or two lexical members in a compound. Sandhi concerns the way sounds and written forms meet. A compound concerns how members jointly express a lexical relationship. In Jarādhammomhi both are involved: jarādhammo is a compound-based description and amhi is the verb joined to it. Keep a separate line in your notes for the attested spelling and the explanatory division.',
   'Pañcimāni opens AN 5.57 and is explained by pañca + imāni. The word is printed as one form. Kammadāyādo is a different case: kamma and dāyāda contribute “deeds” and “heir”. Their relationship becomes clear from the reflection in which the speaker describes the relation to deeds. English can require a preposition that is not a separate source word.',
   'The negative form nāhaṁ in AN 5.57:16.1 combines na and ahaṁ. In MN 19:1.6 etadavoca includes a demonstrative object component and the reporting verb. These joins offer examples to recognise, not a complete set of sandhi laws. When reading a novel expression, verify the proposed separation against the surrounding clause and retain uncertainty when more than one analysis is possible.'
  ],
  table:['Source spelling','Explanatory division','Reading',[
   ['Pañcimāni','pañca + imāni','these five','an5.57:1.1'],
   ['Jarādhammomhi','jarādhammo + amhi','I am subject to aging','an5.57:1.3'],
   ['Byādhidhammomhi','byādhidhammo + amhi','I am subject to illness','an5.57:1.4'],
   ['kammadāyādo','kamma + dāyādo','heir to deeds','an5.57:1.7'],
   ['Nāhaṁ','na + ahaṁ','I am not…','an5.57:16.1'],
   ['etadavoca','etad + avoca','said this','mn19:1.6']
  ]],
  takeaway:'Distinguish a proposed component split from the quoted reading. When an exercise asks for source wording, type the joined form as printed.'
 },
 'pali-connectives':{
  title:'How particles connect groups and clauses',
  paragraphs:[
   'Connecting words are often short but have a large scope. Repeated vā may link alternatives across whole phrases. In gahaṭṭhena vā pabbajitena vā, each alternative names an agent. In kalyāṇaṁ vā pāpakaṁ vā, the two alternatives qualify the deed. An English translation may say “or” once or use “whether … or”; the Pāli construction remains recognisable.',
   'The repeated ca in the list of thoughts in MN 19 adds members to the same group. It does not mark mutually exclusive alternatives. In another context, api ca kho signals that a statement is being qualified by a further consideration. A translator may convey the contrast through “still” or another discourse connective. This shows why blindly replacing each short word with one English equivalent is unhelpful.',
   'Practise dividing a phrase into the groups being connected. For sabbaso vā pahīyati tanu vā pana hoti, first identify the two outcomes, then the repeated particle joining them. Read preceding and following sentences to determine whether a particle begins a qualification, continues a list, or marks an alternative. The connection is part of the meaning of the whole passage.'
  ],
  table:['Attested phrase','Connection','What is connected',[
   ['gahaṭṭhena vā pabbajitena vā','alternation','two agents','an5.57:1.1'],
   ['kalyāṇaṁ vā pāpakaṁ vā','alternation','two qualities of deed','an5.57:1.8'],
   ['sabbaso vā pahīyati tanu vā pana hoti','alternation','two outcomes','an5.57:2.3'],
   ['yo ca byāpādavitakko yo ca vihiṁsāvitakko','coordination','two thought types','mn19:2.3'],
   ['Api ca kho','qualification','new consideration after preceding statement','mn19:8.8']
  ]],
  takeaway:'Bracket the whole phrases or clauses linked by a particle; choose an English connective that preserves the relationship.'
 },
 'pali-quotation':{
  title:'Recognising speech, quotation and reporting',
  paragraphs:[
   'Early discourse texts use reporting verbs and markers to distinguish what was said or thought from the surrounding account. In MN 19:1.4 the address “bhikkhavo”ti consists of the words directed to the mendicants and the quotation marker ti. The reply “Bhadante”ti is followed by te bhikkhū bhagavato paccassosuṁ, which identifies the speakers, recipient and past reporting action. It is not a continuation of the words addressed to the Buddha.',
   'A passage can contain speech inside speech. MN 19:2.1 introduces a remembered thought with etadahosi. The subsequent quotation ends with the marker at 2.2. The Buddha’s outer narrative continues. Mark the beginning and end of the inner reported thought; only after that identify the main verbs of the surrounding narrative. Modern quotation marks make the layers easy to see in this edition, but ti and the construction also carry evidence.',
   'The marker may be attached to a word, as in vimuttamiti within MN 19:23.2. The source spelling and the interpretive component boundary are distinct. That example also illustrates alignment: the corresponding English segment compresses the Pāli wording. Read the context and do not infer missing Pāli solely from an omitted separate English phrase. The task is to recognise the reported content and the clause reporting knowledge.'
  ],
  table:['Attested wording','Function','Reading cue',[
   ['“bhikkhavo”ti','quoted address + marker','Mendicants!','mn19:1.4'],
   ['“Bhadante”ti','quoted answer + marker','Venerable sir!','mn19:1.5'],
   ['paccassosuṁ','reporting verb','they replied','mn19:1.5'],
   ['etadahosi','introduces thought','this occurred [to me]','mn19:2.1'],
   ['vihareyyan’ti','end of the remembered thought','quotation boundary','mn19:2.2'],
   ['vimuttamiti','reported content + iti','freed + quotation marker','mn19:23.2']
  ]],
  takeaway:'Separate the quoted content, the marker, the reporting verb and the speakers. Preserve the source wording even if the translation uses a different boundary.'
 }
};
