// Reviewed MN 19 component readings. Match the entire note, including its
// sense. A bare form like assa could otherwise select the card for a horse.
// These links point to general vocabulary, not proof of inflection mastery.
const readings=new Map([
 ['bodhisattassa — of/while a bodhisatta (genitive)','bodhisatta'],
 ['bhāgaṃ — a division (accusative)','bhāga'],
 ['akāsiṃ — I made (aorist)','karoti'],
 ['abyāpāda — non-ill-will','abyāpāda'],
 ['vitakka — thought','vitakka'],
 ['atta — self','atta'],
 ['api — also; even','api'],
 ['para — other','para'],
 ['ubhaya — both','ubhaya'],
 ['paññā — wisdom','paññā'],
 ['nirodha — stopping; obstruction','nirodha'],
 ['vighāta — distress','vighāta'],
 ['pakkha — side; faction','pakkha'],
 ['nibbāna — extinguishment','nibbāna'],
 ['ti — quotation marker','ti'],
 ['anuvitakketi — thinks repeatedly','anuvitakketi'],
 ['kāma — sensual pleasure','kāma'],
 ['vitakkaṃ — thought (accusative)','vitakka'],
 ['ce — if','ce'],
 ['kāma — wish; desire','kāma'],
 ['byāpāda — ill-will','byāpāda'],
 ['sambādha — crowded; dense','sambādha'],
 ['na — not','na'],
 ['rattiṃ — night (accusative of duration)','ratti'],
 ['divasaṃ — day (accusative of duration)','divasa'],
 ['ratti — night','ratti'],
 ['samādhimhā — from collectedness (ablative)','samādhi'],
 ['ajjhattaṃ — internally','ajjhattaṃ'],
 ['nekkhamma — renunciation','nekkhamma'],
 ['avihiṃsā — non-harming','avihiṃsā'],
 ['sabba — all','sabba'],
 ['sassa — crop','sassa'],
 ['sambhata — gathered together (past participle)','sambhata'],
 ['abbhokāsa — open air','abbhokāsa'],
 ['gata — gone; situated','gata'],
 ['sati — mindfulness; remembering','sati'],
 ['karaṇīyaṃ — to be done (gerundive)','karaṇīya'],
 ['bhava — becoming; existence','bhava'],
 ['avijjā — ignorance','avijjā'],
 ['vimuttaṃ — freed (neuter participle)','vimutta'],
 ['mahā — great; large','mahanta'],
 ['saṅgha — group; herd','saṅgha'],
 ['attha — benefit','attha'],
 ['hita — benefit; welfare','hita'],
 ['yogakkhema — security from bondage; safety','yogakkhema'],
 ['yo — which (relative pronoun, nominative)','ya'],
 ['pīti — joy; rapture','pīti'],
 ['gamanīya — leading to (adjective)','gamanīya'],
 ['magga — path','magga'],
 ['ca — and','ca'],
 ['ettha — here; in this','ettha'],
 ['kāmānaṃ — of sensual pleasures (genitive plural)','kāma'],
 ['etaṃ — this','eta'],
 ['saṅgho — herd (nominative)','saṅgha'],
 ['sattānaṃ — of beings (genitive plural)','satta'],
 ['kāmo — wishing (nominative)','kāma'],
 ['mārassa — of Māra (genitive)','māra'],
 ['maggo — path (nominative)','magga'],
 ['aṭṭhaṅgikassa — of the eightfold (genitive)','aṭṭhaṅgika'],
 ['micchā — wrongly; wrong','micchā'],
 ['rāgassa — of passion (genitive)','rāga'],
 ['avijjāya — of ignorance (genitive)','avijjā'],
 ['tathāgatassa — of the Tathāgata (genitive)','tathāgata'],
 ['gamanīyo — leading to (nominative)','gamanīya'],
 ['ariyassa — of the noble (genitive)','ariya'],
 ['sammā — rightly; right','sammā'],
 ['vācā — speech','vācā'],
 ['abhinanduṃ — they approved (aorist)','abhinandati'],
 ['sutta — discourse','sutta'],
]);

// Local readings only. Require the precise reviewed sense and keep uncertain
// verbal forms and assa out of scored component practice.
const localReadings=new Set([
 "eva — emphasis; only",
 "byābādha — harm; affliction",
 "ika — adjectival suffix",
 "a — not; without",
 "saṃvattanika — leading to",
 "byantaṃ — ended; brought to an end (accusative)",
 "bahulaṃ — frequently",
 "vihiṃsā — harming; cruelty",
 "kiṭṭha — crop",
 "vodāna — cleansing",
 "vuddhika — increasing; promoting growth",
 "pakkhika — belonging to the side of",
 "divaṃ — day (accusative of duration)",
 "gāmanta — village vicinity",
 "āsavā — from the influx (ablative)",
 "iti — quotation marker",
 "miga — deer",
 "an — not; without",
 "ku — bad; wrong",
 "pallalaṃ — marsh (nominative)",
 "okacaro — male decoy deer (nominative)",
 "nandī — relishing",
 "okacārikā — female decoy deer (nominative)",
 "dvedhā — in two ways"
]);
// AN 5.57 uses the same frequency IDs as the rest of the site. Keep
// readings without a matching sense in the deck separate from those cards.
const reflectionCards=new Map([
 ['ahaṃ — I','ahaṃ'],['eko — alone','eka'],['ca — and','ca'],['ce — if','ce'],['na — not','na'],
 ['chanda — desire','chanda'],['rāga — passion','rāga'],
 ['ariya — noble','ariya'],['sāvaka — disciple','sāvaka'],
 ['kāya — body','kāya'],['mano — mind','manas'],['duccarita — misconduct','duccarita'],
 ['atīta — gone beyond','atīta'],
 ['pañca — five','pañca'],['imāni — these','ima'],
 ['jarādhammo — subject to aging','jarādhamma'],
 ['byādhidhammo — subject to illness','byādhidhamma'],
 ['maraṇadhammo — subject to death','maraṇadhamma'],
 ['kamma — deed','kamma'],['saka — one’s own','saka'],
 ['dāyādo — heir','dāyāda'],['yoni — womb','yoni'],['paṭisaraṇa — refuge','paṭisaraṇa'],
 ['mada — vanity','mada'],['yobbana — youth','yobbana'],['ārogya — health','ārogya'],['jīvita — life','jīvita']
]);
const reflectionParts=new Set(['vacī — speech','amhi — I am','bandhu — relative']);
export function componentLinks(db,l,t){
 const an=l.ref==='an5.57';
 if((!an&&l.ref!=='mn19')||!l.lesson||t.context.length!==1)return [];
 return (t.context[0].componentGlosses||[]).map(gloss=>{
  const lemma=(an?reflectionCards:readings).get(gloss),ids=lemma&&db.lemmas.get(lemma);
  const rank=ids?.size===1?[...ids][0]:null;
  if(!localReadings.has(gloss)&&!(an&&reflectionParts.has(gloss)))return {gloss,rank};
  const [text,sense]=gloss.split(' — ');
  const answer=sense.replace(/ \([^)]*\)$/,'');
  return {gloss,rank,part:{id:'part:'+(localReadings.has(gloss)?'mn19':l.ref)+':'+text,kind:'part',text,answer,l,t,gloss}};
 });
}
