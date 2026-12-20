import {createAnswerExercise} from './course-exercise.js?v=lesson-1';
import {lessonQuestion,selectLessonAnswer,revealLessonHelp,submitLessonAnswer,continueLessonSession,lessonSessionSummary} from './lesson-session.js?v=1';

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
function source(lesson,explainExcerpt=false){
 const line=el('p','','ps-lesson-source');line.append(link(lesson.reference,lesson.sourceUrl));
 if(explainExcerpt&&lesson.sourceNote)line.append(' · '+lesson.sourceNote);else line.append(' · Study excerpt');
 return line;
}
function readback(lesson){
 const section=el('section','','ps-lesson-readback');
 section.append(el('h2','Read it again'),el('p','Read the Pāli, then open the translation when you are ready.'),passage(lesson));
 const translation=el('details');translation.append(el('summary','Show English translation'));
 for(const part of lesson.translationParts||[lesson.translation])translation.append(el('p',part,'ps-lesson-translation'));
 translation.append(el('small',lesson.translationCredit));
 section.append(translation,source(lesson,true));return section;
}
function previousSessions(lesson,history){
 const record=el('details','','ps-lesson-history');record.append(el('summary','Previous sessions'));
 for(const entry of history.slice().reverse()){
  const result=lessonSessionSummary(lesson,entry);
  record.append(el('p',(entry.phase==='complete'?'Completed':'Paused')+' · '+result.completed+'/'+result.total+' questions · '+result.correct+' correct'));
 }
 return record;
}
function otherPractice(){
 const section=el('section','','ps-lesson-other');
 section.append(el('h3','Choose your own practice'),el('p','Practise vocabulary, forms and grammar. Skip familiar material or mark it as mastered.'),link('Open skill practice','#practice'),link('Explore Sutta Reading','#studio'));
 return section;
}

export function createCourseOverview({progress,lesson,onChoose,onContinue}){
 const section=el('section','','ps-course ps-lesson-home ps-lesson-course');
 const completed=progress.filter(row=>row.completed).length,row=progress.find(row=>row.lesson.id===lesson.id);
 const continuing=row.session&&row.session.phase!=='complete',allComplete=completed===progress.length;
 section.append(el('p','First course part · AN 5.57','ps-course-label'),el('h2','Read the five reflections'),el('p','Five short lessons. Each has six questions, with a brief explanation before each task. Choose any lesson; your place is saved.','ps-lesson-goal'));
 const summary=el('div','','ps-lesson-progress');
 const bar=el('progress');bar.max=progress.length;bar.value=completed;bar.setAttribute('aria-label',completed+' of '+progress.length+' lessons completed');
 summary.append(el('p',completed+' of '+progress.length+' lessons completed','ps-lesson-saved'),bar);section.append(summary);
 const next=el('section','','ps-lesson-recommended');
 next.append(el('p',continuing?'Continue your lesson':allComplete?'Five reflections complete':'Up next','ps-course-label'),el('h3',lesson.title),el('p',lesson.goal));
 if(continuing)next.append(el('p','Question '+(row.session.step+1)+' of '+row.total,'ps-lesson-meta'));
 const actions=el('div','','ps-lesson-actions');
 actions.append(button(continuing?'Continue lesson':row.session?.phase==='complete'?'Review lesson':row.completed?'Practise lesson again':'Start lesson',onContinue,true));next.append(actions);section.append(next);
 const heading=el('h3','All five lessons');heading.id='lesson-list-heading';
 const list=el('ol','','ps-lesson-list');list.setAttribute('aria-labelledby',heading.id);
 for(const [index,item] of progress.entries()){
  const selected=item.lesson.id===lesson.id,unfinished=item.session&&item.session.phase!=='complete';
  const status=unfinished?(item.completed?'Completed before · ':'')+'Continue at question '+(item.session.step+1)+' of '+item.total:item.completed?'Completed':item.total+' questions · Not started';
  const entry=el('li'),choose=button('',()=>onChoose(item.lesson.id));
  choose.className='ps-lesson-choice';if(selected)choose.setAttribute('aria-current','step');
  const number=el('span',String(index+1),'ps-lesson-number');number.setAttribute('aria-hidden','true');
  const copy=el('span','','ps-lesson-choice-copy');copy.append(el('span',item.lesson.shortTitle,'ps-lesson-choice-title'),el('span',status,'ps-lesson-choice-status'));
  choose.append(number,copy);entry.append(choose);list.append(entry);
 }
 section.append(heading,list,link('Read AN 5.57 on SuttaCentral',lesson.sourceUrl.split('#')[0]),otherPractice());return section;
}

export function createLessonOverview({lesson,session,history=[],onStart,onResume}){
 const section=el('section','','ps-course ps-lesson-home');
 section.append(link('All lessons','#course'),el('p','A short reading lesson','ps-course-label'),el('h2','Your reading goal'),el('p',lesson.goal,'ps-lesson-goal'),el('p',lesson.steps.length+' questions · a short explanation before each question','ps-lesson-meta'));
 const actions=el('div','','ps-lesson-actions');
 if(session){
  const summary=lessonSessionSummary(lesson,session);
  section.append(el('p',session.phase==='complete'?'Completed · '+summary.completed+' of '+summary.total+' questions':'Resume at question '+(session.step+1)+' of '+summary.total,'ps-lesson-saved'));
  actions.append(button(session.phase==='complete'?'Review completed lesson':'Continue lesson',onResume,true));
  if(session.phase==='complete')actions.append(button('Practise lesson again',onStart));
 }else actions.append(button('Start lesson',onStart,true));
 section.append(actions);
 const preview=el('details','','ps-lesson-history');preview.append(el('summary','Preview the Pāli passage'),passage(lesson),source(lesson,true));section.append(preview);
 if(history.length)section.append(previousSessions(lesson,history));
 section.append(otherPractice());return section;
}

export function createGuidedLesson({lesson,session,history=[],courseProgress=[],nextLesson,onSession,onRender,onPause,onRestart,onNext}){
 const section=el('section','','ps-course ps-lesson');
 const position=courseProgress.findIndex(row=>row.lesson.id===lesson.id);
 const navigation=el('div','','ps-lesson-navigation');navigation.append(link('All lessons','#course'));
 if(position>=0)navigation.append(el('span','Lesson '+(position+1)+' of '+courseProgress.length));
 section.append(navigation);
 // A lesson is guided practice. Its answers do not manufacture independent mastery.
 const persist=next=>{session=next;return onSession(next)};
 if(session.phase==='complete'){
  const summary=lessonSessionSummary(lesson,session);
  const heading=el('h2','Lesson complete');heading.id='lesson-heading';heading.tabIndex=-1;
  section.append(el('p',summary.completed+' of '+summary.total+' questions completed','ps-course-label'),heading,el('p',lesson.completionText),el('p',summary.correct+' of '+summary.total+' answers correct'+(summary.assisted?' · '+summary.assisted+' answered with help.':'.'),'ps-lesson-result'));
  const actions=el('div','','ps-lesson-actions');
  if(nextLesson){
   section.append(el('p','Next: '+nextLesson.shortTitle+' · '+nextLesson.steps.length+' questions','ps-lesson-meta'));
   actions.append(button('Next lesson',onNext,true),button('Finish for today',onPause));
  }else{
   const allComplete=courseProgress.length&&courseProgress.every(row=>row.completed);
   section.append(el('p',allComplete?'All five reflections are complete. You can revisit any lesson from the course overview.':'You can choose any remaining lesson from the course overview.','ps-lesson-note'));
   actions.append(button('Back to course',onPause,true));
  }
  actions.append(link('Read this passage',lesson.readerUrl));section.append(actions);
  const recap=el('ul','','ps-lesson-recap');for(const text of lesson.recap)recap.append(el('li',text));section.append(recap);
  if(summary.needsPractice.length){
   const review=el('details');review.append(el('summary','Review the parts that needed another look'));
   for(const id of summary.needsPractice){const step=lesson.steps.find(x=>x.id===id);if(step)review.append(el('h3',step.title),el('p',step.explanation))}
   section.append(review);
  }
  section.append(readback(lesson));
  const replay=el('div','','ps-lesson-actions');replay.append(button('Practise lesson again',onRestart));
  section.append(replay,el('p','This was a guided practice session. You can revisit the passage and its words whenever you like.','ps-lesson-note'));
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
  teaching.append(button('Try the question',()=>{persist(lessonQuestion(session));onRender()},true));section.append(teaching);
 }else{
  const task=el('section','','ps-course-task'),heading=el('h2',step.question,'ps-course-question');heading.id='course-question';heading.tabIndex=-1;task.setAttribute('aria-labelledby',heading.id);
  task.append(el('p','Your task','ps-course-label'),heading);
  if(step.prompt){const stimulus=el('div','','ps-course-stimulus'),prompt=el('div',step.prompt,step.promptLanguage==='pi'?'pi':'');prompt.lang=step.promptLanguage||'en';stimulus.setAttribute('data-no-pali-lookup','');stimulus.append(prompt);task.append(stimulus)}
  section.append(task);
  const explanation=el('div','','ps-course-explanation');explanation.append(el('p',step.explanation));
  const feedback=attempt=>({
   message:attempt.assisted?'You used the explanation. This answer is recorded as guided practice with help.':attempt.correct?'Your answer is recorded in this lesson.':'Review the explanation below. You can still continue the lesson.',
   nextLabel:session.step===lesson.steps.length-1?'Finish lesson':'Continue lesson'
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
 section.append(source(lesson));
 const footer=el('div','','ps-lesson-footer');footer.append(button('Save and leave',onPause));section.append(footer);
 return section;
}
