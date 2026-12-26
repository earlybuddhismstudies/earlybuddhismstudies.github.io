// Intermediate workshops: source-based contrasts, written inflection,
// syntax reconstruction, vocabulary retrieval, and longer reading transfer.
// Source text is never manufactured to complete a paradigm. EBS explanations
// are pedagogical, not automatically generated grammar or doctrinal claims.
import {intermediateSources as source} from './intermediate-source-excerpts.js?v=2';

const data={
 'intermediate-reflection':{
  title:'Morphology workshop: one pattern, three kinds of deed',
  paragraphs:[
   'In the three openings of MN 61, the frame is almost identical, but the instrument and the compound naming the deed change. Compare kāyena, vācāya and manasā: all are instrumental singular, yet their endings differ because their stems belong to different declensional patterns. Do not learn -ena as the only possible instrumental ending.',
   'The gerundive paccavekkhitabbaṁ remains neuter singular as it modifies kāyakammaṁ, vacīkammaṁ or manokammaṁ. The short form te indicates the person for whom the obligation applies; tvaṁ names the person who wants to act. In the possible-consequence question, the dative compounds mark harm to oneself, another or both. The optative remains singular.',
   'When learning a new noun, record its headword and an actually attested inflected form together. Transfer the pattern to speech and mind rather than memorizing the bodily-deed sentence alone. In the longer reading, distinguish the initial instruction from the hypothetical question, then connect them in English.'
  ],
  rows:[
   ['kāyena','kāya · instrumental singular','with the body','mn61:9.1'],
   ['vācāya','vācā · instrumental singular','with speech','mn61:12.1'],
   ['manasā','manas · instrumental singular','with the mind','mn61:15.1'],
   ['vacīkammaṁ','vacīkamma · neuter singular','verbal deed','mn61:12.1'],
   ['manokammaṁ','manokamma · neuter singular','mental deed','mn61:15.1'],
   ['paccavekkhitabbaṁ','gerundive · neuter singular','to be reviewed','mn61:12.1'],
   ['jāneyyāsi','second-person singular optative','you might know','mn61:9.4']
  ],
  cloze:{refs:['mn61:12.1','mn61:15.1'],blanks:[['vācāya','vācā — instrumental singular'],['vacīkammaṁ','vacīkamma — neuter singular'],['manasā','manas — instrumental singular'],['manokammaṁ','manokamma — neuter singular']]},
  match:{refs:['mn61:9.2','mn61:9.4'],pairs:[['kattukāmo','masculine singular: wanting to act'],['saṁvatteyya','third-person singular optative: would lead'],['jāneyyāsi','second-person singular optative: you might know'],['paccavekkhamāno','present participle: reviewing']]},
  order:{ref:'mn61:15.1',parts:['tadeva te','manokammaṁ','paccavekkhitabbaṁ:']},
  recall:{ref:'mn61:12.2',form:'attabyābādhāyapi',prompt:'Write a short contextual English gloss for attabyābādhāyapi.',answers:['to harming oneself','to harming oneself too','to harm to oneself','to self-affliction','to hurting oneself','to hurting oneself too','to harm oneself'],note:'Atta + byābādha identifies harm to oneself; -āya marks the result or direction and api adds emphasis/alternation.'},
  read:{refs:['mn61:12.1','mn61:12.2'],prompt:'Translate the passage on speech independently. Note how the first sentence introduces the question.',checks:['Distinguish tvaṁ from the speaker ahaṁ inside the quotation.','Render vācāya as the means; vacīkammaṁ is the deed.','Preserve the gerundive instruction and the possible outcomes marked by the optative.','The final dash continues a quotation in the source; do not invent its next sentence.']},
  words:[
   ['mn61:12.1','vācāya','vācā','speech','instrumental singular'],
   ['mn61:12.1','vacīkammaṁ','vacīkamma','verbal deed','neuter singular'],
   ['mn61:15.1','manasā','manas','mind','instrumental singular'],
   ['mn61:15.1','manokammaṁ','manokamma','mental deed','neuter singular'],
   ['mn61:9.4','jāneyyāsi','jānāti','you might know','second-person singular optative'],
   ['mn61:9.3','dukkhavipākan','dukkhavipāka','having painful results','quoted compound before ti',true]
  ]
 },
 'intermediate-thoughts':{
  title:'Morphology workshop: noun roles and agreement',
  paragraphs:[
   'The recurring instruction in MN 20 places the same headword in several grammatical roles. Bhikkhuno identifies the mendicant whose mental activity is described; bhikkhunā identifies the agent associated with the gerundive. Vitakkā names the plural thoughts themselves, while vitakkānaṁ gives the genitive plural, “of the thoughts”. The roles are more informative than a fixed English word order.',
   'Notice the different forms of ādīnava and upaparikkhati: ādīnavo upaparikkhitabbo, “the drawback should be examined”, becomes ādīnavaṁ upaparikkhato in the following circumstance. In the latter expression, ādīnavaṁ is the object of the genitive participle; the following finite clause tells what happens to the thoughts.',
   'In a long sentence, write the grammatical role above each noun group, then check whether the adjectives agree. A feminine group in -āya and a masculine group in -ānaṁ can both appear among other endings; the complete construction and the headword determine how to read them.'
  ],
  rows:[
   ['bhikkhuno','bhikkhu · genitive singular','of the mendicant','mn20:4.1'],
   ['bhikkhunā','bhikkhu · instrumental singular','by the mendicant','mn20:4.1'],
   ['vitakkā','vitakka · nominative plural','thoughts','mn20:4.1'],
   ['vitakkānaṁ','vitakka · genitive plural','of the thoughts','mn20:4.1'],
   ['ādīnavo','ādīnava · nominative singular','drawback','mn20:4.1'],
   ['ādīnavaṁ','ādīnava · accusative singular','drawback (object)','mn20:4.3'],
   ['upaparikkhitabbo','gerundive · masculine singular','to be examined','mn20:4.1']
  ],
  cloze:{refs:['mn20:4.1'],blanks:[['bhikkhuno','bhikkhu — genitive singular'],['bhikkhunā','bhikkhu — instrumental singular'],['vitakkānaṁ','vitakka — genitive plural'],['upaparikkhitabbo','upaparikkhati — masculine singular gerundive']]},
  match:{refs:['mn20:4.1','mn20:4.3'],pairs:[['ādīnavo','nominative singular: subject of obligation'],['ādīnavaṁ','accusative singular: object examined'],['upaparikkhato','genitive singular present participle'],['pahīyanti','third-person plural passive']]},
  order:{ref:'mn20:4.3',parts:['te pahīyanti','te abbhatthaṁ gacchanti.']},
  recall:{ref:'mn20:4.2',form:'sāvajjā',prompt:'Write a short English gloss for sāvajjā in this context.',answers:['blameworthy','faulty','with fault','reprehensible','culpable'],note:'The adjective agrees with the nominative plural vitakkā.'},
  read:{refs:['mn20:4.1','mn20:4.2','mn20:4.3'],prompt:'Translate the instruction, its internal quotation, and the result as a connected passage.',checks:['Separate the ce conditional opening from the gerundive instruction.','Preserve the difference between nominative vitakkā and genitive vitakkānaṁ.','Recognize the quotation boundary marked by ti.','In the final clause, the thoughts are abandoned; the passive plural does not say that they abandon something.']},
  words:[
   ['mn20:4.1','bhikkhuno','bhikkhu','mendicant','genitive singular'],
   ['mn20:4.1','ādīnavo','ādīnava','drawback','nominative singular'],
   ['mn20:4.1','upaparikkhitabbo','upaparikkhitabba','to be examined','masculine singular gerundive'],
   ['mn20:4.2','sāvajjā','sāvajja','blameworthy','masculine nominative plural'],
   ['mn20:4.2','dukkhavipākā','dukkhavipāka','with painful results','masculine nominative plural'],
   ['mn20:4.3','gacchanti','gacchati','go','third-person plural present']
  ]
 },
 'intermediate-irrealis':{
  title:'Morphology workshop: singular and plural predicates',
  paragraphs:[
   'SN 22.59 supplies a controlled change of number. In the hypothetical form passage, rūpaṁ is neuter singular; in the formations passage, saṅkhārā is masculine plural. Compare the finite verbs abhavissa and abhavissaṁsu, and saṁvatteyya and saṁvatteyyuṁ. These pairs show which forms change when the subject is plural.',
   'Compare the actual statements saṁvattati and saṁvattanti. The shift from the hypothetical to the actual statement changes mood, and the shift to saṅkhārā changes number. Labbhetha and labbhati are impersonal in this construction; do not mechanically make them plural because a locative complement is plural.',
   'The command hotu becomes hontu. The negative command uses mā plus a past-form verb, ahosī or the plural ahesun in the quoted spelling. Treat the quotation marker and joined sound forms as part of how the source is printed; the important grammatical distinction is singular versus plural and wish versus assertion.'
  ],
  rows:[
   ['abhavissa','conditional singular','were / would be','sn22.59:2.2'],
   ['abhavissaṁsu','conditional plural','were / would be','sn22.59:4.3'],
   ['saṁvatteyya','optative singular','would lead to','sn22.59:2.2'],
   ['saṁvatteyyuṁ','optative plural','would lead to','sn22.59:4.3'],
   ['saṁvattati','indicative singular','leads to','sn22.59:2.4'],
   ['saṁvattanti','indicative plural','lead to','sn22.59:4.5'],
   ['hontu','imperative plural','let them be','sn22.59:4.4']
  ],
  cloze:{refs:['sn22.59:4.3','sn22.59:4.5'],blanks:[['abhavissaṁsu','bhavati — conditional plural'],['saṁvatteyyuṁ','saṁvattati — optative plural'],['saṁvattanti','saṁvattati — present plural']]},
  match:{refs:['sn22.59:2.2','sn22.59:2.3','sn22.59:4.4','sn22.59:4.5'],pairs:[['labbhetha','optative passive: would be possible'],['hotu','third-person singular imperative'],['hontu','third-person plural imperative'],['labbhati','present passive: is possible']]},
  order:{ref:'sn22.59:4.4',parts:['‘evaṁ me saṅkhārā hontu,','evaṁ me saṅkhārā mā ahesun’ti.']},
  recall:{ref:'sn22.59:6.2',form:'aniccaṁ',prompt:'Write a short English gloss for aniccaṁ in this question.',answers:['impermanent','not permanent','inconstant','transient'],note:'The neuter singular adjective is predicated of rūpaṁ in the question.'},
  read:{refs:['sn22.59:5.2','sn22.59:5.3','sn22.59:5.4'],prompt:'Translate the counterfactual, the quoted wish, and the reason given in the actual statement.',checks:['Use a hypothetical rendering for abhavissa and saṁvatteyya.','Preserve the affirmative and negative wishes.','Distinguish the actual reason introduced by yasmā and its consequence tasmā.','The last colon introduces a repeated quotation; stop at the supplied boundary.']},
  words:[
   ['sn22.59:5.2','viññāṇaṁ','viññāṇa','consciousness','neuter singular'],
   ['sn22.59:5.2','viññāṇe','viññāṇa','with regard to consciousness','locative singular'],
   ['sn22.59:4.5','saṅkhāresu','saṅkhāra','with regard to formations','locative plural'],
   ['sn22.59:4.5','saṁvattanti','saṁvattati','lead to','present indicative plural'],
   ['sn22.59:6.2','niccaṁ','nicca','permanent','neuter singular'],
   ['sn22.59:6.2','aniccaṁ','anicca','impermanent','neuter singular']
  ]
 },
 'intermediate-clause-chain':{
  title:'Morphology workshop: transfer across sense fields',
  paragraphs:[
   'MN 18 changes the pair of sense-related conditions while retaining the verb and the neuter nominative consciousness compound. Rūpe, sadde, gandhe, rase and phoṭṭhabbe are accusative plurals in these constructions, governed by paṭicca. The -e spelling can also appear in other grammatical roles: the context, not the ending alone, establishes the accusative here.',
   'At the beginning, cakkhuñcāvuso joins words across their boundaries. In the ear, nose, tongue and body versions, observe the corresponding joined expressions. The coordinated ca links both conditions; āvuso is an address. The sentence then uses a singular finite verb with cakkhuviññāṇaṁ, sotaviññāṇaṁ and the other consciousness compounds.',
   'The final locative groups in the full eye and mind formulations show the alternative grammatical role of rūpesu and dhammesu. Read the full mind formulation before consulting the translation: separate the conditional opening, nominal clauses, three relative-correlative links and the extended final clause. The intervening abbreviated segments are printed as such, not expanded.'
  ],
  rows:[
   ['rūpe','rūpa · accusative plural','forms as object of paṭicca','mn18:16.1'],
   ['sadde','sadda · accusative plural','sounds','mn18:16.2'],
   ['gandhe','gandha · accusative plural','odours','mn18:16.3'],
   ['rase','rasa · accusative plural','tastes','mn18:16.4'],
   ['phoṭṭhabbe','phoṭṭhabba · accusative plural','tangible objects','mn18:16.5'],
   ['dhamme','dhamma · accusative plural','mental objects','mn18:16.6'],
   ['dhammesu','dhamma · locative plural','with regard to mental objects','mn18:16.6']
  ],
  cloze:{refs:['mn18:16.2','mn18:16.3','mn18:16.4','mn18:16.5'],blanks:[['sadde','sadda — accusative plural'],['gandhe','gandha — accusative plural'],['rase','rasa — accusative plural'],['phoṭṭhabbe','phoṭṭhabba — accusative plural']]},
  match:{refs:['mn18:16.6'],pairs:[['dhamme','accusative plural governed by paṭicca'],['manoviññāṇaṁ','nominative neuter subject of uppajjati'],['purisaṁ','accusative singular affected by samudācaranti'],['dhammesu','locative plural identifying the domain']]},
  order:{ref:'mn18:16.6',parts:['tiṇṇaṁ saṅgati phasso,','phassapaccayā vedanā,','yaṁ vedeti taṁ sañjānāti,','yaṁ sañjānāti taṁ vitakketi,','yaṁ vitakketi taṁ papañceti,']},
  recall:{ref:'mn18:16.3',form:'gandhe',prompt:'Write a short English gloss for gandhe in this clause.',answers:['odours','odors','smells','scents','odour','odor','smell','scent'],note:'In this clause gandhe identifies the objects of the nose, accusative plural.'},
  read:{refs:['mn18:16.6'],prompt:'Translate the full mind-related formulation. First identify every finite verb and the terms attached to it.',checks:['Keep mind and mental objects as conditions, and mind-consciousness as the subject.','Recognize the two compact nominal expressions.','Preserve each relative-correlative link.','Keep the plural predicate samudācaranti, the affected person, and the final locative domain distinct.']},
  words:[
   ['mn18:16.2','sadde','sadda','sounds','accusative plural'],
   ['mn18:16.3','gandhe','gandha','odours','accusative plural'],
   ['mn18:16.4','rase','rasa','tastes','accusative plural'],
   ['mn18:16.5','phoṭṭhabbe','phoṭṭhabba','tangible objects','accusative plural'],
   ['mn18:16.6','manoviññāṇaṁ','manoviññāṇa','mind-consciousness','nominative neuter singular'],
   ['mn18:16.6','dhammesu','dhamma','with regard to mental objects','locative plural']
  ]
 },
 'intermediate-training':{
  title:'Morphology workshop: first-person forms and dependent participles',
  paragraphs:[
   'In the recognition formulas of MN 118, the present verb assasāmī occurs inside the quotation, while pajānāti reports the recognition from outside it. In training formulas, the future assasissāmī and the reporting verb sikkhati take those positions. Read changes of tense locally: the reported future does not make the reporting verb future.',
   'The second set of training expressions repeatedly uses a descriptive -ī form or a participial expression. In the mind-related group, abhippamodayaṁ, samādahaṁ and vimocayaṁ describe what is done while breathing; cittaṁ is the object of the participial expression. Do not confuse these forms with main first-person finite verbs.',
   'The final group uses descriptive compounds such as aniccānupassī and virāgānupassī. Look for anupassī as the final member while keeping the first members distinct. The repeated future verbs and reporting frame allow you to devote attention to the changing vocabulary rather than reanalysing every word from scratch.'
  ],
  rows:[
   ['assasāmī','first-person singular present before ti','I breathe in','mn118:18.1'],
   ['assasissāmī','first-person singular future before ti','I will breathe in','mn118:18.3'],
   ['passasissāmī','first-person singular future before ti','I will breathe out','mn118:18.3'],
   ['abhippamodayaṁ','participle','gladdening','mn118:20.2'],
   ['samādahaṁ','participle','unifying / composing','mn118:20.3'],
   ['vimocayaṁ','participle','releasing','mn118:20.4'],
   ['aniccānupassī','descriptive compound','contemplating impermanence','mn118:21.1']
  ],
  cloze:{refs:['mn118:20.2','mn118:20.3','mn118:20.4'],blanks:[['abhippamodayaṁ','abhippamodeti — participle, gladdening'],['samādahaṁ','samādahati — participle, composing'],['vimocayaṁ','vimoceti — participle, releasing']]},
  match:{refs:['mn118:18.1','mn118:18.3'],pairs:[['assasanto','present participle: breathing in'],['assasāmī','first-person present before ti'],['assasissāmī','first-person future before ti'],['sikkhati','third-person present reporting verb']]},
  order:{ref:'mn118:21.2',parts:["‘virāgānupassī","assasissāmī’ti",'sikkhati,']},
  recall:{ref:'mn118:21.3',form:'nirodhānupassī',prompt:'Write a short English gloss for nirodhānupassī.',answers:['contemplating cessation','observing cessation','seeing cessation','one who contemplates cessation','focused on cessation'],note:'Nirodha is the first member and anupassī describes the practitioner.'},
  read:{refs:['mn118:21.1','mn118:21.2','mn118:21.3','mn118:21.4'],prompt:'Translate the four final training formulations, keeping both directions of breathing. Compare your repeated grammatical pattern.',checks:['Render sikkhati as present and assasissāmī/passasissāmī as first-person future within the quotation.','Keep contemplation of impermanence, fading/dispassion, cessation and relinquishment distinct.','Preserve both in-breathing and out-breathing in each segment.']},
  words:[
   ['mn118:20.2','cittaṁ','citta','mind','accusative singular'],
   ['mn118:20.3','samādahaṁ','samādahati','composing / unifying','present participle'],
   ['mn118:20.4','vimocayaṁ','vimoceti','releasing','present participle'],
   ['mn118:21.1','Aniccānupassī','aniccānupassī','contemplating impermanence','descriptive compound'],
   ['mn118:21.3','nirodhānupassī','nirodhānupassī','contemplating cessation','descriptive compound'],
   ['mn118:21.4','paṭinissaggānupassī','paṭinissaggānupassī','contemplating relinquishment','descriptive compound']
  ]
 },
 'intermediate-conditions':{
  title:'Morphology workshop: conditioning compounds and nominal chains',
  paragraphs:[
   'The formulas in MN 38 move from full clauses to compact nominal chains. In the positive formula, imasmiṁ sati is a locative absolute and imassuppādā includes an ablative of arising. In the lists that follow, compounds such as avijjāpaccayā end in an ablative of paccaya. The following noun is the conditioned member; English supplies the missing predicate or relation.',
   'The negative chain uses nirodhā in the first member and nirodho in the second. Compare avijjānirodhā saṅkhāranirodho with saṅkhāranirodhā viññāṇanirodho. The latter member of one link becomes the first member of the next. The ending changes from nominative -o to ablative -ā, while the compound vocabulary may stay constant.',
   'Avoid treating every final -ā as the same case: saṅkhārā in the positive chain is nominative plural, whereas saṅkhārapaccayā is an ablative singular compound. The clause position and relationship identify the grammatical role. Read the two chains in parallel before transferring the same pattern to a fresh link.'
  ],
  rows:[
   ['avijjāpaccayā','paccaya · ablative singular compound','conditioned by ignorance','mn38:19.4'],
   ['saṅkhārā','saṅkhāra · nominative plural','formations','mn38:19.4'],
   ['saṅkhārapaccayā','paccaya · ablative singular compound','conditioned by formations','mn38:19.5'],
   ['saṅkhāranirodho','nirodha · nominative singular compound','cessation of formations','mn38:22.4'],
   ['saṅkhāranirodhā','nirodha · ablative singular compound','with cessation of formations','mn38:22.5'],
   ['viññāṇanirodho','nirodha · nominative singular compound','cessation of consciousness','mn38:22.5'],
   ['viññāṇanirodhā','nirodha · ablative singular compound','with cessation of consciousness','mn38:22.6']
  ],
  cloze:{refs:['mn38:22.4','mn38:22.5','mn38:22.6'],blanks:[['saṅkhāranirodho','cessation of formations — nominative singular'],['saṅkhāranirodhā','with cessation of formations — ablative singular'],['viññāṇanirodho','cessation of consciousness — nominative singular'],['viññāṇanirodhā','with cessation of consciousness — ablative singular']]},
  match:{refs:['mn38:19.3','mn38:19.4','mn38:22.5'],pairs:[['imasmiṁ','locative singular demonstrative'],['saṅkhārā','nominative plural conditioned member'],['avijjāpaccayā','ablative singular conditioning compound'],['viññāṇanirodho','nominative singular cessation compound']]},
  order:{ref:'mn38:22.8',parts:['saḷāyatananirodhā','phassanirodho,']},
  recall:{ref:'mn38:19.7',form:'saḷāyatanaṁ',prompt:'Write a short English gloss for saḷāyatanaṁ.',answers:['six sense fields','six sense bases','six sense spheres','the six sense fields','the six sense bases'],note:'This is the neuter singular collective compound naming the six fields.'},
  read:{refs:['mn38:19.6','mn38:19.7','mn38:19.8','mn38:22.6','mn38:22.7','mn38:22.8'],prompt:'Translate these parallel portions of the arising and cessation chains. The first three lines are the arising sequence; the last three are its cessation counterpart.',checks:['Keep the direction of conditioning in all three positive links.','Render each ablative nirodhā as the conditioning cessation.','Distinguish nominative nirodho from ablative nirodhā.','The excerpts are parallel selections, not one uninterrupted source passage.']},
  words:[
   ['mn38:19.4','saṅkhārā','saṅkhāra','formations','nominative plural'],
   ['mn38:19.5','viññāṇaṁ','viññāṇa','consciousness','neuter singular'],
   ['mn38:19.6','nāmarūpaṁ','nāmarūpa','name and form','neuter singular'],
   ['mn38:19.7','saḷāyatanaṁ','saḷāyatana','six sense fields','neuter singular'],
   ['mn38:19.8','phasso','phassa','contact','nominative singular'],
   ['mn38:22.5','viññāṇanirodho','viññāṇanirodha','cessation of consciousness','nominative singular']
  ]
 },
 'intermediate-discourse':{
  title:'Morphology workshop: agreement, dative results and dialogue',
  paragraphs:[
   'AN 3.65 moves between advice to a group, quoted evaluations, and questions answered by the listeners. Pronouns and vocatives indicate the participants, but the finite verb endings are the most reliable way to distinguish their grammatical persons. Maññatha is second-person plural present; jāneyyātha is second-person plural optative. Saṁvattantī is a third-person plural present spelling before the quotation marker.',
   'In the quoted evaluation, dhammā is masculine nominative plural and akusalā, sāvajjā and viññugarahitā agree with it. Samattā and samādinnā also describe the qualities. The dative forms ahitāya and dukkhāya instead express the result to which the qualities lead. Similar result expressions occur in the question about lobha.',
   'Compare the genitive purisassa and nominative lobho with the participle uppajjamāno in the greed question. The clause asks about the arising of greed in a person and its result. The answer gives just the dative ahitāya. A short elliptical reply need not repeat the finite verb already supplied in the question.'
  ],
  rows:[
   ['maññatha','second-person plural present','you think','an3.65:5.1'],
   ['jāneyyātha','second-person plural optative','you might know','an3.65:4.2'],
   ['lobho','lobha · nominative singular','greed','an3.65:5.2'],
   ['purisassa','purisa · genitive singular','of a person','an3.65:5.2'],
   ['uppajjamāno','present participle · nominative singular','arising','an3.65:5.2'],
   ['hitāya','hita · dative singular','for benefit','an3.65:5.2'],
   ['Ahitāya','ahita · dative singular','for harm','an3.65:6.1']
  ],
  cloze:{refs:['an3.65:4.2','an3.65:4.3'],blanks:[['jāneyyātha','jānāti — second-person plural optative'],['saṁvattantī','saṁvattati — third-person plural present, source spelling before ti'],['pajaheyyātha','pajahati — second-person plural optative']]},
  match:{refs:['an3.65:5.2','an3.65:6.1'],pairs:[['lobho','nominative singular subject'],['purisassa','genitive singular of the person'],['uppajjamāno','present participle describing greed'],['hitāya','dative singular of benefit']]},
  order:{ref:'an3.65:5.2',parts:['lobho purisassa ajjhattaṁ','uppajjamāno','uppajjati','hitāya vā','ahitāya vā”ti?']},
  recall:{ref:'an3.65:19.1',form:'anavajjā',prompt:'Write a short English gloss for anavajjā.',answers:['blameless','faultless','without fault','not blameworthy'],note:'It is a nominative plural predicate contrasting with sāvajjā.'},
  read:{refs:['an3.65:5.1','an3.65:5.2','an3.65:6.1'],prompt:'Translate the question and its brief reply. Mark internally where the main clause, circumstance and alternatives occur.',checks:['Retain the second-person plural question to the Kālāmas.','Use lobho as the subject and uppajjamāno as its participle.','Retain both dative alternatives, benefit and harm.','Read the reply as answering the question, without adding a separate doctrine.']},
  words:[
   ['an3.65:5.1','maññatha','maññati','you think','second-person plural present'],
   ['an3.65:5.2','lobho','lobha','greed','nominative singular'],
   ['an3.65:5.2','purisassa','purisa','person','genitive singular'],
   ['an3.65:5.2','hitāya','hita','for benefit','dative singular'],
   ['an3.65:5.2','ahitāya','ahita','for harm','dative singular'],
   ['an3.65:19.1','anavajjā','anavajja','blameless','nominative plural']
  ]
 },
 'intermediate-independent-reading':{
  title:'Morphology workshop: three feelings, one syntactic frame',
  paragraphs:[
   'The final workshop uses all three parallel groups in MN 140. The adjective modifying phassaṁ has the masculine accusative form ending in -aṁ, the modifier of vedanā as the subject has feminine nominative -ā, and its modifier in the experiencing clause has feminine accusative -aṁ. These similar spellings do not imply identical grammatical relationships.',
   'In the cessation clause, the genitive adjective and phassassa form a group depending on nirodhā. Later uppannā agrees with nominative feminine vedanā, and sā refers back to the same feeling. Compare sukhavedaniyassa, dukkhavedaniyassa and adukkhamasukhavedaniyassa; the compound stems change but the syntactic frame stays recognizable.',
   'The neutral sequence is the final independent task. Avoid translating the entire segment by mentally replacing “pleasant” with “neutral” in an English version. First mark which Pāli nouns are objects, which are subjects, where the direct quotation begins and ends, and what the pronoun resumes. Then compose a coherent translation and review the grammatical checkpoints.'
  ],
  rows:[
   ['sukhavedaniyaṁ','adjective · masculine accusative singular','to be felt as pleasant','mn140:19.4'],
   ['sukhā','adjective · feminine nominative singular','pleasant (subject)','mn140:19.4'],
   ['sukhaṁ','adjective · feminine accusative singular','pleasant (object)','mn140:19.5'],
   ['sukhavedaniyassa','adjective · masculine genitive singular','of [contact] felt as pleasant','mn140:19.6'],
   ['adukkhamasukhavedaniyaṁ','adjective · masculine accusative singular','to be felt as neutral','mn140:19.10'],
   ['adukkhamasukhā','adjective · feminine nominative singular','neutral (subject)','mn140:19.10'],
   ['adukkhamasukhaṁ','adjective · feminine accusative singular','neutral (object)','mn140:19.11'],
   ['adukkhamasukhavedaniyassa','adjective · masculine genitive singular','of [contact] felt as neutral','mn140:19.12']
  ],
  cloze:{refs:['mn140:19.10','mn140:19.11','mn140:19.12'],blanks:[['Adukkhamasukhavedaniyaṁ','neutral-contact adjective — masculine accusative singular'],['adukkhamasukhā','neutral feeling — feminine nominative adjective'],['adukkhamasukhaṁ','neutral feeling — feminine accusative adjective'],['adukkhamasukhavedaniyassa','neutral-contact adjective — masculine genitive singular']]},
  match:{refs:['mn140:19.10','mn140:19.11','mn140:19.12'],pairs:[['phassaṁ','accusative singular governed by paṭicca'],['vedayamāno','present participle of experiencing'],['phassassa','genitive singular dependent on nirodhā'],['uppannā','feminine nominative participle agreeing with vedanā']]},
  order:{ref:'mn140:19.10',parts:['Adukkhamasukhavedaniyaṁ,','bhikkhu,','phassaṁ paṭicca','uppajjati','adukkhamasukhā vedanā.']},
  recall:{ref:'mn140:19.12',form:'tajjaṁ',prompt:'Give a short English gloss for tajjaṁ in yaṁ tajjaṁ vedayitaṁ.',answers:['corresponding','resulting','appropriate to that','arisen from that','born of that','consequent'],note:'Here tajjaṁ describes the corresponding experience associated with the specified contact.'},
  read:{refs:['mn140:19.10','mn140:19.11','mn140:19.12'],prompt:'Independently translate the complete neutral-feeling sequence. Work from the Pāli, then compare your own translation with the source model.',checks:['Recognize the accusative group describing contact and the nominative group describing feeling.','Keep the participle vedayamāno outside, and vedayāmī inside, the quotation.','Identify the genitive group specifying the contact and the ablative nirodhā.','Connect uppannā and sā to the feminine vedanā.','Preserve both verbs of cessation and settling and the reporting structure pajānāti.']},
  words:[
   ['mn140:19.10','Adukkhamasukhavedaniyaṁ','adukkhamasukhavedaniya','to be experienced as neutral','masculine accusative singular'],
   ['mn140:19.10','adukkhamasukhā','adukkhamasukha','neither painful nor pleasant','feminine nominative singular'],
   ['mn140:19.12','phassassa','phassa','of contact','genitive singular'],
   ['mn140:19.12','tajjaṁ','tajja','corresponding','neuter singular'],
   ['mn140:19.12','uppannā','uppanna','arisen','feminine nominative singular'],
   ['mn140:19.12','nirujjhati','nirujjhati','ceases','present singular']
  ]
 }
};
export const workshopChapters=Object.fromEntries(Object.entries(data).map(([id,w])=>[id,{title:w.title,paragraphs:w.paragraphs,table:['Attested form','Morphology','Contextual meaning',w.rows],takeaway:'Study the contrasts, then complete the written forms, recognize the relationships, reconstruct the text, recall a word and translate a fuller passage. Use the citations to verify each example.'}]));
export const workshopWordAnchors=Object.fromEntries(Object.entries(data).map(([id,w])=>[id,w.words]));
const quote=refs=>refs.map(ref=>source[ref].pi).join('\n');
const credit='English translation by Bhikkhu Sujato · SuttaCentral · CC0';
const model=refs=>refs.map(ref=>{if(!source[ref].en)throw Error('Missing translation for workshop comparison '+ref);return source[ref].en}).join('\n');
function cloze(w){
 const original=quote(w.refs);let text=original;
 for(const [i,[form]] of w.blanks.entries()){
  // Hide every identical whole-word occurrence, so a repeated formula cannot
  // reveal its own answer. Joined quotation spellings count as source words.
  if(!/^[\p{L}\p{M}]+$/u.test(form))throw Error('Cloze input must be an attested word');
  const pattern=new RegExp('(?<![\\p{L}\\p{M}])'+form+'(?![\\p{L}\\p{M}])','gu');
  if(!pattern.test(text))throw Error('Missing cloze form '+form);
  text=text.replace(pattern,'['+(i+1)+']');
 }
 return text;
}
export const workshopExercises=Object.fromEntries(Object.entries(data).map(([id,w])=>{
 const exercise=(suffix,refs,extra)=>({id:id+'-workshop-'+suffix,ref:refs[0],refs,quote:quote(refs),...extra});
 return [id,[
  exercise('forms',w.cloze.refs,{kind:'cloze',label:'Inflection laboratory',stimulus:cloze(w.cloze),prompt:'Supply the exact source forms for the numbered blanks.',language:'pi',blanks:w.cloze.blanks.map(([answer,cue])=>({answer,cue})),note:'Each blank has a specified grammatical role. The exact forms follow the cited MS text.'}),
  exercise('syntax',w.match.refs,{kind:'match',label:'Syntax laboratory',stimulus:quote(w.match.refs),prompt:'Connect the attested forms to their grammatical roles in these excerpts.',pairs:w.match.pairs,note:'Match by the function in the cited context, not by an ending alone.'}),
  exercise('reconstruct',[w.order.ref],{kind:'order',label:'Source-text reconstruction',quote:w.order.parts.join(' '),prompt:'Reconstruct this specific attested clause from its pieces.',parts:w.order.parts,note:'The exercise checks the source sequence. Other Pāli word orders are not inherently ungrammatical.'}),
  exercise('gloss',[w.recall.ref],{kind:'type',label:'Vocabulary recall',stimulus:w.recall.form,prompt:w.recall.prompt,language:'en',answers:w.recall.answers,note:w.recall.note}),
  exercise('reading',w.read.refs,{kind:'compare',label:'Independent passage translation',stimulus:quote(w.read.refs),prompt:w.read.prompt,model:model(w.read.refs),modelCredit:credit,checks:w.read.checks,note:'Translate before opening the model. Compare the grammatical relationships, not just the English wording. This is self-review.'})
 ]];
}));
