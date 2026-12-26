// Additional cumulative exercises, all quotations from the checked Bilara
// MS Pāli texts MN 19 and AN 5.57. English explanations/renderings: EBS.
const M='mn19:',A='an5.57:';
const fill=(id,ref,quote,answer,prompt,note)=>({id,kind:'type',label:'Transfer to a new passage',ref,quote,stimulus:quote.replace(answer,'[…]'),prompt,language:'pi',answers:[answer],note});
const match=(id,ref,quote,pairs,note)=>({id,kind:'match',label:'Integrated grammatical analysis',ref,quote,stimulus:quote,pairs,prompt:'Match each form with its role or meaning in this passage.',note});
const compare=(id,ref,quote,model,checks,label='Extended translation')=>({id,kind:'compare',label,ref,quote,stimulus:quote,prompt:'Translate the passage into English, then compare its meaning with the study rendering.',model,checks,note:'Self-reviewed reading, without automatic grading. Preserve the grammatical relationships even if your English wording differs.'});
const cumulative=e=>({...e,label:'Cumulative review · '+e.label});
const cloze=(id,ref,quote,blanks,note)=>{
 // Blanks occur in source order. Find exact successive substrings; multiple
 // occurrences are made unambiguous by choosing the preceding context in quote.
 let cursor=0,stimulus='';
 for(const [i,b] of blanks.entries()){
  const at=quote.indexOf(b.answer,cursor);
  if(at<0)throw new Error('Unattested cloze answer '+id+': '+b.answer);
  stimulus+=quote.slice(cursor,at)+'['+(i+1)+']';cursor=at+b.answer.length;
 }
 stimulus+=quote.slice(cursor);
 return {id,kind:'cloze',label:'Cumulative review · Complete the passage',ref,quote,stimulus,blanks,prompt:'Supply the exact Pāli form for every numbered blank.',language:'pi',note};
};
export const cumulativeExercises={
 'pali-quotation':[
  cloze('cum-foundations-dialogue',M+'1.2–1.5','ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme. Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',[
   {answer:'viharati',cue:'Present finite verb: stays'},
   {answer:'anāthapiṇḍikassa',cue:'Genitive: of Anāthapiṇḍika'},
   {answer:'bhikkhū',cue:'Accusative plural: the mendicants addressed'},
   {answer:'bhikkhavo',cue:'Vocative plural: mendicants!'},
   {answer:'paccassosuṁ',cue:'Past plural: replied'}
  ],'The subject changes from the Buddha to the mendicants. The case and verb endings show the roles, and the quotation marker ti closes both spoken expressions.'),
  cumulative(match('cum-foundations-grammar',M+'1.2–1.5','ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme. Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ.',[
   ['bhagavā','nominative singular'],
   ['sāvatthiyaṁ','location of dwelling'],
   ['anāthapiṇḍikassa','genitive marking association'],
   ['bhikkhavo','vocative address'],
   ['paccassosuṁ','plural past verb']
  ],'Use subject, location, genitive, address, person and tense together.')),
  cumulative(compare('cum-foundations-translation',M+'1.1–1.6','Evaṁ me sutaṁ— ekaṁ samayaṁ bhagavā sāvatthiyaṁ viharati jetavane anāthapiṇḍikassa ārāme. Tatra kho bhagavā bhikkhū āmantesi: “bhikkhavo”ti. “Bhadante”ti te bhikkhū bhagavato paccassosuṁ. Bhagavā etadavoca:','Thus have I heard. At one time the Buddha was staying near Sāvatthī, in Jeta’s Grove, Anāthapiṇḍika’s monastery. There the Buddha addressed the mendicants: “Mendicants!” “Venerable sir,” the mendicants replied to the Buddha. The Buddha said this:',[
   'Keep the speaker of the opening formula distinct from the Buddha.',
   'Give both the location and the association with Anāthapiṇḍika.',
   'The Buddha addresses the mendicants; they reply to him.',
   'The last phrase introduces the following speech.'
  ]))
 ],
 'an557-aging':[
  fill('age-transfer-plural',A+'7.2','sabbe sattā jarādhammā jaraṁ anatītā','jarādhammā','Supply the plural form corresponding to singular jarādhammo.','The adjective agrees with sabbe sattā, while jaraṁ stays unchanged.')
 ],
 'an557-illness':[
  match('illness-transfer-health',A+'3.2','sattānaṁ ārogye ārogyamado',[['sattānaṁ','genitive plural'],['ārogye','locative singular'],['ārogyamado','nominative singular compound']],'The three case roles locate the intoxication in relation to life and health.')
 ],
 'an557-death':[
  fill('death-transfer-locative',A+'4.2','sattānaṁ jīvite jīvitamado','jīvite','Supply the locative form of jīvita.','Compare ārogye and yobbane in the corresponding reflections.')
 ],
 'an557-separation':[
  match('separation-transfer-endings',A+'10.1','sabbesaṁ sattānaṁ piyehi manāpehi nānābhāvo vinābhāvo',[['sabbesaṁ sattānaṁ','genitive expression denoting all beings'],['piyehi manāpehi','plural forms denoting that from which one parts'],['nānābhāvo vinābhāvo','abstract nouns naming parting and separation']],'The genitive and ablative functions are different, even though both describe related participants.')
 ],
 'an557-deeds':[
  fill('deeds-transfer-person',A+'11.2','yaṁ kammaṁ karissanti','karissanti','Supply the third-person plural future corresponding to karissāmi.','The people performing the deed have changed from one speaker to all beings.'),
  cloze('cum-reflections-agreement',A+'9.1','Na kho ahaññeveko maraṇadhammo maraṇaṁ anatīto, atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā maraṇadhammā maraṇaṁ anatītā',[
   {answer:'maraṇadhammo',cue:'Singular description'},
   {answer:'anatīto',cue:'Singular negative description'},
   {answer:'sattānaṁ',cue:'Genitive plural of satta'},
   {answer:'maraṇadhammā',cue:'Plural description'},
   {answer:'anatītā',cue:'Plural negative description'}
  ],'Agreement changes the descriptions of the subject. The neuter accusative maraṇaṁ stays the same.'),
  cloze('cum-reflections-deeds',A+'11.2','sabbe sattā kammassakā kammadāyādā kammayoni kammabandhu kammapaṭisaraṇā, yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī',[
   {answer:'kammassakā',cue:'Plural: owners of deeds'},
   {answer:'karissanti',cue:'Third-person plural future: will do'},
   {answer:'tassa',cue:'Of that deed'},
   {answer:'bhavissantī',cue:'Third-person plural future in the spelling before ti'}
  ],'The singular object kammaṁ and correlate tassa remain singular although the persons doing the deeds are plural.'),
  cumulative(compare('cum-reflections-reading',A+'11.1–11.2','Na kho ahaññeveko kammassako kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo, yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmi; atha kho yāvatā sattānaṁ āgati gati cuti upapatti sabbe sattā kammassakā kammadāyādā kammayoni kammabandhu kammapaṭisaraṇā, yaṁ kammaṁ karissanti—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādā bhavissantī’ti.','It is not only I who have my deeds as my own, am heir to deeds, have deeds as my origin, kin and refuge; whatever deed I will do, good or bad, I shall be its heir. Rather, as far as beings come and go, pass away and reappear, all beings have their deeds as their own, are heirs to their deeds, and have deeds as their origin, kin and refuge; whatever deed they will do, good or bad, they shall be its heirs.',[
   'Preserve the contrast between only I and all beings.',
   'Include all five descriptions in both halves.',
   'Preserve the relationship between yaṁ kammaṁ and tassa in both halves.',
   'Change first-person singular future to third-person plural future.'
  ]))
 ],
 'pali-relative-clauses':[
  match('relative-transfer-correlates',A+'2.3','yo yobbane yobbanamado so sabbaso vā pahīyati tanu vā pana hoti',[['yo','relative introducing the intoxication'],['so','correlate resuming it'],['pahīyati','passive finite verb'],['vā','marker of alternatives']],'The relative/correlate pair is nominative here, and the connected alternatives have their own verbs.')
 ],
 'pali-conditionals':[
  match('conditional-transfer-person',M+'8.5','Rattiñcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.',[['Rattiñcepi','joined time and conditional expression'],['anuvitakkeyyaṁ','first-person optative: think about'],['anuvicāreyyaṁ','first-person optative: consider'],['samanupassāmi','first-person present: see']],'Optative forms and a present main verb can occur in the same conditional construction.')
 ],
 'pali-participles':[
  fill('participle-transfer-cultivation',A+'7.5','taṁ maggaṁ āsevato bhāvayato bahulīkaroto','bhāvayato','Supply the genitive participle meaning developing.','The same person cultivates, develops and makes much of that path.')
 ],
 'pali-absolutives':[
  match('absolutive-transfer-entering',M+'14.1','paṭhamaṁ jhānaṁ upasampajja vihāsiṁ',[['paṭhamaṁ jhānaṁ','accusative object of entering'],['upasampajja','absolutive'],['vihāsiṁ','first-person singular past verb']],'The finite verb supplies the person. The absolutive expresses the associated act of entering.')
 ],
 'pali-passive':[
  fill('passive-transfer-singular',A+'6.4','sabbaso vā duccaritaṁ pahīyati','pahīyati','Supply the singular passive form.','Compare the plural pahīyanti with saṁyojanāni.'),
  cloze('cum-longer-clauses',A+'7.3–7.5','Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati. So taṁ maggaṁ āsevati bhāveti bahulīkaroti. Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti anusayā byantīhonti.',[
   {answer:'paccavekkhato',cue:'Genitive participle: of one reviewing'},
   {answer:'maggo',cue:'Nominative singular subject'},
   {answer:'maggaṁ',cue:'Accusative singular object'},
   {answer:'bhāvayato',cue:'Genitive participle: of one developing'},
   {answer:'pahīyanti',cue:'Plural passive: are abandoned'}
  ],'Trace the shift from subject maggo to object maggaṁ, and from finite verbs to participles and the plural passive.'),
  cumulative(match('cum-longer-roles',M+'8.8–8.10','Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya. Kāye kilante cittaṁ ūhaññeyya. Ūhate citte ārā cittaṁ samādhimhāti.',[
   ['anuvitakkayato anuvicārayato','genitive participles describing the speaker'],
   ['kāyo kilameyya','nominative subject and optative'],
   ['Kāye kilante','locative circumstance'],
   ['cittaṁ ūhaññeyya','subject and passive optative'],
   ['Ūhate citte','locative past participial circumstance']
  ],'Notice the recurring pattern of circumstances and their consequences.')),
  cumulative(compare('cum-longer-translation',A+'11.3–11.5','Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati. So taṁ maggaṁ āsevati bhāveti bahulīkaroti. Tassa taṁ maggaṁ āsevato bhāvayato bahulīkaroto saṁyojanāni sabbaso pahīyanti, anusayā byantīhontīti.','As they repeatedly reflect on that matter, a path arises. They cultivate, develop and make much of that path. As they cultivate, develop and make much of that path, the fetters are entirely abandoned; the underlying tendencies come to an end.',[
   'Separate the initial circumstance from the arising of the path.',
   'Identify the path first as subject, then as object.',
   'Keep three verbs and the corresponding three participles.',
   'Identify both plural subjects, and do not confuse the passive and intransitive predicates.'
  ]))
 ],
 'pali-clause-workshop':[
  compare('clause-extended-parallel',M+'11.4','avihiṁsāvitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, pahāsi vihiṁsāvitakkaṁ, avihiṁsāvitakkaṁ bahulamakāsi, tassa taṁ avihiṁsāvitakkāya cittaṁ namati.','If a mendicant frequently thinks about and considers thoughts of harmlessness, mendicants, they give up cruel thought and make much of harmless thought; their mind inclines toward harmless thought.',[
   'Keep condition, address and the singular participant distinct.',
   'Identify what is given up and what is cultivated.',
   'Notice the dative direction and the new subject cittaṁ.'
  ])
 ],
 'pali-translation-workshop':[
  compare('translate-extended-agreement',M+'13.1','Āraddhaṁ kho pana me, bhikkhave, vīriyaṁ ahosi asallīnaṁ, upaṭṭhitā sati asammuṭṭhā, passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ.','My energy was aroused and unwavering, mendicants; mindfulness established and unconfused; the body tranquil and relaxed; the mind concentrated and unified.',[
   'Keep four distinct subjects and their corresponding descriptions.',
   'Recognise neuter, feminine and masculine agreement.',
   'Supply the omitted English copula as needed without adding new claims.'
  ])
 ],
 'pali-reading-checkpoint':[
  cloze('cum-final-mn19',M+'25.6–25.7','Tasseva kho pana, bhikkhave, mahato migasaṅghassa kocideva puriso uppajjeyya atthakāmo hitakāmo yogakkhemakāmo. So yvāssa maggo khemo sovatthiko pītigamanīyo taṁ maggaṁ vivareyya, pidaheyya kummaggaṁ, ūhaneyya okacaraṁ, nāseyya okacārikaṁ.',[
   {answer:'migasaṅghassa',cue:'Genitive: of the herd of deer'},
   {answer:'uppajjeyya',cue:'Optative: might appear'},
   {answer:'maggo',cue:'Nominative: the path'},
   {answer:'maggaṁ',cue:'Accusative: the path as object'},
   {answer:'vivareyya',cue:'Optative: would open'},
   {answer:'pidaheyya',cue:'Optative: would close'}
  ],'Identify the relative description of the safe path and the correlate taṁ maggaṁ. The verbs after the correlate describe a hypothetical series of actions.'),
  cumulative(match('cum-final-forms',M+'23.2','Tassa me evaṁ jānato evaṁ passato kāmāsavāpi cittaṁ vimuccittha, bhavāsavāpi cittaṁ vimuccittha, avijjāsavāpi cittaṁ vimuccittha, vimuttasmiṁ vimuttamiti ñāṇaṁ ahosi:',[
   ['jānato passato','genitive participles describing the knower/seer'],
   ['kāmāsavāpi','from sensual influx, with pi'],
   ['vimuccittha','passive past verb'],
   ['vimuttasmiṁ','locative past participle'],
   ['ñāṇaṁ ahosi','nominative subject and finite past verb']
  ],'Recognise the genitive circumstance, source of release, repeated subject and verb, and the concluding knowledge clause.')),
  cumulative(compare('cum-final-simile',M+'25.1–25.4','Seyyathāpi, bhikkhave, araññe pavane mahantaṁ ninnaṁ pallalaṁ. Tamenaṁ mahāmigasaṅgho upanissāya vihareyya. Tassa kocideva puriso uppajjeyya anatthakāmo ahitakāmo ayogakkhemakāmo. So yvāssa maggo khemo sovatthiko pītigamanīyo taṁ maggaṁ pidaheyya, vivareyya kummaggaṁ, odaheyya okacaraṁ, ṭhapeyya okacārikaṁ.','Suppose, mendicants, there were a great low-lying pool in the forest wilderness. A large herd of deer might live depending on it. Someone might appear who wished the herd harm, disadvantage and insecurity. The safe, secure, delightful path that it had, he would close, opening a wrong path, placing a decoy male deer and setting out a decoy female deer.',[
   'Recognise the illustrative, hypothetical setting.',
   'Distinguish the non-finite upanissāya from the finite optative vihareyya.',
   'Keep the person’s three descriptions and their negative meanings.',
   'Distinguish the two paths and the actions associated with each.',
   'Treat the final terms as the two decoys.'
  ])),
  cumulative(compare('cum-final-contrast',M+'25.6–25.8','Tasseva kho pana, bhikkhave, mahato migasaṅghassa kocideva puriso uppajjeyya atthakāmo hitakāmo yogakkhemakāmo. So yvāssa maggo khemo sovatthiko pītigamanīyo taṁ maggaṁ vivareyya, pidaheyya kummaggaṁ, ūhaneyya okacaraṁ, nāseyya okacārikaṁ. Evañhi so, bhikkhave, mahāmigasaṅgho aparena samayena vuddhiṁ virūḷhiṁ vepullaṁ āpajjeyya.','Then, mendicants, someone might appear who wished that same large herd of deer benefit, welfare and security. He would open its safe, secure, delightful path, close the wrong path, remove the decoy male deer and destroy the decoy female deer. In this way, in time, that great herd of deer would grow, flourish and increase.',[
   'Translate the same grammatical template with the contrasting positive descriptions.',
   'Identify which path is opened and which closed; do not carry the verbs from the previous passage over unchanged.',
   'Keep the two decoy expressions and their remover verbs.',
   'Preserve the hypothetical outcome and the three expressions of growth.'
  ]))
 ]
};
