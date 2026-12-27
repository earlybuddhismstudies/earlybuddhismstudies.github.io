// Worked reading and transfer practice for the next four Foundation units.
// Every Pāli quotation is an attested excerpt of the reviewed MN 19 / AN 5.57
// source in reading-notes.js. English glosses and models are EBS teaching aids.
const M='mn19:',A='an5.57:';
const excerpts=(passages,exercise)=>({...exercise,ref:passages[0].ref,quote:passages[0].quote,refs:[...new Set(passages.map(p=>p.ref))],passages,stimulus:passages.map((p,i)=>(i+1)+'. '+p.quote).join('\n\n')});
const analysis={kind:'analysis',label:'Explain your reading',language:'en',note:'Compare your explanation with the source-based analysis and its checks. This open response is self-reviewed and receives no automatic correctness score.'};

export const relationsWorkshops={
 'pali-pronouns':{
  title:'Follow a reference without losing the participants',
  paragraphs:['A pronoun is a reading instruction: recover a person or thing from its grammatical form and the surrounding passage. Keep a small participant list as you read. Change the reference when the scene changes, rather than carrying the same English replacement through every occurrence.'],
  sections:[{
   title:'1. Reopen the participant list in a new scene',
   paragraphs:['The cowherd comparison first introduces gopālako, the cowherd, and gāvo, the cattle. In the following sentence, So continues the singular actor and tā gāvo identifies the plural object. AN 5.57 instead introduces an ariyasāvako, a noble disciple, before describing what So does with the path. So has a similar grammatical job in both scenes, but its referent changes. Identify the participant in each passage before choosing “he”, “they” or “that person” in English.'],
   examples:[
    {pali:'gopālako gāvo rakkheyya',ref:M+'7.1',gloss:'A cowherd would guard the cattle.',note:'Clause excerpt introducing the participants.'},
    {pali:'So tā gāvo',ref:M+'7.2',gloss:'That person … those cattle.',note:'Subject and object excerpt; the action follows.'},
    {pali:'Sa kho so, bhikkhave, ariyasāvako iti paṭisañcikkhati:',ref:A+'7.1',gloss:'That noble disciple reflects in this way.',note:'Complete introductory source segment.'},
    {pali:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',ref:A+'7.4',gloss:'That person cultivates, develops and makes much of that path.',note:'Complete source segment continuing the disciple’s activity.'}
   ],refs:[M+'7.1',M+'7.2',A+'7.1',A+'7.4']
  },{
   title:'2. Separate the person referred to from the relationship',
   paragraphs:['Me refers to the speaker in both examples below, but the English relationship differs. With cittaṁ it identifies whose mind is meant. In the arising-thought sentence it relates the event to the person experiencing it. Finding “the speaker” therefore settles only the reference; the construction still determines whether English needs “my” or “in me”. In the closing instruction, vo instead identifies the listeners receiving the instruction. Keep the speaker and the audience separate.'],
   examples:[
    {pali:'me cittaṁ',ref:M+'8.13',gloss:'My mind.',note:'Noun-group excerpt.'},
    {pali:'uppanno kho me ayaṁ kāmavitakko',ref:M+'3.3',gloss:'This sensual thought has arisen in me.',note:'Clause excerpt within the speaker’s reflection.'},
    {pali:'Ayaṁ vo amhākaṁ anusāsanī',ref:M+'27.2',gloss:'This is our instruction to you.',note:'Clause excerpt; the gloss keeps the printed first-person plural relationship.'}
   ],refs:[M+'8.13',M+'3.3',M+'27.2']
  },{
   title:'3. Let the noun complete the demonstrative',
   paragraphs:['Ayaṁ points to kāmavitakko in the thought passage and to anusāsanī in the instruction. The first noun is masculine singular, the second feminine singular; the same printed demonstrative can occur with either. A later reflection has ayaṁ nekkhammavitakko, “this thought of renunciation”. Transfer the method: locate the noun, connect the demonstrative to it and read the complete group. Do not decide the reference or gender from ayaṁ alone.'],
   examples:[{pali:'ayaṁ nekkhammavitakko',ref:M+'8.3',gloss:'This thought of renunciation.',note:'Demonstrative and noun excerpt.'}],
   refs:[M+'3.3',M+'27.2',M+'8.3']
  }],
  takeaway:'Resolve the referent, its grammatical role and its relationship to the speaker separately; then check the complete noun group.'
 },
 'pali-instrumental':{
  title:'Distinguish the actor, the means and the thing affected',
  paragraphs:['An instrumental becomes easier to read when you place it within a complete event. Ask three separate questions: who carries out the action, what is affected, and what means or channel is named? A sentence need not express all three in the same grammatical pattern.'],
  sections:[{
   title:'1. Give the tool its own place in the event',
   paragraphs:['In the cowherd excerpt, So is the singular actor, tā gāvo the cattle affected, and daṇḍena the staff used. Ākoṭeyya supplies “would tap”. Keep the staff distinct from both the cowherd and the cattle when drawing your role map. The cattle are plural while the staff is singular; the instrumental does not take its number from the neighbouring object. Read tato tato as “on this side and that”, a circumstance of the action.'],
   examples:[{pali:'So tā gāvo tato tato daṇḍena ākoṭeyya',ref:M+'7.2',gloss:'That person would tap those cattle with a staff on this side and that.',note:'Clause excerpt; further actions follow in the source.'}],
   refs:[M+'7.1',M+'7.2']
  },{
   title:'2. Check whether the instrumental names an agent',
   paragraphs:['In the opened-path example, maggo is what is described as opened. Vivaṭo, “opened”, and khemo, “safe”, belong with that masculine singular noun; mayā names the agent, “by me”. An English translation can say “I have opened the safe path”, but that makes a different grammatical arrangement. Do not relabel mayā as a Pāli nominative just because English makes “I” its subject. Here the instrumental identifies a person acting, not a tool.'],
   examples:[{pali:'vivaṭo mayā khemo maggo',ref:M+'26.13',gloss:'The safe path has been opened by me.',note:'Clause excerpt; English displays the agent relationship explicitly.'}],
   refs:[M+'26.13']
  },{
   title:'3. Keep the construction when the ending changes',
   paragraphs:['In AN 5.57, itthiyā and purisena name alternative agents of reviewing. The plural subjects to be reviewed are ṭhānāni; that plural does not turn each agent into a plural noun. Later, kāyena, vācāya and manasā name three channels of conduct. Each goes with the repeated duccaritaṁ caranti, “they engage in misconduct”. Their different endings do not make them different kinds of sentence participant. Check the relationship first, then learn the particular source form.'],
   examples:[
    {pali:'itthiyā vā purisena vā',ref:A+'1.1',gloss:'By a woman or by a man.',note:'Agent-list excerpt from the reviewing instruction.'},
    {pali:'kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti',ref:A+'2.2',gloss:'They engage in misconduct by body, by speech and by mind.',note:'Three-clause excerpt; the English states the repeated predicate once.'}
   ],refs:[A+'1.1',A+'2.2']
  }],
  takeaway:'Map the whole event before translating an instrumental: it can identify a tool, an agent or a channel in these source constructions.'
 },
 'pali-genitive':{
  title:'Build noun relationships from the inside outward',
  paragraphs:['A genitive usually needs something else to complete its relationship. Ask what it depends on before deciding how to translate it. The resulting group can then serve another role in the larger sentence: a place, an object or the description of a state.'],
  sections:[{
   title:'1. Preserve the role of the complete group',
   paragraphs:['Anāthapiṇḍikassa tells you whose monastery is meant; ārāme still locates the Buddha’s stay. Putting the two words together does not turn the whole expression into a subject. In nati hoti cetaso, cetaso identifies the mind whose inclination is being described, while nati remains the subject of hoti. Work outward from the dependent word to its head, and from that group to the clause. An English possessive is one way of expressing the relationship, not a replacement for the role map.'],
   examples:[
    {pali:'anāthapiṇḍikassa ārāme',ref:M+'1.2',gloss:'In Anāthapiṇḍika’s monastery.',note:'Genitive and locative group excerpt.'},
    {pali:'nati hoti cetaso',ref:M+'6.1',gloss:'There is an inclination of the mind.',note:'Main-clause excerpt from the longer statement.'}
   ],refs:[M+'1.2',M+'6.1']
  },{
   title:'2. Resolve a shared form from its construction',
   paragraphs:['Compare the two occurrences of bhagavato. In the opening conversation, the mendicants reply to the Buddha: the form gives the recipient. At the close, they approve bhagavato bhāsitaṁ, “what the Buddha said”: it relates the spoken words to their speaker. Bhāsitaṁ is the object of approval, while te bhikkhū identifies the people approving. Translating every bhagavato as “to the Buddha” would lose this second relationship. Identify what the form connects with in each sentence.'],
   examples:[
    {pali:'te bhikkhū bhagavato paccassosuṁ',ref:M+'1.5',gloss:'Those mendicants replied to the Buddha.',note:'Reply-report excerpt.'},
    {pali:'Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.',ref:M+'27.4',gloss:'Satisfied, those mendicants approved what the Buddha said.',note:'Complete closing source segment.'}
   ],refs:[M+'1.5',M+'27.4']
  },{
   title:'3. Keep an adjective with its genitive noun',
   paragraphs:['Akusalānaṁ dhammānaṁ is one group, not two unrelated “of” expressions. Both forms are genitive plural; the adjective tells you which qualities are meant. The later kusalānaṁ dhammānaṁ supplies a contrasting group. Keep ādīnavaṁ, “drawback”, outside the first group: it names what is seen. This combines three earlier skills—recognising a negative word, checking adjective agreement and separating a dependent noun group from the object that it qualifies.'],
   examples:[
    {pali:'akusalānaṁ dhammānaṁ ādīnavaṁ',ref:M+'7.5',gloss:'The drawback of unskillful qualities.',note:'Object phrase with a dependent genitive group.'},
    {pali:'kusalānaṁ dhammānaṁ',ref:M+'7.5',gloss:'Of skillful qualities.',note:'Contrasting genitive-group excerpt.'}
   ],refs:[M+'7.5']
  }],
  takeaway:'Find the word that the genitive depends on, keep agreeing words together, and identify the complete group’s role in the sentence.'
 },
 'pali-person-tense':{
  title:'Keep person, number and time in one reading',
  paragraphs:['A useful verb record has three separate entries: who acts, how many participants the form refers to, and the grammatical tense. Check these against the sentence before choosing natural English. A familiar meaning such as “do” or “be” is not enough to recover the complete form.'],
  sections:[{
   title:'1. Follow the participants through a narrative',
   paragraphs:['The opening narrative moves from viharati, a third-person singular present, to āmantesi, a third-person singular past, and then paccassosuṁ, a third-person plural past. The subject changes at the reply: te bhikkhū names the plural speakers. Later, ahaṁ and addasaṁ report the speaker’s own seeing: “I saw”. Addasaṁ is first-person singular past. Read the participant and verb together; a past report need not concern the same person or number as the previous report.'],
   examples:[
    {pali:'bhagavā sāvatthiyaṁ viharati',ref:M+'1.2',gloss:'The Buddha was staying near Sāvatthī.',note:'Clause excerpt; natural English uses a narrative past for the Pāli present.'},
    {pali:'bhagavā bhikkhū āmantesi',ref:M+'1.3',gloss:'The Buddha addressed the mendicants.',note:'Address-report excerpt.'},
    {pali:'te bhikkhū bhagavato paccassosuṁ',ref:M+'1.5',gloss:'Those mendicants replied to the Buddha.',note:'Reply-report excerpt.'},
    {pali:'Evameva kho ahaṁ, bhikkhave, addasaṁ',ref:M+'7.5',gloss:'In just this way, mendicants, I saw …',note:'Opening excerpt; the objects of seeing follow.'}
   ],refs:[M+'1.2',M+'1.3',M+'1.5',M+'7.5']
  },{
   title:'2. Change the actors without changing the deed',
   paragraphs:['Compare the two inheritance passages. Karissāmi and bhavissāmī refer to the individual speaker; karissanti and bhavissantī refer to plural beings. Dāyādo correspondingly becomes dāyādā, “heirs”. Yet yaṁ kammaṁ remains the singular object, “whatever deed”, and tassa still refers back to that deed. Changing the number of the actors does not require making every noun plural. Keep both future verbs with their actors, and the relative reference with the deed.'],
   examples:[
    {pali:'Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā— tassa dāyādo bhavissāmī',ref:A+'1.8-9',gloss:'Whatever deed I will do, good or bad, I shall be its heir.',note:'Two-clause excerpt; final ī is the printed spelling before the quotation boundary.'},
    {pali:'yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī',ref:A+'11.2',gloss:'Whatever deed they will do, good or bad, they shall be its heirs.',note:'Parallel two-clause excerpt; final ī is retained from the source.'}
   ],refs:[A+'1.8-9',A+'11.2']
  },{
   title:'3. Check translation without reclassifying the Pāli',
   paragraphs:['An English narrative can say “was staying” for viharati, while an English relative clause can say “whatever deeds I do” for yaṁ kammaṁ karissāmi. These choices do not make viharati a Pāli past or karissāmi a Pāli present. Keep two lines in your notes: the grammatical analysis of the source and your contextual English rendering. Revise a translation when it changes the participant or reference; do not demand identical tense labels across both languages.'],
   refs:[M+'1.2',A+'1.8-9']
  }],
  takeaway:'Read each finite verb with its participant; preserve its person and number, and distinguish Pāli grammatical tense from natural English tense.'
 }
};

export const relationsPractice={
 'pali-pronouns':[
  {id:'relations-pronouns-new-thought',kind:'type',label:'Transfer a demonstrative to a new noun',ref:M+'8.3',quote:'uppanno kho me ayaṁ nekkhammavitakko',stimulus:'uppanno kho me ayaṁ nekkhammavitakko',language:'pi',answers:['ayaṁ nekkhammavitakko'],
   prompt:'Copy the complete two-word group meaning “this thought of renunciation”. Include the demonstrative and the noun it identifies.',
   note:'Ayaṁ belongs with nekkhammavitakko. The method is the same as with ayaṁ kāmavitakko, but the thought named by the noun is different.'},
  {id:'relations-pronouns-speaker-listeners',kind:'cloze',label:'Keep the speaker and listeners distinct',ref:M+'27.2',quote:'Ayaṁ vo amhākaṁ anusāsanī',stimulus:'Ayaṁ [1] [2] anusāsanī',
   prompt:'Restore the source pronouns in the closing instruction: first its recipients, then the relationship expressed as “our”.',
   blanks:[{answer:'vo',cue:'The short plural form meaning “to you”, referring to the listeners'},{answer:'amhākaṁ',cue:'The first-person genitive plural form, “our”'}],
   note:'Vo identifies the recipients; amhākaṁ supplies the first-person possessive relationship. The English study gloss keeps the source’s printed plural form.'},
  excerpts([{ref:M+'8.13',quote:'me cittaṁ'},{ref:M+'3.3',quote:'uppanno kho me ayaṁ kāmavitakko'},{ref:M+'27.2',quote:'Ayaṁ vo amhākaṁ anusāsanī'}],
   {id:'relations-pronouns-contextual-links',kind:'match',label:'Read a short pronoun in its construction',
    prompt:'Match each excerpt with the relationship supplied by me or vo in that particular construction.',
    pairs:[['me cittaṁ','Me identifies whose mind is meant'],['uppanno kho me ayaṁ kāmavitakko','Me identifies the person in whom the thought arises'],['Ayaṁ vo amhākaṁ anusāsanī','Vo identifies the listeners receiving the instruction']],
    note:'Reference and grammatical relationship are separate questions. Me refers to the speaker in both of its examples, but “my” and “in me” express different contextual links.'}),
  excerpts([{ref:M+'7.1',quote:'gopālako gāvo rakkheyya'},{ref:M+'7.2',quote:'So tā gāvo tato tato daṇḍena ākoṭeyya'},{ref:A+'7.1',quote:'Sa kho so, bhikkhave, ariyasāvako iti paṭisañcikkhati:'},{ref:A+'7.4',quote:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.'}],
   {...analysis,id:'relations-pronouns-two-scenes',
    prompt:'Read excerpts 1–2 as one scene and 3–4 as another. Does So refer to the same person in excerpts 2 and 4? Explain the reference and the object in each scene.',
    model:'In the first scene, So resumes the cowherd introduced in excerpt 1, and tā gāvo names the cattle as the object. In the second, So continues the noble disciple introduced in excerpt 3, and taṁ maggaṁ names the path as the object. The pronoun has a similar subject role, but a different contextual referent.',
    checks:['Recover the cowherd from the first introduction.','Recover the noble disciple from the second introduction.','Keep the cattle and the path distinct from the subjects acting on them.']})
 ],
 'pali-instrumental':[
  {id:'relations-instrumental-event-map',kind:'match',label:'Combine pronouns, roles and means',ref:M+'7.2',quote:'So tā gāvo tato tato daṇḍena ākoṭeyya',stimulus:'So tā gāvo tato tato daṇḍena ākoṭeyya',
   prompt:'Match the four parts of this event with their roles. Keep the actor, the cattle and the staff separate.',
   pairs:[['So','The singular participant carrying out the action'],['tā gāvo','The plural object affected'],['daṇḍena','The singular means used'],['ākoṭeyya','The finite verb meaning “would tap”']],
   note:'The staff is not another actor or another member of the cattle group. Its instrumental role and singular number belong to its own relationship with the action.'},
  {id:'relations-instrumental-reviewers',kind:'cloze',label:'Restore the agents of an instruction',ref:A+'1.1',quote:'ṭhānāni abhiṇhaṁ paccavekkhitabbāni itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā',stimulus:'ṭhānāni abhiṇhaṁ paccavekkhitabbāni [1] vā [2] vā gahaṭṭhena vā pabbajitena vā',
   prompt:'Restore the first two agents named in the reviewing instruction. Use the instrumental forms taught in the chapter.',
   blanks:[{answer:'itthiyā',cue:'itthi, “woman”: by a woman'},{answer:'purisena',cue:'purisa, “man”: by a man'}],
   note:'Itthiyā and purisena are singular instrumental agents. Ṭhānāni names the plural subjects to be reviewed; its number does not make these agents plural.'},
  {id:'relations-instrumental-opened-path',kind:'build',label:'Build a sentence · agent and agreement',ref:M+'26.13',quote:'vivaṭo mayā khemo maggo',stimulus:'The safe path has been opened by me.',stimulusLanguage:'en',language:'pi',
   prompt:'Use the attested pattern from the chapter. Supply the description “opened”, the agent, then the safe path.',
   blanks:[{answer:'vivaṭo',cue:'vivaṭa, “opened”: masculine nominative singular, describing the path'},{answer:'mayā',cue:'First-person instrumental singular: by me'},{answer:'khemo',cue:'khema, “safe”: masculine nominative singular'},{answer:'maggo',cue:'magga, “path”: nominative singular subject'}],
   note:'Vivaṭo and khemo describe maggo. Mayā is the agent of opening. These slots reconstruct one cited pattern; another grammatical Pāli order may also be possible.'},
  {...analysis,id:'relations-instrumental-channels-not-actors',ref:A+'2.2',quote:'kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti',stimulus:'kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti',
   prompt:'A learner translates this as “The body, speech and mind each act.” Explain what the three instrumental forms actually contribute, and identify what is repeated.',
   support:['The surrounding passage concerns people engaging in misconduct.','duccaritaṁ caranti — they engage in misconduct'],
   model:'Kāyena, vācāya and manasā identify the bodily, verbal and mental channels of the conduct. They do not replace the people under discussion as three separate grammatical subjects. The object duccaritaṁ and the verb caranti are repeated for each channel. English may express that common predicate once while preserving all three channels.',
   checks:['Identify the three channels rather than inventing three subjects.','Find the repeated object and verb.','Do not reject vācāya or manasā merely because they lack the ending -ena.']}
 ],
 'pali-genitive':[
  {id:'relations-genitive-spoken-words',kind:'type',label:'Read a familiar form with a new dependent word',ref:M+'27.4',quote:'bhagavato bhāsitaṁ',stimulus:'bhagavato bhāsitaṁ',language:'pi',answers:['bhagavato'],
   prompt:'Copy the genitive form identifying whose spoken words the mendicants approve in the closing sentence.',
   note:'Bhagavato is genitive here, relating the spoken words to the Buddha. The same spelling supplies the recipient of the reply in MN 19:1.5.'},
  {id:'relations-genitive-contrasting-groups',kind:'cloze',label:'Keep both genitive groups intact',ref:M+'7.5',quote:'akusalānaṁ dhammānaṁ ādīnavaṁ okāraṁ saṅkilesaṁ, kusalānaṁ dhammānaṁ nekkhamme ānisaṁsaṁ vodānapakkhaṁ',stimulus:'[1] [2] ādīnavaṁ okāraṁ saṅkilesaṁ, [3] [4] nekkhamme ānisaṁsaṁ vodānapakkhaṁ',
   prompt:'Restore the two contrasting genitive plural groups: first “of unskillful qualities”, then “of skillful qualities”.',
   blanks:[{answer:'akusalānaṁ',cue:'akusala, “unskillful”: genitive plural adjective'},{answer:'dhammānaṁ',cue:'dhamma, “quality”: genitive plural noun in the first group'},{answer:'kusalānaṁ',cue:'kusala, “skillful”: genitive plural adjective'},{answer:'dhammānaṁ',cue:'dhamma, “quality”: genitive plural noun in the second group'}],
   note:'Each adjective belongs with its own dhammānaṁ. The repeated noun does not merge the two groups: their contrasting descriptions remain important.'},
  excerpts([{ref:M+'1.2',quote:'anāthapiṇḍikassa ārāme'},{ref:M+'6.1',quote:'nati hoti cetaso'},{ref:M+'26.1',quote:'atthassa viññāpanāya'}],
   {id:'relations-genitive-dependencies',kind:'match',label:'Identify what each genitive completes',
    prompt:'Match each source expression with the relationship supplied by its genitive.',
    pairs:[['anāthapiṇḍikassa ārāme','The person associated with the monastery where the stay occurs'],['nati hoti cetaso','The mind whose inclination is being described'],['atthassa viññāpanāya','The content of making something known']],
    note:'Genitive relationships are not limited to physical ownership. Read the dependent word with the noun or verbal noun that it completes.'}),
  excerpts([{ref:M+'1.5',quote:'te bhikkhū bhagavato paccassosuṁ'},{ref:M+'27.4',quote:'Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.'}],
   {...analysis,id:'relations-genitive-same-form-different-link',
    prompt:'A learner reads both occurrences of bhagavato as “to the Buddha”. Explain which occurrence needs a different relationship and what connects to it.',
    model:'In the first excerpt, bhagavato identifies the recipient of paccassosuṁ: the mendicants replied to the Buddha. In the second, it depends on bhāsitaṁ, what was said: the mendicants approved the Buddha’s spoken words. The spelling is shared, but the recipient relationship and the genitive relationship differ.',
    checks:['Keep the recipient of the reply distinct from the people replying.','Connect the second bhagavato with bhāsitaṁ.','Use the construction, rather than the spelling alone, to settle the function.']}),
  {id:'relations-cumulative-closing-response',kind:'compare',label:'Cumulative reading · reference, agreement and noun roles',ref:M+'27.4',quote:'Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.',stimulus:'Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.',language:'en',
   prompt:'Translate the whole closing sentence. Keep the people responding, their description and what they approve distinct.',
   support:['attamanā — satisfied; a plural description of the mendicants','te bhikkhū — those mendicants','bhāsitaṁ — what was said, the spoken words; abhinandunti — they approved'],
   model:'Satisfied, those mendicants approved what the Buddha said.',
   checks:['Attamanā describes te bhikkhū, the plural subject.','Bhagavato relates the spoken words to the Buddha.','Bhāsitaṁ names what is approved; it is not another person approving.','Preserve the reported action of approval.'],
   note:'This EBS reading aid combines pronoun reference, agreement, the genitive relationship and subject/object analysis. Compare these relationships, not an exact English wording; the response is self-reviewed.'}
 ],
 'pali-person-tense':[
  {id:'relations-verbs-narrative-sequence',kind:'match',label:'Read changing verb forms in one narrative',ref:M+'1.2–1.5',quote:'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme. Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',stimulus:'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme. Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
   prompt:'Match each finite verb with its grammatical person, number and tense in this opening narrative.',
   pairs:[['viharati','Third-person singular present, with the Buddha as subject'],['āmantesi','Third-person singular past, reporting the Buddha’s address'],['paccassosuṁ','Third-person plural past, reporting the mendicants’ reply']],
   note:'A continuous narrative can contain different Pāli tenses. The subject also changes when the mendicants reply; keep person and number with the appropriate participant.'},
  {id:'relations-verbs-plural-future-pair',kind:'cloze',label:'Keep both futures with the plural actors',ref:A+'11.2',quote:'yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī',stimulus:'yaṁ kammaṁ [1]—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā [2]',
   prompt:'Restore both third-person plural futures in the source’s inheritance statement. Preserve the printed final vowel before the quotation boundary.',
   blanks:[{answer:'karissanti',cue:'karoti: they will do'},{answer:'bhavissantī',cue:'bhavati: they shall be; use the source spelling before ti'}],
   note:'The actors are plural in both clauses. Kammaṁ still names a singular deed, and the source prints the second future with final ī at its quotation boundary.'},
  {id:'relations-verbs-first-person-past',kind:'type',label:'Find the speaker’s past action',ref:M+'7.5',quote:'Evameva kho ahaṁ, bhikkhave, addasaṁ akusalānaṁ dhammānaṁ ādīnavaṁ',stimulus:'Evameva kho ahaṁ, bhikkhave, addasaṁ akusalānaṁ dhammānaṁ ādīnavaṁ',language:'pi',answers:['addasaṁ'],
   prompt:'Copy the finite verb reporting what the speaker saw. Use the chapter’s first-person past form.',
   note:'Addasaṁ means “I saw”. Ahaṁ identifies the same first-person speaker. Bhikkhave addresses the listeners; it does not make the verb second person.'},
  excerpts([{ref:M+'1.2',quote:'bhagavā sāvatthiyaṁ viharati'},{ref:A+'1.8',quote:'Yaṁ kammaṁ karissāmi'}],
   {...analysis,id:'relations-verbs-translation-tense',
    prompt:'The English readings “The Buddha was staying near Sāvatthī” and “whatever deeds I do” use past and present wording. Do those choices establish the grammatical tenses of viharati and karissāmi? Explain.',
    model:'No. Viharati is a Pāli third-person singular present even when an English narrative says “was staying”. Karissāmi is a Pāli first-person singular future even when natural English uses “whatever deeds I do”. Analyse the actual Pāli forms with their participants, then choose an English rendering suitable for the construction.',
    checks:['Identify viharati as third-person singular present.','Identify karissāmi as first-person singular future.','Keep grammatical analysis separate from a mechanical reading of English tense.']}),
  {id:'relations-cumulative-inheritance',kind:'cloze',label:'Cumulative reading · reference, agreement and future verbs',ref:A+'11.2',quote:'yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī',stimulus:'[1] kammaṁ [2]—kalyāṇaṁ [3] pāpakaṁ [4]—[5] [6] [7]',
   prompt:'Rebuild the linked statement about plural actors and a singular deed. Combine the relative reference, alternatives, heir description and both futures.',
   blanks:[{answer:'yaṁ',cue:'The relative form agreeing with singular accusative kammaṁ: whatever'},{answer:'karissanti',cue:'The first future: they will do'},{answer:'vā',cue:'Particle following the first alternative, “good”'},{answer:'vā',cue:'Particle following the second alternative, “bad”'},{answer:'tassa',cue:'The genitive pronoun referring back to that deed'},{answer:'dāyādā',cue:'dāyāda, “heir”: the plural description of the actors'},{answer:'bhavissantī',cue:'The second future: they shall be; preserve the source’s final ī before ti'}],
   note:'Yaṁ and tassa refer to the same singular deed. The two futures and dāyādā concern plural actors. Vā keeps good and bad as alternatives. All seven forms belong to one connected source construction.'}
 ]
};
