import {observedForms,candidateRanks} from '/assets/pali-observed.js';
import {nikayaForms,resolveRef,matchesRef,containsRef} from '/assets/nikaya-forms.js';
import {occurrences} from '/assets/mn-forms.js';
import {concordance} from '/assets/pali-concordance.js';
import {action,icon,focusMode} from '/assets/pali-shell.js?v=warm-rail-1';
import {curriculum,suttaPaths,segments,guidedLines,grammarEligible,orderEligible,vocabularyEligible,sourceAbbreviated,label as grammarLabel} from './curriculum.js?v=course-activity-1';
import {notes,translationHint,readingKey,readerUnits,unitAlignment,selectReadingUnit} from './reading-notes.js?v=course-reviews-3';
import {record,historyFor,wordId,grammarId,stage,nextGap,setManualMastery,isManuallyMastered} from '/assets/pali-learning.js?v=course-activity-1';
import {data,openStudy,lookup,verses,norm,words} from '/assets/pali-db.js?v=translation-provenance-1';
import {createAnswerExercise} from './course-exercise.js?v=spaced-repetition-3';
import {nextCourseItem,postponeCourseItems,resumeCourseItems,deferredCourseItems} from './course-queue.js?v=course-activity-1';
import {guidedLessons} from './guided-lessons.js?v=language-only-1';
import {fullReadingLessons} from './advanced-course-data.js?v=verse-1';
import {intermediateLessons} from './intermediate-course-data.js?v=2';
import {activeTrack,trackLessons,initializeCourseTrack,selectCourseTrack} from './course-track.js?v=3';
import {buildIntermediateBanks,buildAdvancedBanks} from './intermediate-word-banks.js?v=course-activity-1';
import {courseTracks} from './course-outline.js?v=verse-1';
const allGuidedLessons=[...guidedLessons,...intermediateLessons,...fullReadingLessons];
import {normalizeLessonSession,startLessonSession,lessonQuestion,migrateLessonSessionSpacing} from './lesson-session.js?v=course-connections-1';
import {lessonCourseProgress,recommendedLesson,followingLesson,skipLesson,restoreLesson} from './lesson-course.js?v=course-connections-1';
import {createCourseOverview,createLessonOverview,createGuidedLesson,lessonSources} from './guided-lesson-ui.js?v=course-connections-1';
import {buildGuidedBanks,introducedSkills,guidedReviewSummary,uniqueSkills} from './lesson-skill-map.js?v=course-activity-1';
import {createLessonWordBank} from './lesson-skill-ui.js?v=course-activity-1';
import {courseGrammarEvidence,migrateAdaptiveSpacing} from './adaptive-grammar.js?v=course-connections-1';
import {buildAdaptiveWordPool} from './adaptive-word-practice.js?v=course-activity-1';
import {createAdaptiveWordPanel} from './adaptive-word-ui.js?v=course-activity-1';
import {createAdaptiveGrammarPanel} from './adaptive-grammar-ui.js?v=course-connections-1';
import {createTypedInflectionExercise} from './typed-inflection-ui.js?v=course-activity-1';
import {createChapterReviewPanel,openChapterReview} from './chapter-review.js?v=course-connections-1';
import {createPracticeActivity,newPracticeEventId} from '/assets/pali-practice-activity.js?v=course-activity-1';
import {recordPracticeAssessment,recordSkillStudy} from './practice-completion.js?v=course-activity-1';
import {normalizeReviewSpacing,reviewReady,reviewWaitText} from '/assets/pali-review-schedule.js?v=course-activity-1';
const $=id=>document.getElementById(id),app=$('app'),source=$('source');
const params=new URLSearchParams(location.search);
const tools={home:'Overview',course:'Guided course',lesson:'Course unit',practice:'Skill practice',studio:'Sutta Reading',knowledge:'My knowledge',read:'Reading trainer',words:'Personal vocabulary',ready:'Reading readiness',grammar:'Grammar',build:'Sentence builder',translate:'Translation',listen:'Listening'};
function node(tag,text='',cls=''){const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
const a=(name,url)=>Object.assign(node('a',name),{href:url});
const btn=(name,fn,cls='')=>Object.assign(node('button',name,cls),{onclick:fn});
const add=(...items)=>app.append(...items);
const p=s=>node('p',s),small=s=>node('small',s);
function select(title,options,value,fn){
 const s=node('select');s.setAttribute('aria-label',title);
 for(const [id,label] of options)s.add(new Option(label,id));
 s.value=value;s.onchange=()=>fn(s.value);return s;
}
function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
let examples,db,lines,line,dhp,uid='guest',state,frequency,tab,track,request=0,search=params.get('word')||'';
let practiceActivity,practiceClock={now:Date.now(),completed:0};
function practiceNow(){return practiceClock=practiceActivity?practiceActivity.snapshot():{now:Date.now(),completed:0}}
function completePractice(eventId){const receipt=practiceActivity.complete(eventId);return practiceClock={now:Date.now(),completed:receipt.completed}}
function save(){try{localStorage.setItem('ebs-pali-study-v1-'+uid,JSON.stringify(state));return true}catch{$('error').textContent='Storage unavailable. Changes last only until reload.';return false}}
const list=()=>Object.entries(state.items);
const due=()=>list().filter(([,x])=>x.due<=Date.now()).sort((a,b)=>a[1].due-b[1].due);
const known=r=>!!r&&stage(ledger.get(wordId(r)),legacy(r),practiceClock)==='Mastered';
const status=t=>{const r=db.rank(t),item=state.items['w:'+norm(t.text)];
 return known(r)||item?.step>=2?'known':item||state.items['r'+r]||frequency[r-1]?'learning':r?'new':'unknown'};
function store(t,r=db.rank(t),l=line,persist=true){
 if(!vocabularyEligible(t))return;
 const id=r?'r'+r:'w:'+norm(t.text);
 state.items[id]??={r,text:r?db.deck[r-1][0]:t.text,gloss:r?db.deck[r-1][2].map(x=>x.join(' ')).join(' · '):t.context.map(c=>c.meaning).join(' / '),line:l?.id,due:Date.now(),step:0};
 if(persist){log(r?wordId(r):'surface:'+norm(t.text),'study');save()}
}
function goal(d){
 const missing=d.ranks.filter(([r])=>!known(r)).sort((a,b)=>b[1]-a[1]);
 const count=d.ranks.reduce((v,[r,n])=>v+(known(r)?n:0),0);
 return {...d,missing,pct:100*count/d.tokens};
}
let plan,guidedBanks,ledger,focusItem=null,scope=null,custom=[],selectedGroup=0,filter='',page=0,onlyMissing=true;
let courseNotice=null,lessonNotice=null,profileLoadRequest=0;
const legacy=r=>!!r&&(frequency[r-1]?.mastered||state.items['r'+r]?.step>=2);
function skill(x){return stage(ledger.get(x.id),x.kind==='word'&&legacy(x.r),practiceClock)}
function skillLabel(x){return skill(x)+(isManuallyMastered(ledger.get(x.id))?' · Self-assessed':'')}
function log(id,event,from=tab){
 const assessed=event==='pass'||event==='miss',completionId=assessed?newPracticeEventId():null;
 const context=assessed?completePractice(completionId):{...practiceClock,now:Date.now()};
 const x=record(uid,id,event,from,context,assessed?{completedAttempt:true,completionId}:{});
 if(x)ledger.set(id,x);
}
const gap=items=>nextGap(items,skill);
function progress(items){
 const total=items.length,n=items.reduce((sum,x)=>sum+(skill(x)==='Mastered'),0);
 const bar=node('progress');bar.max=total||1;bar.value=n;bar.setAttribute('aria-label',n+' of '+total);
 const wrap=node('div','','bar');wrap.append(bar,small(n.toLocaleString()+' / '+total.toLocaleString()+' mastered'));
 return wrap;
}
// Preserve the exact reading position during a focused round, without logging another visit.
let captureReading=null,readingReturn=null,guidedPracticeReturn=null;
function go(x,items=null){
 if(!items)guidedPracticeReturn=null;
 if(tab==='read'&&items)readingReturn=captureReading?.()||null;
 else if(!items||!['practice','build'].includes(tab))readingReturn=null;
 focusItem=x;scope=items;
 if(tab==='practice')render();else location.hash='practice';
}
function observedPanel(t){
 const ranks=candidateRanks(db,t);
 if(!ranks.length)return null;
 const panel=node('details','','more-word observed-forms'),body=node('div');
 const lemma=r=>db.deck[r-1][0];
 panel.append(node('summary',ranks.length===1?'Forms of '+lemma(ranks[0])+' in the Nikāyas':'Compare possible headwords · '+ranks.length),body);
 function appendForms(parent,r){
  const table=node('div');
  parent.append(table);
  async function load(){
   table.replaceChildren(small('Loading forms…'));
   try{
    const rows=await observedForms(db,plan,r);
    if(!rows.length){table.replaceChildren(p('No indexed spelling for this card in DN, MN, SN or AN.'));return}
    const list=node('div'),choices=[['all','All four Nikāyas'],...['DN','MN','SN','AN'].map((name,i)=>[String(i),name])];
    const filter=select('Filter forms by collection',choices,'all',display);
    table.replaceChildren(filter,list);
    function display(){
     const count=row=>filter.value==='all'?row.total:row.counts[Number(filter.value)];
     const shown=rows.filter(count).sort((a,b)=>count(b)-count(a));
     list.replaceChildren(small(shown.length+' spellings · counts include all uses of each spelling.'));
     let i=0;
     const more=btn('More forms',page,'ps-text');
     function page(){
      more.remove();
      for(const row of shown.slice(i,i+6)){
       const block=node('div','','passage-hit');
       block.append(node(norm(t.text)===row.text?'mark':'b',row.text),small(' · '+count(row).toLocaleString('en')+' occurrences'));
       if(row.alternatives.length)block.append(p('Also matches '+row.alternatives.join(', ')+'.'));
       if(row.items.length){
        const tags=node('details');
        tags.append(node('summary',row.items.length===1?'Possible inflection · '+grammarLabel(row.items[0].tag):'Possible inflections · '+row.items.length));
        for(const x of row.items){
         const entry=node('div');
         entry.append(small(grammarLabel(x.tag)+' · '+skill(x)),node('br'),btn('Practise '+lemma(r)+' →',()=>go(x,[x]),'ps-text'));
         tags.append(entry);
        }
        block.append(tags);
       }
       block.append(nikayaPanel(row.text,filter.value==='all'?'':['dn','mn','sn','an'][Number(filter.value)]));
       list.append(block);
      }
      i+=6;if(i<shown.length)list.append(more);
     }
     page();
    }
    display();
   }catch{table.replaceChildren(btn('Retry loading forms',load))}
  }
  load();
 }
 panel.ontoggle=()=>{
  if(!panel.open)return;
  panel.ontoggle=null;
  body.append(small('Spellings from the vocabulary deck and inflection tables. Check each reading in its sentence.'));
  for(const r of ranks){
   if(ranks.length===1){appendForms(body,r);break}
   const group=node('details');
   group.append(node('summary',lemma(r)+' · #'+r));
   group.ontoggle=()=>{if(group.open){group.ontoggle=null;appendForms(group,r)}};
   body.append(group);
  }
  body.append(a('Data and licence','/assets/observed-forms/DATA-LICENSE.txt'));
 };
 return panel;
}
function nikayaPanel(text,initial=''){
 const key=norm(text.trim()),panel=node('details','','more-word examples-in-context mn-search');
 const summary=node('summary','Find “'+text+'” in '+(initial?initial.toUpperCase():'DN, MN, SN and AN'));
 const results=node('div');
 panel.append(summary,results);
 async function lookupForm(){
  panel.ontoggle=null;
  results.replaceChildren(small('Looking up this spelling…'));
  try{
   const rows=await nikayaForms(key);
   const total=rows.reduce((n,x)=>n+x.count,0);
   summary.textContent=key+' · '+total.toLocaleString('en')+' matches across the four Nikāyas';
   results.replaceChildren(small('Exact spelling in the Mahāsaṅgīti Pāli text. ṁ and ṃ count alike. Number ranges are grouped as in the source. A match does not establish a meaning.'));
   if(!rows.length){results.append(p('No exact match. Try a form from the text.'));return}
   const filter=node('input'),list=node('div');
   filter.type='search';filter.placeholder='Reference or title, e.g. AN 5.57';filter.setAttribute('aria-label',filter.placeholder);
   const options=[['','All collections']];
   for(const id of ['dn','mn','sn','an']){
    const count=rows.reduce((sum,r)=>sum+(r.ref.startsWith(id)?r.count:0),0);
    if(count)options.push([id,id.toUpperCase()+' · '+count.toLocaleString('en')]);
   }
   const collection=select('Filter by Nikāya',options,initial,display);
   results.append(collection,filter);
   results.append(list);
   function display(){
    const query=norm(filter.value.trim());
    const selected=rows.filter(x=>x.ref.startsWith(collection.value)&&(matchesRef(x.ref,query)||norm(x.title).includes(query)||x.ref===query));
    list.replaceChildren();
    if(!selected.length)list.append(small('No matching title or number.'));
    let i=0;
    const more=btn('More discourses',page,'ps-text');
    function page(){
     more.remove();
     for(const row of selected.slice(i,i+8))list.append(nikayaExamples(row,key,query));
     i+=8;if(i<selected.length)list.append(more);
    }
    page();
   }
   filter.oninput=display;display();
  }catch{results.replaceChildren(btn('Retry search',lookupForm))}
 }
 panel.ontoggle=()=>{if(panel.open)lookupForm()};
 return panel;
}
function nikayaExamples({ref,title,count},key,query){
 const scoped=ref.includes('-')&&matchesRef(ref,query)&&!query.replace(/[–—]/g,'-').includes('-');
 const section=node('details'),list=node('div');
 section.append(node('summary',ref.slice(0,2).toUpperCase()+' '+ref.slice(2)+' · '+title+' ('+count+(scoped?' in group':'')+')'),list);
 async function load(){
  section.ontoggle=null;list.replaceChildren(small('Loading passages…'));
  const source=a('SuttaCentral · Pāli ↗','https://suttacentral.net/'+ref+'/pli/ms');
  try{
   const paths=suttaPaths(ref);
   const [pi,en]=await Promise.all([data(paths.pi),data(paths.en).catch(()=>({}))]);
   const allHits=occurrences(segments(ref,pi,en),key);
   const hits=scoped?allHits.filter(({l})=>matchesRef(l.id.slice(3).split(':')[0],query)):allHits;
   list.replaceChildren(source,small(' · English by Bhikkhu Sujato where available.'));
   if(scoped)list.append(p(hits.length+' matches for '+query.toUpperCase()+'. A shared range is shown where the source combines texts.'));
   else if(hits.length!==count)list.append(p('The current edition has '+hits.length+' matches.'));
   let i=0;
   const more=btn('More passages',page,'ps-text');
   function page(){
    more.remove();
    for(const {l,t} of hits.slice(i,i+3)){
     const row=node('div','','passage-hit');
     const url='?'+new URLSearchParams({nikaya:ref,segment:l.id.slice(3),at:t.j,form:key})+'#read';
     row.append(a(label(l)+' · word '+(t.j+1)+' →',url),markedSentence(l,t));
     if(l.en)row.append(p(l.en));
     list.append(row);
    }
    i+=3;if(i<hits.length)list.append(more);
   }
   page();
  }catch{list.replaceChildren(source,btn('Retry passages',load))}
 }
 section.ontoggle=()=>{if(section.open)load()};
 return section;
}
function comparisons(t,origin){
 const groups=examples.find(t,origin);
 if(!groups.length)return null;
 const panel=node('details','','more-word examples-in-context');
 panel.append(node('summary','Compare passages · '+groups.reduce((n,g)=>n+g.hits.length,0)));
 panel.ontoggle=()=>{
  if(!panel.open)return;
  panel.ontoggle=null;
  panel.append(small('Compare each passage in context. The same spelling can have different meanings.'));
  for(const {name,key,hits} of groups){
   const section=node('details'),list=node('div');
   section.append(node('summary',name+' · '+key+' ('+hits.length+')'),list);
   const more=btn('Show more',page,'ps-text');
   let offset=0;
   function page(){
    more.remove();
    for(const {l,t,c,gloss} of hits.slice(offset,offset+4)){
     const row=node('div','','passage-hit');
     const url='?'+new URLSearchParams({example:l.id,at:String(t.j)})+'#read';
     const link=a(label(l)+' · '+t.text+' ↗',url);
     link.setAttribute('aria-label',label(l)+', word '+(t.j+1)+', '+t.text);
     row.append(link,markedSentence(l,t));
     if(gloss)row.append(small(gloss));
     else if(c)row.append(small([c.lemma,c.meaning,c.review?.status==='open'?'Analysis under review':''].filter(Boolean).join(' · ')));
     else if(t.context.length>1)row.append(small('Several possible readings'));
     if(l.en)row.append(p(l.en));
     list.append(row);
    }
    offset+=4;
    if(offset<hits.length)list.append(more);
   }
   section.ontoggle=()=>{if(section.open&&!offset)page()};
   panel.append(section);
  }
  if(groups.length===1)panel.querySelector('details').open=true;
 };
 return panel;
}
function markedSentence(l,t){
 const el=node('div','','pi');let offset=0;
 for(const word of l.tokens){
  const pos=l.pi.indexOf(word.text,offset);
  if(pos<0)return node('div',l.pi,'pi');
  if(word.j===t.j){el.append(l.pi.slice(0,pos),node('mark',word.text),l.pi.slice(pos+word.text.length));return el}
  offset=pos+word.text.length;
 }
 return node('div',l.pi,'pi');
}
function focusCourseTask(){
 const target=$('course-question')||headline;target.tabIndex=-1;target.focus({preventScroll:true});
}
function continueCourse(pool,skip){
 const next=nextCourseItem(pool,skill,state.courseDeferred,skip);
 // Keep a completion notice and its Undo action visible before returning to reading.
 go(next,scope);focusCourseTask();
}
function removeMasteryMarks(items,stamp){
 let removed=0;
 for(const x of items){
  const previous=ledger.get(x.id);
  if(!isManuallyMastered(previous)||(stamp!==undefined&&previous.manualMastery.at!==stamp))continue;
  const saved=setManualMastery(uid,x.id,false);
  if(!saved)break;
  ledger.set(x.id,saved);removed++;
 }
 return removed;
}
function resumeCourse(items){
 state.courseDeferred=resumeCourseItems(state.courseDeferred,items);return save();
}
function courseOptions(x,pool){
 const panel=node('details','','ps-course-options');
 panel.append(node('summary','Skip or mark as mastered'));
 const sectionItems=pool.filter(item=>item.group===x.group);
 const choices=sectionItems.length>1?[['section','This section ('+sectionItems.length+' skills)'],['exercise','This exercise']]:[['exercise','This exercise']];
 const note=node('p','','ps-course-options-note'),label=node('label','','ps-course-scope-label');
 const selectScope=select('Apply progress action to',choices,choices[0][0],describe);
 label.append(node('span','Apply to'),selectScope);
 const selected=()=>selectScope.value==='section'?sectionItems:[x];
 const title=()=>selectScope.value==='section'?x.group.name:'This exercise';
 function describe(){
  note.textContent=selectScope.value==='section'?x.group.name+' · '+sectionItems.length+' skills'+(scope?' in this practice set.':'.'):'Only the exercise currently on screen.';
 }
 const actions=node('div','','ps-course-options-actions');
 actions.append(btn('Continue later',()=>{
  const items=selected().filter(item=>skill(item)!=='Mastered'),name=title();
  if(!items.length){courseNotice={text:'These skills are already marked as mastered.'};continueCourse(pool,x.id);return}
  const previous={...state.courseDeferred},stamp=Date.now();
  state.courseDeferred=postponeCourseItems(state.courseDeferred,items,stamp);
  const saved=save();
  courseNotice={text:name+' set aside '+(saved?'for 24 hours.':'for this session.'),undo:()=>{
   // Restore only this pause, leaving later changes to other skills intact.
   const restored={...state.courseDeferred};
   for(const item of items)if(restored[item.id]===stamp+86400000){
    if(Object.hasOwn(previous,item.id))restored[item.id]=previous[item.id];else delete restored[item.id];
   }
   state.courseDeferred=restored;save();
  }};
  continueCourse(pool,x.id);
 }),btn('Mark as mastered',()=>{
  const items=selected().filter(item=>skill(item)!=='Mastered'),name=title(),stamp=Date.now(),changed=[];
  if(!items.length){courseNotice={text:'These skills are already marked as mastered.'};continueCourse(pool,x.id);return}
  for(const item of items){
   const saved=setManualMastery(uid,item.id,true,'Guided course self-assessment',stamp);
   if(!saved)break;
   ledger.set(item.id,saved);changed.push(item);
  }
  courseNotice={text:changed.length===items.length?name+' marked as mastered by you.':changed.length+' of '+items.length+' skills marked as mastered.',undo:changed.length?()=>removeMasteryMarks(changed,stamp):null};
  continueCourse(pool,x.id);
 }));
 panel.append(label,note,actions,node('p','Continue later sets these skills aside for 24 hours. You can resume them at any time in My knowledge.','ps-course-options-note'),node('p','Mark as mastered records your own assessment. Your previous answers stay in your learning record.','ps-course-options-note'));
 describe();return panel;
}
function practice(){
 const pool=scope||plan.all;
 practiceNow();
 const focusedSpacing=normalizeReviewSpacing(ledger.get(focusItem?.id)?.reviewSpacing);
 if(focusedSpacing&&!reviewReady(focusedSpacing,practiceClock)){
  courseNotice={text:'This skill will be ready '+reviewWaitText(focusedSpacing,practiceClock)+'. Practise another skill while it waits.'};
  focusItem=null;
 }
 const x=focusItem||nextCourseItem(pool,skill,state.courseDeferred);
 if(x?.kind==='order')focusItem=null;
 const section=node('section','','ps-course');add(section);
 if(courseNotice){
  const notice=node('div','','ps-course-notice'),message=p(courseNotice.text);message.role='status';notice.append(message);
  if(courseNotice.undo)notice.append(btn('Undo',()=>{courseNotice.undo();courseNotice=null;go(null,scope);focusCourseTask()}));
  notice.append(btn('Dismiss',()=>{courseNotice=null;notice.remove()}));section.append(notice);
 }
 const footer=node('div','','ps-course-footer');
 if(scope){footer.append(btn('Practise all skills',()=>go(null)));if(guidedPracticeReturn)footer.append(a(guidedPracticeReturn==='lesson'?'Return to chapter':'Return to course','#'+guidedPracticeReturn));else footer.append(a('Return to reading','#read'));}
 footer.append(a('Guided lessons','#course'));
 if(!x){
  const paused=deferredCourseItems(pool.filter(item=>skill(item)!=='Mastered'),state.courseDeferred),empty=node('div','','ps-course-paused');
  empty.append(node('h2',paused.length?'Saved for later':'You’re up to date'));
  if(paused.length)empty.append(p(paused.length+' skills are set aside. They return when their 24-hour pause ends, or you can resume now.'),btn('Resume now',()=>{resumeCourse(paused);courseNotice=null;go(null,scope);focusCourseTask()},'primary'));
  else empty.append(p('No skills are due in this selection. You can choose another section in My knowledge.'));
  if(readingReturn)empty.append(btn('Return to reading',()=>{courseNotice=null;location.hash='read'},'primary'));
  else if(guidedPracticeReturn)empty.append(btn(guidedPracticeReturn==='lesson'?'Return to chapter':'Return to course',()=>{courseNotice=null;location.hash=guidedPracticeReturn},'primary'));
  empty.append(a('My knowledge','#knowledge'));section.append(empty,footer);return
 }
 const topic=node('span',(scope?'Focused practice · ':'')+x.group.name,'ps-course-topic');
 const status=node('small','This skill: '+skillLabel(x),'ps-course-state');
 const meta=node('div','','ps-course-meta'),topicProgress=node('div');
 topicProgress.append(progress(scope||x.group.items));meta.append(topic,status,topicProgress);section.append(meta,courseOptions(x,pool));
 const questions={part:'What does this part contribute to the highlighted word?',meaning:'What does the highlighted word mean in this passage?',letter:'Which sound does this letter represent?',word:'What does this word mean?',form:'Which spelling matches this grammatical form?',grammar:'Which grammatical analysis fits the highlighted word?',order:'Build the Pāli sentence'};
 const task=node('section','','ps-course-task'),question=node('h2',x.mode==='type'?'Write the grammatical form':questions[x.kind],'ps-course-question');
 question.id='course-question';question.tabIndex=-1;task.setAttribute('aria-labelledby',question.id);
 task.append(node('p','Your task','ps-course-label'),question);section.append(task);
 if(x.kind==='order'){
   task.append(p('Use this translation as your cue. The sentence builder will open next.'),p(x.l.en),a(label(x.l),x.l.url));
   section.append(btn('Open sentence builder',()=>{if(x.l.id.startsWith('sc/')&&!custom.some(l=>l.id===x.l.id)){custom=guidedLines(x.l.ref);lines=[...db.lines,...dhp,...custom]}
   line=x.l;state.line=line.id;save();location.hash='build'},'primary'),footer);return
 }
 if(['grammar','meaning','part'].includes(x.kind)){
  const context=node('div','','ps-course-context'),passage=markedSentence(x.l,x.t);passage.lang='pi';
  context.append(small('Read the passage · focus on the highlighted word'),passage,a(label(x.l),x.l.url));task.append(context);
 }
 if(!['grammar','meaning'].includes(x.kind)){
  const stimulus=node('div','','ps-course-stimulus'),text=node('div',x.kind==='form'?db.deck[x.r-1][0]:x.text,'pi');text.lang='pi';
  if(x.kind==='part')stimulus.append(small('Word part to explain'));
  stimulus.append(text);
  if(x.kind==='form')stimulus.append(node('p',grammarLabel(x.tag),'ps-course-form-description'));
  task.append(stimulus);
 }
 const info=node('div','','ps-course-explanation');
 info.append(p(x.variants?.join(' / ')||x.answer));
 if(x.kind==='letter')info.append(p('A line above a, i or u marks a long vowel. An h after a stop marks a release of breath.'),a('Alphabet & pronunciation guide','/pali/alphabet.html'));
 if(x.kind==='word'){
  const ex=x.guideContext&&x.l?x.l:scope&&line?.tokens.some(t=>db.rank(t)===x.r)?line:db.samples.get(norm(x.text))?.[0];
  if(x.guideContext)info.append(p(x.t.text+' · '+x.guideContext+' in this passage'));
  if(ex)info.append(p(ex.pi),p(ex.en),a(ex.ref.toUpperCase(),ex.url||'https://suttacentral.net/'+ex.ref));
 }
 if(x.kind==='form'){
  info.append(p(formHelp(x.tag)),p('More than one spelling may be possible. Accepted forms are listed above.'),a('Inflection dataset and licence','/pali/inflections/DATA-LICENSE.txt'));
  if(x.l&&x.t)info.append(markedSentence(x.l,x.t),a(label(x.l),x.l.url));
  const table=node('details');table.append(node('summary','Compare other forms'));
  for(const [tag,forms] of x.cells)table.append(p(grammarLabel(tag)+' · '+forms.join(', ')));
  info.append(table);
 }
 if(x.kind==='part')info.append(p(x.gloss),p(x.t.text+' · '+x.t.context[0].meaning),p(x.l.en));
 if(x.kind==='meaning')info.append(p(x.t.context[0].lemma+' · '+x.t.context[0].grammar),p(x.l.en));
 if(x.kind==='grammar'){
   info.append(p(x.t.context[0].lemma+' · '+x.t.context[0].meaning),p(x.l.en));
   if(x.l.lesson)info.append(p(x.l.lesson));
 }
 let next;const completionId=newPracticeEventId();
 const callbacks={
  onStudy:()=>{log(x.id,'study',guidedPracticeReturn?'Course word bank':scope?'Focused practice':'Guided course');status.textContent='This skill: '+skillLabel(x)},
  onSubmit:({correct,assisted})=>{
   // A saved or already open question must respect a newer shared result.
   ledger=historyFor(uid,practiceNow());
   const spacing=normalizeReviewSpacing(ledger.get(x.id)?.reviewSpacing);
   if(spacing&&!reviewReady(spacing,practiceClock)){
    courseNotice={text:'This skill will be ready '+reviewWaitText(spacing,practiceClock)+'. Practise another skill while it waits.'};
    focusItem=null;render();return {message:courseNotice.text,nextLabel:'Choose another exercise'};
   }
   const sourceName=guidedPracticeReturn?'Course word bank':scope?'Focused practice':'Guided course';
   // Typed production and its recognition credit are one completed exercise.
   const result=recordPracticeAssessment({uid,item:x,outcome:{correct,assisted},source:sourceName,ledger,activity:practiceActivity,eventId:completionId});
   practiceClock=result.context;
   status.textContent='This skill: '+skillLabel(x);topicProgress.replaceChildren(progress(scope||x.group.items));
   details.querySelector('.bar')?.replaceWith(progress(plan.all));
   next=nextCourseItem(pool,skill,state.courseDeferred,x.id);
   return {message:assisted?'Recorded as study. Practise again without help to build mastery.':correct?'Unaided answer recorded. This skill: '+skillLabel(x)+'.':'Review the accepted answer, then try again.',nextLabel:next?'Next exercise':readingReturn?'Finish and return to reading':guidedPracticeReturn==='lesson'?'Return to chapter':guidedPracticeReturn==='course'?'Return to course':'Finish'};
  },
  onContinue:()=>{
   if(!next&&readingReturn)location.hash='read';
   else if(!next&&guidedPracticeReturn)location.hash=guidedPracticeReturn;
   else{go(next,scope);focusCourseTask()}
  }
 };
 if(x.kind==='form'&&x.mode==='type'){
  section.append(createTypedInflectionExercise({item:x,explanation:info,...callbacks}),footer);return;
 }
 let wrong=x.kind==='form'?x.cells.flatMap(c=>c[1]).filter(v=>!x.variants.includes(v)):x.group.items.map(v=>v.answer).filter(v=>v!==x.answer);
 if(x.kind==='meaning'){
  const sameForm=new Set(x.group.items.filter(v=>norm(v.text)===norm(x.text)).map(v=>norm(v.answer)));
  wrong=wrong.filter(v=>!sameForm.has(norm(v)));
 }
 wrong=shuffle([...new Set(wrong)]).slice(0,3);
 section.append(createAnswerExercise({choices:shuffle([...wrong,x.answer]),answer:x.answer,explanation:info,answerLanguage:x.kind==='form'?'pi':undefined,...callbacks}),footer);
}
function selectedCourseLessons(){return trackLessons(allGuidedLessons,activeTrack(state))}
function courseRecommendation(){return recommendedLesson(selectedCourseLessons(),state.lessonSessions,state.lessonHistory,state.lessonId,state.lessonSkipped)}
function courseProgress(){return lessonCourseProgress(selectedCourseLessons(),state.lessonSessions,state.lessonHistory,state.lessonSkipped)}
function currentLesson(){return selectedCourseLessons().find(item=>item.id===state.lessonId)||courseRecommendation()||selectedCourseLessons()[0]}
function currentLessonSession(lesson=currentLesson()){return lesson?normalizeLessonSession(lesson,state.lessonSessions?.[lesson.id]):null}
function saveLessonSession(session,id=currentLesson().id){
 state.lessonSkipped=restoreLesson(state.lessonSkipped,id);
 if(lessonNotice?.id===id)lessonNotice=null;
 state.lessonId=id;state.lessonSessions??={};state.lessonSessions[id]=session;return save();
}
function renderLesson(){
 render();const target=$('lesson-heading')||$('course-question')||headline;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView?.({block:'start'});
}
function beginLesson(id=currentLesson().id,startPractice=false){
 const lesson=selectedCourseLessons().find(item=>item.id===id);if(!lesson)return;
 state.lessonSkipped=restoreLesson(state.lessonSkipped,id);
 const previous=currentLessonSession(lesson);
 if(previous){state.lessonHistory??={};state.lessonHistory[lesson.id]??=[];state.lessonHistory[lesson.id].push(previous)}
 const session=startLessonSession(lesson);
 saveLessonSession(startPractice?lessonQuestion(session):session,lesson.id);
 if(tab==='lesson')renderLesson();else location.hash='lesson';
}
// Internal lesson navigation keeps the live profile in memory if storage is
// unavailable; save() leaves its visible warning in place. Save and leave,
// which explicitly promises persistence, only exits after a successful save.
function openLesson(id,start=false){
 const lesson=selectedCourseLessons().find(item=>item.id===id);if(!lesson)return;
 state.lessonSkipped=restoreLesson(state.lessonSkipped,id);
 if(start&&!currentLessonSession(lesson)){beginLesson(id);return}
 state.lessonId=id;save();
 if(tab==='lesson')renderLesson();else location.hash='lesson';
}
function launchChapterReview(id){
 const row=courseProgress().find(item=>item.lesson.id===id);
 if(!row||row.skipped||row.session?.phase!=='complete')return;
 const session=openChapterReview(row.lesson,row.session,practiceNow());
 saveLessonSession(session,id);
 if(tab==='lesson')renderLesson();else location.hash='lesson';
}
function restoreCourseUnit(id,open=false){
 state.lessonSkipped=restoreLesson(state.lessonSkipped,id);lessonNotice=null;state.lessonId=id;save();
 if(open)openLesson(id);else render();
}
function skipCourseUnit(id){
 const row=courseProgress().find(item=>item.lesson.id===id);if(!row||row.completed)return;
 state.lessonSkipped=skipLesson(selectedCourseLessons(),state.lessonSkipped,id);lessonNotice={id,title:row.lesson.shortTitle};save();
 if(tab==='lesson'){
  const next=followingLesson(selectedCourseLessons(),id,state.lessonSkipped);
  if(next){state.lessonId=next.id;save();renderLesson()}else location.hash='course';
 }else render();
}
function showLessonNotice(){
 if(!lessonNotice)return;
 const notice=node('div','','ps-lesson-notice'),id=lessonNotice.id;notice.role='status';
 notice.append(p('Skipped “'+lessonNotice.title+'”. Your answers are kept.'),btn('Undo',()=>restoreCourseUnit(id,tab==='lesson')));add(notice);
}
function launchGuidedSkills(items,origin,preferred){
 items=uniqueSkills(items);if(!items.length)return;
 if(origin==='lesson'&&!currentLessonSession())saveLessonSession(startLessonSession(currentLesson()),currentLesson().id);
 if(preferred)resumeCourse([preferred]);
 const next=preferred||nextCourseItem(items,skill,state.courseDeferred);
 guidedPracticeReturn=origin;courseNotice=null;go(next,items);
}
function wordBankFor(lesson){
 return createLessonWordBank({bank:guidedBanks.get(lesson.id),status:skill,statusLabel:skillLabel,grammarLabel,deferred:state.courseDeferred,isManual:item=>isManuallyMastered(ledger.get(item.id)),onUnmark:item=>{removeMasteryMarks([item]);renderLesson()},onPractice:(items,preferred)=>launchGuidedSkills(items,'lesson',preferred)});
}
function courseReviewItems(progress=lessonCourseProgress(allGuidedLessons,state.lessonSessions,state.lessonHistory,state.lessonSkipped)){return introducedSkills(progress,guidedBanks,item=>ledger.has(item.id)||Object.hasOwn(state.courseDeferred,item.id))}
function courseHelpContent(){
 const help=node('div','','ps-course-help-content');
 help.append(p('Read the chapter, then practise with early Buddhist texts. You can choose any level or unit.'),
  p('Core questions lead into writing, grammar, reconstruction and translation. Early reviews become ready after 3, 8 and 20 other completed exercises as unaided recall improves. Later reviews use 1, 3 and 7 days. A mistake or a completed answer with help returns after 2 other exercises.'),
  p('Completed chapter questions, grammar examples, vocabulary and forms share one practice count. Taking a break, opening help, editing a draft, continuing or reloading does not advance it. One written-form answer counts once even when it also credits recognition.'),
  p('Free translations, analyses and original Pāli responses are self-reviewed against source models. Their explicit Reviewed — continue confirmation counts as completed practice; they receive no automatic correctness score.'),
  p('Move on whenever you choose, or skip a unit and return later. Your answers are kept. Skipping does not count as completion.'),
  p('Open Review to find ready chapter questions, vocabulary, written forms and grammar. Check again after other practice, or return when a day-based review is due. Completed first rounds stay completed; chapter completion is separate from skill mastery.'),
  p('Your course and skill records are saved for the current profile in this browser.'));
 return help;
}
function course(){
 const lesson=courseRecommendation(),progress=courseProgress();
 const wordProgress=lessonCourseProgress(allGuidedLessons,state.lessonSessions,state.lessonHistory,state.lessonSkipped);
 const wordPool=buildAdaptiveWordPool(wordProgress,guidedBanks,item=>ledger.has(item.id)||Object.hasOwn(state.courseDeferred,item.id));
 const wordDeferred=state.courseDeferred;
 const assessWord=(item,outcome,at,eventId)=>{
  const result=recordPracticeAssessment({uid,item,outcome,source:'Adaptive vocabulary and forms',ledger,activity:practiceActivity,eventId,now:at});
  practiceClock=result.context;return result.saved;
 };
 const reviewPanel=createAdaptiveWordPanel({pool:wordPool,status:skill,ledger,deferred:wordDeferred,raw:state.adaptiveWordPractice,now:practiceNow,
  onChange:next=>{state.adaptiveWordPractice=next;return save()},onAssess:assessWord,onStudy:(item,at)=>recordSkillStudy({uid,item,source:'Adaptive vocabulary and forms',ledger,activity:practiceActivity,now:at}),
  onPostpone:(item,at)=>{Object.assign(wordDeferred,postponeCourseItems(wordDeferred,[item],typeof at==='object'?at.now:at));state.courseDeferred=wordDeferred;save()}});
 const adaptivePanel=createAdaptiveGrammarPanel({evidence:courseGrammarEvidence(allGuidedLessons,state.lessonSessions,state.lessonHistory,state.lessonSkipped),raw:state.adaptiveGrammar,now:practiceNow,onComplete:completePractice,onChange:next=>{state.adaptiveGrammar=next;save()}});
 const chapterPanel=createChapterReviewPanel({progress,onReview:launchChapterReview,now:practiceNow});
 showLessonNotice();
 const tracks=courseTracks.map(track=>({track,completed:lessonCourseProgress(trackLessons(allGuidedLessons,track),state.lessonSessions,state.lessonHistory,state.lessonSkipped).filter(row=>row.completed).length}));
 add(createCourseOverview({progress,lesson,reviewPanel,adaptivePanel,chapterPanel,courseHelp:courseHelpContent(),track:activeTrack(state),tracks,onTrack:id=>{lessonNotice=null;selectCourseTrack(state,id);save();render()},onChoose:id=>{lessonNotice=null;openLesson(id)},onContinue:()=>{if(lesson)openLesson(lesson.id,true)},onSkip:skipCourseUnit,onRestore:restoreCourseUnit}));
 syncCourseHomeSupport();
}
function lesson(){
 const current=currentLesson(),session=currentLessonSession();
 const history=(state.lessonHistory?.[current.id]||[]).map(entry=>normalizeLessonSession(current,entry)).filter(Boolean);
 showLessonNotice();
 const canSkip=!courseProgress().find(item=>item.lesson.id===current.id)?.completed;
 if(!session){
  add(createLessonOverview({lesson:current,session,history,wordBank:wordBankFor(current),onStart:()=>beginLesson(current.id,true),onResume:()=>openLesson(current.id),onSkip:canSkip?()=>skipCourseUnit(current.id):null}));return
 }
 const next=followingLesson(selectedCourseLessons(),current.id,state.lessonSkipped);
 add(createGuidedLesson({lesson:current,session,history,courseProgress:courseProgress(),nextLesson:next,wordBank:session.phase==='teach'||session.phase==='complete'&&!session.review?.active&&!session.extended?.active?wordBankFor(current):null,
  onSession:nextSession=>saveLessonSession(nextSession,current.id),onRender:renderLesson,now:practiceNow,onComplete:completePractice,
  onPause:()=>{if(save())location.hash='course'},onRestart:()=>beginLesson(current.id),onNext:()=>{if(next)openLesson(next.id,true)},onSkip:canSkip?()=>skipCourseUnit(current.id):null}));
}
function knowledge(){
 add(progress(plan.all),p('Select a section to see individual gaps. Search all sections by spelling, meaning or grammatical label.'));
 const input=node('input');input.type='search';input.placeholder='e.g. gacchati';input.value=filter;input.setAttribute('aria-label','Search all skills');
 const list=node('div'),bar=node('div','','bar');
 const chooser=select('Section',plan.groups.map((g,i)=>[i,g.name+' · '+g.items.filter(x=>skill(x)==='Mastered').length+'/'+g.items.length]),selectedGroup,v=>{selectedGroup=+v;input.value=filter='';page=0;display()});
 const toggle=btn('',()=>{onlyMissing=!onlyMissing;page=0;display()});
 bar.append(chooser,input,toggle);add(bar,list);
 function display(){
  toggle.textContent=onlyMissing?'Show all':'Show gaps only';
  const base=filter?plan.all.filter(x=>norm(x.text+' '+(x.answer||'')).includes(norm(filter))):plan.groups[selectedGroup].items;
  const items=onlyMissing?base.filter(x=>skill(x)!=='Mastered'):base;
  list.replaceChildren(progress(base),small(items.length+' results'));
  const marked=base.filter(x=>isManuallyMastered(ledger.get(x.id))),paused=deferredCourseItems(base,state.courseDeferred);
  if(marked.length||paused.length){
   const manage=node('details','','ps-knowledge-controls');
   manage.append(node('summary','Manage progress · '+marked.length+' self-assessed · '+paused.length+' postponed'),p('Applies to '+(filter?'the current search results.':plan.groups[selectedGroup].name+'.')));
   if(marked.length)manage.append(btn('Remove my mastery marks',()=>{removeMasteryMarks(marked);courseNotice=null;render()}));
   if(paused.length)manage.append(btn('Resume postponed skills',()=>{resumeCourse(paused);courseNotice=null;render()}));
   manage.append(p('Removing your own marks reveals the previous learning record. Earned results are kept.'));list.append(manage);
  }
  if(gap(items))list.append(btn('Practise gaps',()=>go(null,items)));
  for(const x of items.slice(page*25,page*25+25)){
    const row=node('div','','row'),history=ledger.get(x.id);
    const pausedItem=deferredCourseItems([x],state.courseDeferred).length;
    const historyText=[skillLabel(x),history?.source,history?.attempts?history.attempts+' assessed attempts':'',pausedItem?'Postponed':''].filter(Boolean).join(' · ');
    row.append(btn(x.text,()=>go(x,base)),small(historyText));
    if(isManuallyMastered(history))row.append(btn('Remove mastery mark',()=>{removeMasteryMarks([x]);courseNotice=null;render()}));
    if(pausedItem)row.append(btn('Resume',()=>{resumeCourse([x]);go(x,[x])}));
    list.append(row);
  }
  for(const [name,delta] of [['Previous',-1],['Next',1]])if((page+delta)*25>=0&&(page+delta)*25<items.length)list.append(btn(name,()=>{page+=delta;display();bar.scrollIntoView()}));
 }
 input.oninput=()=>{filter=input.value.trim();page=0;display()};display();
 const extra=[...ledger].filter(([k])=>!plan.byId.has(k));
 if(extra.length){
  const detail=node('details');detail.append(node('summary','Other recorded activities · '+extra.length));
  for(const [k,v] of extra.slice(-100))detail.append(p(k+' · '+stage(v,false,practiceClock)+' · '+v.source));
  add(detail);
 }
}
async function loadText(input){
 const requested=suttaPaths(input).ref;
 const {ref,pi,en}=suttaPaths(await resolveRef(requested).catch(()=>requested));
 const [root,translation]=await Promise.all([data(pi),data(en).catch(()=>({}))]);
 const result=segments(ref,root,translation);
 if(!result.length)throw Error('No numbered segments.');
 custom=result;lines=[...db.lines,...dhp,...custom];
 return result;
}
const mn19Title='Two kinds of thought';
function studio(){
 add(node('h3','Guided readings'),p('Begin with the opening of a discourse. Select a word for its role in the sentence, then practise a meaning or form.'));
 for(const [id,title] of [['mn19','MN 19 · '+mn19Title],['an5.57','AN 5.57 · Five reflections']]){
   const ls=guidedLines(id);
   add(btn(title,()=>{custom=ls;state.guided=true;lines=[...db.lines,...dhp,...custom];line=ls[0];state.line=line.id;save();location.hash='read'},'ps-choice'));
   if(id==='an5.57')add(small(ls.length+' reading units · All five reflections, the arising of the path and the closing verses. Includes the Pāli colophon. Working edition.'));
   if(id==='mn19')add(small(ls.filter(l=>l.en).length+' of 120 bilingual segments with contextual reading notes · Pāli colophon included · Working edition.'));
 }
 add(node('h3','Full discourses'),p('Open a discourse by reference or choose a passage already on EBS. You can start here without taking the course.'));
 const form=node('form'),input=node('input'),submit=node('button','Open discourse','primary'),msg=p('');
 input.placeholder='MN 19, AN 5.57, SN 22.59';input.required=true;input.setAttribute('aria-label','Discourse reference');
 form.append(input,submit);msg.role='status';
 form.onsubmit=async e=>{
  e.preventDefault();submit.disabled=true;msg.textContent='Fetching the text…';
  try{const ls=await loadText(input.value);if(tab==='studio'){state.guided=false;
   const wanted=suttaPaths(input.value).ref;
   choose(ls.find(l=>containsRef(l.id.slice(3).split(':')[0],wanted))||ls[0]);
   location.hash='read'}}
  catch{msg.textContent=input.value.toLowerCase().replace(/\s/g,'')==='an4.106'?'AN 4.106 has no Pāli body text in this edition.':'Could not load this reference. Check the number and connection.'}
  finally{submit.disabled=false}
 };
 add(form,msg,small('DN, MN, SN and AN · Pāli from the Mahāsaṅgīti edition, English by Bhikkhu Sujato where available. '),a('SuttaCentral Bilara data','https://github.com/suttacentral/bilara-data'),node('h3',label(line)),p(line.pi));
 const ls=line.id.startsWith('sc/')?custom:line.id.startsWith('dhp')?[line]:db.lines.filter(l=>l.id.split(':')[0]===line.id.split(':')[0]);
 const items=plan.forText(ls),unresolved=new Set(ls.flatMap(l=>l.tokens.filter(t=>vocabularyEligible(t)&&!db.rank(t)).map(t=>norm(t.text))));
 add(progress(items),p(ls.length+' segments · '+items.filter(x=>x.kind==='word').length+' linked headwords · '+unresolved.size+' distinct forms without a unique frequency card. Coverage counts linked skills only.'));
 if(line.id.startsWith('sc/'))add(small(ls.filter(l=>l.lesson).length+' segments with EBS reading notes. Other segments use dictionary candidates. A single match does not establish a contextual meaning.'));
 const parts=new Set(ls.flatMap(l=>l.tokens.flatMap(t=>plan.componentsOf(l,t).map(c=>c.item?.id))).filter(Boolean));
 const sets=[['Headwords','word'],['Component words','component'],['Word parts in context','part'],['Meanings in context','meaning'],['Inflections','form'],['Grammar in context','grammar'],['Word order','order']];
 const bar=node('div','','bar');
 for(const [title,kind] of sets){
  const subset=items.filter(x=>kind==='component'?parts.has(x.id):x.kind===kind);
  if(subset.length)bar.append(btn(title+' · '+subset.length,()=>go(null,subset)));
 }
 add(bar);
 add(p(''),a('Read this passage →','#read'));
 if(items.length)add(btn('Practise this text',()=>go(null,items),'primary'));
 add(node('h3','Open an EBS text'),select('EBS source',[['','Choose a text'],['dhp','Dhammapada'],...db.pc.map(g=>[g.id,g.title])],'',id=>{if(id)choose(id==='dhp'?dhp[0]:db.lines.find(x=>x.id.startsWith(id+':')))}));
}

const mini=matchMedia('(max-width:980px)');
const paper=$('paper'),rail=$('rail'),details=$('details'),headline=$('page-title');
let active=null,closing=false;
const cut=(s,n)=>s.length>n?s.slice(0,n)+'…':s;
function clearActiveWords(){
 document.querySelectorAll('.ps-word.active').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-pressed','false')});
}
function closeAnalysis(returnFocus=false){
 document.body.classList.remove('ps-selected');
 if(active){
  clearActiveWords();
  if(returnFocus){closing=true;active.focus({preventScroll:true});closing=false}
 }
 active=null;
 document.querySelectorAll('.rendering .matched').forEach(el=>el.classList.remove('matched'));
 details.replaceChildren(p('Select a Pāli word to see its meaning and grammatical form.'));
}
function titleFor(l){
 const names={mn19:[mn19Title,'MN 19 · Dvedhāvitakkasutta'], 'an5.57':['Subjects for Regular Reviewing','AN 5.57 · Abhiṇhapaccavekkhitabbaṭhānasutta']};
 if(l.id.startsWith('sc/'))return names[l.ref]||[l.ref.toUpperCase(),'Pāli text · SuttaCentral'];
 if(l.id.startsWith('dhp'))return ['Dhammapada','Verse '+l.ref.slice(3)];
 return [db.pc.find(p=>l.id.startsWith(p.id+':'))?.title||'Pericopes',l.ref.toUpperCase()];
}
function railTitle(text){
 const h=$('rail-head');h.replaceChildren(node('span',text,'ps-label'));
 if(tab==='read')h.append(action('close','Close word analysis',()=>closeAnalysis(true)));
}
// The wide overview and lesson use one contextual rail. Move the actual
// disclosures, not copies, so open states and controls survive focus/resize.
function courseSupportResources(){
 const resources=node('details','','ps-course-resource-links');resources.append(node('summary','More practice'),a('Skill practice','#practice'),a('My knowledge','#knowledge'),a('Sutta Reading','#studio'));
 return resources;
}
function syncCourseHomeSupport(){
 if(tab!=='course')return;
 const overview=app.querySelector('.ps-course-home'),mainTools=overview?.querySelector('.ps-course-tools'),slot=details.querySelector('.ps-course-home-support');
 if(!mainTools||!slot)return;
 const wide=!mini.matches&&!document.body.classList.contains('ps-focus');
 const destination=wide?slot:mainTools;
 for(const name of ['.ps-course-progress-detail','.ps-course-help']){
  const disclosure=overview.querySelector(name)||slot.querySelector(name);
  if(disclosure&&disclosure.parentElement!==destination)destination.append(disclosure);
 }
 rail.hidden=!wide;
}
mini.addEventListener('change',syncCourseHomeSupport);
new MutationObserver(syncCourseHomeSupport).observe(document.body,{attributes:true,attributeFilter:['class']});
function setupPage(){
 const isRead=tab==='read',trail=$('trail');
 document.body.dataset.view=['lesson','practice'].includes(tab)?'course':tab;
 document.body.dataset.courseView=tab;
 rail.hidden=tab==='course';
 document.body.classList.remove('ps-selected');
 active=null;details.replaceChildren();details.classList.toggle('ps-course-support',['course','lesson','practice'].includes(tab));rail.scrollTop=0;
 const [title,sub]=isRead?titleFor(line):[tab==='home'?'My Pāli Studies':tab==='lesson'?currentLesson().title:tools[tab],''];
 headline.textContent=title;$('subtitle').textContent=sub;document.title=title+' — Early Buddhism Studies';
 const names={mn:'Majjhima Nikāya',dn:'Dīgha Nikāya',an:'Aṅguttara Nikāya',sn:'Saṁyutta Nikāya'};
 trail.replaceChildren(a(isRead?'Sutta Reading':'Pāli Studies',isRead?'#studio':'/pali/'),node('span','/'),isRead?(names[line.ref.slice(0,2)]||'Reading trainer'):tools[tab]);
 railTitle(isRead?'Word analysis':'My studies');
 if(isRead){closeAnalysis();return}
 if(tab==='course'){
  railTitle('Course support');details.append(node('div','','ps-course-home-support'),courseSupportResources());return;
 }
 if(tab==='lesson'){
  const lesson=currentLesson();railTitle('Course support');
  details.append(node('h3','Your learning goal'),p(lesson?.goal||'Choose a unit from the course path to continue.'));
  if(lesson){const refs=node('details');refs.append(node('summary','Sources for this unit'));for(const item of lessonSources(lesson)){refs.append(a(item.label,item.url));if(item.note)refs.append(p(item.note));else refs.append(node('br'))}details.append(refs)}
  const method=node('details');method.append(node('summary','How the course works'),courseHelpContent());
  details.append(method,courseSupportResources());return
 }
 if(tab==='practice'){
  railTitle('Course support');
  details.append(node('h3','Course progress'),progress(plan.all),a('My knowledge','#knowledge'));
  const method=node('details');method.append(node('summary','How progress works'),p('The course revisits due items and fills individual gaps in order. Two unaided successes mark a skill as mastered until review.'),p('Choosing an option does not record an answer. Use Check answer when you are ready. Opening the answer and explanation makes that exercise a study round.'),p('Focused practice, chapter word banks and the full course share the same learning record. Writing a form correctly also records recognition; choosing a form does not certify written production.'));
  method.append(p('Use Skip or mark as mastered to move past one exercise or the current section. Continue later pauses it for 24 hours. A mastery mark is your own assessment, separate from tested answers; it lasts until removed or replaced by an assessed attempt. Manage recognition and vocabulary choices in My knowledge. Written form marks can also be removed in the chapter’s inflection table.'));
  const resources=node('details');resources.append(node('summary','Study tools'));
  for(const [name,url] of [['Alphabet & pronunciation','/pali/alphabet.html'],['Inflection practice','/pali/inflections/'],['Frequency flashcards','/pali/vocabulary/'],['Personal vocabulary','#words'],['Continue reading','#read']])resources.append(a(name,url),node('br'));
  details.append(method,resources);return
 }
 const counts=progress(plan.all);
 details.append(node('h3','Course progress'),counts,a('See knowledge gaps →','#knowledge'));
 const side=node('section');
 side.append(node('h3','Personal review'),p(due().length+' due · '+list().length+' saved'),a('Review words →','#words'));
 details.append(side);
 if(tab!=='listen'&&tab!=='translate'&&tab!=='build'){
  const last=node('section');last.append(node('h3','Continue reading'),small(label(line)),node('p',cut(line.pi,115),'side-pi'),a('Open passage →','#read'));details.append(last);
 }
 const links=node('section');links.append(node('h3','Resources'));
 for(const [name,url] of [['Alphabet & pronunciation','/pali/alphabet.html'],['Inflection practice','/pali/inflections/'],['Frequency flashcards','/pali/vocabulary/']])links.append(a(name,url),node('br'));
 details.append(links)
}
function home(){
 const start=node('section','','intro');
 const next=courseRecommendation(),session=currentLessonSession(next),continuing=session&&(session.phase!=='complete'||!!session.review?.active||!!session.extended?.active);
 const courseLink=a(continuing?'Continue lesson':'Guided course',continuing?'#lesson':'#course');
 if(continuing)courseLink.onclick=()=>{state.lessonId=next.id;save()};
 start.append(node('h2','Continue learning'),p(continuing?'Continue “'+next.shortTitle+'”'+(session.extended?.active?' in varied practice.':session.review?.active?' in focused practice.':session.phase==='teach'&&session.step===0?' with the chapter.':' at question '+(session.step+1)+' of '+next.steps.length+'.'):'Meet Pāli, build up its sounds and grammar, then read longer passages. Choose your level and skip familiar units.'),courseLink);
 const text=node('section','','intro');text.append(node('h2','Explore a text'),p('Read a discourse at your own pace. Practise its words, inflections and sentence structure as you go.'),a('Open Sutta Reading →','#studio'));
 const daily=node('section','','intro');daily.append(node('h2','Today’s reviews'),p(due().length?due().length+' words are ready for review.':'Your personal review queue is clear.'),a('Personal vocabulary →','#words'));
 const guided=guidedReviewSummary(courseReviewItems(),skill,state.courseDeferred);if(guided.review.length)daily.append(p(guided.review.length+' guided-course skills to revisit.'),a('Guided course review →','#course'));
 add(start,text,daily);
 const stats=node('div','','stats');
 for(const [v,k] of [[db.deck.filter((_,i)=>known(i+1)).length,'known headwords'],[db.mn.map(goal).filter(x=>x.pct>=90).length,'MN texts at 90%'],[Object.keys(state.done).length,'grammar topics tried']]){
  const box=node('div');box.append(node('span',v,'stat'),small(k));stats.append(box)
 }
 add(stats,a('Reading readiness →','#ready'));
 if(state.goal)add(p('Reading goal · '+state.goal.toUpperCase()));
 const sources=node('details');sources.append(node('summary','Study sources'),p(db.deck.length.toLocaleString()+' ranked headwords · '+db.pc.length+' recurring passages · '+db.exampleCount+' headwords with linked examples. Local analyses may be incomplete.'),a('Read about the method','/project-guide.html'));add(sources)
}
function label(l){if(l.id.startsWith("sc/"))return l.id.slice(3).toUpperCase();return l.id.startsWith('dhp')?'Dhammapada '+l.ref.slice(3):l.ref.toUpperCase()+' · '+db.pc.find(x=>l.id.startsWith(x.id+':'))?.title+' · '+(Number(l.id.split(':')[1])+1)}
function choose(l){if(l.id.startsWith('sc/'))state.guided=custom.length===guidedLines(l.ref).length;line=l;state.line=l.id;save();render()}
async function loadVerses(){
 if(!dhp)dhp=await verses();
 lines=[...db.lines,...dhp,...custom];
}
function controls(){
 const imported=line.id.startsWith("sc/"),verse=line.id.startsWith('dhp'),group=imported?'sc':verse?'dhp':line.id.split(':')[0];
 const groups=db.pc.map(x=>[x.id,x.title]);groups.unshift(['dhp','Dhammapada · 423 verses']);
 if(custom.length)groups.unshift(['sc',custom[0].ref.toUpperCase()]);
 const subset=imported?custom:verse?dhp:db.lines.filter(x=>x.id.startsWith(group+':'));
 const bar=node('div','','bar');
 bar.append(select('Text',groups,group,async id=>{
   if(id==='sc'){choose(custom[0]);return}
   if(id==='dhp'){try{await loadVerses();choose(dhp[0])}catch{$('error').textContent='Could not open the verse reader.'}}
   else choose(db.lines.find(x=>x.id.startsWith(id+':')));
 }),select('Passage',subset.map((x,i)=>[x.id,imported?label(x):(verse?'Verse ':'Part ')+(i+1)]),line.id,id=>choose(lines.find(x=>x.id===id))),
 btn('← Previous',()=>choose(subset[(subset.findIndex(l=>l.id===line.id)+subset.length-1)%subset.length])),
 btn('Next →',()=>choose(subset[(subset.findIndex(l=>l.id===line.id)+1)%subset.length])));
 if(tab==='read'){
  const [book,segment,prev,next]=Array.from(bar.children);
  const target=node('div','','segment-picker'),bookPicker=node('div','','text-picker');
  const current=line.id.startsWith('sc/')?line.id.split(':')[1]:String(subset.findIndex(l=>l.id===line.id)+1);
  target.append(node('span',current),icon('more'),segment);
  bookPicker.append(node('span','Change text'),icon('more'),book);
  bar.className='page-controls';
  bar.replaceChildren(target,bookPicker,action('prev','Previous passage',prev.onclick),action('next','Next passage',next.onclick));source.append(bar);return;
 }
 source.append(bar,a(label(line),line.url),' · ',small(imported||verse?(line.en?(line.translation==='ebs'?'EBS translation':'Bhikkhu Sujato · CC0'):'Pāli only'):'EBS study text'),a('Study this text','#studio'));
}
function formHelp(tag){
 const info={nom:'The nominative often marks the subject.',acc:'The accusative can mark an object or a time expression.',instr:'The instrumental can express means or agency.',dat:'The dative can mark the recipient.',abl:'The ablative can express a source or separation.',gen:'The genitive often links one noun to another, as in “of” or “belonging to”.',loc:'The locative often tells you where something happens.',voc:'The vocative signals direct address.',pr:'A present verb can describe a scene in a past narrative.',fut:'A future verb describes what will happen.',aor:'An aorist commonly presents an event in the past.',sg:'Singular refers to one.',pl:'Plural refers to more than one.','1st':'The speaker is included.','2nd':'The person addressed is the subject.','3rd':'The verb speaks about someone or something.'};
 return tag.split(' ').map(key=>info[key]).filter(Boolean).join(' ');
}
function showForms(t,box){
 const matches=plan.formsOf(t);
 if(!matches.length)return;
 const detail=node('details');
 detail.append(node('summary',matches.length===1?'Study this inflection':'Compare possible inflections ('+matches.length+')'));
 for(const item of matches){
  detail.append(node('h3',grammarLabel(item.tag)),p(formHelp(item.tag)),btn('Practise this form',()=>go(item,[item])));
 }
 const table=node('div');
 for(const [tag,variants] of matches[0].cells){
  const row=node('div','','row');row.append(small(grammarLabel(tag)+' · '),node(matches.some(x=>x.tag===tag)?'mark':'span',variants.join(' / ')));table.append(row);
 }
 detail.append(table);box.append(detail);
}
function appendComparison(box,review){
 if(!review?.comparison)return;
 const panel=node('details','','more-word');
 panel.append(node('summary','Compare early texts'),p(review.comparison));
 for(const [name,url] of review.sources){
  const citation=p('');citation.append(a(name,url));panel.append(citation);
 }
 box.append(panel);
}
async function inspect(t,box,visit=true){
 const turn=++request;
 const exact=db.rank(t);
 if(visit&&vocabularyEligible(t))log(exact?wordId(exact):'surface:'+norm(t.text),'seen',line.ref);
 if(visit&&grammarEligible(t))log(grammarId(t),'seen',line.ref);
 box.replaceChildren(node('h3',t.text));
 for(const c of t.context){
  box.append(p([c.lemma,c.meaning,c.grammar].filter(Boolean).join(' · ')));
  if(!c.componentGlosses?.length&&c.parts?.length>1&&c.parts.join(' + ')!==c.lemma)box.append(p('Components · '+c.parts.join(' + ')));
  if(c.tag&&!plan.formsOf(t).length)box.append(small('Contextual analysis only. The local inflection table does not cover this reading.'));
  if(c.variant)box.append(p('Before the quotation marker · '+c.variant));
  if(c.review){
   if(c.review.status==='open')box.append(small('Morphology unresolved. Read and practise the meaning, but do not treat a single parse as established.'));
   if(c.review.status==='abbreviation')box.append(small('Editorial abbreviation, not a vocabulary item.'));
   if(!c.review.comparison)for(const [name,url] of c.review.sources||[]){const citation=p('');citation.append(a(name,url));box.append(citation)}
  }
 }
 showForms(t,box);
 const ids=db.ranks(t);
 const analysisItem=plan.grammarItem(line,t);
 if(analysisItem)box.append(btn('Practise this analysis',()=>go(analysisItem,[analysisItem])));
 if(!ids.length&&vocabularyEligible(t))box.append(btn('Save this form',()=>{store(t,null);render()}));
 for(const r of ids){
   const [lemma,count,senses]=db.deck[r-1];
   const row=node('div','','row');
   row.append(node('b',lemma+' · #'+r),small(' · '+count.toLocaleString()+' occurrences'),p(senses.map(x=>x.join(' ')).join(' · ')),
   btn(state.items['r'+r]?'Saved':'Save for review',()=>{store(t,r);render()}),a('Practise card','/pali/vocabulary/?practice='+encodeURIComponent(lemma)));
   if(db.concepts[norm(lemma)])row.append(' · ',a('Concept study',db.concepts[norm(lemma)]));
   const examples=db.samples.get(norm(lemma))||[];
   if(examples.length){const d=node('details');d.append(node('summary','Examples ('+examples.length+')'));
   for(const e of examples)d.append(p(e.pi),p(e.en),a(e.ref.toUpperCase(),e.url||'https://suttacentral.net/'+e.ref));row.append(d)}
   row.append(btn('Practise meaning',()=>go(plan.byId.get(wordId(r)),[plan.byId.get(wordId(r))])));
   box.append(row);
 }
 box.append(a('Digital Pāḷi Dictionary ↗','https://dpdict.net/search_html?q='+encodeURIComponent(t.text)));
 try{const parsed=await lookup(t.text);if(turn!==request)return;
 if(!t.context.length)for(const [lemma,e] of Object.entries(parsed))for(const analysis of e.analyses)box.append(p('Possible form · '+lemma+' · '+analysis.grammar.join(' / ')));
 if(!ids.length&&!t.context.length)box.append(p('No confirmed local headword for this spelling.'))}catch{box.append(p('Dictionary temporarily unavailable.'))}
}
// Zero-based English word positions, scoped to a single translation.
const alignment={
 'five-daily-reflections:0':[[0,1,2,3,4],[7],[5,6]],
 'five-daily-reflections:1':[[0,1,2,3,4],[7],[5,6]],
 'five-daily-reflections:2':[[0,1,2,3,4],[7],[5,6]],
 dhp1:{manasā:[12,14],ce:[11],paduṭṭhena:[13]}
};
function compactTable(t,box,item){
 const tag=item?.tag?.match(/^(pr|fut|aor|imp|opt) ([123](?:st|nd|rd)) (sg|pl)$/);
 if(!tag)return;
 const table=node('table','','paradigm'),head=node('tr');
 for(const k of ['','Singular','Plural'])head.append(node('th',k));table.append(head);
 for(const person of ['3rd','2nd','1st']){
  const tr=node('tr');tr.append(node('th',person));
  for(const num of ['sg','pl']){
   const key=tag[1]+' '+person+' '+num,values=item.cells.find(([k])=>k===key)?.[1]||[];
   const td=node('td');
   const form=key===item.tag?values.find(v=>norm(v)===norm(t.context[0]?.variant||t.text)):values[0];
   td.append(node(key===item.tag?'mark':'span',form||'—'));tr.append(td)
  }
  table.append(tr)
 }
 const section=node('details','','tense');section.open=!mini.matches;
 section.append(node('summary',tag[1]==='pr'?'Present tense':tag[1]==='fut'?'Future tense':grammarLabel(tag[1])),table);box.append(section)
}
function explainRendering(box,unit,indices){
 const hint=translationHint(line,unit);
 if(!hint){
  if(!indices.length)box.append(small(line.alignment?'No separate English words for this expression.':'No verified alignment for this '+(unit.phrase?'expression':'token')+'.'));
  return;
 }
 box.append(p(hint.note));
 const passage=notes[hint.compare];
 if(!passage)return;
 const panel=node('details','','more-word'),pi=node('p',passage.pi);
 pi.lang='pi';
 const label=hint.compare.replace('an5.57:', 'AN 5.57:');
 panel.append(node('summary','Compare '+label),pi,p(passage.en),
  small('Bhikkhu Sujato · SuttaCentral'),p(''));
 panel.lastElementChild.append(a('Read '+label,'?reading='+hint.compare+'#read'));
 box.append(panel);
}
function analysis(t,indices,recordVisit=true){
 const box=details,c=t.context[0],r=db.rank(t),row=r&&db.deck[r-1],items=plan.formsOf(t),item=items.length===1?items[0]:null;
 const deep=node('details','','more-word'),inner=node('div');
 deep.append(node('summary','Word details & examples'),inner);
 box.replaceChildren(node('h2',t.text,'selected-word'));
 const gloss=row?.[2].map(x=>x[1]).join(' · ').replace(/; /g,', ');
 const meaning=c?.meaning||gloss;
 if(meaning)box.append(node('p',meaning,'gloss'));
 const dl=node('dl'),field=(k,v)=>{if(v)dl.append(node('dt',k),node('dd',v))};
 if(c?.lemma&&norm(c.lemma)!==norm(t.text))field('Lemma',c.lemma);
 else if(!c&&row&&norm(row[0])!==norm(t.text))field('Lemma',row[0]);
 if(c?.tag){
  const labels={masc:'Gender',fem:'Gender',nt:'Gender',sg:'Number',pl:'Number','1st':'Person','2nd':'Person','3rd':'Person',pr:'Tense',fut:'Tense',aor:'Tense',imp:'Mood',opt:'Mood'};
  for(const k of c.tag.split(' ')){
   const v=({'1st':'First','2nd':'Second','3rd':'Third'})[k]||grammarLabel(k);
   field(labels[k]||'Case',v.charAt(0).toUpperCase()+v.slice(1))
  }
  field('Grammar in context',c.grammar);
 }else if(c)field('Grammar',c.grammar);
 else if(item)field('Possible form',grammarLabel(item.tag));
 else if(items.length>1)field('Possible forms',items.length+' readings');
 if(!c&&!row)field('Reading','No unique match. See word details.');
 if(dl.children.length)box.append(dl);
 if(c?.review?.status==='open')box.append(small('Morphology open · not a scored grammar question.'));
 if(c?.review?.status==='abbreviation')box.append(small('Abbreviated source wording · not a vocabulary item.'));
 const actions=node('div','','word-actions'),id=r?'r'+r:'w:'+norm(t.text);
 const saveWord=btn('',()=>{store(t,r);saved()},'primary');
 function saved(){saveWord.textContent=state.items[id]?'Saved':'Save word';saveWord.disabled=!!state.items[id];if(!saveWord.disabled)saveWord.prepend(icon('plus'))}
 saved();if(vocabularyEligible(t))actions.append(saveWord);
 const meaningItem=plan.contextualItem(line,t);
 if(meaningItem&&recordVisit)log(meaningItem.id,'seen',line.ref);
 const exercise=meaningItem||(r?plan.byId.get(wordId(r)):plan.grammarItem(line,t));
 if(exercise)actions.append(btn(meaningItem?'Practise meaning →':'Practise →',()=>go(exercise,[exercise]),'ps-text'));
 if(!r&&db.ranks(t).length>1)actions.append(btn('Compare readings',()=>{deep.open=true;deep.scrollIntoView({block:'nearest'})},'ps-text'));
 box.append(actions);
 appendComparison(box,c?.review);
 const parts=plan.componentsOf(line,t);
 if(parts.length){
  const panel=node('details','','more-word'),list=node('ul');
  panel.append(node('summary','Word components'),list);
  for(const {gloss,item,practice} of parts){
   const li=node('li',gloss);
   if(practice)li.append(node('br'),btn('Practise '+practice.text+' in context →',()=>go(practice,[practice]),'ps-text'),small(' · '+skill(practice)));
   if(item)li.append(node('br'),btn('Practise '+item.text+' →',()=>go(item,[item]),'ps-text'),small(' · '+skill(item)));
   list.append(li);
  }
  panel.append(small('Headwords, parts in context and the whole expression have separate learning records.'));
  box.append(panel);
 }
 compactTable(t,box,item);
 explainRendering(box,t,indices);
 const matches=comparisons(t,line);
 if(matches)box.append(matches);
 if(vocabularyEligible(t)){
  box.append(nikayaPanel(t.text));
  const forms=observedPanel(t);
  if(forms)box.append(forms);
 }
 box.append(deep);rail.scrollTop=0;
 inspect(t,inner,recordVisit)
}
function phraseAnalysis(unit,indices,visit){
 const {phrase,members}=unit,box=details;
 ++request;
 if(visit){
  const seen=new Set(members.filter(vocabularyEligible).map(t=>db.rank(t)?wordId(db.rank(t)):'surface:'+norm(t.text)));
  for(const id of seen)log(id,'seen',line.ref);
 }
 box.replaceChildren(node('h2',unit.text,'selected-word'),node('p',phrase.meaning,'gloss'));
 const dl=node('dl');
 dl.append(node('dt','Grammar'),node('dd',phrase.grammar));
 box.append(dl);
 explainRendering(box,unit,indices);
 for(const t of members)appendComparison(box,t.context[0]?.review);
 const components=node('details','','more-word'),inner=node('div');
 components.append(node('summary','Individual words'),inner);
 const unique=[...new Map(members.map(t=>[norm(t.text),t])).values()];
 for(const t of unique){
  const c=t.context[0],r=db.rank(t);
  inner.append(node('h3',t.text),p([c?.lemma,c?.meaning,c?.grammar].filter(Boolean).join(' · ')));
  inner.append(a('Digital Pāḷi Dictionary ↗','https://dpdict.net/search_html?q='+encodeURIComponent(t.text)));
  const savePart=btn('Save individual word',()=>{store(t,r);savePart.textContent='Saved';savePart.disabled=true});
  if(state.items[r?'r'+r:'w:'+norm(t.text)]){savePart.textContent='Saved';savePart.disabled=true}
  if(vocabularyEligible(t))inner.append(savePart);
 }
 box.append(components);rail.scrollTop=0;
}
function reader(){
 const pi=node('div','','pi passage'),en=node('p','','rendering'),spans=[];
 // Published English remains selectable for reading; never silently replace an
 // unavailable EBS translation. Prepared guided lessons retain their prompts.
 const comparisonOnly=!!line.en&&line.translation!=='ebs'&&(line.id.startsWith('dhp')||(line.id.startsWith('sc/')&&!state.guided));
 en.hidden=comparisonOnly;
 pi.lang='pi';let end=0;
 for(const m of line.en.matchAll(/[\p{L}\p{M}]+/gu)){
  const s=node('span',m[0]);spans.push(s);en.append(line.en.slice(end,m.index),s);end=m.index+m[0].length
 }
 en.append(line.en.slice(end));end=0;
 const buttons=[],byIndex=new Map(),groups=new Map();
 let selection=null;
 for(const unit of readerUnits(line))if(unit.phrase)for(const member of unit.members)groups.set(member.j,unit);
 for(const t of line.tokens){
  const group=groups.get(t.j),wordStatus=status(t);
  const b=btn(t.text,()=>show('click'),'ps-word '+wordStatus);
  b.setAttribute('aria-label',t.text+(group?' · part of '+group.text:' · '+wordStatus));
  b.setAttribute('aria-pressed','false');b.setAttribute('aria-controls','rail');
  byIndex.set(t.j,b);
  function show(kind='preview'){
   if(closing)return;
   if(!active)selection=null;
   const next=selectReadingUnit(selection,t.j,group?.j??null,kind);
   // Moving within an already selected expression must not turn a hover into a click.
   if(next===selection&&active)return;
   selection=next;
   const unit=next.mode==='phrase'?group:t;
   clearActiveWords();active=b;
   for(const member of unit.members||[unit]){
    const el=byIndex.get(member.j);el?.classList.add('active');el?.setAttribute('aria-pressed','true');
   }
   const map=line.alignment||alignment[line.id],indices=unitAlignment(unit,map);
   spans.forEach((s,i)=>s.classList.toggle('matched',indices.includes(i)));
   document.body.classList.add('ps-selected');
   if(unit.phrase){
    phraseAnalysis(unit,indices,kind==='click');
    details.insertBefore(small('Click or tap the same word again to switch between the expression and the individual word.'),details.lastElementChild);
    const toggle=btn('Study '+t.text+' alone',()=>show('individual'),'ps-text');
    details.insertBefore(toggle,details.lastElementChild);
   }else{
    analysis(t,indices,kind==='click');
    if(group)details.insertBefore(btn('Show expression: '+group.text,()=>show('phrase'),'ps-text'),details.lastElementChild);
   }
   if(mini.matches&&b.getBoundingClientRect().bottom>rail.getBoundingClientRect().top-10){
    window.scrollBy(0,b.getBoundingClientRect().bottom-rail.getBoundingClientRect().top+24)
   }
  }
  b.onfocus=()=>{if(b.matches(':focus-visible'))show()};
  // Crossing another word en route to the rail must not replace a click.
  b.onpointerenter=e=>{
   if(e.pointerType==='mouse'&&!mini.matches&&!(active&&selection?.clicked))show();
  };
  const at=line.pi.indexOf(t.text,end);if(at<0)continue;
  pi.append(line.pi.slice(end,at),b);end=at+t.text.length;buttons.push([t,show])
 }
 // Keep punctuation beside the final word even when buttons wrap on small screens.
 const tail=line.pi.slice(end);
 if(pi.lastElementChild && /^[.,!?…’”"।]+$/u.test(tail)){
  const word=pi.lastElementChild,group=node('span','','wl-tail');
  word.replaceWith(group);group.append(word,tail);
 }else pi.append(tail);
 const bar=node('div','','reader-tools'),settings=node('details','','reading-settings'),opts=node('div','','bar');
 const listen=action('speaker','Listen',()=>{location.hash='listen'},'Listen');
 const translation=action('translate',comparisonOnly?'Show or hide published comparison translation':'Toggle English',()=>{en.hidden=!en.hidden;refreshCredit()},comparisonOnly?'Compare translation':'Translation');
 function refreshCredit(){
  translation.setAttribute('aria-pressed',String(!en.hidden));
  if(comparisonOnly)credit.textContent=en.hidden?'EBS translation pending · Pāli source':'Comparison only · Bhikkhu Sujato · SuttaCentral';
 }
 const focus=action('focus','Focus mode',focusMode,'Focus');focus.dataset.focusMode='';focus.setAttribute('aria-pressed',String(document.body.classList.contains('ps-focus')));
 const menu=action('options','Reading settings',()=>{settings.open=!settings.open;menu.setAttribute('aria-expanded',String(settings.open))});
 bar.append(listen,translation,focus,menu);
 const missing=line.tokens.filter(t=>vocabularyEligible(t)&&!['known','learning'].includes(status(t)));
 const learn=btn('Save new words ('+new Set(missing.map(t=>db.rank(t)||norm(t.text))).size+')',()=>{missing.forEach(t=>store(t));location.hash='words'});
 learn.disabled=!missing.length;
 pi.classList.toggle('show-status',!!state.colours);
 const legend=node('p','','legend');legend.hidden=!state.colours;
 for(const k of ['known','learning','new','unknown'])legend.append(node('span',k==='unknown'?'Unresolved':k,k),'  ');
 opts.append(btn('Toggle Pāli',()=>{pi.hidden=!pi.hidden;closeAnalysis()}),btn('Word colours',()=>{state.colours=pi.classList.toggle('show-status');legend.hidden=!state.colours;save()}),learn,a('Translation practice','#translate'));
 settings.append(node('summary','Reading settings'),opts,legend);
 const credit=a(line.id.startsWith('sc/')||line.id.startsWith('dhp')?(line.en?(line.translation==='ebs'?'EBS translation':'Bhikkhu Sujato · SuttaCentral'):'Pāli · SuttaCentral'):'EBS · '+label(line),line.url);credit.className='credit';
 refreshCredit();
 add(pi,en,credit,bar,settings);
 const note=node('section','','reading-note');
 if(line.lesson)note.append(node('h2','How to read this sentence'),p(line.lesson));
 const items=plan.forText([line]).filter(x=>x.kind==='grammar'||x.kind==='form');
 if(items.length)note.append(btn('Practise this sentence →',()=>go(null,items),'ps-text'));
 else note.append(a('Build this sentence →','#build'));
 add(note);
 captureReading=()=>({
  line,selection:active&&selection?{...selection}:null,
  hideEnglish:en.hidden,hidePali:pi.hidden
 });
 const resume=readingReturn;
 readingReturn=null;
 if(resume?.line===line){
  pi.hidden=resume.hidePali;
  en.hidden=resume.hideEnglish;
  refreshCredit();
  const chosen=resume.selection;
  if(chosen&&!pi.hidden){
   const hit=buttons.find(([t])=>t.j===chosen.index);
   if(hit){
    hit[1](chosen.mode==='phrase'?'phrase':'individual');
    const button=byIndex.get(chosen.index);
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest'});
   }
  }
  return;
 }
 const term=norm(params.get('term')||'');
 const fromIndex=line.id==='sc/'+params.get('segment')&&line.ref===(params.get('nikaya')||'mn'+params.get('mn'));
 const example=(fromIndex||params.get('example')===line.id)&&params.has('at')?Number(params.get('at')):-1;
 const occurrence=buttons.find(([t])=>t.j===example);
 if(occurrence&&(!fromIndex||norm(occurrence[0].text)===params.get('form'))){occurrence[1]('individual');return}
 const target=term&&buttons.find(([t])=>norm(t.text)===term||norm(groups.get(t.j)?.text||'')===term);
 if(target)target[1]('preview');
 else if(!mini.matches&&buttons.length)(buttons.find(([t])=>t.context?.[0]?.tag?.startsWith('pr '))||buttons[0])[1]('preview');
}
function vocabulary(){
 const form=node('form'),input=node('input'),box=node('aside');
 input.placeholder='Pāli form or headword';input.value=search;input.required=true;input.setAttribute('aria-label','Look up a Pāli word');
 const run=()=>{
   search=input.value.trim();
   const token={text:search,context:[]};
   if(search){
    inspect(token,box,false);
    const forms=observedPanel(token);
    if(forms)box.insertBefore(forms,box.firstChild.nextSibling);
    const matches=comparisons(token,null);
    if(matches)box.insertBefore(matches,box.firstChild.nextSibling);
    if(words(search)[0]===search&&norm(search)!=='pe')box.insertBefore(nikayaPanel(search),box.firstChild.nextSibling);
   }
 };
 form.onsubmit=e=>{e.preventDefault();run()};form.append(input,node('button','Look up'));
 add(form,box);if(search)run();
 add(node('h2','Personal review · '+due().length+' due'));
 const next=due()[0];
 if(next){
   const [id,x]=next,answer=node('div'),l=lines.find(l=>l.id===x.line);
   const reveal=btn('Show answer',()=>{answer.hidden=false;reveal.hidden=true});
   answer.hidden=true;answer.append(p(x.gloss||'Check the dictionary before grading.'),a('Dictionary','https://dpdict.net/search_html?q='+encodeURIComponent(x.text)));
   if(l)answer.append(p(l.pi),p(l.en),a(label(l),l.url));
   let graded=false;
   function grade(ok){if(graded)return;graded=true;log(x.r?wordId(x.r):'surface:'+norm(x.text),ok?'pass':'miss','Personal review');x.step=ok?Math.min(7,x.step+1):0;x.due=Date.now()+(ok?[0,1,3,7,14,30,60,120][x.step]*86400000:60000);save();render()}
   answer.append(p(''),btn('Again · 1 min',()=>grade(false)),btn('Remembered',()=>grade(true),'primary'));
   add(node('div',x.text,'pi'),reveal,answer);
 }else add(p('No reviews due. Save words from a passage or a reading goal.'));
 add(node('h2','My list · '+list().length),small('Two successful personal reviews count as known here. Frequency flashcards keep their own history.'));
 for(const [id,x] of list()){
   const row=node('div','','row');row.append(btn(x.text,()=>{input.value=x.text;run();input.focus()}),small(' Next · '+new Date(x.due).toLocaleString()),btn('Remove',()=>{delete state.items[id];save();render()}));add(row);
 }
}
function readiness(){
 add(p('Share of word occurrences covered by known headwords. Unmatched occurrences stay in the denominator. The 90% marker is a study target, not a comprehension test.'));
 const goals=db.mn.map(goal).sort((a,b)=>b.pct-a.pct||Number(a.id.slice(2))-Number(b.id.slice(2)));
 const selected=goals.find(d=>d.id===state.goal)||goals[0];
 add(select('Majjhima Nikāya goal',goals.map(d=>[d.id,d.id.toUpperCase()+' · '+d.pct.toFixed(1)+'%']),selected.id,id=>{state.goal=id;save();render()}),
 node('h3',selected.id.toUpperCase()+' · '+selected.pct.toFixed(1)+'%'),
 p(selected.missing.length+' missing ranked headwords · '+selected.tokens+' occurrences in the text.'));
 const pack=btn('Save all missing words',()=>{for(const [r] of selected.missing)store({},r,null,false);state.goal=selected.id;save();location.hash='words'});
 pack.disabled=!selected.missing.length;
 add(pack,a('Study in frequency deck','/pali/vocabulary/?mn='+selected.id+'#mnPanel'),' · ',a('Read on SuttaCentral','https://suttacentral.net/'+selected.id+'/pli/ms'));
 for(const [r,n] of selected.missing){
   const row=node('div','','row');row.append(btn(db.deck[r-1][0],()=>{search=db.deck[r-1][0];location.hash='words'}),small(n+' occurrences'),btn(state.items['r'+r]?'Saved':'Save',()=>{store({},r,null);render()}));add(row);
 }
}
const shuffle=items=>{const out=items.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out};
function grammar(){
 const lessons=[
 ['Nouns and case','Case endings help identify a word’s role. Compare the nominative (often the subject) with the accusative (often the object).',/nom\b|acc\b|gen\b|voc\b|loc\b|instr\b|abl\b|dat\b|nominative|accusative/i],
 ['Pronouns','A pronoun can stand in for a noun. Look for its person, number and case.',/pronoun|pron\b|demonstrative/i],
 ['Verbs','Look for person and number, then tense or mood. A first-person ending can supply the subject “I” or “we”.',/present|future|imperative|aorist|optative/i],
 ['Participles','Participles carry verbal meaning and can agree with a noun. Look for case, number and gender.',/participle|pp\b/i],
 ['Compounds','Read the components together. The final member often determines how the whole expression inflects.',/compound/i],
 ['Sandhi','Sounds may change where words meet. Compare the joined form with the separate components.',/sandhi|contraction|elision/i],
 ['Word order','Use grammatical endings and the source passage to reconstruct the attested order.',null]];
 const i=state.lesson||0,[name,tip,re]=lessons[i];
 add(select('Grammar lesson',lessons.map(([n],j)=>[j,(state.done[j]?'✓ ':'')+n]),i,j=>{state.lesson=+j;save();render()}),p(tip));
 if(!re){builder(i);return}
 const candidates=[line,...(line.id.startsWith('sc/')?custom:[]).filter(l=>l.id!==line.id),...db.lines.filter(l=>l.id!==line.id)].flatMap(l=>l.tokens.filter(t=>grammarEligible(t)&&re.test(t.context[0].grammar)).map(t=>[l,t]));
 if(!candidates.length){add(a('Explore forms','/pali/inflections/'));return}
 const key=line.id+':'+i;const [l,t]=candidates[(state.q?.[key]||0)%candidates.length],c=t.context[0];
 add(a(label(l),l.url),markedSentence(l,t),p('Which analysis is given for “'+t.text+'” in this passage?'));
 const answers=node('div','','ps-answers'),feedback=p('');feedback.role='status';
 const options=[...new Set(candidates.map(([,x])=>x.context[0].grammar))].filter(x=>x!==c.grammar);
 let attempted=false;
 for(const answer of shuffle([c.grammar,...shuffle(options).slice(0,2)]))answers.append(btn(answer,()=>{
 if(!attempted)log(grammarId(t),answer===c.grammar?'pass':'miss',l.ref+' · grammar');
 attempted=true;
 if(answer!==c.grammar){feedback.textContent='Try another reading in this context.';return}
 state.done[i]=true;save();answers.replaceChildren(p(c.lemma+' · '+c.meaning+' · '+c.grammar),p(l.lesson||l.en),btn('Another example',()=>{state.q??={};state.q[key]=(state.q[key]||0)+1;save();render()}));feedback.textContent='Correct.'}));
 add(answers,feedback);
}
function builder(lesson){
 if(!orderEligible(line)){add(p('This passage has no verified full English prompt for scored reconstruction. You can still study the original wording.'),p(line.pi),p(line.en),a('Return to reading','#read'));return}
 let attempted=false;
 const target=line.tokens.map(t=>t.text),tray=node('div','','tiles'),output=node('div','','pi tiles'),result=p(''),chosen=[];
 add(p(line.en),p('Reconstruct the word order in the source. Tap a chosen word to return it.'),output,tray,result);
 const tiles=shuffle(target).map(w=>btn(w,()=>{}));
 function redraw(){
   output.replaceChildren();result.textContent='';
   for(const tile of chosen)output.append(btn(tile.textContent,()=>{tile.disabled=false;chosen.splice(chosen.indexOf(tile),1);redraw()}));
   if(chosen.length===target.length){
     const ok=chosen.every((x,j)=>x.textContent===target[j]);
     result.textContent=ok?'Correct · '+line.pi:'The order differs from the source. Try again.';
     if(!attempted)log('order:'+line.id,ok?'pass':'miss','Sentence builder');
     attempted=true;
     if(ok)add(btn('Continue course',()=>go(nextCourseItem(scope||plan.all,skill,state.courseDeferred,'order:'+line.id),scope)));
     if(ok&&lesson!=null){state.done[lesson]=true;save()}
   }
 }
 for(const tile of tiles){tile.onclick=()=>{tile.disabled=true;chosen.push(tile);redraw()};tray.append(tile)}
 add(btn('Reset',()=>render()),btn('Show source',()=>{attempted=true;log('order:'+line.id,'study');result.textContent=line.pi}));
}
function translation(listen=false){
 if(!line.en&&!listen){add(p('No English rendering available for this segment.'));return}
 let checked=false;
 const scored=listen?!sourceAbbreviated(line):orderEligible(line);
 if(!scored)add(p('Compare your reading with the reference. This passage is available for practice without a translation score.'));
 const task=(listen?'listen:':state.reverse?'to-pali:':'to-english:')+line.id;
 const input=node('textarea'),result=p(''),controls=node('div'),target=state.reverse||listen?line.pi:line.en;
 input.rows=3;input.setAttribute('aria-label','Your answer');
 if(listen){
   const audio=node('audio');audio.controls=true;
   const file=node('input');file.type='file';file.accept='audio/*';file.setAttribute('aria-label','Recording for this passage');
   file.onchange=()=>{if(file.files[0]){if(track)URL.revokeObjectURL(track);track=URL.createObjectURL(file.files[0]);audio.src=track}};
   add(p('Choose a recording of this passage from your device. It stays local. Listen and write down what you hear.'),file,audio);
   if(window.speechSynthesis){
     const speak=()=>{
       speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(line.pi);
       u.lang='pi';u.rate=.75;
       u.onboundary=e=>{if(!live.hidden){const start=e.charIndex,end=start+(e.charLength||line.pi.slice(start).match(/^\S+/)?.[0]?.length||1);live.replaceChildren(line.pi.slice(0,start),node('mark',line.pi.slice(start,end)),line.pi.slice(end))}};
       u.onerror=()=>{if(tab==='listen')result.textContent='Speech stopped or unavailable. Try a local recording.'};
       speechSynthesis.speak(u);
     };
     const live=node('div',line.pi,'pi');live.hidden=true;
     add(p('Optional device speech may mispronounce Pāli. Highlighting depends on the voice.'),btn('Play slowly',speak),btn('Stop',()=>speechSynthesis.cancel()),btn('Follow text',()=>{checked=true;live.hidden=!live.hidden;log(task,'study')}),live);
   }
 }else{
   add(btn(state.reverse?'Switch to Pāli → English':'Switch to English → Pāli',()=>{state.reverse=!state.reverse;save();render()}),node('div',state.reverse?line.en:line.pi,'pi'));
   if(scored){
   const choices=shuffle([target,...shuffle(db.lines.map(l=>state.reverse?l.pi:l.en).filter(s=>s!==target)).slice(0,2)]);
   const pick=node('details');pick.append(node('summary','Multiple choice'));
   for(const c of choices)pick.append(btn(c,()=>{if(!checked)log('choice:'+task,c===target?'pass':'miss');checked=true;result.textContent=c===target?'Matches the study text.':'Try another option.'}));
   controls.append(pick);
   }
 }
 add(input,btn('Compare',()=>{
 const clean=s=>norm(words(s).join(' '));
 if(!checked)log(task,scored&&clean(input.value)===clean(target)?'pass':'study');
 checked=true;
 result.textContent=(clean(input.value)===clean(target)?'Matches the study text. ':'Compare with this rendering. Other translations may be valid. ')+target;
 }),controls,result);
}
function render(){
 practiceNow();
 window.speechSynthesis?.cancel();if(track){URL.revokeObjectURL(track);track=null}
 tab=location.hash.slice(1);if(!Object.hasOwn(tools,tab))tab='home';
 captureReading=null;
 if(!['read','practice','build'].includes(tab))readingReturn=null;
 if(tab!=='practice')guidedPracticeReturn=null;
 app.replaceChildren();source.replaceChildren();setupPage();
 window.scrollTo(0,0);
 if(tab!=='practice'&&tab!=='build'){scope=null;focusItem=null}
 if(!['home','ready','words','course','lesson','practice','studio','knowledge'].includes(tab))controls();

 ({home,course,lesson,practice,studio,knowledge,words:vocabulary,read:reader,ready:readiness,grammar,build:()=>builder(),translate:()=>translation(),listen:()=>translation(true)})[tab]();
}
async function start(id){
 const loading=++profileLoadRequest,current=()=>loading===profileLoadRequest&&uid===id;
 // Keep the previous profile's controls inactive while its replacement loads.
 app.inert=source.inert=rail.inert=true;
 try{
 readingReturn=captureReading=courseNotice=lessonNotice=guidedPracticeReturn=null;
 uid=id;practiceActivity=createPracticeActivity(uid);ledger=historyFor(uid,practiceNow());focusItem=scope=null;state={items:{},done:{},...read('ebs-pali-study-v1-'+uid)};initializeCourseTrack(state);
 if(!state.courseDeferred||typeof state.courseDeferred!=='object'||Array.isArray(state.courseDeferred))state.courseDeferred={};
 for(const field of ['lessonSessions','lessonHistory','lessonSkipped'])if(!state[field]||typeof state[field]!=='object'||Array.isArray(state[field]))state[field]={};
 for(const id of Object.keys(state.lessonHistory))if(!Array.isArray(state.lessonHistory[id]))state.lessonHistory[id]=[];
 // Anchor old minute schedules once at this profile's current completion
 // count. Visits and reloads then preserve the stored review thresholds.
 let migrated=false;const migrationClock=practiceNow();
 for(const lesson of allGuidedLessons){
  const prior=state.lessonSessions[lesson.id];if(!prior)continue;
  const next=migrateLessonSessionSpacing(lesson,prior,migrationClock);
  if(next!==prior){state.lessonSessions[lesson.id]=next;migrated=true;}
 }
 if(state.adaptiveGrammar){const next=migrateAdaptiveSpacing(state.adaptiveGrammar,migrationClock);if(next!==state.adaptiveGrammar){state.adaptiveGrammar=next;migrated=true;}}
 if(migrated)save();
 frequency=read('pali-frequency-v1-'+uid).cards||{};
 const ref=params.get('nikaya')||(params.has('mn')?'mn'+params.get('mn'):'');
 if(location.hash==='#read'&&ref){
  try{
   const ls=await loadText(ref);
   if(!current())return;
   const selected=ls.find(l=>l.id==='sc/'+params.get('segment'));
   line=selected||ls[0];
   if(!selected||norm(line.tokens[Number(params.get('at'))]?.text||'')!==params.get('form'))
    $('error').textContent='The selected occurrence has changed. Check the current passage.';
   $('profile').textContent=(uid==='guest'?'Guest':'Account')+' · Personal reviews and goals stay in this browser.';
   render();return
  }catch{
   if(!current())return;
   $('error').textContent='Could not load this discourse. Retry the link or check the source on SuttaCentral.';
  }
 }
 const linked=location.hash==='#read'&&examples.byId.get(params.get('example'));
 if(linked){
  custom=linked.id.startsWith('sc/')?guidedLines(linked.ref):[];
  lines=[...db.lines,...dhp,...custom];
  line=lines.find(l=>l.id===linked.id);
  $('profile').textContent=(uid==='guest'?'Guest':'Account')+' · Personal reviews and goals stay in this browser.';
  render();return
 }
 if(state.line?.startsWith('sc/')){
   // Preserve saved positions when adjacent source segments form a single reading unit.
   const savedLine=state.line;
   state.line='sc/'+readingKey(savedLine.slice(3));
   const ref=state.line.slice(3).split(':')[0],prepared=guidedLines(ref);
   if(prepared.some(l=>l.id===state.line)&&state.guided){custom=prepared;lines=[...db.lines,...dhp,...custom]}
   else try{await loadText(ref)}catch{if(!current())return;custom=prepared;lines=[...db.lines,...dhp,...custom];$('error').textContent='Full discourse unavailable. Showing a saved EBS passage.'}
   if(!current())return;
   if(!custom.some(l=>l.id===state.line))state.line=savedLine;
 }
 if(!current())return;
 if(params.get('reading')&&location.hash==='#read'){
  const ls=guidedLines(params.get('reading').split(':')[0]);
  const chosen=ls.find(l=>l.id==='sc/'+readingKey(params.get('reading')));
  if(chosen){custom=ls;lines=[...db.lines,...dhp,...ls];line=chosen;render();return}
 }
 const passage=params.get('passage');
 line=lines.find(l=>l.id==='dhp'+params.get('verse'))||lines.find(l=>passage&&l.id.startsWith(passage+':')&&l.tokens.some(t=>norm(t.text)===norm(search)))||lines.find(l=>l.id===state.line)||lines.find(l=>l.id==='five-daily-reflections:0');
 $('profile').textContent=(uid==='guest'?'Guest':'Account')+' · Personal reviews and goals stay in this browser. Frequency progress is read from the local flashcard copy.';
 render();
 }finally{
  // An older request must not unlock a newer profile that is still loading.
  if(loading===profileLoadRequest)app.inert=source.inert=rail.inert=false;
 }
}
try{
 db=await openStudy();await loadVerses();plan=await curriculum(db,lines);
 const reviewed=guidedLines();guidedBanks=new Map([...buildGuidedBanks(db,plan,reviewed),...buildIntermediateBanks(db,plan),...buildAdvancedBanks(db,plan)]);
 examples=concordance([...reviewed,...lines],plan.componentsOf);
 window.addEventListener('ebs-study-storage-error',()=>$('error').textContent='Learning record could not be saved in this browser.');
 window.addEventListener('storage',e=>{
  if(!e.key||e.key.startsWith('ebs-pali-practice-v1/'))practiceNow();
  if(!e.key||e.key.startsWith('ebs-skills-v1/'))ledger=historyFor(uid,practiceNow());
 });
 await start('guest');
 window.addEventListener('hashchange',render);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)closeAnalysis(true)});
 let startY;
 rail.addEventListener('touchstart',e=>{startY=rail.scrollTop===0?e.touches[0].clientY:null},{passive:true});
 rail.addEventListener('touchend',e=>{if(mini.matches&&startY!==null&&e.changedTouches[0].clientY-startY>80)closeAnalysis()},{passive:true});
 document.addEventListener('click',e=>{if(active&&!rail.contains(e.target)&&!e.target.closest('.ps-word')&&e.target.isConnected&&(mini.matches||e.target.closest('.passage,.rendering')))closeAnalysis()});

 window.addEventListener('pageshow',e=>{if(e.persisted)start(uid)});
 import('/assets/study-account.js?v=section-names-1').then(()=>import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')).then(m=>m.onAuthStateChanged(m.getAuth(),u=>{const key=u?'account-'+u.uid:'guest';if(uid!==key)start(key);
 if(u)Promise.all([import('/assets/frequency-progress.js'),import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js')]).then(async ([bridge,f])=>{
 const result=await bridge.frequencyProfile(u.uid,()=>f.getDocFromServer(f.doc(f.getFirestore(),'users',u.uid,'study','pali-vocabulary')));
 if(uid===key&&result.profile&&!result.local){
   frequency=result.profile.cards;
   $('profile').textContent='Account · Personal reviews stay in this browser. Frequency progress from your account.';
   if(['home','ready','read','knowledge'].includes(tab))render();
 }
 }).catch(()=>{})})).catch(()=>{});
}catch(e){console.error(e);app.replaceChildren(p('The study database could not be opened.'),btn('Retry',()=>location.reload()))}


