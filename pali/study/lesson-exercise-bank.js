// Source-grounded additional practice. Original Pāli: SuttaCentral Bilara,
// MS edition, published branch. Checked against MN 19 blob a2ba4fe312fee317c6ac433aefb6d19ee1160226
// and AN 5.57 blob 3168502b2f9d1f0ce7a6d6249b4396f4bce51191 (2026-12-26).
// Short English glosses and model renderings are EBS study aids, not verbatim
// published translations. Only longer translation comparisons are self-reviewed.
import {cumulativeExercises} from './lesson-exercise-cumulative.js?v=1';
import {intermediateExercises} from './intermediate-course-data.js?v=2';
import {advancedReadingExercises} from './advanced-course-data.js?v=verse-1';
import {workshopExercises} from './intermediate-workshops.js?v=1';
import {productionExercises} from './lesson-exercise-production.js?v=1';
import {foundationPractice} from './lesson-foundation-practice.js?v=course-foundations-2';
import {relationsPractice} from './lesson-foundation-relations.js?v=course-reviews-3';
import {connectionPractice} from './lesson-connection-practice.js?v=course-connections-1';
const fill=(id,ref,quote,answer,prompt,note)=>({id,kind:'type',label:'Complete the Pāli',ref,quote,stimulus:quote.replace(answer,'[…]'),prompt,language:'pi',answers:[answer],note});
const reverse=(id,ref,quote,answer,prompt,note)=>({id,kind:'type',label:'English → Pāli',ref,quote,prompt,language:'pi',answers:[answer],note});
const meaning=(id,ref,quote,answers,prompt,note)=>({id,kind:'type',label:'Pāli → English',ref,quote,stimulus:quote,prompt,language:'en',answers,note});
const order=(id,ref,quote,parts,note)=>({id,kind:'order',label:'Reconstruct the text',ref,quote,parts,prompt:'Arrange the pieces in the order found in the cited Pāli passage.',note});
const match=(id,ref,quote,pairs,note)=>({id,kind:'match',label:'Grammatical analysis',ref,quote,stimulus:quote,pairs,prompt:'Match each form with its role or meaning in this passage.',note});
const compare=(id,ref,quote,model,checks)=>({id,kind:'compare',label:'Translate and compare',ref,quote,stimulus:quote,prompt:'Write your own English translation, then compare it with a study rendering.',model,checks,note:'Different translations can be valid. This is a self-reviewed reading exercise, not an automatically graded translation.'});
const M='mn19:', A='an5.57:';
export const exerciseBank={
 'pali-sounds':[
  fill('sounds-macron',M+'1.2','bhagavā sāvatthiyaṁ viharati','bhagavā','Write the spelling of the word for the Buddha in the passage.','Keep the final ā and the aspirated bh.'),
  reverse('sounds-double',A+'1.8','Yaṁ kammaṁ karissāmi','kammaṁ','Write the attested form for “deed” in the sentence “whatever deed I will do”.','The medial mm and final nasal ṁ are distinct.'),
  fill('sounds-nasal',M+'1.1','Evaṁ me sutaṁ','sutaṁ','Supply the final word of the opening formula.','Final ṁ may also be printed ṃ in Roman editions.'),
  match('sounds-features',M+'1.2','bhagavā sāvatthiyaṁ viharati', [['bh','aspirated consonant'],['ā','long vowel'],['ṁ','nasal sign']], 'The three marks represent separate spelling features.'),
  order('sounds-formula',M+'1.1','Evaṁ me sutaṁ',['Evaṁ','me','sutaṁ'],'This is the actual opening formula, not a rule requiring this order in every sentence.')
 ],
 'pali-language-map':[
  fill('map-subject',A+'7.3','maggo sañjāyati','maggo','Supply the form of magga that is the subject of “arises”.','The nominative singular maggo is the subject; the accusative maggaṁ appears in the next sentence.'),
  fill('map-object',A+'7.4','So taṁ maggaṁ āsevati bhāveti bahulīkaroti','maggaṁ','Supply the form of magga that is the shared object of the verbs.','The final ṁ belongs to the accusative singular here.'),
  match('map-elements',A+'1.8','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—',[['kammaṁ','noun naming the deed'],['karissāmi','finite verb'],['vā','alternative connective']], 'Words in one clause have different grammatical functions.'),
  reverse('map-compound',A+'1.7','kammadāyādo','kammadāyādo','Write the compound “heir to deeds” as it appears in the reflection.','Kamma and dāyāda contribute the two meanings.')
 ],
 'pali-sentence':[
  match('sentence-roles',M+'1.2','bhagavā sāvatthiyaṁ viharati',[['bhagavā','subject'],['sāvatthiyaṁ','location'],['viharati','finite verb']], 'Find the verb and then connect the participant and the place to it.'),
  reverse('sentence-verb',M+'1.2','bhagavā sāvatthiyaṁ viharati','viharati','Write the present-tense Pāli verb meaning “stays” in the introductory sentence.','The English narrative may use a past tense.'),
  order('sentence-order',M+'1.2','bhagavā sāvatthiyaṁ viharati',['bhagavā','sāvatthiyaṁ','viharati'],'The order reproduces this source; other grammatical Pāli orders may be possible.'),
  compare('sentence-translate',M+'1.2','bhagavā sāvatthiyaṁ viharati','The Buddha was staying near Sāvatthī.',['The Buddha is the subject.','The location is Sāvatthī.','Viharati expresses staying.'])
 ],
 'pali-noun-roles':[
  match('roles-address',M+'1.3','Tatra kho bhagavā bhikkhū āmantesi',[['bhagavā','nominative singular subject'],['bhikkhū','accusative plural object'],['āmantesi','past finite verb']], 'In this sentence the Buddha performs the action and the mendicants are addressed.'),
  fill('roles-location',M+'1.2','jetavane anāthapiṇḍikassa ārāme','jetavane','Supply the attested locative of Jetavana.','The phrase specifies the location of the stay.'),
  reverse('roles-plural',M+'1.5','te bhikkhū bhagavato paccassosuṁ','bhikkhū','Write the plural noun “mendicants” that is the subject of the reply.','Bhikkhū has the same spelling as in the object example; te and the verb establish its role here.'),
  match('roles-reply',M+'1.5','te bhikkhū bhagavato paccassosuṁ',[['te bhikkhū','plural subject'],['bhagavato','recipient of the reply'],['paccassosuṁ','plural past verb']], 'Compare the change of subject with MN 19:1.3.'),
  compare('roles-translate',M+'1.3','Tatra kho bhagavā bhikkhū āmantesi','There the Buddha addressed the mendicants.',['The Buddha acts.','The mendicants are the object.','Āmantesi is the past action.'])
 ],
 'pali-agreement':[
  match('agree-gender',M+'13.1','upaṭṭhitā sati asammuṭṭhā, passaddho kāyo asāraddho, samāhitaṁ cittaṁ ekaggaṁ',[['sati','feminine singular'],['kāyo','masculine singular'],['cittaṁ','neuter singular']], 'The corresponding descriptions agree in case, number and gender.'),
  fill('agree-feminine',M+'13.1','upaṭṭhitā sati asammuṭṭhā','upaṭṭhitā','Supply the first description agreeing with feminine sati.','The feminine nominative singular descriptor ends in ā.'),
  fill('agree-plural',M+'27.2','etāni suññāgārāni','etāni','Supply the demonstrative agreeing with the neuter plural noun.','Both forms here are neuter nominative plural.'),
  match('agree-relations',A+'7.2','sabbe sattā jarādhammā jaraṁ anatītā',[['sabbe sattā','masculine plural subject group'],['jarādhammā','description of the beings'],['jaraṁ','accusative object of anatītā']], 'Agreement is not a mechanical matching of the nearest endings.')
 ],
 'pali-negation':[
  fill('neg-statement',M+'8.4','na parabyābādhāya saṁvattati','na','Supply the particle denying the statement.','Na negates the predicate here.'),
  reverse('neg-warning',M+'27.2','mā pamādattha','mā','Write the prohibitive particle used in “Don’t be negligent”.','Mā gives the utterance prohibitive force.'),
  match('neg-kinds',M+'27.2','mā pamādattha; mā pacchā vippaṭisārino ahuvattha',[['mā','prohibitive particle'],['pacchā','later'],['vippaṭisārino','those who regret']], 'The second warning refers to later regret.'),
  meaning('neg-prefix',A+'1.4','anatīto',['not gone beyond','not exempt'],'Give a short English meaning of this negative form in the reflection.','Do not omit the negative an-.'),
  compare('neg-scope',A+'7.2','na kho ahaññeveko jarādhammo jaraṁ anatīto','It is not just me who is subject to aging and not exempt from old age.',['Preserve the negative.','It denies the idea that the speaker alone is liable.'])
 ],
 'pali-pronouns':[
  fill('pron-subject',M+'7.2','So tā gāvo tato tato daṇḍena ākoṭeyya','So','Supply the pronoun resuming the cowherd.','So refers back to the cowherd introduced in 7.1.'),
  fill('pron-demonstrative',M+'3.3','uppanno kho me ayaṁ kāmavitakko','ayaṁ','Supply the demonstrative referring to the thought.','Ayaṁ agrees with masculine singular kāmavitakko.'),
  match('pron-person',M+'27.2','Ayaṁ vo amhākaṁ anusāsanī',[['Ayaṁ','this'],['vo','to you (plural)'],['amhākaṁ','our']], 'The pronouns distinguish the demonstrated instruction, its recipients and those giving it.'),
  meaning('pron-my-mind',M+'8.13','me cittaṁ',['my mind','mind of mine'],'Give a short English equivalent.','Me refers to the speaker.')
 ],
 'pali-instrumental':[
  fill('instr-tool',M+'7.2','So tā gāvo tato tato daṇḍena ākoṭeyya','daṇḍena','Supply the instrumental form of daṇḍa, “staff”.','Daṇḍena identifies the means used.'),
  reverse('instr-agent',M+'26.13','vivaṭo mayā khemo maggo','mayā','Write the Pāli pronoun meaning “by me” in this passive construction.','Mayā identifies the agent, not the thing opened.'),
  match('instr-channels',A+'2.2','kāyena duccaritaṁ caranti, vācāya duccaritaṁ caranti, manasā duccaritaṁ caranti',[['kāyena','by way of body'],['vācāya','by way of speech'],['manasā','by way of mind']], 'Different grammatical stems have different instrumental endings.'),
  order('instr-agents',A+'1.1','itthiyā vā purisena vā gahaṭṭhena vā pabbajitena vā',['itthiyā vā','purisena vā','gahaṭṭhena vā','pabbajitena vā'],'The agents are named as four alternatives in the instruction.')
 ],
 'pali-genitive':[
  fill('gen-owner',M+'1.2','anāthapiṇḍikassa ārāme','anāthapiṇḍikassa','Supply the form identifying whose monastery it is.','The genitive depends on ārāme, which is locative.'),
  reverse('gen-mind',M+'6.1','nati hoti cetaso','cetaso','Write the attested form meaning “of the mind/heart”.','Cetaso is genitive here, qualifying nati.'),
  match('gen-plural',M+'7.5','akusalānaṁ dhammānaṁ ādīnavaṁ',[['akusalānaṁ','genitive plural adjective'],['dhammānaṁ','genitive plural noun'],['ādīnavaṁ','object of seeing']], 'The first two words form a single genitive group.'),
  meaning('gen-purpose',M+'26.1','atthassa viññāpanāya',['to make a point','to explain the meaning','for making the point known','to make the meaning known'],'Give an English purpose gloss.','Atthassa names the content of making known; the construction is not an infinitive.')
 ],
 'pali-person-tense':[
  match('tense-identify',A+'1.8–1.9','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī',[['karissāmi','first-person future of doing'],['bhavissāmī','first-person future of being'],['kammaṁ','accusative noun']], 'The two futures refer to the same speaker.'),
  fill('tense-present',M+'1.2','bhagavā sāvatthiyaṁ viharati','viharati','Supply the third-person singular present.','The Pāli present remains present despite an English narrative past.'),
  fill('tense-past',M+'1.5','te bhikkhū bhagavato paccassosuṁ','paccassosuṁ','Supply the plural past verb for the reply.','The mendicants are the plural subject.'),
  reverse('tense-future',A+'1.8','Yaṁ kammaṁ karissāmi','karissāmi','Write “I will do” as it occurs in the fifth reflection.','The first-person ending -āmi appears with the future stem.'),
  fill('tense-plural-future',A+'11.2','yaṁ kammaṁ karissanti','karissanti','Supply the attested third-person plural future corresponding to karissāmi.','Here the sentence concerns the actions of beings in the plural.')
 ],
 'pali-infinitives':[
  fill('inf-verb',A+'16.2','Kāmāni paṭisevituṁ','paṭisevituṁ','Supply the infinitive meaning “to indulge in”.','Kāmāni is its object.'),
  match('inf-roles',A+'16.1–16.2','Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ',[['bhabbo','capable'],['kāmāni','accusative plural object'],['paṭisevituṁ','infinitive']], 'The negative nāhaṁ and the adjective frame the infinitive.'),
  order('inf-clause',A+'16.1–16.2','Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ',['Nāhaṁ','bhabbo','etarahi','Kāmāni','paṭisevituṁ'],'Reconstruct the two corresponding verse lines, not merely a grammatical paraphrase.'),
  compare('inf-translate',A+'16.1–16.2','Nāhaṁ bhabbo etarahi, Kāmāni paṭisevituṁ','Now I am unable to indulge in sensual pleasures.',['The negative qualifies ability.','Etarahi supplies “now”.','The infinitive retains its object.'])
 ],
 'pali-sandhi-compounds':[
  reverse('join-five',A+'1.1','Pañcimāni','Pañcimāni','Write the joined source spelling of pañca + imāni.','It is the opening of the five subjects.'),
  reverse('join-aging',A+'1.3','Jarādhammomhi','Jarādhammomhi','Write the joined form expressing jarādhammo + amhi.','Do not replace the source spelling with a separated gloss.'),
  match('join-roles',A+'1.7','Kammassakomhi, kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo',[['kammadāyādo','heir to deeds'],['kammabandhu','deeds as relative'],['kammapaṭisaraṇo','deeds as refuge']], 'Each compound has kamma as its first member.'),
  meaning('join-heir',A+'1.7','kammadāyādo',['heir to deeds','heir to actions','heir of deeds','heir of actions'],'Give a short English gloss of the compound.','Dāyāda gives the sense of heir.')
 ],
 'pali-connectives':[
  fill('connect-alternative',A+'1.1','gahaṭṭhena vā pabbajitena vā','vā','Supply the connective marking an alternative.','The two occurrences of vā pair the alternatives.'),
  match('connect-clause',A+'2.3','sabbaso vā pahīyati tanu vā pana hoti',[['sabbaso','entirely'],['pahīyati','is given up'],['tanu','weak/thin']], 'Vā connects the two possible outcomes.'),
  order('connect-pair',M+'2.3','yo ca byāpādavitakko yo ca vihiṁsāvitakko',['yo ca','byāpādavitakko','yo ca','vihiṁsāvitakko'],'The repeated ca adds both kinds to a list.'),
  compare('connect-qualification',M+'8.8','Api ca kho me aticiraṁ anuvitakkayato anuvicārayato kāyo kilameyya','Still, thinking and considering for too long would tire my body.',['Recognise the qualification at the start.','Keep the conditional/potential sense of kilameyya.','Kāyo is what would tire.'])
 ],
 'pali-quotation':[
  reverse('quote-marker',M+'1.4','“bhikkhavo”ti','ti','Write the short quotation marker at the end of the address.','It identifies the boundary, rather than adding spoken content.'),
  match('quote-dialogue',M+'1.5','“Bhadante”ti te bhikkhū bhagavato paccassosuṁ',[['Bhadante','quoted address'],['te bhikkhū','speakers in the report'],['paccassosuṁ','reporting verb']], 'The report tells us who replied; it is outside the quotation.'),
  order('quote-report',M+'1.5','“Bhadante”ti te bhikkhū bhagavato paccassosuṁ',['“Bhadante”ti','te bhikkhū','bhagavato','paccassosuṁ'],'This reproduces the wording of the narrative.'),
  reverse('quote-iti',M+'23.2','vimuttamiti','vimuttamiti','Write the joined source spelling of vimuttaṁ + iti as it occurs here.','The reported predicate and iti are joined in writing.')
 ],
 'an557-aging':[
  fill('aging-form',A+'1.3','Jarādhammomhi, jaraṁ anatīto','jaraṁ','Supply the separate accusative word for aging.','The first occurrence is inside a compound.'),
  reverse('aging-recall',A+'1.3','Jarādhammomhi','Jarādhammomhi','Write the attested joined expression “I am subject to aging”.','The form includes amhi.'),
  compare('aging-translate',A+'1.3','Jarādhammomhi, jaraṁ anatīto','I am liable to grow old; I am not exempt from old age.',['Keep the first-person speaker.','Preserve both clauses and the negative.'])
 ],
 'an557-illness':[
  fill('illness-form',A+'1.4','Byādhidhammomhi, byādhiṁ anatīto','byādhiṁ','Supply the separate word naming illness.','Keep the long ā and nasal ending.'),
  reverse('illness-recall',A+'1.4','Byādhidhammomhi','Byādhidhammomhi','Write the attested expression “I am subject to illness”.','The opening uses the same grammatical pattern as the aging reflection.'),
  compare('illness-translate',A+'1.4','Byādhidhammomhi, byādhiṁ anatīto','I am liable to get sick; I am not exempt from sickness.',['Preserve the negative.','The speaker is susceptible to illness, not necessarily ill now.'])
 ],
 'an557-death':[
  fill('death-form',A+'1.5','Maraṇadhammomhi, maraṇaṁ anatīto','maraṇaṁ','Supply the separate form naming death.','Keep the retroflex ṇ and nasal ending.'),
  reverse('death-recall',A+'1.5','Maraṇadhammomhi','Maraṇadhammomhi','Write the attested joined expression “I am subject to death”.','Amhi is joined to the descriptive expression.'),
  compare('death-translate',A+'1.5','Maraṇadhammomhi, maraṇaṁ anatīto','I am liable to die; I am not exempt from death.',['Both parts describe the same speaker.','Neither specifies when death will occur.'])
 ],
 'an557-separation':[
  match('separation-group',A+'1.6','Sabbehi me piyehi manāpehi nānābhāvo vinābhāvo',[['Sabbehi','from all'],['me','of/to me'],['nānābhāvo vinābhāvo','parting and separation']], 'The initial group expresses the things from which separation takes place.'),
  fill('separation-all',A+'1.6','Sabbehi me piyehi manāpehi','Sabbehi','Supply the form meaning “from all”.','The ending here expresses separation.'),
  compare('separation-translate',A+'1.6','Sabbehi me piyehi manāpehi nānābhāvo vinābhāvo','I must be parted and separated from everything dear and pleasing to me.',['Preserve all of what is dear and beloved.','Keep the speaker’s relationship to these things.'])
 ],
 'an557-deeds':[
  match('deeds-compounds',A+'1.7','kammadāyādo kammayoni kammabandhu kammapaṭisaraṇo',[['kammayoni','deeds as womb'],['kammabandhu','deeds as relative'],['kammapaṭisaraṇo','deeds as refuge']], 'The three descriptions occur in the stated sequence.'),
  fill('deeds-future',A+'1.8','Yaṁ kammaṁ karissāmi','karissāmi','Supply the first-person future.','The clause introduces whatever deed the speaker will do.'),
  order('deeds-alternatives',A+'1.8','kalyāṇaṁ vā pāpakaṁ vā',['kalyāṇaṁ','vā','pāpakaṁ','vā'],'The alternatives modify the deed.'),
  compare('deeds-translate',A+'1.8–1.9','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī','Whatever deed I will do, good or bad, I shall be its heir.',['Yaṁ and tassa refer to the same deed.','Preserve both alternatives and the first-person future.'])
 ],
 'pali-relative-clauses':[
  fill('relative-correlate',A+'1.9','tassa dāyādo bhavissāmī','tassa','Supply the form that resumes the deed introduced by yaṁ.','The two forms belong to linked clauses.'),
  match('relative-roles',A+'1.8–1.9','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī',[['yaṁ','introduces the relative reference'],['tassa','resumes the deed'],['dāyādo','heir']], 'The intervening alternatives do not break the relationship.'),
  compare('relative-translate',A+'1.8–1.9','Yaṁ kammaṁ karissāmi—kalyāṇaṁ vā pāpakaṁ vā—tassa dāyādo bhavissāmī','Whatever deed I will do, whether good or bad, I shall be its heir.',['Link both clauses to the same deed.','Keep both future forms and the alternatives.'])
 ],
 'pali-conditionals':[
  reverse('conditional-join',A+'13.1','Ahañce','Ahañce','Write the joined expression meaning “if I” in the verse.','The condition marker ce joins the first-person pronoun.'),
  fill('conditional-optative',M+'7.1','gopālako gāvo rakkheyya','rakkheyya','Supply the optative “would guard”.','The cowherd acts within a supposed situation.'),
  compare('conditional-translate',A+'13.1–13.4','Ahañce taṁ jiguccheyyaṁ, evaṁ dhammesu pāṇisu; Na metaṁ patirūpassa, mama evaṁ vihārino','If I were disgusted with beings of such a nature, that would not be appropriate for me, living in the same way.',['Distinguish the hypothetical reaction from an actual event.','The following clause assesses that reaction.'])
 ],
 'pali-participles':[
  match('participle-layers',M+'3.1','appamattassa ātāpino pahitattassa viharato uppajjati kāmavitakko',[['viharato','participial circumstance'],['uppajjati','main finite verb'],['kāmavitakko','subject of the main verb']], 'The descriptions concern the meditator, not the thought.'),
  fill('participle-circumstance',M+'8.1','viharato uppajjati nekkhammavitakko','viharato','Supply the participial form meaning “as [I] meditated”.','This parallel clause changes the thought, not the construction.'),
  compare('participle-transfer',M+'8.1','Tassa mayhaṁ, bhikkhave, evaṁ appamattassa ātāpino pahitattassa viharato uppajjati nekkhammavitakko','As I meditated, diligent, ardent and resolute, a thought of renunciation arose.',['Preserve the two layers: circumstance and main event.','The thought of renunciation is the subject of uppajjati.'])
 ],
 'pali-absolutives':[
  fill('absolutive-form',A+'14.2','ñatvā dhammaṁ nirūpadhiṁ','ñatvā','Supply the absolutive meaning “having understood”.','It has its own accusative object.'),
  match('absolutive-contrast',A+'14.1–14.2','Sohaṁ evaṁ viharanto, ñatvā dhammaṁ nirūpadhiṁ',[['viharanto','present participle'],['ñatvā','absolutive'],['dhammaṁ','object of understanding']], 'Keep the relationships distinct.'),
  order('absolutive-repetition',M+'2.2','dvidhā katvā dvidhā katvā vitakke',['dvidhā katvā','dvidhā katvā','vitakke'],'The repeated absolutive participates in the contemplated method.'),
  compare('absolutive-translate',A+'14.1–14.2','Sohaṁ evaṁ viharanto, ñatvā dhammaṁ nirūpadhiṁ','Living in such a way, having understood the teaching free of attachments …',['Distinguish viharanto from ñatvā.','Keep dhammaṁ as the object of understanding.','This is a verse fragment, not a complete independent sentence.'])
 ],
 'pali-passive':[
  match('passive-roles',M+'8.9','Kāye kilante cittaṁ ūhaññeyya',[['Kāye kilante','locative circumstance'],['cittaṁ','nominative subject undergoing the event'],['ūhaññeyya','passive optative']], 'Compare the accusative cittaṁ used with active first-person verbs.'),
  fill('passive-plural',A+'11.5','saṁyojanāni sabbaso pahīyanti','pahīyanti','Supply the plural passive verb meaning “are given up”.','The fetters are the things undergoing the action.'),
  compare('passive-transfer',A+'11.5','saṁyojanāni sabbaso pahīyanti, anusayā byantīhontīti','The fetters are entirely given up; the underlying tendencies come to an end.',['Distinguish the subjects saṁyojanāni and anusayā.','Keep two distinct verbs; the final ti marks the quotation boundary.'])
 ],
 'pali-clause-workshop':[
  match('clause-roles',M+'6.2','Kāmavitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti',[['bhikkhave','vocative address'],['bhikkhu','nominative participant'],['Kāmavitakkañce','object with condition marker']], 'The address to the audience is not the subject of thinking.'),
  fill('clause-direction',M+'6.2','tassa taṁ kāmavitakkāya cittaṁ namati','kāmavitakkāya','Supply the dative form showing the direction of inclination.','Cittaṁ is the subject of namati.'),
  compare('clause-transfer',M+'6.4','vihiṁsāvitakkañce, bhikkhave, bhikkhu bahulamanuvitakketi anuvicāreti, pahāsi avihiṁsāvitakkaṁ, vihiṁsāvitakkaṁ bahulamakāsi, tassa taṁ vihiṁsāvitakkāya cittaṁ namati','If a mendicant frequently thinks about and considers cruel thought, they give up harmless thought and make much of cruel thought; their mind inclines toward cruel thought.',['Keep the condition and the address distinct.','The two objects are contrasted with opposite verbs.','The mind becomes the subject in the final clause.'])
 ],
 'pali-translation-workshop':[
  reverse('translation-joined',M+'1.6','Bhagavā etadavoca','etadavoca','Write the joined Pāli expression corresponding to “said this”.','The object component precedes the verb in the source spelling.'),
  match('translation-implicit',M+'1.5','“Bhadante”ti te bhikkhū bhagavato paccassosuṁ',[['te bhikkhū','people replying'],['bhagavato','recipient'],['paccassosuṁ','reported action']], 'The English may omit an explicit recipient where context supplies it.'),
  compare('translation-path',A+'11.4','So taṁ maggaṁ āsevati bhāveti bahulīkaroti','They cultivate, develop and make much of that path.',['The three verbs share the object taṁ maggaṁ.','Natural English may replace the repeated noun with a pronoun.'])
 ],
 'pali-reading-checkpoint':[
  match('checkpoint-verse',A+'15.3–15.4','Tassa me ahu ussāho, Nibbānaṁ abhipassato',[['ussāho','subject of ahu'],['abhipassato','participial description of speaker'],['Nibbānaṁ','object of looking toward']], 'Locate the main event before the circumstance.'),
  fill('checkpoint-finite',M+'25.2','Tamenaṁ mahāmigasaṅgho upanissāya vihareyya','vihareyya','Supply the finite optative.','Upanissāya is a different verb-based form; the herd is the subject.'),
  fill('checkpoint-number',A+'11.2','tassa dāyādā bhavissantī','bhavissantī','Supply the plural future in the spelling before the quotation marker.','Dāyādā and the future verb both refer to the plural actors.'),
  compare('checkpoint-translate',M+'23.2','Tassa me evaṁ jānato evaṁ passato kāmāsavāpi cittaṁ vimuccittha','As I knew and saw in this way, the mind was freed from the influx of sensuality.',['Recognise the genitive participles.','The mind is the subject of a passive aorist.','This is a selected clause; the following clauses name other influxes.'])
 ]
};
for(const [id,items] of Object.entries(cumulativeExercises)){
 if(!exerciseBank[id])throw new Error("Missing cumulative exercise chapter "+id);
 exerciseBank[id].push(...items);
}
for(const [id,items] of Object.entries(productionExercises)){
 if(!exerciseBank[id])throw new Error('Missing production exercise chapter '+id);
 exerciseBank[id].push(...items);
}
for(const [id,items] of Object.entries(foundationPractice)){
 if(!exerciseBank[id])throw new Error('Missing Foundation practice chapter '+id);
 exerciseBank[id].push(...items);
}
for(const [id,items] of Object.entries(relationsPractice)){
 if(!exerciseBank[id])throw new Error('Missing Foundation relations chapter '+id);
 exerciseBank[id].push(...items);
}
for(const [id,items] of Object.entries(connectionPractice)){
 if(!exerciseBank[id])throw new Error('Missing Foundation connections chapter '+id);
 exerciseBank[id].push(...items);
}
export const exercisesFor=lesson=>exerciseBank[lesson?.id]||advancedReadingExercises[lesson?.id]||[...(intermediateExercises[lesson?.id]||[]),...(workshopExercises[lesson?.id]||[])];
export function exerciseSourceUrl(ref){
 const [id,part]=ref.split(':');return 'https://suttacentral.net/'+id+'/pli/ms#'+part.split(/[-–]/)[0];
}
