// Additional worked reading for Foundation units 11–14.
// Original-language passages are reused from the EBS-held MS Pāli sources.
// MN 18:10.10 and MN 118:8.9 were read with their surrounding original context
// in the checksum-verified EBS research-core archive (run 52409776390).
// These are bounded language readings, not new full-discourse/parallel reviews.
// English below is a new EBS study translation from the cited Pāli, not a
// replacement attribution for the published translations elsewhere in the course.
export const connectionSourceRevision='f77b67d6433076bbde3649d0a7c733ca8ed5b49c';
const M='mn19:',A='an5.57:';
const example=(pali,ref,gloss,note)=>({pali,ref,gloss,note,translationCredit:'EBS study translation',sourceRevision:connectionSourceRevision});

export const connectionWorkshops={
 'pali-infinitives':{
  title:'Follow an infinitive back to the expression it completes',
  paragraphs:[
   'An infinitive names an action within a larger expression. Recognising its ending is the beginning of the reading, not the end: you still need to find whose action is meant, what makes that action relevant, and which words complete it. Work through those relationships before turning the whole expression into English. The examples below move from a short verse to a longer prose sentence and a purpose expression.'
  ],
  sections:[{
   title:'1. Recover the actor and the object separately',
   paragraphs:[
    'In the verse, nāhaṁ supplies the negative and the speaker: na together with ahaṁ. Bhabbo describes the speaker as capable or fit, while etarahi locates the statement in the present situation. The next line supplies the action, paṭisevituṁ, and its object, kāmāni. Read across the line break: the pleasures are what would be engaged in, not new actors in another sentence. Their plural ending does not make the infinitive plural. Unlike a finite form such as bhavissāmi, “I will be”, paṭisevituṁ does not itself tell you “I”, “we” or “they”. The larger expression supplies that relationship.'
   ],
   examples:[
    example('Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ;',A+'16.1–16.2','I am not now capable of engaging in sensual pleasures.','Two consecutive verse lines; their line break falls inside one grammatical construction.'),
    example('bhavissāmi',A+'16.3','I will be.','Single finite verb excerpt from the following verse line; its first-person ending contrasts with the infinitive.')
   ],refs:[A+'16.1',A+'16.2',A+'16.3']
  },{
   title:'2. Keep the connection through a long description',
   paragraphs:[
    'MN 18 reports the mendicants considering who could explain a brief teaching. They identify Mahākaccāna and use pahoti, “is able”, near the beginning of their sentence; vibhajituṁ, “to explain or analyse”, comes at its end. The intervening description concerns the teaching and its meaning. Hold the ability expression open while you read those words, then connect it to the infinitive. In the final group, atthaṁ supplies what is to be explained, and vitthārena tells you how: in detail. A long distance between connected words does not require inventing a second actor or treating the final infinitive as an independent past-tense verb.'
   ],
   examples:[
    example('Pahoti cāyasmā mahākaccāno','mn18:10.10','And the venerable Mahākaccāna is able …','Opening excerpt. The infinitive completing this expression occurs at the end of the same source sentence; the English ellipsis marks the excerpt.'),
    example('vitthārena atthaṁ vibhajituṁ.','mn18:10.10','to explain the meaning in detail.','Closing excerpt from that sentence. Read it with the opening expression of ability.')
   ],refs:['mn18:10.8','mn18:10.9','mn18:10.10','mn18:10.11']
  },{
   title:'3. Give the action and its purpose different jobs',
   paragraphs:[
    'In MN 118 the Buddha describes an assembly worth travelling to see. Within that description, gantuṁ names the going and dassanāya gives its purpose, seeing. Both contribute to the event, but they are not two infinitives. Gantuṁ is the infinitive of gacchati; the dative noun dassanāya answers “for what purpose?”. The surrounding passage supplies the assembly that is to be seen. Preserve that reference when reading the whole sentence. Do not decide a word’s grammatical form merely from an English translation that happens to use “to”: English can express both the action and its purpose that way.'
   ],
   examples:[example('dassanāya gantuṁ','mn118:8.9','to go for the purpose of seeing','Phrase excerpt from the description of the assembly; it is not a complete independent statement.')],
   refs:['mn118:7.2','mn118:8.8','mn118:8.9']
  },{
   title:'4. Transfer the distinction to a familiar passage',
   paragraphs:[
    'Return to the explanation of the simile in MN 19. Katā describes the simile as made; atthassa viññāpanāya gives the purpose of making it. Atthassa connects the meaning to the making-known, while viññāpanāya is a dative noun form. An English rendering can naturally say “made to make the meaning known”. That does not turn viññāpanāya into a Pāli infinitive. Compare the constructions, then check your reading: identify the action or state, attach its dependants, and finally choose natural English that preserves those relationships.'
   ],
   examples:[example('katā atthassa viññāpanāya',M+'26.1','made for making the meaning known','Predicate-and-purpose excerpt; upamā, the simile, is named earlier in the sentence.')],
   refs:[M+'26.1','mn118:8.9']
  }],
  takeaway:'Read the frame, the action and its dependants as one construction. An English “to” does not by itself identify a Pāli infinitive.'
 },
 'pali-sandhi-compounds':{
  title:'Unpack a joined form and rebuild its sentence',
  paragraphs:[
   'A useful word division explains more than a spelling. It should recover a construction you can read in its sentence. Keep two lines in your working notes: the form actually printed in the source, and your explanatory division underneath it. Then assign the recovered parts their jobs. This prevents a plausible-looking split from quietly replacing the evidence it is meant to explain.'
  ],
  sections:[{
   title:'1. Find the person hidden at a boundary',
   paragraphs:[
    'Sohaṁ in the verse joins so and ahaṁ. The division recovers the first-person pronoun, which connects with the following viharanto, “dwelling”. Compare nāhaṁ: it too contains ahaṁ, but its first component is the negative na. The two joined forms therefore lead to different readings even though they share a pronoun. Check the entire expression before translating: sohaṁ resumes the speaker, whereas nāhaṁ introduces a negative statement about the speaker. Learning a joined form means recovering its contribution to the clause, not simply memorising where to insert a space.'
   ],
   examples:[
    example('Sohaṁ evaṁ viharanto,',A+'14.1','So I, dwelling in this way,','Complete verse line; the grammatical construction continues in the following line.'),
    example('Nāhaṁ bhabbo etarahi,',A+'16.1','I am not capable now …','Complete verse line; the action completing bhabbo follows in the next line.')
   ],refs:[A+'14.1',A+'14.2',A+'16.1',A+'16.2']
  },{
   title:'2. Recover a verb as well as a noun',
   paragraphs:[
    'The printed bhāgamakāsiṁ brings together bhāgaṁ and akāsiṁ. The first is an accusative noun; the second supplies “I made”. In imaṁ ekaṁ bhāgamakāsiṁ, the joined spelling therefore contains both part of the object group and the finite predicate. Read imaṁ ekaṁ with bhāgaṁ, then connect that group to akāsiṁ. The next sentence changes ekaṁ to dutiyaṁ while retaining the same joined form. This small contrast lets you test your analysis: the group changes from one to a second, while the speaker and the action remain recoverable in the same way.'
   ],
   examples:[
    example('imaṁ ekaṁ bhāgamakāsiṁ;',M+'2.4','I made this one group;','Complete source segment, following the first list of thoughts.'),
    example('imaṁ dutiyaṁ bhāgamakāsiṁ.',M+'2.6','I made this a second group.','Complete source segment, following the second list of thoughts.')
   ],refs:[M+'2.3',M+'2.4',M+'2.5',M+'2.6']
  },{
   title:'3. Read the relationship inside a compound',
   paragraphs:[
    'A compound poses a further question: how do its members belong together? Kammadāyādo describes an heir in relation to deeds. English needs “to” to express that relationship, although no separate Pāli word corresponding to that preposition appears inside the compound. The final form belongs to the whole description of the speaker; do not treat each member as a separate inflected noun in a list. The surrounding reflection helps check the relationship: it goes on to speak of a deed and the speaker as its heir. In kāmavitakko and byāpādavitakko, the shared final member identifies a thought, while the first member distinguishes its kind. A familiar first member helps recognition, but context still decides what the complete expression contributes.'
   ],
   examples:[
    example('kammadāyādo',A+'1.7','heir to deeds','Compound excerpt from the speaker’s description; the following reflection states the inheritance relationship separately.'),
    example('kāmavitakko',M+'2.3','a thought of sensual desire','Compound excerpt from the first thought group. Its final member identifies the kind of thing being described.')
   ],
   refs:[A+'1.7',A+'1.8',A+'1.9',M+'2.3']
  },{
   title:'4. Keep two levels of analysis separate',
   paragraphs:[
    'Maraṇadhammomhi requires both kinds of reading. Maraṇadhammo is a compound-based description, “subject to death”; joining amhi supplies “I am”. Start with the outer construction, the description and its verb, before looking inside the compound. The following maraṇaṁ anatīto then gives another description of the same speaker. This is a useful check against taking the joined word as an unfamiliar noun with no predicate. When an exercise asks for source spelling, restore Maraṇadhammomhi as printed. Use the explanatory division to understand it, while keeping that division distinct from the original quotation.'
   ],
   examples:[example('Maraṇadhammomhi, maraṇaṁ anatīto',A+'1.5','I am subject to death, not having gone beyond death.','Inner-quotation excerpt; the source continues with the instruction to review it.')],
   refs:[A+'1.5']
  }],
  takeaway:'A sound join can hide a grammatical boundary; a compound contains a relationship between its members. Recover both without rewriting the quoted source.'
 },
 'pali-connectives':{
  title:'Read what a connecting word connects',
  paragraphs:[
   'Short connecting words become useful when you can identify their reach. An “or” may link two nouns, two descriptions of one noun, or two complete outcomes. An “and” may add members to a list. A phrase introducing a further consideration may connect whole sentences. For each example, first bracket the groups on either side; only then choose an English connective that expresses the relationship.'
  ],
  sections:[{
   title:'1. Follow alternatives at different grammatical levels',
   paragraphs:[
    'In the reviewing instruction, gahaṭṭhena vā pabbajitena vā presents two possible agents: a householder or someone who has gone forth. Each noun retains its instrumental form. Later, kalyāṇaṁ vā pāpakaṁ vā supplies alternative descriptions of kammaṁ, a deed. The repeated vā is familiar, but the groups it connects now do a different job. Preserve the surrounding construction instead of turning every pair into two complete sentences. English can use a single “or”, or “whether … or”; the important reading decision is which complete units are presented as alternatives.'
   ],
   examples:[
    example('gahaṭṭhena vā pabbajitena vā',A+'1.1','by a householder or by one who has gone forth','Agent-list excerpt; the governing reviewing instruction precedes it.'),
    example('kalyāṇaṁ vā pāpakaṁ vā',A+'1.8','whether good or bad','Alternative descriptions of the deed named earlier in the source line.')
   ],refs:[A+'1.1',A+'1.8',A+'1.9']
  },{
   title:'2. Keep the whole outcome with its connector',
   paragraphs:[
    'In sabbaso vā pahīyati tanu vā pana hoti, the alternatives extend across predicates. The first gives complete abandonment; the second gives becoming weak. Keep sabbaso with pahīyati and tanu with hoti. The sentence continues to concern the same previously identified vanity of youth, so the second alternative does not introduce a new subject. Translating every small word separately can obscure this structure. Before choosing your English wording, state the two possibilities in your own words and check that neither has been turned into an assertion that both must occur together.'
   ],
   examples:[example('sabbaso vā pahīyati tanu vā pana hoti',A+'2.3','either it is abandoned entirely, or it becomes weak','Predicate excerpt; the subject is the vanity of youth identified earlier in the same sentence.')],
   refs:[A+'2.2',A+'2.3']
  },{
   title:'3. Distinguish an added member from an alternative',
   paragraphs:[
    'MN 19 groups different thoughts together with repeated ca. In the first member, cāyaṁ joins ca and ayaṁ: the connector is present even though it is not printed as a separate word. The phrases naming ill will and harming add members to the same group; replacing ca with “or” would suggest a different relationship. Read the whole list before deciding where it ends. Compare the cowherd passage: rukkhamūlagatassa vā abbhokāsagatassa vā gives alternatives for the same cowherd, having gone to a tree’s foot or into the open. The repeated endings help connect both descriptions to tassa. They do not name two new cowherds. A connector tells you how groups relate; the nouns and their forms tell you who or what those groups concern.'
   ],
   examples:[
    example('yo ca byāpādavitakko yo ca vihiṁsāvitakko',M+'2.3','and whatever thought of ill will [there is], and whatever thought of harming [there is]','List excerpt. Bracketed words supply the English construction; they are not additional words in the Pāli.'),
    example('tassa rukkhamūlagatassa vā abbhokāsagatassa vā',M+'12.1','for him, having gone either to the foot of a tree or into the open','Dependent-group excerpt. Both alternatives describe the cowherd named earlier.')
   ],refs:[M+'2.3',M+'2.4',M+'12.1']
  },{
   title:'4. Read a qualification against the preceding claim',
   paragraphs:[
    'Api ca kho in MN 19:8.8 introduces a further consideration after repeated statements about not seeing danger from a thought of renunciation. The following sentence raises the possibility of bodily tiredness from thinking and examining for too long. Read the qualification together with what precedes it. Here “still” can convey the turn in the argument; assigning separate fixed English words to api, ca and kho would miss the phrase’s job. This is a reading decision about these connected sentences, not a rule that the same particle must have one English equivalent everywhere.'
   ],
   examples:[example('Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya.',M+'8.8','Still, if I were to think and examine for too long, my body might tire.','Complete source segment; the preceding sentences are needed to see the qualification.')],
   refs:[M+'8.3',M+'8.5',M+'8.6',M+'8.7',M+'8.8']
  }],
  takeaway:'Identify the whole groups being linked, preserve their grammatical roles, and read a qualifying phrase in the context of the preceding sentences.'
 },
 'pali-quotation':{
  title:'Keep the quoted words inside their reporting frame',
  paragraphs:[
   'When a passage reports speech or thought, make a small map of its voices. Record who is speaking, who is addressed, and where the quoted content begins and ends. The reporting words belong to the account of the event; the quotation presents the words or thought being reported. The examples below move from a short exchange to an inner recollection and back to the narrator.'
  ],
  sections:[{
   title:'1. Separate the address from the account of speaking',
   paragraphs:[
    'In the opening of MN 19, āmantesi reports that the Buddha addressed the mendicants. The next segment gives the actual address, bhikkhavo, followed by ti. Those two segments belong together, but their words have different jobs. Then the reply begins with Bhadante and closes with ti before naming te bhikkhū, the mendicants who replied. Bhagavato identifies the person receiving their reply. Keep those roles separate: the Buddha speaks first; the mendicants answer him. A change of speaker is not inferred just from the order of the English sentences; it is supported by the Pāli reporting construction.'
   ],
   examples:[
    example('Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti.',M+'1.3–1.4','There the Buddha addressed the mendicants: “Mendicants!”','Two consecutive source segments: the reporting frame followed by the quoted address.'),
    example('“Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',M+'1.5','“Venerable sir!” those mendicants replied to the Buddha.','Complete source segment. The words after ti identify the speakers, recipient and reporting action.')
   ],refs:[M+'1.3',M+'1.4',M+'1.5',M+'1.6']
  },{
   title:'2. Follow a thought quoted inside a spoken account',
   paragraphs:[
    'The Buddha’s account then introduces an earlier thought with etadahosi. The next segment gives that thought and closes it with ti attached to the final verbal form. The outer account continues after the inner thought has ended. Here ahaṁ belongs to the remembered first-person thought; it does not identify a new narrator. Read the framing segment before translating the quotation. In your own notes, bracket the inner content and put the words introducing it outside the brackets. This simple check prevents the reporting expression from becoming an extra part of the remembered thought.'
   ],
   examples:[example('‘yannūnāhaṁ dvidhā katvā dvidhā katvā vitakke vihareyyan’ti.',M+'2.2','“What if I were to dwell by repeatedly dividing thoughts into two groups?”','Complete inner-quotation segment. “Repeatedly” represents the repeated dvidhā katvā; the rendering does not reduce it to one completed action before dwelling. The introductory frame is in the preceding segment.')],
   refs:[M+'2.1',M+'2.2',M+'2.3']
  },{
   title:'3. Recognise quoted content without a full finite clause',
   paragraphs:[
    'A quotation can be a short label rather than a complete spoken sentence. In the cowherd comparison, etā gāvo is followed by ti. The surrounding account concerns the cowherd’s awareness of the cattle. The matching application uses ete dhammā. You do not need to insert an unprinted finite verb into the Pāli merely because an English version can say “these are the cattle”. Nor does the quotation marker by itself establish that the label was spoken aloud to another person. Read what the surrounding passage reports, and keep that evidence separate from the punctuation of a modern edition.'
   ],
   examples:[example('‘etā gāvo’ti.',M+'12.2','“These cattle.”','Complete source segment. The preceding cowherd comparison supplies its setting; the English preserves the short label.')],
   refs:[M+'12.1',M+'12.2',M+'12.3',M+'12.4']
  },{
   title:'4. Return from the quotation to the narrator',
   paragraphs:[
    'Near the end, the instruction closes with anusāsanī followed by ti. The next segment, Idamavoca bhagavā, returns to the narrator’s account: the Buddha said this. The mendicants’ response follows after that. Track this larger boundary as carefully as the short opening exchange. The presence of ti does not mean that every nearby word belongs to one short quotation; the reported speech can extend across many preceding segments. Check the opening frame, the closing marker and the next reporting action together before deciding whose voice you are translating.'
   ],
   examples:[
    example('Ayaṁ vo amhākaṁ anusāsanī”ti.',M+'27.2','“This is our instruction to you.”','Closing excerpt of the Buddha’s speech. The original quotation begins earlier; English quotation marks enclose this excerpt only.'),
    example('Idamavoca bhagavā.',M+'27.3','The Buddha said this.','Complete source segment spoken by the narrator, after the Buddha’s quoted instruction.')
   ],refs:[M+'27.1',M+'27.2',M+'27.3',M+'27.4']
  }],
  takeaway:'Identify the speaker, quoted content, boundary marker and reporting frame separately. A quoted label, an inner thought and an extended speech need different-sized brackets.'
 }
};
