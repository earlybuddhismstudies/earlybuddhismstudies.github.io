// Productive language practice: every model is an attested excerpt from
// MN 19 or AN 5.57 in the checked Bilara MS edition. English cues and
// grammatical scaffolding are EBS teaching aids. Constrained slots are
// assessed; an independent Pāli sentence is compared, never machine-graded.
const M='mn19:',A='an5.57:';
const build=(id,ref,quote,stimulus,blanks,note)=>({
 id,ref,quote,stimulus,stimulusLanguage:'en',kind:'build',label:'Build a sentence · guided production',
 prompt:'Express the meaning in Pāli using the grammatical slots below.',
 language:'pi',blanks:blanks.map(([cue,answer])=>({cue,answer})),note
});
const compose=(id,ref,quote,stimulus,checks,support=[])=>({
 id,ref,quote,stimulus,stimulusLanguage:'en',kind:'compose',label:'Write your own Pāli · independent production',
 prompt:'Write your own Pāli expression of this meaning.',language:'pi',checks,support,
 note:'Compare your wording with the cited source as one attested model. An alternative grammatical order or expression may be valid. This is self-review, not an automatic judgement of your Pāli.'
});
export const productionExercises={
 'pali-language-map':[
  build('prod-map-subject-verb',A+'7.3','maggo sañjāyati','A path arises.',[
   ['magga — singular subject','maggo'],['sañjāyati — third-person singular present','sañjāyati']
  ],'The nominative ending -o identifies the singular subject. The verb names the event.')
 ],
 'pali-sentence':[
  build('prod-sentence-location',M+'1.2','bhagavā sāvatthiyaṁ viharati','The Buddha stays at Sāvatthī.',[
   ['bhagavant — singular nominative subject','bhagavā'],['Sāvatthī — singular locative','sāvatthiyaṁ'],['viharati — third-person singular present','viharati']
  ],'This slot order follows the attested clause; Pāli is not restricted to one word order.'),
  compose('prod-sentence-independent',M+'1.3','bhagavā bhikkhū āmantesi','The Buddha addressed the mendicants.',[
   'Use a singular subject and a plural object.','Express a past action rather than a present verb.'
  ],['bhagavant (the Buddha)','bhikkhu (mendicant)','āmanteti (addresses)'])
 ],
 'pali-noun-roles':[
  build('prod-noun-path-object',A+'7.4','So taṁ maggaṁ āsevati','They cultivate that path.',[
   ['ta — masculine singular nominative pronoun','So'],['ta — masculine singular accusative demonstrative','taṁ'],['magga — singular accusative','maggaṁ'],['āsevati — third-person singular present','āsevati']
  ],'The pronoun and noun taṁ maggaṁ belong together as the object, unlike maggo in the previous exercise.'),
  compose('prod-noun-simile',M+'7.1','gopālako gāvo rakkheyya','A cowherd would guard cows.',[
   'The cowherd is the singular subject.','Cows are the plural object.','Express the hypothetical action.'
  ],['gopālaka (cowherd)','go (cow)','rakkhati (guards)'])
 ],
 'pali-agreement':[
  build('prod-agreement-mind-body',M+'13.1','passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ','The body is tranquil and relaxed; the mind is collected and unified.',[
   ['passaddha — masculine nominative singular','passaddho'],['kāya — masculine singular subject','kāyo'],['asāraddha — agree with kāya','asāraddho'],
   ['samāhita — neuter nominative singular','samāhitaṁ'],['citta — neuter singular subject','cittaṁ'],['ekagga — agree with citta','ekaggaṁ']
  ],'These two clauses omit a repeated finite verb. Match gender and case separately in each clause.'),
  compose('prod-agreement-three-clauses',M+'19.2','avijjā vihatā vijjā uppannā; tamo vihato āloko uppanno','Ignorance was dispelled and knowledge arose; darkness was dispelled and light arose.',[
   'Match feminine participles with avijjā and vijjā.','Match masculine participles with tamo and āloko.','Keep the four subjects and their contrasting predicates.'
  ],['avijjā / vijjā','tama / āloka','vihata (dispelled)','uppanna (arisen)'])
 ],
 'pali-negation':[
  build('prod-negative-harm',M+'8.4','na parabyābādhāya saṁvattati','It does not lead to harm to others.',[
   ['negative particle','na'],['parabyābādha — dative singular: toward harm to others','parabyābādhāya'],['saṁvattati — third-person singular present','saṁvattati']
  ],'The subject is understood from the preceding source context. Keep the negative with the predicate.'),
  compose('prod-negative-instruction',M+'27.2','jhāyatha, bhikkhave, mā pamādattha','Meditate, mendicants; do not be negligent.',[
   'Use a plural address.','Keep the instruction distinct from the negative prohibition.','Use mā for the prohibition.'
  ],['jhāyati (meditates)','bhikkhu (mendicant)','pamajjati (is negligent)'])
 ],
 'pali-pronouns':[
  build('prod-pronouns-mind',M+'3.3','uppanno kho me ayaṁ kāmavitakko','This sensual thought has arisen in me.',[
   ['uppanna — masculine nominative singular','uppanno'],['emphatic particle kho','kho'],['enclitic first-person pronoun','me'],['ima — masculine nominative singular demonstrative','ayaṁ'],['kāmavitakka — masculine nominative singular','kāmavitakko']
  ],'The demonstrative and participle agree with kāmavitakko. Me refers to the person experiencing the event.')
 ],
 'pali-instrumental':[
  build('prod-instrumental-actions',A+'2.2','kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti','They engage in misconduct by body, speech and mind.',[
   ['kāya — instrumental singular','kāyena'],['duccarita — neuter accusative + carati, third-person plural','duccaritaṁ caranti'],
   ['vācā — instrumental singular','vācāya'],['repeat the object and plural verb','duccaritaṁ caranti'],
   ['manas — instrumental singular','manasā'],['repeat the object and plural verb','duccaritaṁ caranti']
  ],'All three instrumental forms express the means or manner of the conduct. Keep the three clauses separate.')
 ],
 'pali-genitive':[
  build('prod-genitive-inclination',M+'6.1','nati hoti cetaso','There is an inclination of the mind.',[
   ['nati — nominative singular','nati'],['hoti — third-person singular present','hoti'],['cetas — genitive singular','cetaso']
  ],'Nati is the subject; cetaso modifies it. The excerpt is the core clause from the longer relative construction.')
 ],
 'pali-person-tense':[
  build('prod-person-past-plural',M+'1.5','te bhikkhū bhagavato paccassosuṁ','Those mendicants replied to the Buddha.',[
   ['ta — masculine nominative plural','te'],['bhikkhu — masculine nominative plural','bhikkhū'],['bhagavant — singular recipient in the dative form','bhagavato'],['paccassosi — third-person plural aorist','paccassosuṁ']
  ],'Match plural subject and past plural verb. The recipient is distinct from the subject.'),
  compose('prod-person-future',A+'1.8','Yaṁ kammaṁ karissāmi','Whatever deed I will do …',[
   'Use the relative expression with the singular accusative deed.','Use a first-person singular future verb.','This is a dependent clause; its consequence follows in the original passage.'
  ],['ya (relative)','kamma (deed)','karoti (does)'])
 ],
 'pali-infinitives':[
  build('prod-infinitive-ability',A+'16.1–16.2','Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ','I am now not capable of indulging in sensual pleasures.',[
   ['na + ahaṁ — joined negative and first-person pronoun','Nāhaṁ'],['bhabba — masculine nominative singular','bhabbo'],['now (etarahi)','etarahi'],['kāma — accusative plural','Kāmāni'],['paṭisevati — infinitive','paṭisevituṁ']
  ],'The infinitive completes the expression of ability and has its own object.')
 ],
 'pali-sandhi-compounds':[
  build('prod-sandhi-deeds',A+'1.7','Kammassakomhi, kammadāyādo','I have my deeds as my own, I am heir to deeds.',[
   ['kammassaka in masculine singular + amhi — join the forms','Kammassakomhi'],['kamma + dāyāda — masculine nominative singular compound','kammadāyādo']
  ],'The second description shares the speaker and the understood verb. This is an excerpt from the longer list.'),
  compose('prod-sandhi-aging',A+'1.3','Jarādhammomhi, jaraṁ anatīto','I am liable to aging and have not gone beyond aging.',[
   'Join the first-person verb to the description jarādhammo if you use the source pattern.','Keep the negative in anatīto.','Do not change the idea into a statement of the speaker’s present age.'
  ],['jarā (aging)','jarādhamma','amhi (I am)','anatīta (not gone beyond)'])
 ],
 'pali-connectives':[
  build('prod-alternatives-outcomes',A+'2.3','sabbaso vā pahīyati tanu vā pana hoti','It is either entirely abandoned or becomes attenuated.',[
   ['entirely or — adverb and alternative connective','sabbaso vā'],['pahīyati — singular passive','pahīyati'],['tanu — thin, attenuated; then alternative and pana','tanu vā pana'],['hoti — finite verb','hoti']
  ],'The source has two alternative predicates, not a single combined outcome.')
 ],
 'pali-quotation':[
  build('prod-quotation-reply',M+'1.5','“Bhadante”ti te bhikkhū bhagavato paccassosuṁ','“Venerable sir,” those mendicants replied to the Buddha.',[
   ['spoken address; write the quotative particle separately','Bhadante ti'],['ta + bhikkhu — nominative plural group','te bhikkhū'],['bhagavant — singular recipient','bhagavato'],['paccassosi — third-person plural past','paccassosuṁ']
  ],'The exercise separates the quotation marker for analysis. The source prints it next to the closing quote.'),
  compose('prod-quotation-independent',M+'1.3–1.5','Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.','There the Buddha addressed the mendicants: “Mendicants!” “Venerable sir,” the mendicants replied to the Buddha.',[
   'Identify who addresses whom, and who replies.','Use the vocative in the first utterance.','Close both utterances with the quotation marker ti.','Use singular and plural past verbs appropriately.'
  ],['tatra (there)','āmanteti','bhikkhu','paccassosi','ti'])
 ],
 'an557-aging':[
  build('prod-age-plural',A+'7.2','sabbe sattā jarādhammā jaraṁ anatītā','All beings are liable to aging and have not gone beyond aging.',[
   ['sabba and satta — masculine nominative plural','sabbe sattā'],['jarādhamma — plural description','jarādhammā'],['jarā — accusative singular','jaraṁ'],['anatīta — plural description','anatītā']
  ],'Changing the subject to plural changes the agreeing descriptions, not the accusative noun.'),
  compose('prod-age-transform',A+'1.3','Jarādhammomhi, jaraṁ anatīto','Change the description of all beings to a first-person statement: I am liable to aging and not beyond aging.',[
   'Return to a single speaker.','Use amhi, expressed separately or joined as in the source.','Change the agreeing plural descriptions to singular.'
  ])
 ],
 'an557-illness':[
  build('prod-illness-plural',A+'8.1','sabbe sattā byādhidhammā byādhiṁ anatītā','All beings are liable to illness and have not gone beyond illness.',[
   ['sabba + satta — nominative plural','sabbe sattā'],['byādhidhamma — plural description','byādhidhammā'],['byādhi — accusative singular','byādhiṁ'],['anatīta — plural description','anatītā']
  ],'Apply the pattern of the aging reflection with the vocabulary of illness.')
 ],
 'an557-death':[
  build('prod-death-plural',A+'9.1','sabbe sattā maraṇadhammā maraṇaṁ anatītā','All beings are liable to death and have not gone beyond death.',[
   ['sabba + satta — nominative plural','sabbe sattā'],['maraṇadhamma — plural description','maraṇadhammā'],['maraṇa — accusative singular','maraṇaṁ'],['anatīta — plural description','anatītā']
  ],'The neuter accusative maraṇaṁ does not agree with the plural subject.'),
  compose('prod-death-transform',A+'1.5','Maraṇadhammomhi, maraṇaṁ anatīto','Now express the same liability to death in the first person singular.',[
   'Identify the speaker in the first clause.','Use a singular description before or with amhi.','Keep maraṇaṁ and the negative sense of not going beyond.'
  ])
 ],
 'an557-separation':[
  build('prod-separation-all',A+'10.1','sabbesaṁ sattānaṁ piyehi manāpehi nānābhāvo vinābhāvo','All beings must part and separate from what is dear and pleasing to them.',[
   ['sabba + satta — genitive plural expression','sabbesaṁ sattānaṁ'],['piya + manāpa — plural forms in separation','piyehi manāpehi'],['nānābhāva + vinābhāva — two singular nouns','nānābhāvo vinābhāvo']
  ],'The people and the dear things have different case relationships.')
 ],
 'an557-deeds':[
  build('prod-deeds-plural-future',A+'11.2','yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī','Whatever deed they will do, good or bad, they will be its heirs.',[
   ['ya + kamma — relative accusative group','yaṁ kammaṁ'],['karoti — third-person plural future','karissanti'],['kalyāṇa and pāpaka — agreeing singular alternatives','kalyāṇaṁ vā pāpakaṁ vā'],['ta — singular genitive correlate','tassa'],['dāyāda — nominative plural','dāyādā'],['bhavati — plural future before the quotation marker','bhavissantī']
  ],'The agents and heirs are plural; the deed and its correlate remain singular.'),
  compose('prod-deeds-transform',A+'1.8–1.9','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī','Change the preceding plural construction to a first-person statement: Whatever deed I will do, good or bad, I shall be its heir.',[
   'Change both verbs to first-person singular futures.','Change the heir to the singular.','Retain the singular deed, the relative/correlate relationship and both alternatives.'
  ])
 ],
 'pali-relative-clauses':[
  build('prod-relative-youth',A+'2.3','yo yobbane yobbanamado so sabbaso vā pahīyati tanu vā pana hoti','Whatever intoxication with youth there is, it is entirely abandoned or becomes attenuated.',[
   ['ya — masculine nominative relative','yo'],['yobbana — locative singular','yobbane'],['yobbanamada — nominative singular compound','yobbanamado'],['ta — nominative correlate','so'],['entirely or; passive singular','sabbaso vā pahīyati'],['attenuated or + pana + finite verb','tanu vā pana hoti']
  ],'The first relative reference is resumed by the correlate. The outcome contains two predicates.')
 ],
 'pali-conditionals':[
  build('prod-conditional-cowherd',M+'7.1','gopālako gāvo rakkheyya','A cowherd would guard cows.',[
   ['gopālaka — nominative singular','gopālako'],['go — accusative plural','gāvo'],['rakkhati — third-person singular optative','rakkheyya']
  ],'Use the optative for the hypothetical situation rather than an indicative statement.'),
  compose('prod-conditional-first-person',A+'13.1–13.4','Ahañce taṁ jiguccheyyaṁ, evaṁ dhammesu pāṇisu; Na metaṁ patirūpassa, mama evaṁ vihārino','If I were disgusted with beings of such a nature, that would not be appropriate for me, living in the same way.',[
   'Express a condition with ce, which may join ahaṁ.','Use a first-person optative in the condition.','Express the negative assessment in the second clause.','Keep the locative group describing beings and the participial description of the speaker.'
  ],['ahaṁ + ce','jigucchati (feels disgust)','pāṇin (living being)','patirūpa (appropriate)','viharati'])
 ],
 'pali-participles':[
  build('prod-participle-cultivation',A+'7.5','Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti','As that person cultivates, develops and makes much of that path, the fetters are entirely abandoned.',[
   ['ta — genitive singular of the participant','Tassa'],['ta + magga — accusative object group','taṁ maggaṁ'],['āsevati — genitive present participle','āsevato'],['bhāveti — genitive present participle','bhāvayato'],['bahulīkaroti — genitive present participle','bahulīkaroto'],['saṁyojana — neuter nominative plural','saṁyojanāni'],['entirely + plural passive verb','sabbaso pahīyanti']
  ],'The cultivator belongs to the participial group, whereas the fetters undergo the finite passive action.'),
  compose('prod-participle-event',M+'3.1','Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino pahitattassa viharato uppajjati kāmavitakko','While I was dwelling thus, diligent, ardent and resolute, a sensual thought arose, mendicants.',[
   'Keep the speaker in the genitive participial group.','Do not make the meditator the subject of uppajjati.','Include the three descriptions and the address.'
  ],['mayhaṁ','appamatta, ātāpin, pahitatta','viharati','uppajjati','kāmavitakka'])
 ],
 'pali-absolutives':[
  build('prod-absolutive-jhana',M+'14.1','paṭhamaṁ jhānaṁ upasampajja vihāsiṁ','Having entered the first jhāna, I dwelt in it.',[
   ['paṭhama and jhāna — agreeing neuter accusatives','paṭhamaṁ jhānaṁ'],['upasampajjati — absolutive','upasampajja'],['viharati — first-person singular past','vihāsiṁ']
  ],'The absolutive has its own object; the finite past verb identifies the speaker.'),
  compose('prod-absolutive-understanding',A+'14.1–14.2','Sohaṁ evaṁ viharanto, ñatvā dhammaṁ nirūpadhiṁ','Living in such a way, having understood the teaching free of attachments …',[
   'Use a participle for living and an absolutive for having understood.','Keep the first-person reference.','The teaching is the object of understanding. This is an excerpt from a longer verse.'
  ],['so + ahaṁ','evaṁ','viharati','ñatvā','dhamma','nirūpadhi'])
 ],
 'pali-passive':[
  build('prod-passive-two-subjects',A+'8.4','saṁyojanāni sabbaso pahīyanti, anusayā byantīhonti','The fetters are entirely abandoned; the underlying tendencies end.',[
   ['saṁyojana — neuter nominative plural','saṁyojanāni'],['entirely + third-person plural passive','sabbaso pahīyanti'],['anusaya — masculine nominative plural','anusayā'],['byantīhoti — third-person plural present','byantīhonti']
  ],'Both subjects are plural. The first predicate is passive; the second describes coming to an end.'),
  compose('prod-passive-condition',M+'8.9','Kāye kilante cittaṁ ūhaññeyya','When the body became weary, the mind would be disturbed.',[
   'Use the locative noun and participle for bodily weariness.','The mind is the neuter nominative subject.','Use a passive optative for the consequence.'
  ],['kāya','kilamati','citta','ūhaññati'])
 ],
 'pali-clause-workshop':[
  build('prod-clause-contrasting',M+'11.4','pahāsi vihiṁsāvitakkaṁ, avihiṁsāvitakkaṁ bahulamakāsi, tassa taṁ avihiṁsāvitakkāya cittaṁ namati','They gave up cruel thought and made much of harmless thought; their mind inclines toward that harmless thought.',[
   ['pajahati — past singular + accusative cruel thought','pahāsi vihiṁsāvitakkaṁ'],['accusative harmless thought + joined bahulaṁ akāsi','avihiṁsāvitakkaṁ bahulamakāsi'],['possessive reference and demonstrative','tassa taṁ'],['avihiṁsāvitakka — dative direction','avihiṁsāvitakkāya'],['citta — nominative singular + present namati','cittaṁ namati']
  ],'The thought nouns are objects in the first two clauses. The mind is the new subject in the final clause.'),
  compose('prod-clause-opposite',M+'6.4','vihiṁsāvitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, pahāsi avihiṁsāvitakkaṁ, vihiṁsāvitakkaṁ bahulamakāsi, tassa taṁ vihiṁsāvitakkāya cittaṁ namati','If a mendicant frequently thinks about and considers cruel thought, they give up harmless thought and make much of cruel thought; their mind inclines toward cruel thought.',[
   'Begin with the condition and distinguish bhikkhave from bhikkhu.','Reverse the two objects relative to the harmless-thought example.','Use the correct dative direction and new subject in the final clause.'
  ])
 ],
 'pali-translation-workshop':[
  build('prod-translation-agreement',M+'19.2','avijjā vihatā vijjā uppannā; tamo vihato āloko uppanno','Ignorance was banished and knowledge arose; darkness was banished and light arose.',[
   ['avijjā + vihata — feminine subject and agreeing participle','avijjā vihatā'],['vijjā + uppanna — feminine subject and agreeing participle','vijjā uppannā'],['tama + vihata — masculine subject and agreeing participle','tamo vihato'],['āloka + uppanna — masculine subject and agreeing participle','āloko uppanno']
  ],'The Pāli omits a finite copula in these compact clauses. Account for all four pairs, not only the English verbs.'),
  compose('prod-translation-four-pairs',M+'13.1','Āraddhaṁ kho pana me, bhikkhave, vīriyaṁ ahosi asallīnaṁ, upaṭṭhitā sati asammuṭṭhā, passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ.','My energy was aroused and unwavering, mendicants; mindfulness established and unconfused; the body tranquil and relaxed; the mind collected and unified.',[
   'Keep the four subjects distinct.','Use case and gender agreement for their descriptions.','Supply the past verb in the first clause, with understood predication in the remaining clauses if you use the source pattern.'
  ],['vīriya, sati, kāya, citta','āraddha, asallīna, upaṭṭhita, asammuṭṭha','passaddha, asāraddha, samāhita, ekagga','atthi'])
 ],
 'pali-reading-checkpoint':[
  build('prod-final-review-path',A+'11.3–11.4','Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati. So taṁ maggaṁ āsevati bhāveti bahulīkaroti.','As that person repeatedly reflects on that matter, a path arises. They cultivate, develop and make much of that path.',[
   ['ta — genitive singular participant','Tassa'],['ta + ṭhāna — neuter accusative object','taṁ ṭhānaṁ'],['often + paccavekkhati, genitive participle','abhiṇhaṁ paccavekkhato'],['magga — nominative subject + finite verb','maggo sañjāyati'],['ta — nominative pronoun','So'],['ta + magga — accusative object','taṁ maggaṁ'],['three finite cultivation verbs','āsevati bhāveti bahulīkaroti']
  ],'A path is first a subject and then an object. The first circumstance is expressed by a participle rather than a second finite verb.'),
  compose('prod-final-independent-path',A+'11.3–11.5','Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati. So taṁ maggaṁ āsevati bhāveti bahulīkaroti. Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti, anusayā byantīhontīti.','As that person repeatedly reflects on that matter, a path arises. They cultivate, develop and make much of that path. As they cultivate, develop and make much of that path, the fetters are entirely abandoned and the underlying tendencies end.',[
   'Write linked clauses rather than a list of words.','Distinguish nominative maggo from accusative maggaṁ.','Use genitive participles for the circumstances and finite verbs for the main events.','Distinguish the two plural subjects and predicates.','The source ends an outer quotation with ti; an independent answer need not add that closing marker.'
  ]),
  compose('prod-final-independent-simile',M+'25.7','So yvāssa maggo khemo sovatthiko pītigamanīyo taṁ maggaṁ vivareyya, pidaheyya kummaggaṁ, ūhaneyya okacaraṁ, nāseyya okacārikaṁ.','He would open the safe, secure, delightful path it had, close the wrong path, remove the male decoy deer and destroy the female decoy deer.',[
   'Connect the relative description of the safe path to its resumed object.','Use accusative objects and optatives for the hypothetical actions.','Keep the opposite verbs of opening and closing distinct.','Use the two different decoy objects with their corresponding verbs.'
  ])
 ]
};
