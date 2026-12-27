// Transfer practice for the first six existing Foundation units. Pāli excerpts
// are checked against the reviewed MN 19 / AN 5.57 segments in reading-notes.js.
// Models and explanations are EBS teaching aids. Open responses stay unscored.
const M='mn19:',A='an5.57:';
// Keep separately cited excerpts visibly separate; do not manufacture a
// continuous quotation when comparing two constructions.
const excerpts=(passages,exercise)=>({...exercise,ref:passages[0].ref,quote:passages[0].quote,refs:[...new Set(passages.map(p=>p.ref))],passages,stimulus:passages.map((p,i)=>(i+1)+'. '+p.quote).join('\n\n')});
const analysis={kind:'analysis',label:'Explain your reading',language:'en',note:'Compare your explanation with the source-based analysis. Your reasoning is self-reviewed and receives no automatic correctness score.'};
export const foundationPractice={
 'pali-sounds':[
  {id:'foundation-sounds-repair',kind:'type',label:'Repair a spelling',ref:A+'1.5',quote:'maraṇaṁ',language:'pi',answers:['maraṇaṁ'],
   stimulus:'Learner’s draft: maranam',stimulusLanguage:'en',prompt:'Restore the source spelling of the word for death. Check the inside of the word as well as its ending.',
   note:'The source has retroflex ṇ inside maraṇaṁ and a final nasal sign ṁ. Plain n and m lose two distinct written features; ṃ is also accepted for the final sign.'},
  {id:'foundation-sounds-long-u',kind:'type',label:'Repair a spelling',ref:M+'1.5',quote:'te bhikkhū',language:'pi',answers:['bhikkhū'],
   stimulus:'Learner’s draft of the noun: bhikkhu',stimulusLanguage:'en',prompt:'Write the noun for the mendicants as it occurs in the reply. Preserve both consonant groups and restore the vowel length.',
   note:'Bhikkhū has initial bh, medial k + kh and final long ū. In this reply it names the plural speakers; the spelling alone does not determine every possible case.'},
  {id:'foundation-sounds-whole-words',kind:'match',label:'Read the features in whole words',ref:M+'1.2',quote:'bhagavā sāvatthiyaṁ viharati',stimulus:'bhagavā sāvatthiyaṁ viharati',
   prompt:'Match each word with the spelling feature that distinguishes it from the other two.',
   pairs:[['bhagavā','Initial aspirated bh and final long ā'],['sāvatthiyaṁ','Internal long ā and a final nasal sign'],['viharati','An independent h, with no preceding consonant forming an aspirated pair']],
   note:'Inspect the word, not just its familiar meaning. In viharati the h follows a vowel; in bhagavā it belongs to the written consonant bh.'},
  excerpts([{ref:A+'1.1',quote:'pabbajitena'},{ref:M+'1.5',quote:'bhikkhū'}],{...analysis,id:'foundation-sounds-explain-groups',
   prompt:'Explain the difference between bb in the first excerpt and kkh in the second. Then identify the long vowel in the second word.',
   model:'Pabbajitena contains doubled b: bb, with no h. In bhikkhū, kkh consists of k followed by aspirated kh; the word also begins with bh and ends in long ū. Doubling, aspiration and vowel length are separate features to preserve.',
   checks:['Identify bb as a doubled consonant without aspiration.','Separate k + kh rather than treating h as an extra vowel or ignoring it.','Identify final ū as long.']})
 ],
 'pali-language-map':[
  {id:'foundation-map-role-transfer',kind:'cloze',label:'Follow a word into the next sentence',ref:A+'7.3–7.4',quote:'Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati. So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',
   stimulus:'Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato [1] sañjāyati. So taṁ [2] āsevati bhāveti bahulīkaroti.',
   prompt:'Use the two source forms of magga. First the path arises; in the next sentence the person cultivates that path.',
   blanks:[{answer:'maggo',cue:'magga as the subject of sañjāyati, “arises”'},{answer:'maggaṁ',cue:'magga as the shared object of the three following verbs'}],
   note:'The same path changes grammatical role across the sentence boundary: maggo is the subject; maggaṁ is the object. Preserve the difference when moving from meaning to form.'},
  {id:'foundation-map-plural-verb',kind:'type',label:'Find the information in the verb',ref:A+'11.2',quote:'yaṁ kammaṁ karissanti',stimulus:'yaṁ kammaṁ karissanti',language:'pi',answers:['karissanti'],
   prompt:'Which word tells you that the actors are “they”, rather than “I”? Copy that entire source word.',
   note:'Karissanti means “they will do” here. The workshop contrasts it with karissāmi, “I will do”. Kammaṁ still names the deed and does not by itself identify who acts.'},
  {id:'foundation-map-paired-alternatives',kind:'cloze',label:'Restore the relationship',ref:A+'1.8',quote:'kalyāṇaṁ vā pāpakaṁ vā',stimulus:'kalyāṇaṁ [1] pāpakaṁ [2]',
   prompt:'Restore both small words that make “good” and “bad” alternatives in the reflection.',
   blanks:[{answer:'vā',cue:'Connective following the first alternative'},{answer:'vā',cue:'Connective following the second alternative'}],
   note:'The source repeats vā after each alternative. These words supply the relation “or”; they do not describe the deed themselves.'},
  excerpts([{ref:A+'1.7',quote:'kammadāyādo'},{ref:A+'1.9',quote:'tassa dāyādo'}],{...analysis,id:'foundation-map-compound-relation',
   prompt:'Explain how each excerpt relates an heir to a deed. What is expressed inside the compound, and what does tassa point back to in the separate phrase?',
   model:'Kammadāyādo expresses “heir to deeds” within one compound: kamma supplies the relationship to deeds and dāyāda the heir. In tassa dāyādo, the relationship is expressed in separate words: tassa means “of that” and points back to the deed already introduced. Both require more than the isolated meaning “heir”.',
   checks:['Explain the relationship between the compound’s components.','Identify tassa as referring back to the deed in the surrounding reflection.','Do not treat the number of written words as the number of unrelated ideas.']})
 ],
 'pali-sentence':[
  {id:'foundation-sentence-expanded-map',kind:'match',label:'Map a complete opening sentence',ref:M+'1.2',quote:'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme.',stimulus:'ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme.',
   prompt:'Match the complete word groups with their contribution to the account of the same stay.',
   pairs:[['ekaṁ samayaṁ','The time of the account'],['bhagavā','The person who stays'],['sāvatthiyaṁ','The settlement locating the stay'],['viharati','The finite verb expressing the stay'],['jetavane','The grove that further locates the stay'],['anāthapiṇḍikassa ārāme','The monastery, identified by its association with Anāthapiṇḍika']],
   note:'The time, participant, action and nested location groups belong to one event. Anāthapiṇḍikassa stays with ārāme; it does not name another person performing viharati.'},
  {id:'foundation-sentence-shared-object',kind:'type',label:'Find a complete grammatical group',ref:A+'7.4',quote:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',stimulus:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',language:'pi',answers:['taṁ maggaṁ'],
   prompt:'Copy the two-word group that is the shared object of all three verbs. Include the word meaning “that”.',
   note:'Taṁ maggaṁ, “that path”, belongs with āsevati, bhāveti and bahulīkaroti. So supplies their subject. Three verbs do not require three separate objects here.'},
  {id:'foundation-sentence-dialogue-verbs',kind:'cloze',label:'Keep track of who acts',ref:M+'1.3–1.5',quote:'Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
   stimulus:'Tatra kho bhagavā bhikkhū [1]: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato [2].',
   prompt:'Restore the two reporting verbs introduced in the chapter’s conversation example: first the Buddha’s address, then the mendicants’ reply.',
   blanks:[{answer:'āmantesi',cue:'The source verb meaning “addressed”, with bhagavā as subject'},{answer:'paccassosuṁ',cue:'The source verb meaning “replied”, with te bhikkhū as subject'}],
   note:'The roles change at the reply. Āmantesi reports the Buddha’s address; paccassosuṁ reports the mendicants’ response. These are past narrative verbs in this conversation.'},
  {id:'foundation-sentence-three-actions',kind:'compare',label:'Translate a complete clause',ref:A+'7.4',quote:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',stimulus:'So taṁ maggaṁ āsevati bhāveti bahulīkaroti.',language:'en',
   prompt:'Translate the whole clause into English. Show who acts, what all three actions concern, and the three actions themselves.',
   model:'That person cultivates, develops and makes much of that path.',
   checks:['The same person is the subject of all three verbs.','That path is their shared object.','Preserve the three actions, even if your English wording differs.'],
   note:'This is an EBS study rendering. Natural alternatives, including singular “they”, may express the same roles. Compare the structure; this translation is self-reviewed, not automatically scored.'}
 ],
 'pali-noun-roles':[
  {id:'foundation-roles-undergoes-event',kind:'match',label:'Resolve roles from the construction',ref:M+'8.9',quote:'Kāye kilante cittaṁ ūhaññeyya.',stimulus:'Kāye kilante cittaṁ ūhaññeyya.',
   prompt:'Use the chapter’s reading, “When the body is tired, the mind would become troubled”, to match each group with its role.',
   pairs:[['Kāye kilante','The circumstance in which the main event occurs'],['cittaṁ','The subject undergoing the main event'],['ūhaññeyya','The finite verb describing what would happen']],
   note:'The main statement concerns what happens to the mind. Cittaṁ is a neuter nominative subject here, despite the final nasal sign. You need not name the construction of the introductory circumstance to identify these roles.'},
  {id:'foundation-roles-explicit-actor',kind:'type',label:'Locate an explicit participant',ref:M+'8.11',quote:'So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.',stimulus:'So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.',language:'pi',answers:['ahaṁ'],
   prompt:'Copy the first-person pronoun meaning “I”. It identifies the speaker who performs the actions on the mind.',
   note:'Ahaṁ names the actor. In this construction cittaṁ is the object of the actions, unlike its subject role in the preceding example. Bhikkhave addresses the listeners; it does not supply the actor.'},
  {id:'foundation-roles-actor-and-recipient',kind:'cloze',label:'Follow a participant through two roles',ref:M+'1.3–1.5',quote:'Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',
   stimulus:'Tatra kho [1] bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū [2] paccassosuṁ.',
   prompt:'Restore the two forms naming the Buddha. He first performs the address and then receives the reply. Use the forms introduced in the chapter.',
   blanks:[{answer:'bhagavā',cue:'The Buddha as the subject of āmantesi, “addressed”'},{answer:'bhagavato',cue:'The Buddha as the recipient of paccassosuṁ, “replied”'}],
   note:'Bhagavā and bhagavato refer to the same person in different roles. Bhikkhū, by contrast, retains its spelling while changing from the people addressed to the people replying.'},
  excerpts([{ref:M+'8.9',quote:'Kāye kilante cittaṁ ūhaññeyya.'},{ref:M+'8.11',quote:'So kho ahaṁ, bhikkhave, ajjhattameva cittaṁ saṇṭhapemi sannisādemi ekodiṁ karomi samādahāmi.'}],{...analysis,id:'foundation-roles-same-spelling',
   prompt:'A learner says, “Cittaṁ must be an object in both passages because it ends in ṁ.” Explain the mistake using the two constructions.',
   model:'In the first passage, cittaṁ is the subject: the mind would become troubled. Kāye kilante supplies the circumstance. In the second, ahaṁ is the subject and the speaker settles and collects cittaṁ, the object. Neuter nominative and accusative singular forms coincide here; the relationship to the verbs resolves the role.',
   checks:['State what happens to the mind in the first passage.','Identify the explicit actor and the object in the second.','Explain why the final sign alone cannot decide between these roles.']})
 ],
 'pali-agreement':[
  {id:'foundation-agreement-three-endings',kind:'cloze',label:'Apply agreement across three groups',ref:M+'13.1',quote:'upaṭṭhitā sati asammuṭṭhā, passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ',stimulus:'upaṭṭhitā sati [1], passaddho kāyo [2], samāhitaṁ cittaṁ [3]',
   prompt:'Restore the second description in each group, using the source forms from the chapter. Check which noun each description belongs to.',
   blanks:[{answer:'asammuṭṭhā',cue:'asammuṭṭha, “not lost”: describes feminine singular sati'},{answer:'asāraddho',cue:'asāraddha, “untroubled”: describes masculine singular kāyo'},{answer:'ekaggaṁ',cue:'ekagga, “unified”: describes neuter singular cittaṁ'}],
   note:'Agreement concerns case, number and gender, even when the endings are not identical. Sati belongs with asammuṭṭhā, kāyo with asāraddho, and cittaṁ with ekaggaṁ.'},
  {id:'foundation-agreement-find-plural',kind:'type',label:'Find a whole agreeing group',ref:M+'27.2',quote:'Etāni, bhikkhave, rukkhamūlāni, etāni suññāgārāni',stimulus:'Etāni, bhikkhave, rukkhamūlāni, etāni suññāgārāni',language:'pi',answers:['etāni suññāgārāni'],
   prompt:'Copy the complete two-word group meaning “these empty huts”. Both words must preserve the plural forms.',
   note:'Etāni agrees with suññāgārāni as neuter plural here. The address bhikkhave is not part of this noun group. The passage supplies two locations, but the prompt asks specifically for the empty huts.'},
  {id:'foundation-agreement-separated-descriptions',kind:'order',label:'Reconstruct a clause with separated descriptions',ref:M+'13.1',quote:'Āraddhaṁ kho pana me, bhikkhave, vīriyaṁ ahosi asallīnaṁ',parts:['Āraddhaṁ','kho pana me,','bhikkhave,','vīriyaṁ','ahosi','asallīnaṁ'],
   prompt:'Restore this clause in the order used in the cited source. The descriptions of energy occur on either side of the noun and other words.',
   note:'Āraddhaṁ and asallīnaṁ both describe vīriyaṁ. Ahosi supplies the past frame, and bhikkhave is an address. This task reconstructs this particular source order; it does not claim that every other word order is ungrammatical.'},
  { ...analysis,id:'foundation-agreement-embedded-object',ref:A+'7.2',quote:'sabbe sattā jarādhammā jaraṁ anatītā',stimulus:'sabbe sattā jarādhammā jaraṁ anatītā',
   prompt:'A learner groups every word as a plural description of “beings”. Explain which word must stay outside that agreeing group and why.',
   model:'Sabbe sattā is the plural subject group. Jarādhammā and anatītā describe those beings. Jaraṁ is the separate accusative singular object: old age is what they have not gone beyond. It keeps that role between the plural descriptions; proximity does not make it another plural adjective.',
   checks:['Connect sabbe, sattā, jarādhammā and anatītā to the plural beings.','Identify jaraṁ as the separate object.','Explain the role, rather than relying only on neighbouring endings.']}
 ],
 'pali-negation':[
  {id:'foundation-negation-parallel-predicates',kind:'cloze',label:'Preserve both negatives',ref:M+'8.4',quote:'na parabyābādhāya saṁvattati, na ubhayabyābādhāya saṁvattati',stimulus:'[1] parabyābādhāya saṁvattati, [2] ubhayabyābādhāya saṁvattati',
   prompt:'Restore the particle in both clauses. Each denies that the thought leads to the stated harm.',
   blanks:[{answer:'na',cue:'Negative before the predicate about harm to others'},{answer:'na',cue:'Negative before the predicate about harm to both oneself and others'}],
   note:'Both clauses use na. If you combine their meanings in English, keep both outcomes within the negative scope.'},
  {id:'foundation-negation-paired-warnings',kind:'cloze',label:'Recognise two instructions',ref:M+'27.2',quote:'mā pamādattha; mā pacchā vippaṭisārino ahuvattha',stimulus:'[1] pamādattha; [2] pacchā vippaṭisārino ahuvattha',
   prompt:'Restore the prohibitive particle in each warning. The second refers to regret later on.',
   blanks:[{answer:'mā',cue:'Particle in “Do not be negligent”'},{answer:'mā',cue:'Particle introducing the warning about later regret'}],
   note:'Mā marks both as warnings. Pacchā means “later”; the second clause is not a report of past regret. Preserve long ā in the particle.'},
  excerpts([{ref:M+'8.4',quote:'na parabyābādhāya saṁvattati'},{ref:A+'1.3',quote:'jaraṁ anatīto'},{ref:M+'27.2',quote:'mā pacchā vippaṭisārino ahuvattha'}],{id:'foundation-negation-three-functions',kind:'match',label:'Distinguish what the negative does',
   prompt:'Match each separately cited excerpt with its kind of negative expression in context.',
   pairs:[['na parabyābādhāya saṁvattati','A particle denies a stated outcome'],['jaraṁ anatīto','A negative prefix belongs inside a description'],['mā pacchā vippaṭisārino ahuvattha','A prohibitive particle introduces a warning about later regret']],
   note:'Na denies the predicate, an- belongs inside anatīto, and mā makes the last excerpt a warning. Different grammatical jobs require different English readings.'}),
  {id:'foundation-negation-full-scope',kind:'compare',label:'Translate the negative with its continuation',ref:A+'7.2',quote:'na kho ahaññeveko jarādhammo jaraṁ anatīto, atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā jarādhammā jaraṁ anatītā',stimulus:'na kho ahaññeveko jarādhammo jaraṁ anatīto, atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā jarādhammā jaraṁ anatītā',language:'en',
   prompt:'Translate both parts as one argument. Use the continuation about all beings to check what the opening “not” rejects.',
   support:['ahaññeveko — “only I”; jarādhammo — subject to aging; anatīto — not exempt','atha kho — rather; yāvatā — as far as; sattānaṁ — of beings','āgati / gati — coming / going; cuti / upapatti — passing away / rebirth','sabbe sattā — all beings; jarādhammā / anatītā — plural descriptions'],
   model:'It is not only I who am subject to aging and not exempt from old age. Rather, wherever beings come and go, pass away and are reborn, all beings are subject to aging and not exempt from old age.',
   checks:['The opening negative rejects “only I”, not the speaker’s liability to aging.','The negative inside anatīto remains “not exempt”.','The continuation includes all beings in the same description.','Keep the coming, going, passing away and rebirth expressions in your fuller reading.'],
   note:'This is an EBS study rendering for comparing scope. The two negatives affect different expressions; they do not cancel. Your English translation is self-reviewed and never graded by exact wording.'}
 ]
};
