import {data,norm} from './pali-db.js';

// The count belongs to a spelling. A lemma and a paradigm slot are candidates,
// never a claim about the sense or the parse of an individual passage.
export async function observedForms(db,plan,rank){
 const offset=rank-1,lemma=db.deck[offset]?.[0];
 if(!lemma)throw Error('Unknown vocabulary card');
 const rows=await data('/assets/observed-forms/'+Math.floor(offset/500)+'.json?v=1');
 const [head,forms]=rows[offset%500];
 if(head!==lemma)throw Error('Vocabulary order changed');
 return forms.map(([text,...counts])=>{
  const ranks=db.forms.get(text);
  if(!ranks?.has(rank))throw Error('Form index out of date');
  const alternatives=[...ranks].filter(r=>r!==rank).map(r=>db.deck[r-1][0]);
  // Request only the paradigm for the selected headword. No context or
  // learning record is written back to the reader.
  const items=plan.formsOf({text,context:[{lemma}]}).filter(x=>x.r===rank);
  return {text,counts,total:counts.reduce((x,y)=>x+y,0),alternatives,items};
 });
}

export function candidateRanks(db,t){
 const direct=db.lemmas.get(norm(t.text))||[];
 return [...new Set([...(t.context.length?[]:direct),...db.ranks(t)])];
}
