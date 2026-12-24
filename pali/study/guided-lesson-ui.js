import {createAnswerExercise} from './course-exercise.js?v=lesson-1';
import {lessonQuestion,selectLessonAnswer,revealLessonHelp,submitLessonAnswer,continueLessonSession,lessonSessionSummary} from './lesson-session.js?v=1';
import {courseStages,stageForLesson} from './course-outline.js?v=2';
import {createStepDepth} from './lesson-material.js?v=1';

const el=(tag,text='',className='')=>{
 const node=document.createElement(tag);node.textContent=text;node.className=className;return node;
};
const button=(text,action,primary=false)=>{
 const node=el('button',text,primary?'primary':'');node.type='button';node.onclick=action;return node;
};
const link=(text,url)=>Object.assign(el('a',text),{href:url});
function passage(lesson){
 const text=el('div','','pi ps-lesson-passage');text.lang='pi';
 for(const part of lesson.paliParts||[lesson.pali])text.append(el('p',part));
 return text;
}
export function lessonSources(lesson,step){
 return step?.sources?.length?step.sources:lesson?.sources?.length?lesson.sources:lesson?.sourceUrl?[{label:lesson.reference,url:lesson.sourceUrl,note:lesson.sourceNote}]:[];
}
function source(lesson,explainExcerpt=false,step){
 if(step?.sources?.length||lesson.sources?.length){
  const detail=el('details','','ps-lesson-sources');detail.append(el('summary',step?'Sources for this step':'Sources for this unit'));
  for(const item of lessonSources(lesson,step)){
   const line=el('p');line.append(link(item.label,item.url));if(item.note)line.append(' · '+item.note);detail.append(line);
  }
  return detail;
 }
 const line=el('p','','ps-lesson-source');line.append(link(lesson.reference,lesson.sourceUrl));
 if(explainExcerpt&&lesson.sourceNote)line.append(' · '+lesson.sourceNote);else line.append(' · Study excerpt');
 return line;
}
function readback(lesson){
 const section=el('section','','ps-lesson-readback');
 section.append(el('h2','Read it again'),el('p','Read the Pāli, then open the translation when you are ready.'),passage(lesson));
 if(lesson.translation){
  const translation=el('details');translation.append(el('summary','Show English translation'));
  for(const part of lesson.translationParts||[lesson.translation])translation.append(el('p',part,'ps-lesson-translation'));
  if(lesson.translationCredit)translation.append(el('small',lesson.translationCredit));section.append(translation);
 }
 section.append(source(lesson,true));return section;
}
function previousSessions(lesson,history){
 const record=el('details','','ps-lesson-history');record.append(el('summary','Previous sessions'));
 for(const entry of history.slice().reverse()){
  const result=lessonSessionSummary(lesson,entry);
  record.append(el('p',(entry.phase==='complete'?'Completed':'Paused')+' · '+result.completed+'/'+result.total+' questions · '+result.correct+' correct'));
 }
 return record;
}
function studyReference(lesson){
 const notes=el('details','','ps-lesson-reference');notes.append(el('summary','Review the explanations'));
 for(const step of lesson.steps){
  const part=el('section','','ps-lesson-reference-step');part.append(el('h3',step.title));
  for(const text of step.teaching)part.append(el('p',text));
  const depth=createStepDepth(step);if(depth)part.append(depth);
  part.append(source(lesson,false,step));notes.append(part);
 }
 return notes;
}
function otherPractice(){
 const section=el('section','','ps-lesson-other');
 section.append(el('h3','Choose your own practice'),el('p','Practise vocabulary, forms and grammar. Skip familiar material or mark it as mastered.'),link('Open skill practice','#practice'),link('Explore Sutta Reading','#studio'));
 return section;
}

export function createCourseOverview({progress,lesson,onChoose,onContinue,onSkip,onRestore}){
 const section=el('section','','ps-course ps-lesson-home ps-lesson-course');
 const completed=progress.filter(row=>row.completed).length,skipped=progress.filter(row=>row.skipped).length,row=progress.find(row=>row.lesson.id===lesson?.id);
 const continuing=row?.session&&row.session.phase!=='complete',allComplete=completed===progress.length;
 section.append(el('p','From the first steps to closer reading','ps-course-label'),el('h2','Learn Pāli step by step'),el('p','Meet the language, learn how its words and sentences work, then read early Buddhist passages with increasing independence.','ps-lesson-goal'));
 const summary=el('div','','ps-lesson-progress');
 const bar=el('progress');bar.max=progress.length;bar.value=completed;bar.setAttribute('aria-label',completed+' of '+progress.length+' units completed');
 summary.append(el('p',completed+' of '+progress.length+' units completed'+(skipped?' · '+skipped+' skipped':''),'ps-lesson-saved'),bar);section.append(summary);
 const next=el('section','','ps-lesson-recommended');
 if(lesson){
  next.append(el('p',continuing?'Continue your unit':allComplete?'Course outline completed':row.completed?'Revisit a completed unit':'Up next','ps-course-label'),el('h3',lesson.title),el('p',lesson.goal));
  const stage=stageForLesson(lesson.id);if(stage)next.append(el('p',stage.title+' · '+lesson.steps.length+' questions','ps-lesson-meta'));
  if(continuing)next.append(el('p','Resume at question '+(row.session.step+1)+' of '+row.total,'ps-lesson-meta'));
  const actions=el('div','','ps-lesson-actions');
  actions.append(button(continuing?'Continue unit':row.session?.phase==='complete'?'Review unit':row.completed?'Practise again':'Start unit',onContinue,true));
  if(!row.completed)actions.append(button('Skip this unit',()=>onSkip(lesson.id)));
  next.append(actions);
 }else next.append(el('h3','Choose a unit to return to'),el('p','All units are currently skipped. Open any unit below or use Include again to put it back in your course.'));
 section.append(next,el('h3','Your course path'),el('p','Start at the beginning or choose a stage. Skipped units stay available and do not count as completed.','ps-lesson-meta'));
 for(const [stageIndex,stage] of courseStages.entries()){
  const rows=stage.lessonIds.map(id=>progress.find(item=>item.lesson.id===id)).filter(Boolean);
  const group=el('details','','ps-course-stage');group.open=stage.lessonIds.includes(lesson?.id)||(stageIndex===0&&(!lesson||rows.some(item=>!item.completed&&!item.skipped)));
  const title=el('summary');title.append(el('span',String(stageIndex+1)+'. '+stage.title,'ps-course-stage-title'),el('span',rows.filter(item=>item.completed).length+'/'+rows.length+' completed'+(rows.some(item=>item.skipped)?' · '+rows.filter(item=>item.skipped).length+' skipped':''),'ps-course-stage-progress'));
  group.append(title,el('p',stage.description,'ps-lesson-meta'));
  const list=el('ol','','ps-lesson-list');list.setAttribute('aria-label',stage.title+' units');
  for(const item of rows){
   const selected=item.lesson.id===lesson?.id,unfinished=item.session&&item.session.phase!=='complete';
   const status=item.skipped?'Skipped · Return anytime':unfinished?(item.completed?'Completed before · ':'')+'Continue at question '+(item.session.step+1)+' of '+item.total:item.completed?'Completed':item.total+' questions · Not started';
   const entry=el('li','','ps-course-unit-row'),choose=button('',()=>onChoose(item.lesson.id));
   choose.className='ps-lesson-choice';if(selected)choose.setAttribute('aria-current','step');
   const copy=el('span','','ps-lesson-choice-copy');copy.append(el('span',item.lesson.shortTitle,'ps-lesson-choice-title'),el('span',status,'ps-lesson-choice-status'));
   choose.append(copy);entry.append(choose);
   if(!item.completed){const skip=button(item.skipped?'Include again':'Skip',()=>item.skipped?onRestore(item.lesson.id):onSkip(item.lesson.id));skip.className='ps-unit-skip';skip.setAttribute('aria-label',(item.skipped?'Include again: ':'Skip: ')+item.lesson.shortTitle);entry.append(skip)}
   list.append(entry);
  }
  group.append(list);section.append(group);
 }
 section.append(otherPractice());return section;
}

export function createLessonOverview({lesson,session,history=[],onStart,onResume,onSkip}){
 const section=el('section','','ps-course ps-lesson-home');
 section.append(link('Course path','#course'),el('p',stageForLesson(lesson.id)?.title||'Guided course','ps-course-label'),el('h2','Your learning goal'),el('p',lesson.goal,'ps-lesson-goal'),el('p',lesson.steps.length+' questions · a short explanation before each question','ps-lesson-meta'));
 const actions=el('div','','ps-lesson-actions');
 if(session){
  const summary=lessonSessionSummary(lesson,session);
  section.append(el('p',session.phase==='complete'?'Completed · '+summary.completed+' of '+summary.total+' questions':'Resume at question '+(session.step+1)+' of '+summary.total,'ps-lesson-saved'));
  actions.append(button(session.phase==='complete'?'Review completed unit':'Continue unit',onResume,true));
  if(session.phase==='complete')actions.append(button('Practise again',onStart));
 }else actions.append(button('Start unit',onStart,true));
 if(onSkip)actions.append(button('Skip this unit',onSkip));
 section.append(actions);
 if(lesson.pali){const preview=el('details','','ps-lesson-history');preview.append(el('summary','Preview the Pāli passage'),passage(lesson),source(lesson,true));section.append(preview)}else section.append(source(lesson,true));
 if(history.length)section.append(previousSessions(lesson,history));
 section.append(otherPractice());return section;
}

export function createGuidedLesson({lesson,session,history=[],courseProgress=[],nextLesson,onSession,onRender,onPause,onRestart,onNext,onSkip}){
 const section=el('section','','ps-course ps-lesson');
 const position=courseProgress.findIndex(row=>row.lesson.id===lesson.id);
 const navigation=el('div','','ps-lesson-navigation');navigation.append(link('Course path','#course'));
 if(position>=0)navigation.append(el('span','Unit '+(position+1)+' of '+courseProgress.length));
 if(onSkip&&session.phase!=='complete'){const skip=button('Skip this unit',onSkip);skip.className='ps-unit-skip';navigation.append(skip)}
 section.append(navigation);
 // A lesson is guided practice. Its answers do not manufacture independent mastery.
 const persist=next=>{session=next;return onSession(next)};
 if(session.phase==='complete'){
  const summary=lessonSessionSummary(lesson,session);
  const heading=el('h2','Unit complete');heading.id='lesson-heading';heading.tabIndex=-1;
  section.append(el('p',summary.completed+' of '+summary.total+' questions completed','ps-course-label'),heading,el('p',lesson.completionText),el('p',summary.correct+' of '+summary.total+' answers correct'+(summary.assisted?' · '+summary.assisted+' answered with help.':'.'),'ps-lesson-result'));
  const actions=el('div','','ps-lesson-actions');
  if(nextLesson){
   section.append(el('p','Next: '+nextLesson.shortTitle+' · '+nextLesson.steps.length+' questions','ps-lesson-meta'));
   actions.append(button('Next unit',onNext,true),button('Finish for today',onPause));
  }else{
   const allComplete=courseProgress.length&&courseProgress.every(row=>row.completed);
   section.append(el('p',allComplete?'You have completed the current course outline. Revisit any unit or continue with your own reading.':'You have reached the end of this path. Return to the overview to revisit earlier or skipped units.','ps-lesson-note'));
   actions.append(button('Back to course',onPause,true));
  }
  if(lesson.readerUrl)actions.append(link('Read this passage',lesson.readerUrl));section.append(actions);
  const recap=el('ul','','ps-lesson-recap');for(const text of lesson.recap)recap.append(el('li',text));section.append(recap);
  if(summary.needsPractice.length){
   const review=el('details');review.append(el('summary','Review the parts that needed another look'));
   for(const id of summary.needsPractice){const step=lesson.steps.find(x=>x.id===id);if(step)review.append(el('h3',step.title),el('p',step.explanation))}
   section.append(review);
  }
  section.append(studyReference(lesson),lesson.pali?readback(lesson):source(lesson,true));
  const replay=el('div','','ps-lesson-actions');replay.append(button('Practise again',onRestart));
  section.append(replay);
  if(history.length)section.append(previousSessions(lesson,history));
  return section;
 }
 const step=lesson.steps[session.step],summary=lessonSessionSummary(lesson,session);
 const progress=el('div','','ps-lesson-progress');
 const count=el('p','Question '+(session.step+1)+' of '+lesson.steps.length,'ps-course-label');
 const bar=el('progress');bar.max=lesson.steps.length;bar.value=summary.completed;bar.setAttribute('aria-label',summary.completed+' of '+lesson.steps.length+' questions completed');
 progress.append(count,bar);section.append(progress);
 if(session.phase==='teach'){
  const teaching=el('section','','ps-lesson-teaching'),heading=el('h2',step.title);heading.id='lesson-heading';heading.tabIndex=-1;
  teaching.append(el('p','First, notice this','ps-lesson-meta'),heading);
  for(const text of step.teaching)teaching.append(el('p',text));
  const depth=createStepDepth(step);if(depth)teaching.append(depth);
  teaching.append(button('Try the question',()=>{persist(lessonQuestion(session));onRender()},true));section.append(teaching);
 }else{
  const task=el('section','','ps-course-task'),heading=el('h2',step.question,'ps-course-question');heading.id='course-question';heading.tabIndex=-1;task.setAttribute('aria-labelledby',heading.id);
  task.append(el('p','Your task','ps-course-label'),heading);
  if(step.prompt){const stimulus=el('div','','ps-course-stimulus'),prompt=el('div',step.prompt,step.promptLanguage==='pi'?'pi':'');prompt.lang=step.promptLanguage||'en';stimulus.setAttribute('data-no-pali-lookup','');stimulus.append(prompt);task.append(stimulus)}
  section.append(task);
  const explanation=el('div','','ps-course-explanation');explanation.append(el('p',step.explanation));
  const depth=createStepDepth(step);if(depth)explanation.append(depth);
  const feedback=attempt=>({
   message:attempt.assisted?'You used the explanation. This answer is recorded as guided practice with help.':attempt.correct?'Your answer is recorded in this unit.':'Review the explanation below. You can still continue.',
   nextLabel:session.step===lesson.steps.length-1?'Finish unit':'Continue unit'
  });
  const attempt=session.phase==='feedback'?session.answers[step.id]:null;
  const choices=[...step.choices];
  // Spread correct options across positions, deterministically across reloads.
  const shift=session.step%choices.length;choices.push(...choices.splice(0,shift));
  section.append(createAnswerExercise({
   choices,answer:step.answer,explanation,
   initialChoice:session.selection,initialAssisted:session.assisted,
   initialAttempt:attempt,initialFeedback:attempt?feedback(attempt):undefined,
   onSelect:choice=>persist(selectLessonAnswer(lesson,session,choice)),
   onStudy:()=>persist(revealLessonHelp(session)),
   onSubmit:({assisted})=>{
    if(assisted)session=revealLessonHelp(session);
    persist(submitLessonAnswer(lesson,session,session.selection));
    bar.value=Object.keys(session.answers).length;bar.setAttribute('aria-label',bar.value+' of '+lesson.steps.length+' questions completed');
    return feedback(session.answers[step.id]);
   },
   onContinue:()=>{persist(continueLessonSession(lesson,session));onRender()}
  }));
 }
 section.append(source(lesson,false,step));
 const footer=el('div','','ps-lesson-footer');footer.append(button('Save and leave',onPause));section.append(footer);
 return section;
}
