// Selected occurrence-level headword assignments. The source spelling and
// segment are validated against the pinned excerpts. Only uniquely identified
// existing ranked headwords enter shared review; no synthetic skill IDs.
import {intermediateSources} from './intermediate-source-excerpts.js?v=2';
import {advancedWordAnchors} from './advanced-course-data.js?v=verse-1';
import {advancedSourceSegments} from './advanced-source-texts.js?v=verse-1';
import {workshopWordAnchors} from './intermediate-workshops.js?v=1';
import {normalize,wordId} from '../../assets/pali-learning.js?v=course-foundations-2';
import {uniqueSkills,typedFormItem} from './lesson-skill-map.js?v=course-foundations-2';
const anchors={
 'intermediate-reflection':[
 ['mn61:9.1','kāyena','kāya','body','instrumental singular'],
 ['mn61:9.1','kāyakammaṁ','kāyakamma','bodily deed','neuter singular'],
 ['mn61:9.1','paccavekkhitabbaṁ','paccavekkhitabba','to be reviewed','gerundive'],
 ['mn61:9.2','saṁvatteyya','saṁvattati','would lead to','optative singular'],
 ['mn61:11.1','Katvāpi','katvā','having done, too','absolutive with api',true]],
 'intermediate-thoughts':[
 ['mn20:3.4','sukhumāya','sukhuma','fine','instrumental feminine singular'],
 ['mn20:3.4','āṇiyā','āṇi','peg','instrumental singular'],
 ['mn20:3.4','oḷārikaṁ','oḷārika','coarse','accusative feminine singular'],
 ['mn20:3.1','vitakkā','vitakka','thoughts','nominative plural'],
 ['mn20:3.2','pahīyanti','pahīyati','are abandoned','present passive plural']],
 'intermediate-irrealis':[
 ['sn22.59:2.1','Rūpaṁ','rūpa','form','neuter singular'],
 ['sn22.59:2.1','anattā','anatta','not self','predicative form'],
 ['sn22.59:2.2','ābādhāya','ābādha','affliction','dative singular'],
 ['sn22.59:2.4','saṁvattati','saṁvattati','leads to','present indicative'],
 ['sn22.59:4.3','saṅkhārā','saṅkhāra','activities / formations','nominative plural']],
 'intermediate-clause-chain':[
 ['mn18:16.1','uppajjati','uppajjati','arises','present singular'],
 ['mn18:16.1','vedanā','vedanā','feeling','nominative feminine singular'],
 ['mn18:16.1','vedeti','vedeti','feels','present singular'],
 ['mn18:16.1','sañjānāti','sañjānāti','perceives','present singular'],
 ['mn18:16.1','vitakketi','vitakketi','thinks about','present singular']],
 'intermediate-training':[
 ['mn118:18.1','assasanto','assasati','breathing in','present participle'],
 ['mn118:18.1','pajānāti','pajānāti','understands','present singular'],
 ['mn118:18.3','sikkhati','sikkhati','trains','present singular'],
 ['mn118:18.4','kāyasaṅkhāraṁ','kāyasaṅkhāra','bodily formation','accusative singular'],
 ['mn118:19.1','Pītipaṭisaṁvedī','pītipaṭisaṁvedī','experiencing rapture','descriptive compound']],
 'intermediate-conditions':[
 ['mn38:19.3','imasmiṁ','ima','this','locative singular'],
 ['mn38:19.3','hoti','hoti','is','present singular'],
 ['mn38:19.3','uppajjati','uppajjati','arises','present singular'],
 ['mn38:22.3','nirodhā','nirodha','cessation','ablative singular'],
 ['mn38:22.3','nirujjhati','nirujjhati','ceases','present singular']],
 'intermediate-discourse':[
 ['an3.65:4.1','anussavena','anussava','oral tradition','instrumental singular'],
 ['an3.65:4.2','jāneyyātha','jānāti','you should know','second-person plural optative'],
 ['an3.65:4.3','akusalā','akusala','unskillful','nominative masculine plural'],
 ['an3.65:4.3','dhammā','dhamma','qualities','nominative plural'],
 ['an3.65:4.3','pajaheyyātha','pajahati','you should abandon','second-person plural optative']],
 'intermediate-independent-reading':[
 ['mn140:19.4','phassaṁ','phassa','contact','accusative singular'],
 ['mn140:19.4','vedanā','vedanā','feeling','nominative feminine singular'],
 ['mn140:19.5','vedayamāno','vedayati','experiencing','present participle'],
 ['mn140:19.6','nirodhā','nirodha','cessation','ablative singular'],
 ['mn140:19.6','vūpasammatī','vūpasammati','subsides','present singular before quotation marker']]
};
export const intermediateWordAnchors=Object.fromEntries(Object.entries(anchors).map(([id,rows])=>[id,[...rows,...workshopWordAnchors[id]]]));
// Explicit occurrence-level assignments, checked against the EBS inflection
// inventory. These select a paradigm cell only after independent contextual
// analysis, never by assuming that a surface spelling has one possible case.
export const reviewedIntermediateTags={
 'mn61:9.1|kāyena':'masc instr sg','mn61:9.2|saṁvatteyya':'opt 3rd sg',
 'mn61:12.1|vācāya':'fem instr sg','mn61:9.4|jāneyyāsi':'opt 2nd sg',
 'mn20:3.2|pahīyanti':'pr 3rd pl','mn20:4.1|bhikkhuno':'masc gen sg','mn20:4.1|ādīnavo':'masc nom sg','mn20:4.3|gacchanti':'pr 3rd pl',
 'sn22.59:2.1|Rūpaṁ':'nt nom sg','sn22.59:2.4|saṁvattati':'pr 3rd sg','sn22.59:4.3|saṅkhārā':'masc nom pl',
 'sn22.59:5.2|viññāṇaṁ':'nt nom sg','sn22.59:5.2|viññāṇe':'nt loc sg','sn22.59:4.5|saṅkhāresu':'masc loc pl','sn22.59:4.5|saṁvattanti':'pr 3rd pl','sn22.59:6.2|aniccaṁ':'nt nom sg',
 'mn18:16.1|uppajjati':'pr 3rd sg','mn18:16.1|vedanā':'fem nom sg','mn18:16.1|sañjānāti':'pr 3rd sg',
 'mn18:16.2|sadde':'masc acc pl','mn18:16.3|gandhe':'masc acc pl','mn18:16.4|rase':'masc acc pl','mn18:16.6|dhammesu':'masc loc pl',
 'mn118:18.1|pajānāti':'pr 3rd sg','mn118:18.3|sikkhati':'pr 3rd sg','mn118:20.2|cittaṁ':'nt acc sg',
 'mn38:19.3|hoti':'pr 3rd sg','mn38:19.3|uppajjati':'pr 3rd sg','mn38:22.3|nirodhā':'masc abl sg','mn38:22.3|nirujjhati':'pr 3rd sg',
 'mn38:19.4|saṅkhārā':'masc nom pl','mn38:19.5|viññāṇaṁ':'nt nom sg','mn38:19.8|phasso':'masc nom sg',
 'an3.65:4.2|jāneyyātha':'opt 2nd pl','an3.65:4.3|akusalā':'masc nom pl','an3.65:4.3|dhammā':'masc nom pl','an3.65:4.3|pajaheyyātha':'opt 2nd pl',
 'an3.65:5.1|maññatha':'pr 2nd pl','an3.65:5.2|purisassa':'masc gen sg',
 'mn140:19.4|phassaṁ':'masc acc sg','mn140:19.4|vedanā':'fem nom sg','mn140:19.6|nirodhā':'masc abl sg',
 'mn140:19.10|adukkhamasukhā':'fem nom sg','mn140:19.12|phassassa':'masc gen sg','mn140:19.12|uppannā':'fem nom sg','mn140:19.12|nirujjhati':'pr 3rd sg'
};
export function buildIntermediateBanks(db,plan){return buildContextBanks(db,plan,intermediateWordAnchors,intermediateSources,reviewedIntermediateTags)}
export function buildAdvancedBanks(db,plan){return buildContextBanks(db,plan,advancedWordAnchors,advancedSourceSegments,{})}
function buildContextBanks(db,plan,anchors,sources,tags){
 const banks=new Map(),byRank=new Map();
 for(const x of plan.byId.values())if(x.kind==='form'){
  if(!byRank.has(x.r))byRank.set(x.r,[]);byRank.get(x.r).push(x);
 }
 for(const [id,entries] of Object.entries(anchors)){
  const rows=[],missing=[];
  for(const [ref,surface,lemma,meaning,grammar,readOnly,explicitTag] of entries){
   const src=sources[ref];const words=src.pi.match(/[\p{L}\p{M}]+/gu)||[];
   const j=words.findIndex(w=>normalize(w)===normalize(surface));
   if(j<0){missing.push({ref,surface});continue}
   const tag=explicitTag||tags[ref+'|'+surface]||null;
   const context={lemma,meaning,grammar,tag};
   const tokens=words.map((text,i)=>({text,j:i,context:i===j?[context]:[]}));
   const l={id:'sc/'+ref,ref:ref.split(':')[0],pi:src.pi,en:src.en,url:'https://suttacentral.net/'+ref.replace(':','/pli/ms#'),tokens},t=tokens[j];
   const r=readOnly?null:db.rank(t),base=r?plan.byId.get(wordId(r)):null;
   const word=base?{...base,l,t,guideContext:meaning}:null;
   const candidates=tag&&r?(byRank.get(r)||[]).filter(f=>f.tag===tag&&f.variants.some(v=>normalize(v)===normalize(t.text))):[];
   const exact=candidates.length===1?{...typedFormItem(candidates[0]),l,t}:null;
   rows.push({ref,surface:t.text,lemma,meaning,grammar,line:l,word,exact,table:r?(byRank.get(r)||[]).map(typedFormItem):[]});
  }
  banks.set(id,{rows,missing,items:uniqueSkills(rows.flatMap(r=>[r.word,r.exact]))});
 }
 return banks;
}
