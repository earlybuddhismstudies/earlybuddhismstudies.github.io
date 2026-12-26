// Advanced reading projects; these progress from guided full-text analysis
// to independent translation. All actual Pāli models are attested.
import {advancedSourceTexts,advancedSourceSegments as segment,advancedTranslation} from './advanced-source-texts.js?v=verse-1';
import {extensionConfigs} from './advanced-reading-extension.js?v=1';
const credit='English translation by Bhikkhu Sujato · SuttaCentral · CC0.';
const citation=ref=>({label:ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · '),url:'https://suttacentral.net/'+ref.replace(':','/pli/ms#')});
const configs=[
 {
  id:'advanced-conjunction',sutta:'an4.170',short:'AN 4.170 · Reading in conjunction',title:'Read an entire discourse: four approaches',
  goal:'Complete a short discourse independently, using repeated sentences to verify person, case, and the relationship between the main clause and participial circumstances.',
  intro:[
   'In this project you read the entire Yuganaddha Sutta, not an isolated example. Begin by discovering the speaker, audience and question within the opening. The rest of the text is organized by a recurring formulation. Use that repetition as an aid to reading Pāli, not as permission to import a translation from another discourse.',
   'A helpful method is to underline finite predicates and their subjects. Then mark circumstantial participles, especially those ending in -ato. At AN 4.170:3.3, bhāvayato is not the subject of sañjāyati; the path arises while the development takes place. At 3.5, the genitive participles āsevato, bhāvayato and bahulīkaroto are parallel, while the plural subjects saṁyojanāni and anusayā belong to their own finite predicates.',
   'In the four descriptions, distinguish which words change and which stay constant. The change between samathapubbaṅgamaṁ vipassanaṁ and vipassanāpubbaṅgamaṁ samathaṁ is grammatical as well as lexical: check what is the direct object and what describes its relationship. The fourth description contains a different opening, but again returns to the path and its recurring predicates. The goal is to preserve these distinctions in a connected English translation.',
   'For the first project, short optional cues are available. Translate every section into your own English, and compare it with the source translation only afterward. If you differ from the published wording, check the Pāli construction before deciding whether to revise.'
  ],
  sections:[
   {title:'The setting and the four paths',from:'1.1',to:'2.1',aids:['Āyasmā ānando is the speaker; the mendicants reply in 1.5.','Yo … sabbo so links the relative subject to its correlative.'],checks:['Identify who speaks and who answers.','Preserve the relative-correlative relationship in 2.1.','Keep the four paths as the instrumental means.']},
   {title:'The first recurring formulation',from:'3.1',to:'3.5',aids:['Katamehi catūhi uses instrumental plural.','Tassa bhāvayato sets a circumstance; maggo is the nominative subject.'],checks:['Distinguish the question from its answer.','Keep the development and the arising of the path grammatically distinct.','Recognize the genitive participles and the plural result clauses.']},
   {title:'Two parallel formulations',from:'4.1',to:'5.4',aids:['Read the changed direct-object groups before translating the recurring predicates.'],checks:['Preserve the order of the two developments in 4.1.','Render the conjunction expression yuganaddhaṁ in 5.1.','Keep the repeated consequences intact.']},
   {title:'The fourth approach and conclusion',from:'6.1',to:'7.1',aids:['Hoti so … samayo yaṁ marks a time and its circumstance.'],checks:['Distinguish the condition of the mind and the subsequent finite verbs.','Identify the path as subject in 6.3.','Recognize the closing return to the relative-correlative construction.']}
  ],
  questions:[
   ['3.3','What is the nominative subject of sañjāyati?','maggo','tassa','bhāvayato','The path (maggo) arises; the genitive participle bhāvayato expresses the circumstance.'],
   ['4.1','Which expression is the object of bhāveti here?','samathaṁ','bhikkhu','vipassanāpubbaṅgamaṁ as an independent subject','Samathaṁ is the object; vipassanāpubbaṅgamaṁ describes it.'],
   ['6.2','What does yaṁ introduce after samayo?','The circumstance at that time','A second speaker','A plural imperative','The following clause specifies the occasion when the mind settles.']
  ],
  grammar:{from:'3.3',to:'3.5',pairs:[['bhāvayato','genitive present participle'],['maggo','nominative singular subject'],['taṁ maggaṁ','accusative object group'],['saṁyojanāni','nominative neuter plural subject']],analysis:'In 3.3: tassa … bhāvayato is a genitive circumstance; maggo sañjāyati is the main clause. In 3.4: so is the nominative subject and taṁ maggaṁ is the shared object of the three verbs. In 3.5: tassa … āsevato bhāvayato bahulīkaroto supplies the circumstance. Saṁyojanāni is the subject of pahīyanti, and anusayā is the subject of byantīhonti.',checks:['Mark both genitive circumstances.','Identify the main finite verbs and their subjects.','Distinguish the accusative taṁ maggaṁ from nominative maggo.']},
  reconstruct:{ref:'3.4',parts:['So','taṁ maggaṁ','āsevati','bhāveti','bahulīkaroti.']},
  words:[
   ['3.2','vipassanaṁ','vipassanā','discernment / insight','accusative singular'],
   ['3.3','maggo','magga','path','nominative singular','masc nom sg'],
   ['3.3','sañjāyati','sañjāyati','arises','present singular','pr 3rd sg'],
   ['3.5','saṁyojanāni','saṁyojana','fetters','nominative neuter plural','nt nom pl'],
   ['3.5','anusayā','anusaya','underlying tendencies','nominative masculine plural','masc nom pl'],
   ['5.1','yuganaddhaṁ','yuganaddha','yoked together','accusative neuter singular']
  ]
 },
 {
  id:'advanced-right-view',sutta:'sn12.15',short:'SN 12.15 · Connected argument',title:'Read a compact argument: right view',
  goal:'Follow dense compounds, negation, relative references and the transition between an explanatory argument and a dependent-arising formula.',
  intro:[
   'The Kaccānagotta Sutta is short but syntactically demanding. Read the opening question and then divide the answer into its argument and its concluding formula. Do not equate sentence length with difficulty: a single compounded expression may carry several semantic relationships, while a longer recurrent formula may be quite transparent.',
   'The parallel statements at SN 12.15:2.2–2.3 contain an accusative object of seeing, an instrumental expression of discernment, and the genitive participle passato. In both, yā … sā identifies the referenced abstract noun. The negation belongs to the final hoti clause. Track these levels explicitly before choosing fluent English.',
   'At 2.4–2.6, several compounds and negative finite verbs occur in close proximity. Identify the compound boundaries provisionally, but let the surrounding syntax constrain how you render them. The repeated na in 2.5 does not cancel the negatives; the following attā me quotation gives the content of the attribution. In 2.6, the two present participles sit inside the quotation, while kaṅkhati and vicikicchati are outside it.',
   'The closing explanation contrasts two statements with the middle expression majjhena and then gives a dependent-arising and cessation formula. The source abbreviates portions with …pe…. Preserve those abbreviations rather than presenting a hypothetical expanded Pāli text as though it were in this edition. Only one optional cue per section remains in this project.'
  ],
  sections:[
   {title:'The question',from:'1.1',to:'1.4',aids:['Kittāvatā asks about the extent or definition of the named expression.'],checks:['Separate the narrative from direct speech.','Recognize the quoted expression and reporting verb.','Retain the question about right view.']},
   {title:'The parallel statements',from:'2.1',to:'2.3',aids:['Find the relative yā and its correlative sā twice.'],checks:['Separate the origin and cessation phrases.','Keep the participial circumstance and main predicate distinct.','Preserve the negation and paired abstract nouns.']},
   {title:'Compounds, negation and knowledge',from:'2.4',to:'2.7',aids:['Mark the boundaries of the two quotations before reading the surrounding verbs.'],checks:['Retain the three negated verbs in 2.5.','Distinguish the two quoted participial expressions.','Identify what is described as independent of another.']},
   {title:'The two extremes and the middle',from:'3.1',to:'3.9',aids:['Translate the abbreviated chains as printed; do not silently insert missing wording.'],checks:['Distinguish the two quoted positions.','Read anupagamma as an absolutive and majjhena as an instrumental expression.','Retain the explicit arising and cessation formulas and their abbreviations.']}
  ],
  questions:[
   ['2.2','Which words form the relative-correlative pair?','yā … sā','kho … kaccāna','loka … loke','Yā introduces the feminine abstract noun; sā resumes it in the main clause.'],
   ['2.6','Which finite verbs are outside the quotation?','na kaṅkhati, na vicikicchati','uppajjati, nirujjhati','uppajjamānaṁ, nirujjhamānaṁ','The two negated finite verbs follow the quoted proposition.'],
   ['3.3','What is the grammatical role of anupagamma?','Absolutive','First-person future','Nominative plural adjective','Anupagamma expresses avoiding/not approaching the two extremes before the main teaching clause.']
  ],
  grammar:{from:'2.2',to:'2.3',pairs:[['Lokasamudayaṁ','accusative object of seeing'],['sammappaññāya','instrumental singular'],['passato','genitive present participle'],['sā','feminine nominative correlative']],analysis:'In each sentence, the accusative lokasamudayaṁ or lokanirodhaṁ depends on the genitive participle passato; sammappaññāya describes the means of seeing. The relative yā introduces the feminine abstract noun natthitā or atthitā, and sā refers back to it. The main predicate is na hoti in each. The two clauses differ in their object and referenced abstract noun, not in their grammatical architecture.',checks:['Identify the accusative object attached to passato.','Identify the instrumental expression.','Explain which noun sā resumes in each sentence.']},
  reconstruct:{ref:'3.3',parts:['Ete te, kaccāna,','ubho ante','anupagamma','majjhena','tathāgato dhammaṁ deseti:']},
  words:[
   ['1.3','sammādiṭṭhi','sammādiṭṭhi','right view','feminine nominative singular'],
   ['2.2','sammappaññāya','sammappaññā','with right discernment','instrumental feminine singular'],
   ['2.2','natthitā','natthitā','non-existence','feminine nominative singular'],
   ['2.3','atthitā','atthitā','existence','feminine nominative singular'],
   ['3.3','anupagamma','anupagamma','not approaching','absolutive'],
   ['3.6','dukkhakkhandhassa','dukkhakkhandha','of the mass of suffering','genitive singular']
  ]
 },
 {
  id:'advanced-path-analysis',sutta:'sn45.8',short:'SN 45.8 · Complete definition study',title:'Read a full definition discourse: the eightfold path',
  goal:'Independently read a longer discourse with definitions, enumerations, action sequences and jhāna descriptions; translate each section with no pre-answer grammatical cues.',
  intro:[
   'The Vibhaṅga Sutta is a definition discourse. The repeated question-and-answer format makes its structure visible, but each definition has a different inner grammar. Work through the entire discourse rather than learning its eight English labels in isolation. Record the Pāli expressions that identify how each definition is constructed.',
   'For example, the right-view definition at SN 45.8:3.2 lists locative relationships to ñāṇaṁ. The right-speech definition at 5.2 instead uses veramaṇī with expressions of separation; at 7.2 an absolutive and instrumental expression occur with a finite predicate. Recognizing the changing relationships will help you avoid translating all definitions as identical noun lists.',
   'In the effort section, identify the purpose expressions and their dependent genitives. In the mindfulness section, notice the parallel locative fields and the remaining descriptive forms. The concentration section is longer and combines ablative separation, adjectives, compounds, absolutive actions and embedded quotation. Read each main predicate and its grammatical dependents before assembling the English.',
   'From this unit onward, the practice tasks do not provide grammatical hints before you write. You may consult the coursebook or check a word if you choose, and compare with the published translation afterward. The self-review checklist asks you to check your syntax and not just your choice of English terminology.'
  ],
  sections:[
   {title:'Introduction and enumeration',from:'1.1',to:'2.2',checks:['Identify the two first-person futures and imperative address.','Distinguish speech from the narrative reply.','Retain the abbreviated enumeration as printed.']},
   {title:'Right view and intention',from:'3.1',to:'4.3',checks:['Distinguish locatives in the ñāṇaṁ expressions from the intention compounds.','Keep the definition closures and relative references.']},
   {title:'Speech, action and livelihood',from:'5.1',to:'7.3',checks:['Preserve the abstention expressions and their complements.','Identify pahāya as an absolutive and sammāājīvena as means.','Resolve the definition boundaries.']},
   {title:'Effort',from:'8.1',to:'8.6',checks:['Preserve the contrasts between arisen and unarisen, skillful and unskillful.','Connect the purpose expressions to the verbs of effort.','Do not silently expand the abbreviated repetitions.']},
   {title:'Mindfulness',from:'9.1',to:'9.6',checks:['Identify the four locative domains.','Retain the descriptive forms referring to the practitioner.','Keep the dependent expression vineyya and its object.']},
   {title:'Concentration',from:'10.1',to:'10.6',checks:['Track the four jhāna objects and the recurring upasampajja viharati.','Preserve the ablative and compound relationships rather than substituting a later doctrinal scheme.','Keep quoted speech in 10.4 separate from its reporting clause.','Preserve the distinct members of the fourth-jhāna formulation.']}
  ],
  questions:[
   ['3.2','What case is dukkhe in dukkhe ñāṇaṁ?','Locative singular','Accusative plural','Instrumental singular','The locative identifies what the knowledge concerns.'],
   ['8.2','How does anuppādāya function here?','Dative of purpose','Subject of janeti','A past-tense verb','The dative expresses the purpose of non-arising.'],
   ['10.2','How does upasampajja relate to viharati?','Absolutive: entering, then dwelling','A second finite past verb','Plural object of viharati','The absolutive indicates entering the jhāna with the main verb of dwelling.']
  ],
  grammar:{from:'8.2',to:'8.5',pairs:[['anuppannānaṁ','genitive plural adjective'],['anuppādāya','dative of purpose: non-arising'],['pahānāya','dative of purpose: abandonment'],['uppādāya','dative of purpose: arising']],analysis:'The genitive groups identify the dhammas concerned, with adjectives distinguishing whether they have arisen and whether they are skillful. The dative purpose expressions specify non-arising, abandonment, arising, and maintenance/development. The main clause is a series of finite verbs, beginning chandaṁ janeti. In 8.3–8.4 the printed repetition is abbreviated. In 8.5 several dative purposes are coordinated without repeating a finite verb after each.',checks:['Mark the genitive groups and their agreement.','Identify the different dative purpose expressions.','Separate the repeated finite predicates from their objects.','Keep the source abbreviations visible.']},
  reconstruct:{ref:'7.2',parts:['micchāājīvaṁ','pahāya','sammāājīvena','jīvitaṁ','kappeti—']},
  words:[
   ['3.2','ñāṇaṁ','ñāṇa','knowledge','nominative neuter singular','nt nom sg'],
   ['5.2','veramaṇī','veramaṇī','abstention','feminine nominative singular'],
   ['7.2','pahāya','pahāya','having abandoned','absolutive'],
   ['8.2','anuppādāya','anuppāda','for non-arising','dative singular','masc dat sg'],
   ['9.2','viharati','viharati','dwells','present singular','pr 3rd sg'],
   ['10.2','upasampajja','upasampajja','having entered','absolutive']
  ]
 },
 {
  id:'advanced-five-reflections',sutta:'an5.57',short:'AN 5.57 · Independent capstone',title:'Independent capstone: from prose to verse',
  goal:'Read and translate the whole reflection discourse, including its concluding verse sequence, with no supplied pre-answer glossary or grammatical cues.',
  intro:[
   'The final project revisits a familiar discourse but changes the task completely. Instead of studying its opening reflections in isolation, you now read and translate the entire Upajjhaṭṭhāna Sutta, including its explanation of the advantage of reflection, the change in perspective of the noble disciple, and the verses that conclude the discourse.',
   'Before translating, distinguish the quoted first-person reflections from the surrounding recommendation. The repeated framing at AN 5.57:1–6 helps locate the obligations and the reasons that follow. In the later prose, compare eka and sabbe, and observe when grammatical number changes from one person to all beings. Do not let familiarity with the opening formulas substitute for reading the actual endings in the later passages.',
   'The verses at 12–16 are a different register from the prose: their word order is often compressed, and a single syntactic relationship may cross two source lines. For example, the conditional in 13.1–13.4 extends over the whole stanza. Compare the finite verbs and their dependent expressions rather than translating each line as an independent sentence.',
   'Use your own notes to organise the argument. Your work is recorded in separate sections so that you can return to any unfinished part without resetting your earlier practice. At the end, check the relation between the prose and verses in the source itself. The model translation is a reading aid, not an automatic judgment of your English or your understanding of the teaching.'
  ],
  sections:[
   {title:'The five reflections',from:'1.1',to:'1.9',checks:['Distinguish the imperative/obligation frame from the first-person quoted reflections.','Keep all five objects of reflection and their grammatical subjects.','Preserve the relative-correlative future expression about deeds.']},
   {title:'Aging and illness: the stated advantages',from:'2.1',to:'3.4',checks:['Identify the question and its response in each group.','Preserve the genitive and locative relationships in the descriptions of intoxication.','Distinguish complete abandonment from reduction.']},
   {title:'Death and separation: the stated advantages',from:'4.1',to:'5.4',checks:['Keep the distinct objects of intoxication or attachment.','Preserve the repeated framing and the alternatives in the result.']},
   {title:'Deeds: the stated advantage',from:'6.1',to:'6.7',checks:['Follow the future verbs across the relative-correlative formula.','Connect the types of conduct to the result of reflection.','The published English joins the content of the final segments; compare this group as a whole.']},
   {title:'The shared condition: aging and illness',from:'7.1',to:'8.4',checks:['Identify the shift from the individual reflection to all beings.','Preserve the plural predicates and descriptive forms.','Keep the path-arising and path-cultivation clauses distinct.']},
   {title:'The shared condition: death and separation',from:'9.1',to:'10.4',checks:['Read the number change and the genitive relationships.','Preserve the parallel path and result clauses.','Do not substitute the opening first-person formula for the later reflection.']},
   {title:'The shared condition: deeds',from:'11.1',to:'11.5',checks:['Distinguish the opening first-person expression from the plural formulation.','Keep the future verbs and the relative-correlative linkage.','Recognize the recurring path and result clauses.']},
   {title:'Verses: the shared human condition',from:'12.1',to:'14.4',checks:['Read the grammar across verse lines, not one isolated line at a time.','Preserve the conditional jiguccheyyaṁ and the result in the next lines.','Connect the description of the various forms of intoxication to its following stanza.']},
   {title:'Verses: renunciation and resolve',from:'15.1',to:'16.4',checks:['Connect sabbe made with the descriptions in the preceding verse.','Identify the absolutive daṭṭhu and the circumstance abhipassato.','Read bhabbo with paṭisevituṁ and distinguish the future bhavissāmi.']}
  ],
  questions:[
   ['1.9','Which grammatical role does paccavekkhitabbaṁ express?','Gerundive: to be reviewed','First-person future','A plural passive past verb','The gerundive expresses the obligation to review the quoted reflection.'],
   ['7.2','What does sabbe sattā introduce?','All beings as a plural subject','One individual as the instrumental means','A quoted vocative','Sabbe agrees with sattā, and the statement shifts from one person to all beings.'],
   ['13.1','What kind of verb is jiguccheyyaṁ in this conditional stanza?','First-person singular optative','Third-person plural indicative','A present participle','The optative belongs to the conditional introduced by ce in ahañce.']
  ],
  grammar:{from:'13.1',to:'14.2',pairs:[['jiguccheyyaṁ','first-person singular optative'],['pāṇisu','locative plural'],['patirūpassa','conditional predicate: would be fitting'],['ñatvā','absolutive: having understood']],analysis:'In 13.1, ahañce joins ahaṁ and ce, introducing the condition with first-person singular optative jiguccheyyaṁ. The following locative plural pāṇisu indicates the beings toward whom the reaction is directed. Na metaṁ patirūpassa resolves the condition: it would not be fitting for me. Mama evaṁ vihārino adds the genitive description of the speaker living in such a way. In 14.1–14.2, viharanto describes the speaker and ñatvā is an absolutive whose object is dhammaṁ nirūpadhiṁ; the following verse continues the construction.',checks:['Keep the condition and result across verse lines.','Identify the locative plural and the genitive description.','Separate the present participle from the absolutive.','Do not silently add an unprinted finite verb to complete the verse.']},
  reconstruct:{ref:'15.1',parts:['Sabbe','made','abhibhosmi,']},
  words:[
   ['13.2','pāṇisu','pāṇa','living beings','locative plural','masc loc pl'],
   ['13.4','vihārino','vihārin','one dwelling / living','genitive singular'],
   ['14.2','ñatvā','ñatvā','having understood','absolutive'],
   ['15.1','made','mada','intoxications','accusative plural','masc acc pl'],
   ['15.3','ussāho','ussāha','zeal','nominative singular','masc nom sg'],
   ['16.2','paṭisevituṁ','paṭisevituṁ','to indulge in','infinitive']
  ]
 },
 ...extensionConfigs
];
function select(sutta,from,to=from){
 const list=advancedSourceTexts[sutta].segments;
 const a=list.findIndex(s=>s.ref===sutta+':'+from),b=list.findIndex(s=>s.ref===sutta+':'+to);
 if(a<0||b<a)throw Error('Invalid full-text range '+sutta+' '+from+'–'+to);
 return list.slice(a,b+1);
}
function range(c,s){const rows=select(c.sutta,s.from,s.to);return {...s,rows,refs:rows.map(r=>r.ref),pi:rows.map(r=>r.pi).join('\n'),model:rows.map(advancedTranslation).filter(Boolean).join('\n'),joined:rows.some(r=>!r.en&&!r.translationFrom),repeats:rows.filter(r=>r.translationFrom).map(r=>[r.ref,r.translationFrom])}}
const prepared=configs.map(c=>({...c,sections:c.sections.map(s=>range(c,s))}));
export const fullReadingChapters=Object.fromEntries(prepared.map(c=>[c.id,c.sections]));
export const fullReadingLessons=prepared.map(c=>{
 const rows=advancedSourceTexts[c.sutta].segments;
 const refs=c.sections.map(s=>citation(s.refs[0]));
 return {id:c.id,version:1,kind:'language',title:c.title,shortTitle:c.short,goal:c.goal,reference:citation(rows[0].ref).label,sourceSegment:rows[0].ref,sourceUrl:citation(rows[0].ref).url,pali:rows[0].pi,paliParts:rows.map(r=>r.pi),translation:advancedTranslation(rows[0]),translationParts:rows.map(advancedTranslation).filter(Boolean),translationCredit:credit,sourceNote:'Complete discourse body in the pinned MS edition; collection headings, end ordinals and chapter summaries are outside the body. Printed abbreviations are retained.'+(c.sutta==='mn20'?' Identical repeated source segments with blank English reuse the earlier published translation, with the original reference indicated.':c.sutta.startsWith('snp')?' The original verse lines are grouped by stanza.':''),sources:refs,introduction:c.intro,independentReading:true,
  recap:['Read the entire discourse in order; each translation task covers one complete section.', 'Analyse subjects, verbs, dependent constructions and quotation boundaries before refining the English.','A self-reviewed translation is your own checked attempt, not an automatic certificate of correctness.'],
  completionText:'Core reading questions completed. Translate and review every section of the discourse, and work through the independent grammatical analysis before moving on.',
  steps:c.questions.map(([part,question,answer,w1,w2,explanation],i)=>{const ref=c.sutta+':'+part,choices=[answer,w1,w2],offset=i%3;return {id:c.id+'-q'+(i+1),title:'Reading check '+(i+1),teaching:[explanation],question,prompt:segment[ref].pi,promptLanguage:'pi',choices:choices.slice(offset).concat(choices.slice(0,offset)),answer,explanation,sourceSegment:ref,sources:[citation(ref)]}})};
});
export const advancedReadingExercises=Object.fromEntries(prepared.map(c=>{
 const grammar=select(c.sutta,c.grammar.from,c.grammar.to),refs=grammar.map(s=>s.ref),quote=grammar.map(s=>s.pi).join('\n');
 const extra=[
  {id:c.id+'-syntax',kind:'match',label:'Analyse the grammar',ref:refs[0],refs,quote,stimulus:quote,prompt:'Identify each grammatical role in this excerpt.',pairs:c.grammar.pairs,note:'These functions follow the cited Pāli syntax in this context.'},
  {id:c.id+'-analysis',kind:'analysis',label:'Independent grammatical analysis',ref:refs[0],refs,quote,stimulus:quote,prompt:'Write your own grammatical analysis. Identify subjects, predicates, key dependent forms and clause boundaries before revealing the model.',model:c.grammar.analysis,checks:c.grammar.checks,note:'Compare your grammatical reasoning with this EBS analysis. Alternative defensible analyses may be possible; the response is self-reviewed.'},
  {id:c.id+'-order',kind:'order',label:'Reconstruct the attested clause',ref:c.sutta+':'+c.reconstruct.ref,quote:c.reconstruct.parts.join(' '),parts:c.reconstruct.parts,prompt:'Arrange the pieces in the order of this particular source clause.',note:'This tests the printed source order, not the only possible Pāli word order.'}
 ];
 if(c.versePractice){
  const v=c.versePractice,rows=select(c.sutta,v.from,v.to),refs=rows.map(r=>r.ref),quote=rows.map(r=>r.pi).join('\n');
  extra.push({id:c.id+'-verse-syntax',kind:'match',label:'Grammar across verse lines',ref:refs[0],refs,quote,stimulus:quote,prompt:'Match each form to its grammatical role across the stanza.',pairs:v.pairs,note:'Read the entire stanza before assigning grammatical roles.'},
   {id:c.id+'-verse-analysis',kind:'analysis',label:'Analyse an entire stanza',ref:refs[0],refs,quote,stimulus:quote,prompt:'Write your own analysis of how the lines form a connected construction before revealing the model.',model:v.analysis,checks:v.checks,note:'Self-review your grammatical analysis against the cited source.'});
 }
 const translation=c.sections.map((s,i)=>({id:c.id+'-passage-'+(i+1),kind:'compare',label:(s.rows.every(r=>r.verse)?'Verse translation · ':'Full-discourse translation · ')+(i+1)+'/'+c.sections.length,ref:s.refs[0],refs:s.refs,quote:s.pi,stimulus:s.pi,prompt:'Translate: '+s.title+'. Read the whole section and write your own connected English translation.',model:s.model,modelCredit:credit,checks:s.checks,support:s.aids||[],stage:'full-reading',note:(s.joined?'The source translation joins adjacent segments; compare the entire section. ':'')+(s.repeats.length?'English repeats identical earlier Pāli segments: '+s.repeats.map(([a,b])=>a+' ← '+b).join('; ')+'. ':'')+'Retain any printed textual abbreviation. Self-review the translation; it is not automatically graded.'}));
 return [c.id,[...extra,...translation]];
}));
export const advancedWordAnchors=Object.fromEntries(prepared.map(c=>[c.id,c.words.map(([part,form,lemma,meaning,grammar,tag])=>[c.sutta+':'+part,form,lemma,meaning,grammar,false,tag||null])]));
