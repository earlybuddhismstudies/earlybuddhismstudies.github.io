// Selected occurrence-level headword assignments. The source spelling and
// segment are validated against the pinned excerpts. Only uniquely identified
// existing ranked headwords enter shared review; no synthetic skill IDs.
import {intermediateSources} from './intermediate-source-excerpts.js?v=1';
import {normalize,wordId} from '../../assets/pali-learning.js';
import {uniqueSkills,typedFormItem} from './lesson-skill-map.js?v=1';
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
export const intermediateWordAnchors=anchors;
export function buildIntermediateBanks(db,plan){
 const banks=new Map(),byRank=new Map();
 for(const x of plan.byId.values())if(x.kind==='form'){
  if(!byRank.has(x.r))byRank.set(x.r,[]);byRank.get(x.r).push(x);
 }
 for(const [id,entries] of Object.entries(anchors)){
  const rows=[],missing=[];
  for(const [ref,surface,lemma,meaning,grammar,readOnly] of entries){
   const src=intermediateSources[ref];const words=src.pi.match(/[\p{L}\p{M}]+/gu)||[];
   const j=words.findIndex(w=>normalize(w)===normalize(surface));
   if(j<0){missing.push({ref,surface});continue}
   const context={lemma,meaning,grammar,tag:null};
   const tokens=words.map((text,i)=>({text,j:i,context:i===j?[context]:[]}));
   const l={id:'sc/'+ref,ref:ref.split(':')[0],pi:src.pi,en:src.en,url:'https://suttacentral.net/'+ref.replace(':','/pli/ms#'),tokens},t=tokens[j];
   const r=readOnly?null:db.rank(t),base=r?plan.byId.get(wordId(r)):null;
   const word=base?{...base,l,t,guideContext:meaning}:null;
   // Do not infer the paradigm cell from a possibly homographic surface.
   // The chapter exercises supply the reviewed contextual form practice.
   rows.push({ref,surface:t.text,lemma,meaning,grammar,line:l,word,exact:null,table:r?(byRank.get(r)||[]).map(typedFormItem):[]});
  }
  banks.set(id,{rows,missing,items:uniqueSkills(rows.map(r=>r.word))});
 }
 return banks;
}
