import {adaptiveWordSummary,nextAdaptiveWord,chooseWordContext,wordTaskOptions,maskWordContext} from './adaptive-word-practice.js?v=course-activity-1';
import {acceptsInflection} from './lesson-skill-map.js?v=course-activity-1';
import {label as grammarLabel} from './curriculum.js?v=course-activity-1';
import {isWaitingForReview} from '../../assets/pali-learning.js?v=course-activity-1';
import {reviewClock,normalizeReviewSpacing,reviewWaitText} from '../../assets/pali-review-schedule.js?v=course-activity-1';

const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const button=(text,action,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=action;return b};
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:undefined;
const modes=new Set(['mixed','words','forms']);
const sourceLabel=ref=>ref.replace(/^snp/,'Snp ').replace(/^mn/,'MN ').replace(/^an/,'AN ').replace(/^sn/,'SN ').replace(':',' · ');
const sourceLink=context=>Object.assign(el('a',sourceLabel(context.ref)),{href:'https://suttacentral.net/'+context.ref.replace(':','/pli/ms#')});
const isForm=item=>item.kind==='form';
const completionToken=()=>globalThis.crypto?.randomUUID?.()||'word-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
const validToken=value=>typeof value==='string'&&value.length>0&&value.length<=160;
const contextOf=(item,key)=>item.contexts.find(c=>c.key===key)||null;
const answerFor=(item,context)=>isForm(item)?item.variants.join(' / '):item.kind==='word'?item.text+' — '+item.answer:(context?.lemma||item.t?.context?.[0]?.lemma||item.text)+' — '+item.answer;
const waitText=(due,now)=>{
 const minutes=Math.ceil(Math.max(0,due-now)/60000);
 if(minutes<1)return 'now';
 if(minutes===1)return 'in about a minute';
 if(minutes<60)return 'in about '+minutes+' minutes';
 const hours=Math.ceil(minutes/60);return hours<24?'in about '+hours+' hour'+(hours===1?'':'s'):'in about '+Math.ceil(hours/24)+' day'+(Math.ceil(hours/24)===1?'':'s');
};

// Only the active draft and previously shown contexts are stored here. Every
// assessment, review date and mastery mark remains in the existing skill ledger.
export function normalizeWordPractice(raw,pool){
 const state={version:1,mode:modes.has(raw?.mode)?raw.mode:'mixed',lastId:null,contexts:{},active:null};
 if(raw?.version!==1)return state;
 const byId=new Map(pool.map(item=>[item.id,item]));
 if(byId.has(raw.lastId))state.lastId=raw.lastId;
 for(const item of pool){const key=own(raw.contexts,item.id);if(item.contexts.some(c=>c.key===key))state.contexts[item.id]=key}
 const a=raw.active,item=byId.get(a?.id);if(!item||!['question','feedback'].includes(a.phase))return state;
 const context=a.contextKey?contextOf(item,a.contextKey):null;
 if(a.contextKey&&!context)return state;
 const response=typeof a.response==='string'?(isForm(item)?a.response.slice(0,200):a.response):'';
 let options=[];
 if(!isForm(item)){
  const valid=wordTaskOptions(item,pool,context).choices;
  if(!Array.isArray(a.options)||new Set(a.options).size!==a.options.length||a.options.length>4||!a.options.includes(item.id)||a.options.some(id=>!valid.some(o=>o.value===id)))return state;
  options=a.options.slice();if(response&&!options.includes(response))return state;
 }
 const assisted=a.assisted===true||(!isForm(item)&&options.length<2);
 const active={id:item.id,contextKey:context?.key||null,phase:a.phase,response,assisted,options,...(validToken(a.completionToken)?{completionToken:a.completionToken}:{})};
 if(a.phase==='feedback'){
  if(!response.trim())return state;
  active.correct=isForm(item)?acceptsInflection(item,response):response===item.id;
  active.recorded=a.recorded===true;
 }
 state.active=active;return state;
}
export function beginWordPractice(raw,pool,selection){
 const state=normalizeWordPractice(raw,pool);if(state.active)return state;
 const item=nextAdaptiveWord(pool,{...selection,mode:state.mode,previousId:state.lastId});if(!item)return state;
 const context=chooseWordContext(item,state.contexts[item.id]);
 const choices=isForm(item)?[]:wordTaskOptions(item,pool,context).choices.map(o=>o.value);
 const history=selection.ledger instanceof Map?selection.ledger.get(item.id):own(selection.ledger,item.id);
 const offset=choices.length&&Number.isSafeInteger(history?.attempts)?history.attempts%choices.length:0;
 const options=choices.slice(offset).concat(choices.slice(0,offset));
 if(!isForm(item)&&!options.includes(item.id))return state;
 return {...state,contexts:{...state.contexts,...(context?{[item.id]:context.key}:{})},active:{id:item.id,contextKey:context?.key||null,phase:'question',response:'',assisted:!isForm(item)&&options.length<2,options,completionToken:completionToken()}};
}
function sourcePassage(context,masked=false){
 const p=el('p','','pi ps-word-practice-passage');p.lang='pi';
 if(masked){p.textContent=maskWordContext(context);return p}
 const text=context.line.pi,target=context.item.t;let offset=0;
 for(const token of context.line.tokens||[]){
  const at=text.indexOf(token.text,offset);if(at<0)break;
  if(token.j===target?.j){p.append(text.slice(0,at),el('mark',token.text),text.slice(at+token.text.length));return p}
  offset=at+token.text.length;
 }
 p.textContent=text;return p;
}
function explanation(item,context){
 const box=el('div','','ps-extended-solution');box.append(el('p',answerFor(item,context),'ps-extended-answer'));
 if(isForm(item))box.append(el('p',grammarLabel(item.tag)),el('p','Accepted variants belong to this grammatical cell.','ps-lesson-meta'),Object.assign(el('a','Inflection data and licence'),{href:'/pali/inflections/DATA-LICENSE.txt'}));
 if(context){
  box.append(el('p',context.surface+' — '+context.meaning));
  if(context.grammar)box.append(el('p',context.grammar,'ps-lesson-meta'));
  box.append(sourcePassage(context),sourceLink(context));
 }else if(isForm(item))box.append(el('p','Dictionary paradigm practice; no source occurrence is attached to this item.','ps-lesson-meta'));
 if(item.kind==='word')box.append(el('p','The entry lists dictionary senses; the passage gloss above identifies this use.','ps-lesson-meta'));
 return box;
}

export function createAdaptiveWordPanel({pool,status,ledger,deferred={},raw,onChange,onAssess,onStudy,onPostpone,onOverview,now=()=>Date.now()}){
 let state=normalizeWordPractice(raw,pool),working=!!state.active;
 const panel=el('section','','ps-course-reviews ps-adaptive-word-review');
 const update=next=>{state=next;return onChange(state)!==false};
 const selection=()=>({status,ledger,deferred,now:now()});
 const clear=()=>update({...state,lastId:state.active?.id||state.lastId,active:null});
 const blocked=(item,clock)=>status(item)==='Mastered'||isWaitingForReview(status(item))||Number.isFinite(own(deferred,item.id))&&deferred[item.id]>reviewClock(clock).now;
 const refresh=(focus=false)=>{
  const clock=now(),at=reviewClock(clock).now;
  const pending=pool.find(item=>item.id===state.active?.id);
  if(state.active?.phase==='question'&&!validToken(state.active.completionToken))update({...state,active:{...state.active,completionToken:completionToken()}});
  const held=state.active?.phase==='question'&&pending&&blocked(pending,clock);
  if(held)working=false;
  panel.replaceChildren(el('h3','Vocabulary and forms review'));
  const s=adaptiveWordSummary(pool,status,ledger,deferred,state.mode,clock);
  if(!pool.length){panel.append(el('p','Start a chapter to add its reviewed words and forms to adaptive practice.','ps-lesson-meta'));return}
  const active=state.active,item=pool.find(x=>x.id===active?.id);
  if(!working||!active||!item){
   working=false;
   panel.append(el('p','Practise the words and forms from your started chapters. Earlier misses and due reviews come first.'));
   if(held)panel.append(el('p','Your saved answer is kept while this exercise waits. Practise other material, or check again when it is ready.','ps-lesson-meta'));
   const filters=el('div','','ps-lesson-actions ps-word-practice-modes');filters.setAttribute('role','group');filters.setAttribute('aria-label','Choose vocabulary practice');
   for(const [id,title] of [['mixed','Words and forms'],['words','Words'],['forms','Written forms']]){
    const b=button(title,()=>{update({...state,mode:id});refresh()},id===state.mode?'primary':'');b.setAttribute('aria-pressed',String(id===state.mode));filters.append(b);
   }
   panel.append(filters,el('p',s.mastered+' of '+s.total+' shared skills currently mastered'+(s.waiting?' · '+s.waiting+' waiting for review':'')+(s.paused?' · '+s.paused+' paused':''),'ps-lesson-saved'));
   if(s.available.length){
    panel.append(el('p',s.weaknesses.length+' to revisit after a miss · '+s.due.length+' due for review · '+(s.available.length-s.review.length)+' new or studied','ps-lesson-meta'));
   }else panel.append(el('p',!s.total?'No introduced items in this selection yet.':s.waiting?'Your recent answers are resting before the next review. Continue with another course unit in the meantime.':s.paused?'All remaining items in this selection are paused.':'No practice is due in this selection.','ps-lesson-meta'));
   if(Number.isSafeInteger(s.nextExercises))panel.append(el('p','Next review after '+s.nextExercises+' other exercise'+(s.nextExercises===1?'':'s')+'. A pause does not count as practice.','ps-lesson-meta'));
   if(Number.isFinite(s.nextDue))panel.append(el('p',(typeof clock==='object'?'Next scheduled date '+reviewWaitText(s.nextDue,clock):'Next available review '+waitText(s.nextDue,at))+'. Check again when you are ready.','ps-lesson-meta'));
   const actions=el('div','','ps-lesson-actions');
   if(active){
    if(!held)actions.append(button(active.phase==='feedback'?'Review last answer':'Continue saved exercise',()=>{working=true;refresh(true)},'primary'));
    if(s.available.length)actions.append(button('Start a different exercise',()=>{clear();update(beginWordPractice(state,pool,selection()));working=!!state.active;refresh(true)}));
   }else if(s.available.length)actions.append(button('Start adaptive practice',()=>{update(beginWordPractice(state,pool,selection()));working=!!state.active;refresh(true)},'primary'));
   if(held||s.waiting||Number.isFinite(s.nextDue)||Number.isSafeInteger(s.nextExercises))actions.append(button('Check for ready reviews',()=>{if(state.active?.phase==='question')working=true;refresh(true)}));
   panel.append(actions,el('p','Practice uses your existing vocabulary and inflection record. Contexts change when another reviewed occurrence is available. You can pause any item and return later.','ps-lesson-meta'));
   return;
  }
  const context=contextOf(item,active.contextKey);
  const options=isForm(item)?[]:wordTaskOptions(item,pool,context).choices;
  const title=el('h4',active.phase==='feedback'?'Review your answer':isForm(item)?'Write the grammatical form':'Choose the headword and meaning');title.tabIndex=-1;title.id='adaptive-word-question';
  panel.append(el('p',(isForm(item)?'Written form':'Vocabulary')+' · '+status(item),'ps-course-label'),title);
  if(active.phase==='feedback'){
   const message=el('p',!active.recorded?'Answer checked; the learning record could not be saved.':active.assisted?'Recorded as study with help.':active.correct?'Correct — recorded without help.':'Review this item again after a short gap.',active.correct&&!active.assisted?'ps-extended-pass':'ps-extended-review');message.setAttribute('role','status');
   const response=isForm(item)?active.response:options.find(o=>o.value===active.response)?.label||active.response;
   panel.append(message,el('p','Your answer: '+response));
   const actions=el('div','','ps-lesson-actions');
   actions.append(button('Next exercise',()=>{clear();update(beginWordPractice(state,pool,selection()));working=!!state.active;refresh(true)},'primary'),button('Back to course overview',()=>{clear();working=false;refresh();onOverview?.()}));
   panel.append(actions);
   const entry=ledger instanceof Map?ledger.get(item.id):own(ledger,item.id),spacing=normalizeReviewSpacing(entry?.reviewSpacing);
   if(active.recorded&&spacing)panel.append(el('p','Next review '+reviewWaitText(spacing,clock)+'.','ps-lesson-meta'));
   panel.append(explanation(item,context));
  }else{
   if(context){
    const source=sourceLink(context);
    const useSource=()=>{if(state.active?.phase==='question'&&!state.active.assisted){update({...state,active:{...state.active,assisted:true}});onStudy?.(item,now())}};
    source.addEventListener('click',useSource);
    source.addEventListener('auxclick',event=>{if(event.button===1)useSource()});
    panel.append(sourcePassage(context,isForm(item)),source);
   }
   if(isForm(item))panel.append(el('p',(context?.lemma||item.text.split(' · ')[0])+' · '+grammarLabel(item.tag),'ps-course-form-description'));
   else if(!context)panel.append(el('p',item.text,'pi'));
   if(isForm(item)&&!context)panel.append(el('p','Dictionary paradigm practice.','ps-lesson-meta'));
   const form=el('form','','ps-extended-form'),controls=el('div','','ps-extended-controls');
   const submit=button(active.assisted?'Complete study round':'Check answer',()=>{},'primary');submit.type='submit';submit.onclick=null;submit.disabled=!active.response.trim();
   const change=value=>{if(state.active?.phase!=='question')return;update({...state,active:{...state.active,response:isForm(item)?value.slice(0,200):value}});submit.disabled=!state.active.response.trim()};
   if(isForm(item)){
    const input=el('input');input.type='text';input.id='adaptive-word-answer';input.name='adaptive-word-answer';input.lang='pi';input.autocomplete='off';input.spellcheck=false;input.maxLength=200;input.value=active.response;
    const label=el('label','Your Pāli form');label.htmlFor=input.id;input.oninput=()=>change(input.value);
    const keyboard=el('div','','ps-diacritic-keyboard');keyboard.setAttribute('aria-label','Pāli characters');
    for(const c of ['ā','ī','ū','ṅ','ñ','ṭ','ḍ','ṇ','ḷ','ṁ']){
     const key=button(c,()=>{const from=input.selectionStart??input.value.length,to=input.selectionEnd??from;if(input.value.length-(to-from)>=input.maxLength)return;input.setRangeText(c,from,to,'end');change(input.value);input.focus()});key.setAttribute('aria-label','Insert '+c);keyboard.append(key);
    }
    controls.append(label,input,keyboard,el('p','Any listed variant for this form is accepted. Keep long vowels and consonant diacritics; ṁ and ṃ are equivalent.','ps-lesson-meta'));
   }else{
    const choices=el('fieldset','','ps-adaptive-choices');choices.append(el('legend','Select the matching entry'));
    for(const id of active.options){const option=options.find(o=>o.value===id);if(!option)continue;
     const input=el('input');input.type='radio';input.name='adaptive-word-answer';input.value=id;input.checked=id===active.response;input.onchange=()=>change(id);
     const label=el('label','','ps-adaptive-choice');label.append(input,el('span',option.label));choices.append(label);
    }
    controls.append(choices);
    if(active.options.length<2)controls.append(el('p','Only one suitable entry is available. This is a study round.','ps-lesson-meta'));
   }
   form.onsubmit=event=>{
    event.preventDefault();const a=state.active;if(a?.phase!=='question'||!a.response.trim())return;
    const clock=now();if(blocked(item,clock)){refresh(true);return;}
    const correct=isForm(item)?acceptsInflection(item,a.response):a.response===item.id;
    // Lock this attempt before invoking the ledger callback. Restoring feedback
    // is read-only and never replays an assessment.
    state={...state,active:{...a,phase:'feedback',correct,recorded:false}};
    const recorded=onAssess(item,{correct,assisted:a.assisted},clock,a.completionToken)!==false;
    update({...state,active:{...state.active,recorded}});refresh(true);
   };
   form.append(controls,submit);panel.append(form);
   if(active.assisted)panel.append(el('p','This round uses help and is recorded as study.','ps-lesson-meta'),explanation(item,context));
   else panel.append(button('Show answer and explanation',()=>{update({...state,active:{...state.active,assisted:true}});onStudy?.(item,now());refresh(true)}));
   const actions=el('div','','ps-lesson-actions');
   actions.append(button('Save and return later',()=>{if(update(state)){working=false;refresh();onOverview?.()}}));
   if(onPostpone)actions.append(button('Pause this item for 24 hours',()=>{onPostpone(item,reviewClock(now()).now);clear();update(beginWordPractice(state,pool,selection()));working=!!state.active;refresh(true)}));
   panel.append(actions);
  }
  if(focus)title.focus({preventScroll:true});
 };
 refresh();return panel;
}
