// Intermediate reading course. Quotations are attested, not generated Pāli.
// Grammar notes, short glosses and practice cues are EBS teaching material.
import {intermediateSources} from './intermediate-source-excerpts.js?v=2';
const sources=intermediateSources;
const citation=ref=>{const [s,p]=ref.split(':');return {label:s.slice(0,2).toUpperCase()+' '+s.slice(2)+' · '+p,url:'https://suttacentral.net/'+s+'/pli/ms#'+p,note:'MS Pāli; EBS contextual language analysis.'}};
const configs=[
{
 id:'intermediate-reflection',title:'Obligation, intention and the time of an action',short:'Obligation and intention',ref:'mn61:9.1',
 goal:'Read gerundives, intended actions and the relation between past, present and prior action.',
 intro:'In the Ambalaṭṭhikarāhulovāda Sutta (MN 61), the same reflection is applied before, during and after an action. This makes the passage an unusually useful controlled grammatical comparison. Read the predicates first; the surrounding pronouns and compounds tell us what is being examined and by whom.',
 paragraphs:[
 'Paccavekkhitabbaṁ is a gerundive: it describes what is to be reviewed, rather than a completed review. It agrees with the neuter singular kāyakammaṁ. The pronoun te refers to Rāhula; English can express the obligation actively (“you should review”), although the Pāli foregrounds the deed.',
 'Kattukāmo combines the idea of doing with kāma, wanting or intending. In tvaṁ … kattukāmo ahosi, ahosi supplies the past finite verb and the compound describes the addressed person. Compare saṁvatteyya in the next segment: the optative asks about a possible consequence, not about an outcome that has already occurred.',
 'The parallel openings karontenapi and katvāpi (10.1 and 11.1) change the temporal frame. Karontena is an instrumental singular present participle, joined to api; katvā is an absolutive, also joined to api. The former accompanies the doing, while the latter sets the review after the doing. The repeated gerundive remains unchanged.'],
 rows:[
 ['paccavekkhitabbaṁ','neuter singular gerundive','to be reviewed','mn61:9.1'],
 ['kattukāmo','masculine singular compound','wanting to do','mn61:9.1'],
 ['ahosi','past finite form with tvaṁ','were','mn61:9.1'],
 ['kāyena','instrumental singular','by the body','mn61:9.1'],
 ['saṁvatteyya','third-person singular optative','would lead to','mn61:9.2'],
 ['Karontenapi','instrumental participle + api','while doing, too','mn61:10.1'],
 ['Katvāpi','absolutive + api','having done, too','mn61:11.1']],
 takeaway:'Find the obligation, then identify the deed and its temporal frame. Keep the potential consequence separate from an actual event.',
 questions:[
 ['mn61:9.1','What must be reviewed?','The bodily deed','Rāhula’s name','The past tense','Kāyakammaṁ agrees with paccavekkhitabbaṁ.'],
 ['mn61:9.2','What does saṁvatteyya express?','A possible consequence','An accomplished event','A plural command','The optative presents a possible outcome.'],
 ['mn61:11.1','How does katvāpi differ from karontenapi?','It sets the review after doing','It is a future indicative','It names the bodily instrument','Katvā is an absolutive: having done.']],
 practice:{ref:'mn61:9.1',quote:'tadeva te kāyakammaṁ paccavekkhitabbaṁ',cue:'That very bodily deed is to be reviewed by you.',slots:[['that very','tadeva'],['your / for you','te'],['bodily deed','kāyakammaṁ'],['to be reviewed','paccavekkhitabbaṁ']],target:'paccavekkhitabbaṁ',vocab:[['kāyakammaṁ','bodily deed'],['kāyena','by the body'],['kattukāmo','wanting to do']],checks:['Link the gerundive to the bodily deed.','Preserve the emphasis tadeva and the second-person reference.']}
},
{
 id:'intermediate-thoughts',title:'Relative phrases, the optative and instrumental means',short:'Means and hypothetical action',ref:'mn20:3.4',
 goal:'Untangle a long instruction and its shorter simile; identify instrumental and accusative groups.',
 intro:'The Vitakkasaṇṭhāna Sutta (MN 20) gives an instruction and then compares it with a carpenter using a peg. Read the simile in 3.4 alongside the preceding instruction in 3.1. Both illustrate grammatical relationships between an agent, an object and the means employed.',
 paragraphs:[
 'In 3.4 the paired nominatives palagaṇḍo and palagaṇḍantevāsī are alternative agents, connected by vā. The two peg expressions do not have the same case: sukhumāya āṇiyā is instrumental singular, while oḷārikaṁ āṇiṁ is accusative singular. In both phrases the adjective agrees with the noun. English conveys the distinction with “with a fine peg” and “a coarse peg”.',
 'The three finite forms abhinihaneyya, abhinīhareyya and abhinivatteyya are singular optatives. The simile supposes what a skilled carpenter might do. Do not treat the endings as past-tense narration. In 3.1 manasi kātabbaṁ instead expresses an obligation; bhikkhunā is instrumental, introducing the person who should carry it out.',
 'The longer instruction begins with the repeated relative yaṁ nimittaṁ and the circumstance manasikaroto. The nominative plural vitakkā is the subject of uppajjanti. Later, ye … te in 3.2 resumes those thoughts; pahīyanti is plural. Start by marking the finite predicates before interpreting the long compounds.'],
 rows:[
 ['sukhumāya āṇiyā','instrumental singular agreement','with a fine peg','mn20:3.4'],
 ['oḷārikaṁ āṇiṁ','accusative singular agreement','a coarse peg','mn20:3.4'],
 ['abhinihaneyya','singular optative','might drive out','mn20:3.4'],
 ['bhikkhunā','instrumental singular','by the mendicant','mn20:3.1'],
 ['manasi kātabbaṁ','gerundive expression','to be attended to','mn20:3.1'],
 ['vitakkā','nominative plural','thoughts','mn20:3.1'],
 ['pahīyanti','third-person plural passive','are abandoned','mn20:3.2']],
 takeaway:'Use the repeated endings first: means is instrumental, affected object accusative, and the optative expresses a hypothetical action.',
 questions:[
 ['mn20:3.4','Which group expresses the means?','sukhumāya āṇiyā','oḷārikaṁ āṇiṁ','palagaṇḍo','The instrumental phrase names the means.'],
 ['mn20:3.1','What is the subject of uppajjanti?','vitakkā','nimittaṁ','bhikkhunā','The plural thoughts are what arise.'],
 ['mn20:3.2','What does pahīyanti express?','They are abandoned','He abandons','They will abandon','It is a plural passive form.']],
 practice:{ref:'mn20:3.4',quote:'sukhumāya āṇiyā oḷārikaṁ āṇiṁ abhinihaneyya',cue:'Might drive out a coarse peg with a fine peg.',slots:[['sukhuma — instrumental feminine singular','sukhumāya'],['āṇi — instrumental singular','āṇiyā'],['oḷārika — accusative feminine singular','oḷārikaṁ'],['āṇi — accusative singular','āṇiṁ'],['abhinihanati — optative singular','abhinihaneyya']],target:'abhinihaneyya',vocab:[['āṇiṁ','peg (object)'],['sukhumāya','fine (instrumental)'],['oḷārikaṁ','coarse (accusative)']],checks:['Distinguish the two peg phrases by case.','Use the hypothetical verb.']}
},
{
 id:'intermediate-irrealis',title:'Counterfactual conditions and commands',short:'Counterfactuals and commands',ref:'sn22.59:2.2',
 goal:'Distinguish a counterfactual condition, an optative result, a command and a prohibition.',
 intro:'SN 22.59 contrasts a supposed situation with the condition actually stated. The grammatical contrast is especially instructive because the same nouns and verbs occur repeatedly in different moods. The whole passage is an argument; do not translate each form in isolation.',
 paragraphs:[
 'In 2.2 abhavissa is the conditional singular of bhavati in this counterfactual construction: “if form were self”. Saṁvatteyya is optative and labbhetha is an optative passive form. The clauses describe what would or would not be the case in the supposed situation. Nayidaṁ contains negation together with idaṁ.',
 'The following direct quotation uses hotu, a third-person singular imperative, “let it be”. Mā with ahosī expresses a prohibition or wish against an outcome; here the final long ī stands before the quotation marker ti. These are wishes or commands, not assertions about what has happened.',
 'In 2.4 yasmā … tasmā introduces the stated reason and result. The verbs saṁvattati and labbhati now use the present indicative. Compare plural saṅkhārā in 4.3–4.4: saṁvatteyyuṁ, hontu and ahesuṁ (in joined source spelling ahesun’ti) illustrate number-sensitive forms.'],
 rows:[
 ['abhavissa','conditional singular','were / would be','sn22.59:2.2'],
 ['saṁvatteyya','optative singular','would lead to','sn22.59:2.2'],
 ['labbhetha','optative passive','would be possible','sn22.59:2.2'],
 ['hotu','imperative singular','let it be','sn22.59:2.3'],
 ['mā ahosī','negative command','let it not be','sn22.59:2.3'],
 ['saṁvattati','present indicative','leads to','sn22.59:2.4'],
 ['hontu','imperative plural','let them be','sn22.59:4.4']],
 takeaway:'Mark the supposed condition, the quoted wish and the actual assertion separately. The verb forms change as the argument moves between them.',
 questions:[
 ['sn22.59:2.2','What does abhavissa introduce?','A counterfactual situation','A statement of actual present fact','An imperative','The context supposes what would follow if form were self.'],
 ['sn22.59:2.3','What is hotu?','A singular imperative','A past-tense question','A plural noun','It expresses “let it be”.'],
 ['sn22.59:4.4','Why hontu instead of hotu?','The subject is plural','The passage is past tense','The verb is negative','Saṅkhārā is plural.']],
 practice:{ref:'sn22.59:2.3',quote:'evaṁ me rūpaṁ hotu',cue:'Let my form be thus.',slots:[['thus','evaṁ'],['of / for me','me'],['form, neuter singular','rūpaṁ'],['hoti — singular imperative','hotu']],target:'hotu',vocab:[['evaṁ','thus'],['me','of / for me'],['rūpaṁ','form']],checks:['Express a wish, not a present fact.','Keep the first-person possessive reference.']}
},
{
 id:'intermediate-clause-chain',title:'Follow relative-correlative clause chains',short:'Chains of relative clauses',ref:'mn18:16.1',
 goal:'Track the repeating yaṁ … taṁ links and distinguish them from causal and nominal expressions.',
 intro:'The Madhupiṇḍika Sutta (MN 18) contains a compressed series of clauses whose grammatical pattern makes the links explicit. The sentence is long but the repeated pronouns and finite verbs provide a reliable reading method. Read it in small groups before trying to translate the whole passage.',
 paragraphs:[
 'Cakkhuñca … rūpe ca are coordinated objects of paṭicca, an absolutive conventionally rendered “dependent on”. Cakkhuviññāṇaṁ is the subject of uppajjati. The clause therefore distinguishes the conditions from what arises. Tiṇṇaṁ saṅgati phasso is a compact nominal clause: the meeting of three is contact.',
 'Phassapaccayā vedanā is another compressed nominal expression, with an ablative conditioning expression and no overt finite verb. The following clauses use yaṁ and taṁ repeatedly. Both forms here are accusative neuter singular: what one feels is what one perceives; what one perceives is what one thinks about. Supply a suitable English subject while retaining the relations rather than introducing a new participant for every verb.',
 'The chain ends with a longer expression whose grammatical subject is papañcasaññāsaṅkhā and whose finite verb is samudācaranti. The accusative purisaṁ marks the person affected. The locative plural expressions at the end identify the domain. Comparing the parallel formulation at 16.6 helps distinguish what changes with the sense field from what remains constant.'],
 rows:[
 ['paṭicca','absolutive with accusative objects','dependent on','mn18:16.1'],
 ['uppajjati','singular present','arises','mn18:16.1'],
 ['tiṇṇaṁ','genitive plural','of three','mn18:16.1'],
 ['phassapaccayā','ablative conditioning expression','conditioned by contact','mn18:16.1'],
 ['yaṁ vedeti','relative clause','what one feels','mn18:16.1'],
 ['taṁ sañjānāti','correlative clause','that one perceives','mn18:16.1'],
 ['purisaṁ','accusative singular','the person affected','mn18:16.1']],
 takeaway:'Draw a boundary around each yaṁ … taṁ pair, then reconnect the linked clauses. Do not assume every nominative expression has its own explicit finite verb.',
 questions:[
 ['mn18:16.1','What is the subject of the first uppajjati?','cakkhuviññāṇaṁ','cakkhu','rūpe','Eye-consciousness arises dependent on eye and forms.'],
 ['mn18:16.1','What links vedeti and sañjānāti?','yaṁ and taṁ','tiṇṇaṁ and phasso','two imperative endings','The relative and correlative point to the same object.'],
 ['mn18:16.1','What is the role of purisaṁ?','Accusative object of samudācaranti','Subject of uppajjati','Instrumental means','The person is affected in the final clause.']],
 practice:{ref:'mn18:16.1',quote:'yaṁ vedeti taṁ sañjānāti',cue:'What one feels, that one perceives.',slots:[['relative object','yaṁ'],['feels','vedeti'],['correlative object','taṁ'],['perceives','sañjānāti']],target:'sañjānāti',vocab:[['yaṁ','what'],['vedeti','feels'],['sañjānāti','perceives']],checks:['Preserve both linked objects.','Keep the finite verbs in their respective clauses.']}
},
{
 id:'intermediate-training',title:'Present recognition and future training',short:'Quoted training formulas',ref:'mn118:18.3',
 goal:'Read first-person quotation within third-person narration, including future forms and participles.',
 intro:'Several recurring formulas in the Ānāpānasati Sutta (MN 118) provide a comparison between present recognition and future-oriented training. Look at 18.1–18.4 as a sequence of grammatical examples. Notice the point at which the reporting verb changes.',
 paragraphs:[
 'In dīghaṁ vā assasanto, assasanto is a nominative singular present participle agreeing with the implied practitioner. Dīghaṁ specifies the manner or length of the breathing. Pajānāti is the finite reporting verb in the third person. The first-person assasāmi inside the quotation belongs to the practitioner’s own recognition.',
 'In 18.3 sikkhati is the third-person reporting verb, whereas assasissāmī and passasissāmī are first-person futures within the quotation. The long final ī in these quoted forms is printed before ti. The passage distinguishes the reporting speaker’s grammar from the grammatical person of the quoted training intention.',
 'Sabbakāyapaṭisaṁvedī describes the practitioner in the quotation as experiencing the whole body (the compound’s interpretation is a separate issue from its grammatical role). Passambhayaṁ in 18.4 is a present participial form of passambheti, with kāyasaṅkhāraṁ as its object. The parallel pītipaṭisaṁvedī and sukhapaṭisaṁvedī in 19.1–19.2 retain the same future and reporting pattern.'],
 rows:[
 ['assasanto','present participle','breathing in','mn118:18.1'],
 ['assasāmī','first-person present before ti','I breathe in','mn118:18.1'],
 ['pajānāti','third-person present','understands','mn118:18.1'],
 ['assasissāmī','first-person future before ti','I will breathe in','mn118:18.3'],
 ['sikkhati','third-person present','trains','mn118:18.3'],
 ['passambhayaṁ','present participial form','calming','mn118:18.4'],
 ['pītipaṭisaṁvedī','descriptive compound','experiencing rapture','mn118:19.1']],
 takeaway:'Locate the reporting verb and the quotation boundary, then identify the person, mood or tense of the verb inside the quotation.',
 questions:[
 ['mn118:18.1','Whose person does assasāmī express?','First person within the quotation','Third-person narrator','Second-person listener','The quoted practitioner says “I breathe in”.'],
 ['mn118:18.3','How has the quoted finite verb changed?','It is first-person future','It is a plural past','It is an imperative','Assasissāmī expresses future training.'],
 ['mn118:18.4','What does kāyasaṅkhāraṁ depend on?','passambhayaṁ','sikkhati as a plural subject','the quotation marker','It is the object of the calming participle.']],
 practice:{ref:'mn118:18.3',quote:'sabbakāyapaṭisaṁvedī assasissāmī',cue:'I will breathe in experiencing the whole body (as quoted).',slots:[['experiencing the whole body','sabbakāyapaṭisaṁvedī'],['assasati — first-person future, source spelling before ti','assasissāmī']],target:'assasissāmī',vocab:[['sabbakāyapaṭisaṁvedī','experiencing the whole body'],['assasissāmī','I will breathe in'],['sikkhati','trains']],checks:['Use the future inside the quotation.','Preserve the descriptive compound.']}
},
{
 id:'intermediate-conditions',title:'Locative absolutes and expressions of origin',short:'Locative absolutes and conditions',ref:'mn38:19.3',
 goal:'Distinguish locative circumstances from ablative origin expressions and read a negative counterpart.',
 intro:'MN 38 preserves a compact conditional formula with two different grammatical constructions. The same contrasts appear in its negative counterpart at 22.3. It is an excellent opportunity to read syntactic relations without relying on lengthy vocabulary explanations.',
 paragraphs:[
 'Imasmiṁ sati is a locative absolute: imasmiṁ is a locative demonstrative and sati is a locative participial form of “being”. Here sati is not the noun meaning mindfulness. The pair supplies the circumstance “when this is present” and has a grammatical subject distinct from idaṁ in the main clause idaṁ hoti.',
 'Imassuppādā represents the joined expression imassa uppādā. Imassa is genitive singular, and uppādā is ablative singular. Together they express arising from or with the arising of this. The main clause idaṁ uppajjati has its own nominative subject and finite verb. Notice that the second expression is not another locative absolute.',
 'At 22.3, the negative counterpart uses imasmiṁ asati, with a negative participle, and imassa nirodhā, an ablative expression of cessation. The present predicates na hoti and nirujjhati mark the result. The corresponding pairs allow us to check the grammar without treating the two types of conditional expression as mechanically identical.'],
 rows:[
 ['imasmiṁ','locative singular demonstrative','in / with this','mn38:19.3'],
 ['sati','locative present participle','being present','mn38:19.3'],
 ['idaṁ hoti','main clause','this is','mn38:19.3'],
 ['imassuppādā','genitive + ablative joined','with the arising of this','mn38:19.3'],
 ['asati','negative locative participle','not being present','mn38:22.3'],
 ['imassa nirodhā','genitive + ablative','with the cessation of this','mn38:22.3'],
 ['nirujjhati','present singular','ceases','mn38:22.3']],
 takeaway:'Separate the dependent circumstance from the main clause. Decide whether the dependent expression is locative or ablative.',
 questions:[
 ['mn38:19.3','What is sati in imasmiṁ sati?','A locative participle of being','The noun mindfulness as subject','An accusative object','It agrees in the locative with imasmiṁ.'],
 ['mn38:19.3','What case is uppādā in imassuppādā?','Ablative','Locative','Accusative','The ablative expresses origin or condition.'],
 ['mn38:22.3','What is the main verb of idaṁ nirujjhati?','nirujjhati','imassa','nirodhā','The main clause says this ceases.']],
 practice:{ref:'mn38:22.3',quote:'imasmiṁ asati idaṁ na hoti',cue:'When this is absent, this is not.',slots:[['this — locative','imasmiṁ'],['not being — locative participle','asati'],['this — nominative','idaṁ'],['negative particle','na'],['is','hoti']],target:'asati',vocab:[['imasmiṁ','with this / in this'],['asati','not being present'],['hoti','is']],checks:['Distinguish locative and nominative this.','Express both absence and the negative main clause.']}
},
{
 id:'intermediate-discourse',title:'Address, evaluation and conditional advice',short:'Dialogue and conditional advice',ref:'an3.65:4.3',
 goal:'Read second-person plural optatives, temporal correlates, participial agreement and a prohibition list.',
 intro:'The Kesamutti Sutta (AN 3.65) moves from a list of cautions to a conditional instruction. The discourse addresses a group, so the learner can compare plural second-person forms with the singular and third-person forms encountered earlier.',
 paragraphs:[
 'The address kālāmā and nominative plural tumhe establish the audience. The list introduced by mā in 4.1 is elliptical: the repeated prohibition-like particle introduces expressions often in the instrumental, such as anussavena and paramparāya. English may need to supply a verb, but one should not claim a particular omitted Pāli word is present in the source.',
 'Yadā … atha in 4.2–4.3 forms a temporal or conditional correlative. Jāneyyātha is second-person plural optative, “you yourselves should know”, and pajaheyyātha is a second-person plural optative prescribing what to do when the condition is satisfied. Attanāva combines attanā with the emphatic eva. Keep the quotations and connective expression together.',
 'The repeated ime dhammā introduces masculine nominative plural descriptions: akusalā, sāvajjā and viññugarahitā. Samattā and samādinnā likewise describe the dhammas as undertaken; saṁvattanti is the plural finite verb describing their consequences. The dative singular forms ahitāya and dukkhāya express what they lead to. Compare the direct question in 17.1, with maññatha and the alternative vā.'],
 rows:[
 ['mā','negative caution particle','do not / not on the basis of','an3.65:4.1'],
 ['anussavena','instrumental singular','by oral tradition','an3.65:4.1'],
 ['Yadā','relative temporal connective','when','an3.65:4.2'],
 ['jāneyyātha','second-person plural optative','you should know','an3.65:4.2'],
 ['akusalā','nominative masculine plural','unskillful','an3.65:4.3'],
 ['saṁvattantī','third-person plural indicative before ti','lead to','an3.65:4.3'],
 ['pajaheyyātha','second-person plural optative','you should abandon','an3.65:4.3']],
 takeaway:'Track who is addressed, where the condition ends and where the advice starts. Retain the difference between evaluative adjectives and finite predicates.',
 questions:[
 ['an3.65:4.2','Who is addressed by jāneyyātha?','You, plural','He, singular','I, singular','The optative ending -eyyātha is second person plural.'],
 ['an3.65:4.3','Which words describe ime dhammā?','akusalā and sāvajjā','tumhe and kālāmā','ahitāya and dukkhāya','The nominative plural adjectives agree with dhammā.'],
 ['an3.65:4.3','What does pajaheyyātha express?','Advice to abandon','A completed abandonment','A singular first-person future','It is the second-person plural optative.']],
 practice:{ref:'an3.65:4.3',quote:'atha tumhe, kālāmā, pajaheyyātha',cue:'Then you, Kālāmas, should abandon [them].',slots:[['then','atha'],['you, plural','tumhe'],['direct address','kālāmā'],['pajahati — second-person plural optative','pajaheyyātha']],target:'pajaheyyātha',vocab:[['atha','then'],['tumhe','you (plural)'],['pajaheyyātha','you should abandon']],checks:['Use a plural address.','Preserve the conditional advice rather than a past assertion.']}
},
{
 id:'intermediate-independent-reading',title:'Independent reading: contact, feeling and cessation',short:'Independent reading checkpoint',ref:'mn140:19.6',
 goal:'Apply the accumulated grammar to parallel connected sentences, with less scaffolding.',
 intro:'Read MN 140:19.4–19.9 before looking at the English. The first group concerns pleasant feeling and the second painful feeling. Use the first group to identify the sentence structure, then test it on the parallel group without memorising a translation.',
 paragraphs:[
 'The first sentence of each group contains a compound adjective agreeing with phassaṁ, the accusative object of paṭicca. The nominative subject vedanā and its adjective identify what arises. Keep the contact expression distinct from the feeling expression; they have different roles even though both include the same descriptive stem.',
 'The next sentence uses a present participle vedayamāno and the first-person verb vedayāmī inside a quotation governed by the third-person pajānāti. This is the same division between quoted person and reporting person practised in MN 118, now with the vocabulary of feeling. Notice the switch between accusative sukhaṁ vedanaṁ and nominative sukhā vedanā.',
 'The longer cessation clause begins tasseva … phassassa nirodhā: the genitive group specifies the particular contact; nirodhā gives the ablative condition. Yaṁ tajjaṁ vedayitaṁ introduces what is experienced as a result, and the subsequent feminine sukhā vedanā is resumed by feminine sā. Nirujjhati and vūpasammati are finite singular verbs. Read the parallel painful and neutral passages to verify agreement and identify what changes.'],
 rows:[
 ['Sukhavedaniyaṁ, bhikkhu, phassaṁ','accusative group with paṭicca (interrupted by vocative)','contact to be felt as pleasant','mn140:19.4'],
 ['sukhā vedanā','nominative feminine singular','pleasant feeling','mn140:19.4'],
 ['vedayamāno','present participle','experiencing feeling','mn140:19.5'],
 ['vedayāmī','first-person present before ti','I experience','mn140:19.5'],
 ['phassassa nirodhā','genitive + ablative','with cessation of contact','mn140:19.6'],
 ['sā nirujjhati','feminine pronoun + present verb','it ceases','mn140:19.6'],
 ['dukkhā vedanā','nominative feminine singular','painful feeling','mn140:19.7']],
 takeaway:'Translate by clause, mark each agreement group, then check the corresponding clause for painful and neutral feeling. A good reading preserves the syntactic relationships rather than mechanically copying English word order.',
 questions:[
 ['mn140:19.7','Which expression is the subject of uppajjati?','dukkhā vedanā','dukkhavedaniyaṁ phassaṁ','paṭicca','The nominative feminine group is the feeling that arises.'],
 ['mn140:19.8','Which form belongs inside the first-person quotation?','vedayāmī','vedayamāno','pajānāti','The first-person form expresses the reported recognition.'],
 ['mn140:19.9','What does sā refer to?','dukkhā vedanā','phassassa','nirodhā','The feminine singular pronoun resumes the feeling.']],
 practice:{ref:'mn140:19.6',quote:'sā nirujjhati, sā vūpasammatī',cue:'It ceases, it subsides (a feminine referent).',slots:[['that / it — feminine nominative','sā'],['ceases','nirujjhati'],['that / it — feminine nominative','sā'],['subsides — source spelling before ti','vūpasammatī']],target:'vūpasammatī',vocab:[['nirodhā','with cessation'],['nirujjhati','ceases'],['vūpasammatī','subsides']],checks:['Preserve the feminine reference.','Use two present singular predicates.']},
 extra:{ref:'mn140:19.10',model:'Dependent on contact to be experienced as neither painful nor pleasant, neither-painful-nor-pleasant feeling arises.',checks:['Identify both accusative and nominative groups.','Preserve the neutral description in both phrases.']}
}
];
export const intermediateChapters=Object.fromEntries(configs.map(c=>[c.id,{title:'Working through the grammar',paragraphs:c.paragraphs,table:['Pāli form','Grammatical function','Contextual gloss',c.rows],takeaway:c.takeaway}]));
export const intermediateLessons=configs.map(c=>{
 const refs=[...new Set([c.ref,...c.rows.map(r=>r[3]),...c.questions.map(q=>q[0]),c.practice.ref,...(c.extra?[c.extra.ref]:[])])];
 // More than one source segment is displayed in the checkpoint, for independent reading.
 const passageRefs=c.extra?['mn140:19.4','mn140:19.5','mn140:19.6','mn140:19.7','mn140:19.8','mn140:19.9']:[c.ref];
 return {id:c.id,version:1,kind:'language',title:c.title,shortTitle:c.short,goal:c.goal,reference:citation(c.ref).label,sourceSegment:c.ref,sourceUrl:citation(c.ref).url,
 pali:sources[c.ref].pi,translation:sources[c.ref].en,paliParts:passageRefs.map(r=>sources[r].pi),translationParts:passageRefs.map(r=>sources[r].en),
 translationCredit:'English translation by Bhikkhu Sujato · SuttaCentral · CC0.',sources:[...new Set([...refs,...passageRefs])].map(citation),introduction:[c.intro],
 recap:[c.takeaway,...c.questions.map(q=>q[5])],completionText:'You have studied the grammar of this passage. Consolidate it with the varied and focused practice before deciding whether to move on.',
 steps:c.questions.map(([ref,question,answer,wrong1,wrong2,explanation],i)=>{const choices=[answer,wrong1,wrong2];const shift=i%3;return {id:c.id+'-q'+(i+1),title:['Identify the construction','Distinguish the forms','Check the relationship'][i],teaching:[explanation],question,prompt:sources[ref].pi,promptLanguage:'pi',choices:choices.slice(shift).concat(choices.slice(0,shift)),answer,explanation,sourceSegment:ref,sources:[citation(ref)]}})};
});
export const intermediateExercises=Object.fromEntries(configs.map(c=>{
 const p=c.practice, mk=(suffix,extra)=>({id:c.id+'-'+suffix,ref:p.ref,quote:p.quote,...extra});
 const vocab=p.vocab;
 const exercises=[
  mk('recall',{kind:'type',label:'Recall the Pāli form',stimulus:p.quote.replace(p.target,'[…]'),prompt:'Supply the missing source form.',language:'pi',answers:[p.target],note:'Check the grammatical role and spelling of the form in the source.'}),
  mk('vocabulary',{kind:'match',label:'Contextual vocabulary',ref:p.ref,quote:sources[p.ref].pi,stimulus:sources[p.ref].pi,pairs:vocab,prompt:'Match the forms with their contextual glosses.',note:'The glosses are EBS study aids.'}),
  {...mk('build',{kind:'build',label:'Build a sentence · guided production',stimulus:p.cue,stimulusLanguage:'en',prompt:'Write the attested grammatical forms using the cues.',language:'pi',blanks:p.slots.map(([cue,answer])=>({cue,answer})),note:'The slots follow the source order; other grammatical orders can be possible.'})},
  mk('translate',{kind:'compare',label:'Translate and compare',stimulus:p.quote,prompt:'Translate the passage yourself before revealing the model.',model:p.cue,checks:p.checks,note:'EBS study rendering. This is self-review, not automatic translation grading.'}),
  mk('compose',{kind:'compose',label:'Write your own Pāli · independent production',stimulus:p.cue,stimulusLanguage:'en',prompt:'Write your own Pāli expression of this meaning.',language:'pi',checks:p.checks,support:[],note:'Compare with one attested model; alternative grammatical expressions can be valid. This is self-review.'})
 ];
 // A distinct reading transfer, directly tied to one of the chapter's examples.
 const ref=c.extra?.ref||c.questions[2][0];
 const abbreviated=ref==='sn22.59:4.4'&&!sources[ref].en?'Let my formations be thus; let my formations not be thus.':null;
 exercises.push({id:c.id+'-transfer',kind:'compare',label:'Read a new clause',ref,quote:sources[ref].pi,stimulus:sources[ref].pi,prompt:'Analyse and translate the whole cited segment before checking the translation.',model:c.extra?.model||abbreviated||sources[ref].en,modelCredit:c.extra||abbreviated?'EBS study rendering':'English translation by Bhikkhu Sujato · SuttaCentral · CC0',checks:c.extra?.checks||[c.questions[2][5],'Keep the relationships within the complete segment.'],note:c.extra||abbreviated?'EBS study rendering. Self-review.':'Compare with Bhikkhu Sujato’s translation (SuttaCentral, CC0). Self-review.'});
 return [c.id,exercises];
}));
