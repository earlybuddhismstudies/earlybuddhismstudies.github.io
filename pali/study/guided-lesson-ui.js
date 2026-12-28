import {createAnswerExercise} from './course-exercise.js?v=spaced-repetition-3';
import {lessonQuestion,selectLessonAnswer,revealLessonHelp,submitLessonAnswer,continueLessonSession,lessonSessionSummary} from './lesson-session.js?v=course-connections-1';
import {courseStages,stageForLesson} from './course-outline.js?v=verse-1';
import {createStepDepth,setTranslationSource} from './lesson-material.js?v=course-connections-1';

import {foundationChapters} from './lesson-chapter-foundations.js?v=1';
import {foundationWorkshops} from './lesson-foundation-workshops.js?v=course-foundations-2';
import {relationsWorkshops} from './lesson-foundation-relations.js?v=course-reviews-3';
import {connectionWorkshops} from './lesson-foundation-connections.js?v=course-connections-1';
import {advancedChapters} from './lesson-chapter-advanced.js?v=1';
import {exercisesFor,exerciseSourceUrl} from './lesson-exercise-bank.js?v=course-connections-1';
import {extendedProgress,nextExtended,chooseExtendedExercise,selectExtended,assistExtended,submitExtended,advanceExtended,reviseExtended,pauseExtended,selfReviewedExercise,readyToSubmit} from './lesson-extended.js?v=course-connections-1';
import {createExtendedExercise} from './lesson-extended-ui.js?v=course-connections-1';
import {intermediateChapters} from './intermediate-course-data.js?v=2';
import {advancedTranslation} from './advanced-source-texts.js?v=verse-1';
import {fullReadingChapters} from './advanced-course-data.js?v=verse-1';
import {workshopChapters} from './intermediate-workshops.js?v=1';
import {chapterText} from './lesson-chapter-text.js?v=1';
import {chapterPracticeProgress,nextChapterReview,selectChapterReview,assistChapterReview,submitChapterReview} from './lesson-mastery.js?v=course-activity-1';
import {openChapterReview} from './chapter-review.js?v=course-connections-1';
import {nextReviewSpacing,reviewWaitText} from './review-spacing.js?v=course-activity-1';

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
function appendReadingRows(target,rows,english=false){
 let stanza=null,key=null;
 for(const row of rows){
  const text=english?advancedTranslation(row):row.pi;
  if(!text)continue;
  if(row.verse){
   const next=row.ref.slice(0,row.ref.lastIndexOf('.'));
   if(key!==next){stanza=el('div','','ps-verse-stanza');target.append(stanza);key=next;}
   stanza.append(el('div',text,english?'ps-lesson-translation':''));
  }else{
   stanza=null;key=null;target.append(el('p',text,english?'ps-lesson-translation':''));
  }
 }
}
function fullReading(lesson){
 const reader=el('section','','ps-full-reading ps-chapter-section');
 reader.append(el('h3','Read the complete discourse'),el('p','Read the Pāli in order. Each section corresponds to a translation task. Open a translation or reading cue only when you need it.'),el('p',lesson.sourceNote,'ps-lesson-meta'));
 const sections=fullReadingChapters[lesson.id]||[];
 for(const [index,part] of sections.entries()){
  const block=el('section','','ps-full-reading-section');
  const label=el('h4',part.title);block.append(label);
  const links=el('p','','ps-lesson-meta');links.append(String(index+1)+' of '+sections.length+' · ',link(part.refs[0].replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · ')+(part.refs.length>1?'–'+part.refs.at(-1).split(':')[1]:''),exerciseSourceUrl(part.refs[0])));block.append(links);
  const pi=el('div','','pi ps-full-reading-pali');pi.lang='pi';
  appendReadingRows(pi,part.rows);block.append(pi);
  if(part.aids?.length){const hints=el('details');hints.append(el('summary','Optional reading cues'));const list=el('ul');for(const aid of part.aids)list.append(el('li',aid));hints.append(list);block.append(hints)}
  const translation=el('details','','ps-full-reading-translation');translation.append(el('summary','Show English translation'));
  appendReadingRows(translation,part.rows,true);
  for(const [ref,prior] of part.repeats||[]){const note=el('p','','ps-lesson-meta');note.append('Repeated Pāli: ',link(ref,exerciseSourceUrl(ref)),' uses the identical published translation at ',link(prior,exerciseSourceUrl(prior)),'.');translation.append(note);}
  if(part.joined)translation.append(el('p','The published English joins adjacent source segments here.','ps-lesson-meta'));
  translation.append(el('small',lesson.translationCredit));block.append(translation);reader.append(block);
 }
 return reader;
}
function fullReadingProgress(lesson,session){
 const all=exercisesFor(lesson).filter(e=>e.stage==='full-reading'),remaining=new Set(extendedProgress(lesson,session).remaining);
 return {total:all.length,reviewed:all.filter(e=>!remaining.has(e.id)).length};
}
function previousSessions(lesson,history){
 const record=el('details','','ps-lesson-history');record.append(el('summary','Previous sessions'));
 for(const entry of history.slice().reverse()){
  const result=lessonSessionSummary(lesson,entry);
  record.append(el('p',(entry.phase==='complete'?'Completed':'Paused')+' · '+result.completed+'/'+result.total+' questions · '+result.correct+' correct'));
 }
 return record;
}
function chapterSupplement(lesson,data=foundationChapters[lesson.id]||advancedChapters[lesson.id]||intermediateChapters[lesson.id]){
 if(!data)return null;
 const section=el('section','','ps-chapter-section ps-foundation-study');
 section.append(el('h3',data.title));
 for(const paragraph of data.paragraphs)section.append(el('p',paragraph));
 const [a,b,c,rows]=data.table,table=el('table','','ps-lesson-comparison ps-foundation-table');
 const caption=el('caption','Forms from the early discourses');table.append(caption);
 const head=el('thead'),headRow=el('tr');for(const title of [a,b,c,'Source']){const th=el('th',title);th.scope='col';headRow.append(th)}head.append(headRow);table.append(head);
 const body=el('tbody');for(const [form,features,gloss,ref] of rows){
  const row=el('tr'),word=el('th',form,'pi');word.scope='row';word.lang='pi';
  row.append(word,el('td',features),el('td',gloss));const cell=el('td'),source=link(ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · '),exerciseSourceUrl(ref));cell.append(source);row.append(cell);body.append(row);
 }table.append(body);const tableWrap=el('div','','ps-foundation-table-wrap');tableWrap.tabIndex=0;tableWrap.setAttribute('role','region');tableWrap.setAttribute('aria-label','Attested forms and their sources');tableWrap.append(table);section.append(tableWrap);
 if(data.links){const list=el('ul');for(const item of data.links){const li=el('li');li.append(link(item.label,item.url));list.append(li)}section.append(list)}
 const takeaway=el('aside','','ps-foundation-takeaway');takeaway.append(el('h4','Reading method'),el('p',data.takeaway));section.append(takeaway);return section;
}
function foundationWorkshop(lesson){
 const data=foundationWorkshops[lesson.id]||relationsWorkshops[lesson.id]||connectionWorkshops[lesson.id];if(!data)return null;
 const section=el('section','','ps-chapter-section ps-foundation-study');
 const citation=ref=>link(ref.replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(':',' · '),exerciseSourceUrl(ref));
 section.append(el('h3',data.title));
 for(const paragraph of data.paragraphs)section.append(el('p',paragraph));
 for(const part of data.sections){
  const step=el('section','','ps-lesson-reference-step ps-lesson-depth-content');step.append(el('h4',part.title));
  for(const paragraph of part.paragraphs)step.append(el('p',paragraph));
  const sources=el('p','','ps-lesson-source');sources.append('Sources: ');
  for(const [index,ref] of part.refs.entries()){if(index)sources.append(' · ');sources.append(citation(ref))}
  step.append(sources);
  if(part.examples?.length){
   const translated=part.examples.every(example=>example.translationCredit==='EBS study translation');
   const examples=el(translated?'div':'dl','','ps-lesson-examples');
   for(const example of part.examples){
    if(translated){
     const figure=setTranslationSource(el('figure','','ebs-source-passage'),example);
     const pali=el('blockquote',example.pali);pali.lang='pi';
     const english=el('blockquote',example.gloss);english.lang='en';
     const caption=el('figcaption');caption.append(example.translationCredit+' · ',citation(example.ref));
     if(example.note)caption.append(' · '+example.note);
     figure.append(pali,english,caption);examples.append(figure);continue;
    }
    const pali=el('dt',example.pali,'pi');pali.lang='pi';
    const detail=el('dd');detail.append(el('p',example.gloss,'ps-lesson-translation'));
    const note=el('p','','ps-lesson-example-note');note.append('EBS reading aid · ',citation(example.ref));
    if(example.note)note.append(' · '+example.note);
    detail.append(note);examples.append(pali,detail);
   }
   step.append(examples);
  }
  section.append(step);
 }
 const takeaway=el('aside','','ps-foundation-takeaway');takeaway.append(el('h4','Reading method'),el('p',data.takeaway));section.append(takeaway);
 return section;
}
function chapter(lesson,focus=false,wordBank){
 const article=el('article','','ps-lesson-chapter');
 const heading=el('h2','Study the lesson');if(focus){heading.id='lesson-heading';heading.tabIndex=-1}
 article.append(heading);
 for(const text of chapterText[lesson.id]||lesson.introduction||[])article.append(el('p',text));
 if(lesson.independentReading)article.append(fullReading(lesson));
 else if(lesson.pali){
  const example=el('section','','ps-chapter-reading');
  example.append(el('h3','Read the source passage'),passage(lesson));
  if(lesson.translation){
   for(const part of lesson.translationParts||[lesson.translation])example.append(el('p',part,'ps-lesson-translation'));
   if(lesson.translationCredit)example.append(el('small',lesson.translationCredit));
  }
  example.append(source(lesson,true));article.append(example);
 }
 const supplement=chapterSupplement(lesson);if(supplement)article.append(supplement);
 const foundationPractice=foundationWorkshop(lesson);if(foundationPractice)article.append(foundationPractice);
 if(workshopChapters[lesson.id])article.append(chapterSupplement(lesson,workshopChapters[lesson.id]));
 for(const step of lesson.steps){
  const part=el('section','','ps-chapter-section');part.append(el('h3',step.title));
  for(const text of step.teaching)part.append(el('p',text));
  if(step.prompt&&step.promptLanguage==='pi'){
   const example=el('p',step.prompt,'pi ps-chapter-example');example.lang='pi';part.append(example);
  }
  part.append(el('p',step.explanation));
  const depth=createStepDepth(step,true);if(depth)part.append(depth);
  const cite=source(lesson,false,step);if(cite.tagName==='DETAILS')cite.open=true;part.append(cite);article.append(part);
 }
 if(exercisesFor(lesson).some(e=>e.kind==='build')){
  const methods={
   sounds:'Start by recovering the noun and verb from headword cues. Check long vowels, the ending of the subject and the precise printed spelling.',
   sentences:'Identify the subject and predicate of the English cue, then decide which noun is the object or location. Inflect a headword for its role instead of simply copying the dictionary form.',
   roles:'Work through person, number and case before writing. Keep agreement within a noun group; a word describing the subject must not be inflected as though it described the object.',
   forms:'Decide which action is finite and who performs it. Choose person, number, tense or mood, and make any non-finite form depend on the appropriate finite predicate.',
   joins:'Build each grammatical group before joining it. Check the boundary of compounds, particles and quotations; re-read the assembled clauses to see what the connecting words do.',
   reading:'Use the recurring reflection as a grammatical pattern. When changing the vocabulary or the number of the subject, identify the forms that must change and those that stay the same.',
   deeper:'Start from the main finite predicates and their subjects. Then add the relative reference, condition or participial circumstance; make sure each part keeps its own grammatical relationships.',
   independent:'Make a structural draft of the intended meaning. Write the Pāli clause by clause, check agreement and verb forms, and only then compare the complete expression with the cited passage.'
  };
  const practice=el('section','','ps-chapter-section ps-production-method');
  practice.append(el('h3','Writing Pāli yourself'),el('p',methods[stageForLesson(lesson.id)?.id]||(lesson.id.startsWith('intermediate-')?methods.independent:methods.sentences)),
   el('p','In guided production, you supply the forms for a specified grammatical pattern without seeing the source sentence. In independent composition, you write a whole expression and compare it with an attested model; revise it if needed. The model is not a claim that only that word order is grammatical.'));
  article.append(practice);
 }
 const recap=el('section','','ps-chapter-section');recap.append(el('h3','Key points to remember'));
 const list=el('ul','','ps-lesson-recap');for(const text of lesson.recap||[])list.append(el('li',text));recap.append(list);
 article.append(recap);if(wordBank)article.append(wordBank);return article;
}
function chapterActions(action,label='Start interactive practice'){
 const actions=el('div','','ps-lesson-actions');actions.append(button(label,action,true));return actions;
}
function studyReference(lesson,onOpen){
 const notes=el('details','','ps-lesson-reference');notes.append(el('summary','Read the chapter again'),chapter(lesson));
 if(onOpen){
  notes.querySelector('summary').addEventListener('click',()=>{if(!notes.open)onOpen()});
  notes.addEventListener('toggle',()=>{if(notes.open)onOpen()});
 }
 return notes;
}
function reviewStatus(lesson,session){
 const p=chapterPracticeProgress(lesson,session);
 return p.passed===p.total?'All core questions answered correctly without help':p.passed+'/'+p.total+' core questions answered correctly without help';
}
function variedStatus(lesson,session){
 const p=extendedProgress(lesson,session);
 if(!p.total)return '';
 return p.correct+'/'+p.assessed+' additional exercises passed'+(p.comparisons?' · '+p.reviewed+'/'+p.comparisons+' free responses reviewed':'');
}
function hasActive(session){return !!(session?.review?.active||session?.extended?.active)}
function afterCore(lesson,session,now=Date.now()){
 if(session.phase!=='complete'||hasActive(session))return session;
 if(chapterPracticeProgress(lesson,session,now).available.length)return nextChapterReview(lesson,session,now);
 if(extendedProgress(lesson,session,now).available.length)return nextExtended(lesson,session,now);
 return session;
}
function otherPractice(){
 const section=el('section','','ps-lesson-other');
 section.append(el('h3','Choose your own practice'),el('p','Practise vocabulary, forms and grammar. Skip familiar material or mark it as mastered.'),link('Open skill practice','#practice'),link('Explore Sutta Reading','#studio'));
 return section;
}

export function createCourseOverview({progress,lesson,onChoose,onContinue,onSkip,onRestore,reviewPanel,adaptivePanel,chapterPanel,courseHelp,track,tracks=[],onTrack}){
 const section=el('section','','ps-course ps-lesson-home ps-lesson-course ps-course-home');
 const welcome=el('div','','ps-course-welcome');
 const illustration=el('img','','ps-course-welcome-art');
 illustration.src='/assets/lotus/manuscript.webp';illustration.alt='';
 illustration.width=800;illustration.height=533;illustration.decoding='async';
 illustration.setAttribute('data-lotus-ink','native');
 welcome.append(illustration,el('p','Learn Pāli through clear lessons and varied practice, from the first sounds to reading early Buddhist discourses. Work at your own pace, revisit what you have learned, or choose a different unit.'));
 section.append(welcome);
 const completed=progress.filter(row=>row.completed).length,skipped=progress.filter(row=>row.skipped).length,row=progress.find(row=>row.lesson.id===lesson?.id);
 const continuing=!!(row?.session&&(row.session.phase!=='complete'||hasActive(row.session)));
 const started=progress.some(item=>item.session||item.completed||item.skipped);
 const contentsHeading=el('h2','Course contents');contentsHeading.id='course-contents';contentsHeading.tabIndex=-1;
 const chooseAnother=()=>{contentsHeading.focus({preventScroll:true});contentsHeading.scrollIntoView?.({block:'start'})};
 function unitOptions(item,current=false){
  const options=el('details','','ps-course-unit-options'+(current?'':' ps-course-row-options'));
  const title=el('summary',current?'Unit options':'Options');title.setAttribute('aria-label','Options for '+item.lesson.shortTitle);
  const action=button(item.skipped?'Include again':'Skip this unit',()=>item.skipped?onRestore(item.lesson.id):onSkip(item.lesson.id));
  action.className='ps-unit-skip';action.setAttribute('aria-label',(item.skipped?'Include again: ':'Skip: ')+item.lesson.shortTitle);
  options.append(title,action);return options;
 }
 const next=el('section','','ps-lesson-recommended ps-course-resume');
 if(lesson&&row){
  const reading=continuing&&row.session.phase==='teach';
  const state=continuing?(reading?'Chapter reading in progress':row.session.extended?.active?'Varied practice in progress':row.session.review?.active?'Focused practice in progress':'Question '+(row.session.step+1)+' of '+row.total):row.completed?'First practice round completed':'Read the chapter, then practise';
  const label=continuing?(reading?'Continue reading':'Continue practice'):row.completed?'Review unit':started?'Start unit':'Start course';
  next.append(el('p',continuing?'Continue your course':row.completed?'Revisit a unit':'Up next','ps-course-label'),el('h2',lesson.shortTitle||lesson.title),el('p',state,'ps-course-resume-state'));
  const actions=el('div','','ps-lesson-actions ps-course-resume-actions');
  const choose=button('Choose another unit',chooseAnother);choose.className='ps-course-choose-unit';
  actions.append(button(label,onContinue,true),choose);next.append(actions);
  if(!row.completed)next.append(unitOptions(row,true));
 }else{
  next.append(el('h2','Choose a unit to return to'),el('p','Your skipped units are still available.','ps-course-resume-state'));
  next.append(button('Choose a unit',chooseAnother,true));
 }
 section.append(next);
 const contents=el('section','','ps-course-contents');contents.append(contentsHeading);
 if(track&&tracks.length){
  const level=el('section','','ps-course-levels');level.setAttribute('aria-label','Choose course level');
  for(const entry of tracks){
   const b=button(entry.track.title.replace(/ course$/i,''),()=>onTrack(entry.track.id),entry.track.id===track.id);
   b.setAttribute('aria-pressed',String(entry.track.id===track.id));level.append(b);
  }
  contents.append(level);
 }
 const progressText=completed+' of '+progress.length+' first practice rounds completed';
 contents.append(el('p',progressText,'ps-course-progress-line'));
 const stages=track?.stages||courseStages;
 const recommendedStage=stages.find(stage=>stage.lessonIds.includes(lesson?.id))||stages[0];
 for(const [stageIndex,stage] of stages.entries()){
  const rows=stage.lessonIds.map(id=>progress.find(item=>item.lesson.id===id)).filter(Boolean);
  const group=el('details','','ps-course-stage');group.open=stage===recommendedStage;
  const title=el('summary');title.append(el('span',String(stageIndex+1)+'. '+stage.title,'ps-course-stage-title'),el('span',rows.filter(item=>item.completed).length+'/'+rows.length+' practised','ps-course-stage-progress'));
  group.append(title);
  const list=el('ol','','ps-lesson-list');list.setAttribute('aria-label',stage.title+' units');
  for(const item of rows){
   const selected=item.lesson.id===lesson?.id,unfinished=item.session&&(item.session.phase!=='complete'||hasActive(item.session));
   const status=item.skipped?'Skipped':unfinished?'In progress':item.completed?'Practised':'Not started';
   const entry=el('li','','ps-course-unit-row'),choose=button('',()=>onChoose(item.lesson.id));
   choose.className='ps-lesson-choice';if(selected)choose.setAttribute('aria-current','step');
   const copy=el('span','','ps-lesson-choice-copy');copy.append(el('span',item.lesson.shortTitle,'ps-lesson-choice-title'),el('span',status,'ps-lesson-choice-status'));
   choose.append(copy);entry.append(choose);
   if(!item.completed)entry.append(unitOptions(item));
   list.append(entry);
  }
  group.append(list);contents.append(group);
 }
 section.append(contents);
 const tools=el('section','','ps-course-tools');
 const review=el('details','','ps-course-extras ps-course-review');
 review.append(el('summary','Review'),el('p','Optional practice for material you have started.','ps-lesson-meta'));
 if(chapterPanel)review.append(chapterPanel);
 if(adaptivePanel)review.append(adaptivePanel);
 if(reviewPanel)review.append(reviewPanel);
 review.append(otherPractice());
 const details=el('details','','ps-course-progress-detail');details.append(el('summary','Your progress'),el('p',progressText));
 const bar=el('progress');bar.max=progress.length;bar.value=completed;bar.setAttribute('aria-label',progressText);details.append(bar);
 if(skipped)details.append(el('p',skipped+' skipped '+(skipped===1?'unit':'units')));
 const varied=progress.map(item=>extendedProgress(item.lesson,item.session));
 const totalVaried=varied.reduce((n,p)=>n+p.assessed,0),passedVaried=varied.reduce((n,p)=>n+p.correct,0),totalTranslations=varied.reduce((n,p)=>n+p.comparisons,0),reviewedTranslations=varied.reduce((n,p)=>n+p.reviewed,0);
 if(totalVaried)details.append(el('p',passedVaried+'/'+totalVaried+' additional assessed exercises passed'));
 if(totalTranslations)details.append(el('p',reviewedTranslations+'/'+totalTranslations+' free responses self-reviewed'));
 if(track?.id==='advanced'){
  const full=progress.map(item=>fullReadingProgress(item.lesson,item.session));
  details.append(el('p',full.reduce((n,p)=>n+p.reviewed,0)+'/'+full.reduce((n,p)=>n+p.total,0)+' full-discourse passage translations reviewed'));
 }
 const help=el('details','','ps-course-help');help.append(el('summary','Course help'));
 if(courseHelp)help.append(courseHelp);
 else help.append(el('p','Read a chapter, then practise. Choose any unit or level, skip familiar material and return whenever you want.'));
 tools.append(review,details,help);section.append(tools);return section;
}

export function createLessonOverview({lesson,session,history=[],onStart,onResume,onSkip,wordBank}){
 const section=el('section','','ps-course ps-lesson-home');
 section.append(link('Course path','#course'),el('p',stageForLesson(lesson.id)?.title||'Guided course','ps-course-label'),el('h2','Your learning goal'),el('p',lesson.goal,'ps-lesson-goal'),el('p','Read the chapter, then work through '+lesson.steps.length+' core questions and '+exercisesFor(lesson).length+' varied exercises.','ps-lesson-meta'));
 const actions=el('div','','ps-lesson-actions');
 if(session){
  const summary=lessonSessionSummary(lesson,session);
  section.append(el('p',session.phase==='complete'?'Completed · '+summary.completed+' of '+summary.total+' questions':'Resume at question '+(session.step+1)+' of '+summary.total,'ps-lesson-saved'));
  actions.append(button(session.phase==='complete'?'Review completed unit':'Continue unit',onResume,true));
  if(session.phase==='complete')actions.append(button('Practise again',onStart));
 }else actions.append(button('Go straight to practice',onStart,true));
 if(onSkip)actions.append(button('Skip this unit',onSkip));
 section.append(actions);
 if(!session)section.append(chapter(lesson,true,wordBank),chapterActions(onStart));
 else section.append(studyReference(lesson));
 if(history.length)section.append(previousSessions(lesson,history));
 section.append(otherPractice());return section;
}

export function createGuidedLesson({lesson,session,history=[],courseProgress=[],nextLesson,onSession,onRender,onPause,onRestart,onNext,onSkip,wordBank,onComplete,now=()=>Date.now()}){
 const section=el('section','','ps-course ps-lesson');
 const position=courseProgress.findIndex(row=>row.lesson.id===lesson.id);
 const navigation=el('div','','ps-lesson-navigation');navigation.append(link('Course path','#course'));
 if(position>=0)navigation.append(el('span','Unit '+(position+1)+' of '+courseProgress.length));
 if(onSkip&&session.phase!=='complete'){const skip=button('Skip this unit',onSkip);skip.className='ps-unit-skip';navigation.append(skip)}
 section.append(navigation);
 // A lesson is guided practice. Its answers do not manufacture independent mastery.
 const persist=next=>{session=next;return onSession(next)};
 const completed=(kind,id,revision=0)=>onComplete?.(JSON.stringify(['chapter',lesson.id,lesson.version,session.startedAt,kind,id,revision]))??now();
 if(session.phase==='complete'){
  const at=now(),summary=lessonSessionSummary(lesson,session),practice=chapterPracticeProgress(lesson,session,at),varied=extendedProgress(lesson,session,at);
  const coreDraft=session.review?.active?.phase==='question'?session.review.active:null;
  const variedDraft=session.extended?.active?.phase==='question'?session.extended.active:null;
  const heldCore=coreDraft&&!practice.available.includes(coreDraft.id)&&!practice.dueReview.includes(coreDraft.id);
  const heldVaried=variedDraft&&!varied.available.includes(variedDraft.id)&&!varied.dueReview.includes(variedDraft.id);
  if(heldCore||heldVaried){
   const draft=heldCore?coreDraft:variedDraft;
   const record=heldCore?session.review.results[draft.id]:session.extended.results[draft.id];
   const first=heldCore?session.answers[draft.id]:null;
   const spacing=record?.spacing||first?.spacing||(first?nextReviewSpacing(null,{correct:first.correct,assisted:first.assisted,now:first.at}):null);
   const heading=el('h2','Your saved question is waiting');heading.id='lesson-heading';heading.tabIndex=-1;
   section.append(heading,el('p','Your response is kept while this question waits before repetition. Continue another unit, or check again when it is ready.','ps-lesson-note'));
   if(spacing)section.append(el('p','This question returns '+reviewWaitText(spacing,at)+'.','ps-lesson-meta'));
   const actions=el('div','','ps-lesson-actions');actions.append(button('Check for ready reviews',onRender,true));
   if(nextLesson)actions.append(button('Continue to the next unit',onNext));
   actions.append(button('Save and leave',onPause));section.append(actions);return section;
  }
  if(session.review?.active){
   renderChapterReview();return section;
  }
  if(session.extended?.active){renderExtendedPractice();return section;}
  const heading=el('h2',practice.remaining.length?'First practice round complete':varied.remaining.length?'Core practice complete':'Chapter practice complete');heading.id='lesson-heading';heading.tabIndex=-1;
  section.append(el('p',summary.completed+' of '+summary.total+' questions practised','ps-course-label'),heading,el('p',lesson.completionText),el('p',reviewStatus(lesson,session),'ps-lesson-result'));
  if(varied.total)section.append(el('p',variedStatus(lesson,session),'ps-lesson-result'));
  if(lesson.independentReading){
   const p=fullReadingProgress(lesson,session);section.append(el('p',p.reviewed+'/'+p.total+' complete-discourse passage translations reviewed','ps-lesson-result'));
   const taskList=el('details','','ps-full-reading-tasks');taskList.append(el('summary','Choose a passage to translate'));const tasks=exercisesFor(lesson).filter(e=>e.stage==='full-reading'),list=el('ol');
   for(const [i,e] of tasks.entries()){
    const item=el('li');const title=fullReadingChapters[lesson.id][i].title;
    if(varied.available.includes(e.id))item.append(button(title,()=>{persist(chooseExtendedExercise(lesson,session,e.id,now()));onRender()}));
    else item.append(el('span',title+' · Reviewed'));
    list.append(item);
   }taskList.append(list);section.append(taskList);
  }
  if(varied.remaining.length&&!practice.remaining.length)section.append(el('p','Apply the chapter through writing, grammatical analysis, text reconstruction, translation and sentence composition. Choose varied practice or move on when you wish.','ps-lesson-note'));
  if(practice.remaining.length)section.append(el('p','Keep practising the questions you missed or answered with help. You may move on instead and return later.','ps-lesson-note'));
  const waiting=practice.waiting.length+varied.waiting.length;
  const dates=[practice.nextDue,varied.nextDue].filter(Number.isFinite),nextDue=dates.length?Math.min(...dates):null;
  const gaps=[practice.nextExercises,varied.nextExercises].filter(Number.isFinite),nextExercises=gaps.length?Math.min(...gaps):null;
  if(waiting)section.append(el('p',waiting+' recent answer'+(waiting===1?' is':'s are')+' waiting before another attempt. Work on other exercises or continue to the next unit.','ps-lesson-note'));
  if(Number.isFinite(nextDue))section.append(el('p','Next scheduled review '+reviewWaitText(nextDue,at)+'.','ps-lesson-meta'));
  if(Number.isFinite(nextExercises))section.append(el('p','Next review after '+nextExercises+' other completed exercise'+(nextExercises===1?'':'s')+'.','ps-lesson-meta'));
  const actions=el('div','','ps-lesson-actions');
  if(practice.available.length)actions.append(button('Practise the remaining core questions',()=>{persist(nextChapterReview(lesson,session,now()));onRender()},true));
  if(varied.available.length)actions.append(button(session.extended?'Continue varied practice':'Start varied practice',()=>{persist(nextExtended(lesson,session,now()));onRender()},!practice.available.length));
  if(practice.dueReview.length||varied.dueReview.length)actions.append(button('Review ready questions',()=>{persist(openChapterReview(lesson,session,now()));onRender()},!practice.available.length&&!varied.available.length));
  if(Number.isFinite(nextDue)||Number.isFinite(nextExercises))actions.append(button('Check for ready reviews',onRender));
  if(nextLesson){
   section.append(el('p','Next: '+nextLesson.shortTitle+' · '+nextLesson.steps.length+' questions','ps-lesson-meta'));
   actions.append(button(waiting?'Continue to the next unit':practice.remaining.length||varied.remaining.length?'Move on anyway':'Next unit',onNext,!practice.available.length&&!varied.available.length),button('Finish for today',onPause));
  }else{
   const allComplete=courseProgress.length&&courseProgress.every(row=>row.completed);
   section.append(el('p',allComplete?'You have completed the first practice rounds of the current outline. Revisit any unit for additional exercises or continue with your own reading.':'You have reached the end of this path. Return to the overview to revisit earlier or skipped units.','ps-lesson-note'));
   actions.append(button('Back to course',onPause,!practice.remaining.length&&!varied.remaining.length));
  }
  if(lesson.readerUrl)actions.append(link('Read this passage',lesson.readerUrl));section.append(actions);
  const recap=el('ul','','ps-lesson-recap');for(const text of lesson.recap)recap.append(el('li',text));section.append(recap);if(wordBank)section.append(wordBank);
  if(practice.remaining.length){
   const review=el('details');review.append(el('summary','Review the parts that needed another look'));
   for(const id of practice.remaining){const step=lesson.steps.find(x=>x.id===id);if(step)review.append(el('h3',step.title),el('p',step.explanation))}
   section.append(review);
  }
  section.append(studyReference(lesson));if(!lesson.independentReading)section.append(lesson.pali?readback(lesson):source(lesson,true));
  const replay=el('div','','ps-lesson-actions');replay.append(button('Practise again',onRestart));
  section.append(replay);
  if(history.length)section.append(previousSessions(lesson,history));
  return section;
 }
 function renderChapterReview(){
  const active=session.review.active,step=lesson.steps.find(s=>s.id===active.id),p=chapterPracticeProgress(lesson,session,now());
  const progress=el('div','','ps-lesson-progress'),bar=el('progress');bar.max=p.total;bar.value=p.passed;bar.setAttribute('aria-label',p.passed+' of '+p.total+' questions answered without help');
  progress.append(el('p',(active.spaced?'Spaced review':'Focused practice')+' · '+p.passed+' of '+p.total+' questions passed','ps-course-label'),bar);section.append(progress);
  const task=el('section','','ps-course-task'),heading=el('h2',step.question,'ps-course-question');heading.id='course-question';heading.tabIndex=-1;
  task.setAttribute('aria-labelledby',heading.id);task.append(el('p','Recall without help','ps-course-label'),heading);
  if(step.prompt){const stimulus=el('div','','ps-course-stimulus'),prompt=el('div',step.prompt,step.promptLanguage==='pi'?'pi':'');prompt.lang=step.promptLanguage||'en';stimulus.setAttribute('data-no-pali-lookup','');stimulus.append(prompt);task.append(stimulus)}
  section.append(task);
  const explanation=el('div','','ps-course-explanation');explanation.append(el('p',step.explanation));const depth=createStepDepth(step);if(depth)explanation.append(depth);
  const choices=[...step.choices],attempts=session.review.results[step.id]?.attempts||0;
  const shift=(lesson.steps.indexOf(step)+1+attempts-(active.phase==='feedback'?1:0))%choices.length;choices.push(...choices.splice(0,shift));
  const attempt=active.phase==='feedback'?session.review.results[step.id]:null;
  const feedback=attempt=>{
   const at=now(),ready=chapterPracticeProgress(lesson,session,at),varied=extendedProgress(lesson,session,at);
   const message=attempt.assisted?'This was a study round.':attempt.selected===step.answer?'Correct without help.':'Review the explanation before continuing.';
   return {message:message+(attempt.spacing?' Next review '+reviewWaitText(attempt.spacing,at)+'.':''),nextLabel:ready.available.length||active.spaced&&ready.dueReview.length||varied.available.length?'Continue practice':'See practice results'};
  };
  section.append(createAnswerExercise({choices,answer:step.answer,explanation,initialChoice:active.selection,initialAssisted:active.assisted,initialAttempt:attempt,initialFeedback:attempt?feedback(attempt):undefined,
   onSelect:choice=>persist(selectChapterReview(lesson,session,choice)),
   onStudy:()=>persist(assistChapterReview(lesson,session)),
   onSubmit:({assisted})=>{
    const current=session.review?.active,eligible=chapterPracticeProgress(lesson,session,now());
    if(current?.phase==='question'&&current.id===step.id&&!eligible.available.includes(step.id)&&!eligible.dueReview.includes(step.id)){
     onRender();return {message:'This question is waiting for its next review.',nextLabel:'Check for ready reviews'};
    }
    if(current?.phase==='question'&&current.id===step.id&&step.choices.includes(current.selection)&&(eligible.available.includes(step.id)||eligible.dueReview.includes(step.id))){
     const at=completed('review',step.id,(session.review.results[step.id]?.attempts||0)+1);
     persist(submitChapterReview(lesson,session,assisted,at));
    }
    const result=session.review?.results[step.id];
    if(!result){onRender();return {message:'This question is waiting for its next review.',nextLabel:'Check for ready reviews'}}
    bar.value=chapterPracticeProgress(lesson,session,now()).passed;bar.setAttribute('aria-label',bar.value+' of '+p.total+' questions answered without help');return feedback(result);
   },
   onContinue:()=>{const at=now();persist(afterCore(lesson,nextChapterReview(lesson,session,at),at));onRender()}
  }));
  section.append(source(lesson,false,step),studyReference(lesson,()=>persist(assistChapterReview(lesson,session))));
  const actions=el('div','','ps-lesson-actions');
  if(nextLesson)actions.append(button('Move on anyway',()=>{persist({...session,review:{...session.review,active:null}});onNext()}));
  actions.append(button('Save and leave',onPause),button('Restart chapter',onRestart));section.append(actions);
 }
 function renderExtendedPractice(){
  const active=session.extended.active,p=extendedProgress(lesson,session,now()),exercise=exercisesFor(lesson).find(e=>e.id===active.id);
  if(!exercise)return;
  const progress=el('div','','ps-lesson-progress'),bar=el('progress');bar.max=p.total;bar.value=p.correct+p.reviewed;bar.setAttribute('aria-label',(p.correct+p.reviewed)+' of '+p.total+' additional exercises completed');
  progress.append(el('p',(active.spaced?'Spaced review':'Varied practice')+' · '+variedStatus(lesson,session),'ps-course-label'),bar);section.append(progress);
  const record=session.extended.results[exercise.id];
  section.append(createExtendedExercise({exercise,active,record,progress:p,now,seed:(record?.attempts||0)-(active.phase==='feedback'?1:0)+exercisesFor(lesson).indexOf(exercise),
   onChange:value=>persist(selectExtended(lesson,session,value)),
   onAssist:()=>persist(assistExtended(lesson,session)),
   onSubmit:()=>{
    const current=session.extended?.active,eligible=extendedProgress(lesson,session,now());
    if(current?.phase==='question'&&current.id===exercise.id&&readyToSubmit(exercise,current.response)&&(eligible.available.includes(exercise.id)||eligible.dueReview.includes(exercise.id))){
     const at=selfReviewedExercise(exercise)?now():completed('extended',exercise.id,(session.extended.results[exercise.id]?.attempts||0)+1);
     persist(submitExtended(lesson,session,at));
    }
    onRender();
   },
   onContinue:()=>{
    let at=now();const current=session.extended?.active,result=session.extended?.results[exercise.id];
    if(current?.id===exercise.id&&current.phase==='feedback'&&selfReviewedExercise(exercise)&&result&&!result.reviewed)at=completed('self-review',exercise.id,result.attempts);
    let next=advanceExtended(lesson,session,at);if(chapterPracticeProgress(lesson,next,at).available.length)next=nextChapterReview(lesson,pauseExtended(next),at);persist(afterCore(lesson,next,at));onRender();
   },
   onRevise:()=>{persist(reviseExtended(lesson,session));onRender()}
  }));
  section.append(studyReference(lesson,()=>persist(assistExtended(lesson,session))));
  const actions=el('div','','ps-lesson-actions');
  if(nextLesson)actions.append(button('Move on anyway',()=>{persist(pauseExtended(session));onNext()}));
  if(lesson.independentReading)actions.append(button('Return to passage list',()=>{persist(pauseExtended(session));onRender()}));
  actions.append(button('Save and leave',onPause));section.append(actions);
 }
 const step=lesson.steps[session.step],summary=lessonSessionSummary(lesson,session);
 const progress=el('div','','ps-lesson-progress');
 const count=el('p',session.phase==='teach'?'Coursebook chapter':'Question '+(session.step+1)+' of '+lesson.steps.length,'ps-course-label');
 const bar=el('progress');bar.max=lesson.steps.length;bar.value=summary.completed;bar.setAttribute('aria-label',summary.completed+' of '+lesson.steps.length+' questions completed');
 progress.append(count);if(session.phase!=='teach')progress.append(bar);section.append(progress);
 if(session.phase==='teach'){
  const start=()=>{persist(lessonQuestion(session));onRender()};
  section.append(chapterActions(start,session.step?'Resume practice':'Go straight to practice'),chapter(lesson,true,wordBank),chapterActions(start,session.step?'Resume practice':'Start interactive practice'));
 }else{
  const task=el('section','','ps-course-task'),heading=el('h2',step.question,'ps-course-question');heading.id='course-question';heading.tabIndex=-1;task.setAttribute('aria-labelledby',heading.id);
  task.append(el('p','Your task','ps-course-label'),heading);
  if(step.prompt){const stimulus=el('div','','ps-course-stimulus'),prompt=el('div',step.prompt,step.promptLanguage==='pi'?'pi':'');prompt.lang=step.promptLanguage||'en';stimulus.setAttribute('data-no-pali-lookup','');stimulus.append(prompt);task.append(stimulus)}
  section.append(task);
  const explanation=el('div','','ps-course-explanation');explanation.append(el('p',step.explanation));
  const depth=createStepDepth(step);if(depth)explanation.append(depth);
  const feedback=attempt=>({
   message:attempt.assisted?'You used the explanation. This answer is recorded as guided practice with help.':attempt.correct?'Your answer is recorded in this unit.':'Review the explanation below. You can still continue.',
   nextLabel:session.step===lesson.steps.length-1?'See practice results':'Next question'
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
    if(session.phase==='question'&&step.choices.includes(session.selection)){
     if(assisted)session=revealLessonHelp(session);
     persist(submitLessonAnswer(lesson,session,session.selection,completed('core',step.id)));
    }
    bar.value=Object.keys(session.answers).length;bar.setAttribute('aria-label',bar.value+' of '+lesson.steps.length+' questions completed');
    return feedback(session.answers[step.id]);
   },
   onContinue:()=>{const at=now();let next=continueLessonSession(lesson,session,at);if(next.phase==='teach')next=lessonQuestion(next);else if(next.phase==='complete')next=afterCore(lesson,next,at);persist(next);onRender()}
  }));
  section.append(studyReference(lesson,()=>persist(revealLessonHelp(session))));
 }
 section.append(source(lesson,false,step));
 const footer=el('div','','ps-lesson-footer');footer.append(button('Save and leave',onPause));section.append(footer);
 return section;
}


