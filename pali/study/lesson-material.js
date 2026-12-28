// Optional learning material stays separate from the question and its controls.
// Text is rendered as text nodes; the lesson data never supplies HTML.
const el=(tag,text='',className='')=>{
 const node=document.createElement(tag);node.textContent=text;node.className=className;return node;
};

// Used only for explicitly credited new EBS translations. Existing published
// translations retain their own attribution and are never relabelled here.
export function setTranslationSource(node,{ref,sourceRevision}){
 node.setAttribute('data-translation','ebs');
 node.setAttribute('data-source-ref',ref);
 const match=/^([^:]+):(\d+(?:\.\d+)*)(?:[–-](\d+(?:\.\d+)*))?$/.exec(ref);
 if(match){
  const [,discourse,first,end]=match;
  const last=end&&!end.includes('.')&&first.includes('.')?first.slice(0,first.lastIndexOf('.')+1)+end:end||first;
  node.setAttribute('data-first',discourse+':'+first);
  node.setAttribute('data-last',discourse+':'+last);
 }
 if(sourceRevision)node.setAttribute('data-source-revision',sourceRevision);
 return node;
}

export function createStepDepth(step,expanded=false){
 const notes=step.studyNotes||[],examples=step.examples||[],table=step.table;
 if(!notes.length&&!examples.length&&!table)return null;
 const details=el(expanded?'div':'details','','ps-lesson-depth');
 if(!expanded)details.append(el('summary','Go deeper'));
 const content=el('div','','ps-lesson-depth-content');
 for(const note of notes)content.append(el('p',note));
 if(examples.length){
  content.append(el('h3','Look closely at the wording'));
  const list=el('dl','','ps-lesson-examples');
  for(const example of examples){
   const word=el('dt',example.pali,'pi');word.lang='pi';
   const description=el('dd');
   description.append(el('p',example.meaning));
   if(example.note)description.append(el('p',example.note,'ps-lesson-example-note'));
   list.append(word,description);
  }
  content.append(list);
 }
 if(table){
  const comparison=el('table','','ps-lesson-comparison');
  comparison.append(el('caption',table.caption));
  const head=el('thead'),heading=el('tr');
  for(const text of table.columns){const cell=el('th',text);cell.scope='col';heading.append(cell)}
  head.append(heading);comparison.append(head);
  const body=el('tbody');
  for(const values of table.rows){
   const row=el('tr');
   for(const [index,text] of values.entries()){
    const cell=el(index===0?'th':'td',text);
    if(index===0)cell.scope='row';
    if(table.paliColumns?.includes(index)){cell.lang='pi';cell.classList.add('pi')}
    row.append(cell);
   }
   body.append(row);
  }
  comparison.append(body);content.append(comparison);
 }
 details.append(content);return details;
}
