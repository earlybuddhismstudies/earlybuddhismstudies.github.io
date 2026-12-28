// Transfer practice for Foundation units 11–14. Existing exercise IDs and
// learner records are untouched. Pāli excerpts retain their source spelling.
// MN 19 / AN 5.57 reuse EBS reader data; MN 18 / MN 118 were checked in the
// EBS research-core original-text archive at the same Bilara source revision.
// This is bounded language-context reuse, not a new whole-discourse or parallel review.
export const connectionPracticeSourceRevision='f77b67d6433076bbde3649d0a7c733ca8ed5b49c';
const M='mn19:',A='an5.57:';
const excerpts=(passages,exercise)=>({...exercise,ref:passages[0].ref,quote:passages[0].quote,refs:[...new Set(passages.map(p=>p.ref))],passages,stimulus:passages.map((p,i)=>(i+1)+'. '+p.quote).join('\n\n')});
const analysis={kind:'analysis',label:'Explain a reading choice',language:'en'};

export const connectionPractice={
 'pali-infinitives':[
  excerpts([
   {ref:A+'16.2',quote:'Kāmāni paṭisevituṁ'},
   {ref:'mn18:10.10',quote:'vitthārena atthaṁ vibhajituṁ'},
   {ref:'mn118:8.9',quote:'dassanāya gantuṁ'}
  ],{id:'connections-infinitives-three-constructions',kind:'match',label:'Transfer the infinitive to new passages',
   prompt:'Match each excerpt with the relationship around its infinitive. Read the surrounding forms, not only the ending -tuṁ.',
   pairs:[
    ['Kāmāni paṭisevituṁ','Indulging, with sensual pleasures as the object'],
    ['vitthārena atthaṁ vibhajituṁ','Explaining, with meaning as the object and detail as the manner'],
    ['dassanāya gantuṁ','Going, with seeing expressed as its purpose']
   ],
   note:'These are excerpts, not three complete independent assertions. In MN 18 the mendicants consider Mahākaccāna able to explain; in MN 118 the Buddha is describing an assembly worth going to see. Dassanāya is a purpose noun, not a second infinitive.'}),
  {id:'connections-infinitives-explain-meaning',kind:'cloze',label:'Keep the infinitive and its object together',ref:'mn18:10.10',quote:'vitthārena atthaṁ vibhajituṁ',stimulus:'vitthārena [1] [2]',
   prompt:'Restore the object and the infinitive in this excerpt about explaining a meaning in detail.',
   blanks:[{answer:'atthaṁ',cue:'attha, “meaning”: accusative singular object'},{answer:'vibhajituṁ',cue:'vibhajati, “explains”: the infinitive taught in the chapter'}],
   note:'Atthaṁ names what is explained. Vitthārena gives the manner, “in detail”. The full sentence uses pahoti to express Mahākaccāna’s ability; this excerpt isolates the action and its dependents.'},
  {id:'connections-infinitives-going-purpose',kind:'cloze',label:'Distinguish the action from its purpose',ref:'mn118:8.9',quote:'dassanāya gantuṁ',stimulus:'[1] [2]',
   prompt:'Restore the two source forms: first the purpose “for seeing”, then the infinitive “to go”.',
   blanks:[{answer:'dassanāya',cue:'dassana, “seeing”: dative singular expressing purpose'},{answer:'gantuṁ',cue:'gacchati, “goes”: the attested infinitive'}],
   note:'The two words have different grammatical forms. Gantuṁ names the going; dassanāya gives its purpose. The source describes an assembly worth travelling to see. These two words are a clause excerpt.'},
  {id:'connections-infinitives-finite-ability',kind:'type',label:'Find the finite support for an infinitive',ref:'mn18:10.10',quote:'Pahoti cāyasmā mahākaccāno imassa bhagavatā saṅkhittena uddesassa uddiṭṭhassa vitthārena atthaṁ avibhattassa vitthārena atthaṁ vibhajituṁ.',stimulus:'Pahoti cāyasmā mahākaccāno imassa bhagavatā saṅkhittena uddesassa uddiṭṭhassa vitthārena atthaṁ avibhattassa vitthārena atthaṁ vibhajituṁ.',language:'pi',answers:['Pahoti'],
   prompt:'Copy the finite word establishing that Mahākaccāna is able to explain. Do not copy the infinitive naming the explaining.',
   note:'Pahoti is the finite expression of ability. Vibhajituṁ names the action for which he is considered capable. This sentence belongs to the mendicants’ thought about Mahākaccāna; it is not the Buddha describing his own ability.'},
  excerpts([
   {ref:A+'16.2',quote:'Kāmāni paṭisevituṁ'},
   {ref:M+'26.1',quote:'atthassa viññāpanāya'},
   {ref:'mn118:8.9',quote:'dassanāya gantuṁ'}
  ],{...analysis,id:'connections-infinitives-english-to',
   prompt:'A learner labels every expression that English can render with “to” an infinitive. Use these excerpts to explain why that rule fails.',
   model:'Paṭisevituṁ and gantuṁ are infinitives. Viññāpanāya and dassanāya are dative forms of action nouns expressing purpose. In atthassa viññāpanāya, atthassa depends on the noun for making something known. In dassanāya gantuṁ, the purpose noun and the infinitive occur together: going is the action and seeing its purpose. An English phrase with “to” does not by itself identify the Pāli construction.',
   checks:['Identify the two actual infinitives.','Keep the purpose nouns distinct from infinitives.','Explain the action–purpose relationship in dassanāya gantuṁ.'],
   note:'Compare your grammatical explanation with the model. This response is self-reviewed and receives no automatic correctness score.'})
 ],
 'pali-sandhi-compounds':[
  {id:'connections-joins-speaker',kind:'type',label:'Recognise a joined speaker reference',ref:A+'14.1',quote:'Sohaṁ evaṁ viharanto,',stimulus:'[1] evaṁ viharanto,',language:'pi',answers:['Sohaṁ'],
   prompt:'Write the joined source spelling of so + ahaṁ at the start of this verse line.',
   note:'Sohaṁ joins the pronoun forms so and ahaṁ. The division is an explanation of the printed form; keep Sohaṁ when reconstructing the source line. The line continues beyond this excerpt.'},
  excerpts([
   {ref:A+'1.1',quote:'Pañcimāni'},
   {ref:M+'2.4',quote:'imaṁ ekaṁ bhāgamakāsiṁ;'},
   {ref:A+'14.1',quote:'Sohaṁ evaṁ viharanto,'}
  ],{id:'connections-joins-boundaries',kind:'match',label:'Separate the boundary without losing the clause',
   prompt:'Match each printed form with its explanatory division. These divisions are reading aids, not replacement quotations.',
   pairs:[['Pañcimāni','pañca + imāni'],['bhāgamakāsiṁ','bhāgaṁ + akāsiṁ'],['Sohaṁ','so + ahaṁ']],
   note:'The second example contains an object form and a finite verb at the joined boundary. A single printed form need not be a single lexical compound or a single grammatical participant.'}),
  {id:'connections-joins-death-reflection',kind:'cloze',label:'Transfer a familiar joined pattern',ref:A+'1.5',quote:'Maraṇadhammomhi, maraṇaṁ anatīto',stimulus:'[1], [2] anatīto',
   prompt:'Apply the chapter’s pattern to the reflection on death. Keep the joined description and the separate object in their source forms.',
   blanks:[{answer:'Maraṇadhammomhi',cue:'maraṇadhammo + amhi: the joined description of the speaker'},{answer:'maraṇaṁ',cue:'maraṇa, “death”: accusative singular with anatīto'}],
   note:'Maraṇadhammomhi contains the description and “I am”. Maraṇaṁ remains a separate object of anatīto. Do not flatten both parts into the same dictionary form. This is the inner reflection excerpt; the reviewing instruction follows.'},
  excerpts([
   {ref:M+'2.3',quote:'kāmavitakko yo ca byāpādavitakko'},
   {ref:A+'1.7',quote:'kammadāyādo'}
  ],{id:'connections-compounds-relationships',kind:'match',label:'Read the relationship within a compound',
   prompt:'Match the three compound forms with the relationship between their members.',
   pairs:[['kāmavitakko','A thought concerned with sensual desire'],['byāpādavitakko','A thought concerned with ill will'],['kammadāyādo','An heir in relation to deeds']],
   note:'Vitakka supplies the thought headword in the first two compounds; the first member distinguishes its concern. Dāyāda supplies “heir” in the third. The English relationship may need words that are not separately printed in Pāli.'}),
  excerpts([
   {ref:A+'14.1',quote:'Sohaṁ evaṁ viharanto,'},
   {ref:A+'1.7',quote:'kammadāyādo'}
  ],{...analysis,id:'connections-joins-not-all-compounds',
   prompt:'A reader says, “Both forms have no internal space, so both must be lexical compounds.” Explain the difference between Sohaṁ and kammadāyādo, and say which spelling to retain in a source quotation.',
   model:'Sohaṁ is a joined spelling of so and ahaṁ at a word boundary. Kammadāyādo has members expressing a lexical relationship: an heir in relation to deeds. The absence of a printed space does not establish that the same kind of construction is present. An explanatory division helps analyse each form, but a quotation retains the source’s printed spelling.',
   checks:['Explain Sohaṁ through so + ahaṁ.','Identify the deed–heir relationship in kammadāyādo.','Keep the analytical division separate from the quoted spelling.'],
   note:'This task distinguishes two reading operations; it does not supply a rule for splitting every unfamiliar Pāli form. The response is self-reviewed.'})
 ],
 'pali-connectives':[
  excerpts([
   {ref:A+'1.1',quote:'gahaṭṭhena vā pabbajitena vā'},
   {ref:A+'2.3',quote:'sabbaso vā pahīyati tanu vā pana hoti'},
   {ref:M+'12.1',quote:'tassa rukkhamūlagatassa vā abbhokāsagatassa vā satikaraṇīyameva hoti'}
  ],{id:'connections-connectives-scope',kind:'match',label:'Find the complete alternatives',
   prompt:'Match each excerpt with what its repeated vā connects. The alternatives need not be isolated nouns.',
   pairs:[
    ['gahaṭṭhena vā pabbajitena vā','Two alternative agents of reviewing'],
    ['sabbaso vā pahīyati tanu vā pana hoti','Two alternative outcomes expressed by predicates'],
    ['rukkhamūlagatassa vā abbhokāsagatassa vā','Two alternative descriptions of the cowherd’s location']
   ],
   note:'In the third excerpt, the same cowherd may have gone to the foot of a tree or into the open. The repeated vā does not introduce two different cowherds. The following expression states what he needs to do.'}),
  {id:'connections-connectives-coordination',kind:'cloze',label:'Follow a coordinated list through a sound join',ref:M+'2.3',quote:'yo cāyaṁ kāmavitakko yo ca byāpādavitakko yo ca vihiṁsāvitakko',stimulus:'yo [1] kāmavitakko yo [2] byāpādavitakko yo [3] vihiṁsāvitakko',
   prompt:'Restore the coordinating forms. In the first position the coordinating particle is joined to ayaṁ; in the other two positions it is printed separately.',
   blanks:[{answer:'cāyaṁ',cue:'Coordinating particle + ayaṁ: the joined source spelling'},{answer:'ca',cue:'The coordinating particle in the second phrase'},{answer:'ca',cue:'The same coordinating particle in the third phrase'}],
   note:'The repeated yo phrases coordinate the three thought types. The first particle remains ca even though its boundary with ayaṁ changes the printed spelling. Every occurrence of the target forms is hidden in this reconstruction.'},
  excerpts([
   {ref:M+'8.7',quote:'Rattindivañcepi naṁ, bhikkhave, anuvitakkeyyaṁ anuvicāreyyaṁ, neva tatonidānaṁ bhayaṁ samanupassāmi.'},
   {ref:M+'8.8',quote:'Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya.'}
  ],{id:'connections-connectives-qualification',kind:'type',label:'Find where the qualification begins',language:'pi',answers:['Api ca kho'],
   prompt:'The second sentence introduces a qualification after the preceding statement. Copy only its three opening words.',
   note:'Api ca kho opens the qualification. The new statement concerns possible bodily tiredness from prolonged thinking; identifying the connective does not require translating each unfamiliar verb form. The full context continues with the consequences of that tiredness.'}),
  {...analysis,id:'connections-connectives-predicate-boundaries',ref:A+'2.3',quote:'sabbaso vā pahīyati tanu vā pana hoti',stimulus:'sabbaso vā pahīyati tanu vā pana hoti',
   prompt:'A learner links only the nearest words around each vā and reads “completely or abandoned; thin or but”. Explain how to divide the two actual alternatives.',
   model:'The first alternative is sabbaso pahīyati: it is abandoned completely. The second is tanu pana hoti: it becomes diminished. The repeated vā links these two outcomes, while pana belongs within the second expression. Read the complete predicates before choosing the English connective; do not make a separate alternative from each neighbouring word.',
   checks:['Keep sabbaso with pahīyati.','Keep tanu with hoti in the second outcome.','Explain how the two occurrences of vā relate the complete outcomes.'],
   note:'The surrounding source concerns the vanity associated with youth. The analysis addresses the sentence connection, not a general claim about the results of a practice. This response is self-reviewed.'},
  {id:'connections-connectives-reviewing-agents',kind:'compare',label:'Translate two pairs of alternatives',ref:A+'1.1',quote:'“Pañcimāni, bhikkhave, ṭhānāni abhiṇhaṁ paccavekkhitabbāni itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.',stimulus:'“Pañcimāni, bhikkhave, ṭhānāni abhiṇhaṁ paccavekkhitabbāni itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā.',language:'en',
   prompt:'Translate the opening instruction. Preserve the reviewing action and both pairs of people connected by vā.',
   support:['pañcimāni ṭhānāni — these five matters','abhiṇhaṁ — often; paccavekkhitabbāni — to be reviewed','itthi — woman; purisa — man; gahaṭṭha — householder; pabbajita — one who has gone forth'],
   model:'Mendicants, these five matters are to be reviewed often—by a woman or a man, by a householder or someone who has gone forth.',modelCredit:'EBS study translation',
   checks:['Retain the five matters and the instruction to review them often.','Express the instrumental relationship of the people reviewing.','Keep both pairs of alternatives, rather than turning the whole list into one description of a single person.'],
   note:'Complete opening sentence excerpt from a longer speech. The English model was prepared from the cited Pāli; compare the relationships rather than an exact English wording. This response is self-reviewed.'}
 ],
 'pali-quotation':[
  excerpts([
   {ref:M+'12.2',quote:'‘etā gāvo’ti.'},
   {ref:M+'12.3',quote:'Evamevaṁ kho, bhikkhave, satikaraṇīyameva ahosi:'},
   {ref:M+'12.4',quote:'‘ete dhammā’ti.'}
  ],{id:'connections-quotation-short-content',kind:'match',label:'Recognise a quotation without a finite verb',
   prompt:'Match the short quoted groups and their surrounding markers with their functions. The preceding scene concerns a cowherd keeping track of cattle.',
   pairs:[
    ['etā gāvo','The cowherd’s quoted reference to the cattle'],
    ['ete dhammā','The corresponding quoted reference to the mental qualities'],
    ['ti','The marker closing each short quotation'],
    ['satikaraṇīyameva ahosi','The surrounding account of what needed to be kept in mind']
   ],
   note:'A quoted expression can be a short noun group; it need not contain a finite verb. Ti is not another thing being kept in mind. The analogy’s full setting is in MN 19:12.1.'}),
  {id:'connections-quotation-outside-instruction',kind:'type',label:'Find the return to the outer instruction',ref:A+'1.3',quote:'‘Jarādhammomhi, jaraṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ',stimulus:'‘Jarādhammomhi, jaraṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ',language:'pi',answers:['abhiṇhaṁ'],
   prompt:'Copy the first word after the quoted reflection and its closing marker. It belongs to the instruction about reviewing, not to the words “I am subject to aging”.',
   note:'The inner reflection ends at anatīto, followed by ti. Abhiṇhaṁ begins the surrounding instruction’s expression of frequency. This excerpt stops before the source names the people who should review it.'},
  {id:'connections-quotation-narrator-resumes',kind:'order',label:'Restore the narrative after the speech',ref:M+'27.3–27.4',quote:'Idamavoca bhagavā. Attamanā te bhikkhū bhagavato bhāsitaṁ abhinandunti.',stimulus:'The preceding instruction has ended. Reconstruct the narrator’s report and the mendicants’ response in the exact source sequence.',stimulusLanguage:'en',
   prompt:'Arrange the chunks in the order printed in MN 19:27.3–27.4. This is source reconstruction, not a rule that other Pāli word orders are impossible.',
   parts:['Idamavoca bhagavā.','Attamanā te bhikkhū','bhagavato bhāsitaṁ','abhinandunti.'],
   note:'Idamavoca bhagavā resumes the narrator’s account. The following sentence reports the mendicants’ response to what was said; it is not another instruction quoted from the Buddha.'},
  excerpts([
   {ref:M+'2.1',quote:'“Pubbeva me, bhikkhave, sambodhā anabhisambuddhassa bodhisattasseva sato etadahosi:'},
   {ref:M+'2.2',quote:'‘yannūnāhaṁ dvidhā katvā dvidhā katvā vitakke vihareyyan’ti.'},
   {ref:M+'2.3–2.4',quote:'So kho ahaṁ, bhikkhave, yo cāyaṁ kāmavitakko yo ca byāpādavitakko yo ca vihiṁsāvitakko— imaṁ ekaṁ bhāgamakāsiṁ;'}
  ],{...analysis,id:'connections-quotation-inner-boundary',
   prompt:'A reader treats vihareyyan’ti as the end of the Buddha’s whole speech. Explain which layer actually ends there and how the next sentence continues.',
   support:['Etadahosi introduces a remembered thought.','The speaker is recounting a time before awakening.','So kho ahaṁ resumes the first-person account.'],
   model:'The marker closes the remembered thought introduced by etadahosi. That thought is quoted inside the Buddha’s spoken account. The next sentence begins So kho ahaṁ and continues his account of what he did; it does not begin a new speech by the narrator. Locate the inner boundary before following the outer narrative onward.',
   checks:['Connect etadahosi with the beginning of the remembered thought.','Identify the close of that inner quotation at vihareyyan’ti.','Recognise that the first-person spoken account continues in the following sentence.'],
   note:'These are successive source excerpts from the opening account. The analysis concerns the quotation layers, not a complete interpretation of the discourse. This response is self-reviewed.'}),
  {id:'connections-quotation-reflection-and-instruction',kind:'compare',label:'Translate both levels of a reflection',ref:A+'1.4',quote:'‘Byādhidhammomhi, byādhiṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ',stimulus:'‘Byādhidhammomhi, byādhiṁ anatīto’ti abhiṇhaṁ paccavekkhitabbaṁ',language:'en',
   prompt:'Translate the inner reflection and the surrounding instruction. Make clear which words the person is to reflect on.',
   support:['byādhi — illness; byādhidhamma — subject to illness','anatīto — not having gone beyond','abhiṇhaṁ paccavekkhitabbaṁ — to be reviewed often'],
   model:'“I am subject to illness; I have not gone beyond illness” is to be reviewed often.',modelCredit:'EBS study translation',
   checks:['Keep both statements inside the first-person reflection.','Place the instruction to review often outside that quotation.','Do not turn the instruction itself into part of what the person says about illness.'],
   note:'Excerpt ending before the named agents of reviewing. The EBS model translates only the quoted span and does not reconstruct the omitted continuation. Your English is self-reviewed, not automatically marked right or wrong.'}
 ]
};

for(const items of Object.values(connectionPractice))for(const item of items)item.sourceRevision=connectionPracticeSourceRevision;
