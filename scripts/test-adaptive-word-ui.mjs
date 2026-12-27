import test from 'node:test';
import assert from 'node:assert/strict';
import {createAdaptiveWordPanel,normalizeWordPractice,beginWordPractice} from '../pali/study/adaptive-word-ui.js';
import {record,historyFor,stage} from '../assets/pali-learning.js';
import {skillAssessmentEvents} from '../pali/study/lesson-skill-map.js';
import {postponeCourseItems} from '../pali/study/course-queue.js';

// A DOM/event harness: it checks state, callback and ledger integration, not
// visual layout. Source strings and grammar follow the existing course banks.
class Element{
 constructor(tag){this.tagName=tag;this.children=[];this.textContent='';this.value='';this.attributes={};this.events={};this.open=false;}
 append(...children){this.children.push(...children)}
 replaceChildren(...children){this.children=children}
 setAttribute(name,value){this.attributes[name]=value}
 addEventListener(name,fn){(this.events[name]??=[]).push(fn)}
 dispatch(name,event={}){for(const fn of this.events[name]||[])fn(event)}
 focus(){}
 setRangeText(value,from,to){this.value=this.value.slice(0,from)+value+this.value.slice(to);this.selectionStart=this.selectionEnd=from+value.length}
}
function* walk(root){yield root;for(const child of root.children||[])if(typeof child==='object')yield* walk(child)}
const find=(panel,text)=>[...walk(panel)].find(n=>n.textContent===text);
const nodes=(panel,predicate)=>[...walk(panel)].filter(predicate);
const click=(panel,text)=>{const node=find(panel,text);assert.ok(node,'Missing control: '+text);node.onclick();};
const submit=panel=>{const form=nodes(panel,n=>n.tagName==='form')[0];assert.ok(form);form.onsubmit({preventDefault(){}});return form};
function memoryStorage(){const data={};Object.defineProperties(data,{getItem:{value:k=>data[k]??null},setItem:{value:(k,v)=>{data[k]=v}}});return data}
function contextItem(base,ref,pi,surface,meaning,grammar,lemma){
 const tokens=(pi.match(/[\p{L}\p{M}]+/gu)||[]).map((text,j)=>({text,j})),token=tokens.find(t=>t.text===surface);
 assert.ok(token);const line={id:'sc/'+ref,ref:ref.split(':')[0],pi,tokens};
 const item={...base,l:line,t:token},context={key:ref+'|'+surface,ref,surface,line,item,meaning,grammar,lemma};
 return {...item,contexts:[context]};
}
const words=[
 contextItem({id:'word:92',kind:'word',r:92,text:'magga',answer:'path; road'},'an5.57:7.3','maggo sañjāyati.','maggo','path','masculine nominative singular','magga'),
 contextItem({id:'word:43',kind:'word',r:43,text:'kāya',answer:'body'},'an5.57:2.2','kāyena duccaritaṁ caranti','kāyena','by way of body','instrumental singular','kāya'),
 contextItem({id:'word:21',kind:'word',r:21,text:'citta',answer:'mind; heart'},'mn19:8.9','Kāye kilante cittaṁ ūhaññeyya','cittaṁ','mind','neuter nominative singular','citta')
];
const formItem=contextItem({id:'form:92:masc acc sg:type',choiceId:'form:92:masc acc sg:choose',mode:'type',kind:'form',r:92,text:'magga · masculine accusative singular',tag:'masc acc sg',variants:['maggaṁ'],answer:'maggaṁ'},'an5.57:7.4','So taṁ maggaṁ āsevati bhāveti bahulīkaroti.','maggaṁ','path','masculine accusative singular','magga');
function harness({pool=[...words,formItem],raw,uid='profile',deferred={},assess=true,save=true}={}){
 const ledger=historyFor(uid),assessments=[],studies=[];let saved=raw,now=1000,panel;
 const status=item=>stage(ledger.get(item.id),false,now);
 const write=(item,outcome,at)=>{for(const e of skillAssessmentEvents(item,outcome)){const entry=record(uid,e.id,e.event,'Adaptive test',at);if(entry)ledger.set(e.id,entry)}};
 const render=()=>panel=createAdaptiveWordPanel({pool,status,ledger,deferred,raw:saved,now:()=>now++,onChange:state=>{if(save)saved=structuredClone(state);return save},onAssess:(item,outcome,at)=>{assessments.push({id:item.id,...outcome});if(assess)write(item,outcome,at);return assess},onStudy:(item,at)=>{studies.push(item.id);write(item,{correct:false,assisted:true},at)},onPostpone:(item,at)=>Object.assign(deferred,postponeCourseItems(deferred,[item],at))});
 return {render,setNow:at=>{now=at},get panel(){return panel},get saved(){return saved},ledger,assessments,studies,deferred,pool,uid};
}
async function withDOM(fn){const document=globalThis.document,storage=globalThis.localStorage;globalThis.document={createElement:tag=>new Element(tag)};globalThis.localStorage=memoryStorage();try{await fn()}finally{globalThis.document=document;globalThis.localStorage=storage}}
const chooseCorrect=h=>{const id=h.saved.active.id,radio=nodes(h.panel,n=>n.type==='radio'&&n.value===id)[0];assert.ok(radio);radio.onchange()};
const type=h=>nodes(h.panel,n=>n.id==='adaptive-word-answer')[0];

test('vocabulary submission records once; feedback reload never repeats assessment or help events',()=>withDOM(()=>{
 const h=harness({pool:words});h.render();click(h.panel,'Start adaptive practice');chooseCorrect(h);
 const form=submit(h.panel);assert.equal(h.assessments.length,1);assert.equal(h.saved.active.phase,'feedback');assert.equal(h.saved.active.recorded,true);
 const id=h.saved.active.id,before=structuredClone(h.ledger.get(id));
 form.onsubmit({preventDefault(){}});assert.equal(h.assessments.length,1);
 h.render();assert.equal(h.assessments.length,1);assert.deepEqual(h.ledger.get(id),before);assert.equal(h.studies.length,0);
 assert.ok(find(h.panel,'Review your answer'));assert.ok(find(h.panel,'Correct — recorded without help.'));
 click(h.panel,'Next exercise');assert.notEqual(h.saved.active.id,id);assert.equal(h.assessments.length,1);
}));

test('written draft survives reload; equivalent nasal spelling credits existing typed and recognition IDs',()=>withDOM(()=>{
 const h=harness({pool:[formItem]});h.render();click(h.panel,'Start adaptive practice');
 assert.ok(find(h.panel,'So taṁ […] āsevati bhāveti bahulīkaroti.'));
 const input=type(h);input.value='magg';input.oninput();assert.equal(h.saved.active.response,'magg');
 h.render();assert.equal(type(h).value,'magg');assert.equal(h.assessments.length,0);
 type(h).value='maggaṃ';type(h).oninput();submit(h.panel);
 assert.equal(h.assessments[0].correct,true);assert.equal(h.assessments[0].assisted,false);
 assert.equal(h.ledger.get(formItem.id).streak,1);assert.equal(h.ledger.get(formItem.choiceId).streak,1);
 const snapshot=structuredClone(h.saved);h.render();assert.deepEqual(h.saved,snapshot);assert.equal(h.assessments.length,1);
}));

test('revealing help or opening the cited source makes the attempt assisted and never credits recognition',()=>withDOM(()=>{
 for(const source of [false,true]){
  const h=harness({pool:[formItem],uid:source?'source-profile':'help-profile'});h.render();click(h.panel,'Start adaptive practice');
  if(source){const link=nodes(h.panel,n=>n.tagName==='a'&&n.href?.startsWith('https://suttacentral.net/'))[0];link.dispatch('click');link.dispatch('click')}
  else click(h.panel,'Show answer and explanation');
  assert.equal(h.studies.length,1);assert.equal(h.saved.active.assisted,true);
  h.render();assert.equal(h.studies.length,1);
  type(h).value='maggaṁ';type(h).oninput();submit(h.panel);
  assert.equal(h.assessments[0].assisted,true);assert.equal(h.ledger.get(formItem.id).studied,true);assert.equal(h.ledger.get(formItem.id).attempts,undefined);assert.equal(h.ledger.has(formItem.choiceId),false);
 }
}));

test('pausing mutates the shared deferral and next selection respects it, including after reload',()=>withDOM(()=>{
 const h=harness({pool:words.slice(0,2)});h.render();click(h.panel,'Start adaptive practice');const first=h.saved.active.id;
 click(h.panel,'Pause this item for 24 hours');assert.ok(h.deferred[first]>86400000);assert.notEqual(h.saved.active.id,first);assert.equal(h.assessments.length,0);
 h.render();assert.notEqual(h.saved.active.id,first);click(h.panel,'Pause this item for 24 hours');assert.equal(h.saved.active,null);
 assert.ok(find(h.panel,'All remaining items in this selection are paused.'));assert.equal(nodes(h.panel,n=>n.textContent==='Start adaptive practice').length,0);
}));

test('single suitable vocabulary option is a study round even when selected correctly',()=>withDOM(()=>{
 const h=harness({pool:[words[0]]});h.render();click(h.panel,'Start adaptive practice');
 assert.equal(h.saved.active.assisted,true);assert.equal(h.saved.active.options.length,1);
 chooseCorrect(h);submit(h.panel);assert.deepEqual(h.assessments,[{id:words[0].id,correct:true,assisted:true}]);
 assert.equal(h.ledger.get(words[0].id).studied,true);assert.equal(h.ledger.get(words[0].id).attempts,undefined);
}));

test('profile-local state and missing source contexts cannot restore a previous learner draft',()=>withDOM(()=>{
 const a=harness({pool:[formItem],uid:'learner-a'});a.render();click(a.panel,'Start adaptive practice');type(a).value='magga';type(a).oninput();
 const b=harness({pool:[formItem],uid:'learner-b'});b.render();assert.equal(b.saved,undefined);assert.ok(find(b.panel,'Start adaptive practice'));assert.equal(nodes(b.panel,n=>n.id==='adaptive-word-answer').length,0);assert.equal(b.ledger.size,0);
 const withoutContext=[{...formItem,contexts:[]}];assert.equal(normalizeWordPractice(a.saved,withoutContext).active,null);
 assert.equal(normalizeWordPractice(a.saved,[]).active,null);
}));

test('save failure keeps the active exercise open and unsuccessful ledger save is not claimed as recorded',()=>withDOM(()=>{
 const h=harness({pool:[formItem],save:false,assess:false});h.render();click(h.panel,'Start adaptive practice');
 type(h).value='maggaṁ';type(h).oninput();click(h.panel,'Save and return later');assert.ok(find(h.panel,'Write the grammatical form'));
 submit(h.panel);assert.ok(find(h.panel,'Answer checked; the learning record could not be saved.'));assert.equal(h.ledger.size,0);assert.equal(h.assessments.length,1);
}));

test('saved question drafts yield to later shared pauses or mastery marks',()=>withDOM(()=>{
 for(const reason of ['pause','mastery']){
  const h=harness({pool:[formItem],uid:'stale-'+reason});h.render();click(h.panel,'Start adaptive practice');type(h).value='magg';type(h).oninput();
  assert.equal(h.saved.active.phase,'question');
  if(reason==='pause')h.deferred[formItem.id]=5000000;
  else h.ledger.set(formItem.id,{manualMastery:{at:999}});
  h.render();assert.equal(h.saved.active,null);assert.equal(nodes(h.panel,n=>n.id==='adaptive-word-answer').length,0);assert.equal(h.assessments.length,0);
  assert.ok(find(h.panel,reason==='pause'?'All remaining items in this selection are paused.':'No practice is due in this selection.'));
 }
}));

test('recorded feedback remains readable after later pauses or mastery, without replaying assessment',()=>withDOM(()=>{
 for(const reason of ['pause','mastery']){
  const h=harness({pool:[formItem],uid:'feedback-'+reason});h.render();click(h.panel,'Start adaptive practice');type(h).value='maggaṁ';type(h).oninput();submit(h.panel);
  assert.equal(h.saved.active.phase,'feedback');assert.equal(h.assessments.length,1);
  if(reason==='pause')h.deferred[formItem.id]=5000000;
  else h.ledger.set(formItem.id,{...h.ledger.get(formItem.id),manualMastery:{at:999}});
  h.render();assert.equal(h.saved.active.phase,'feedback');assert.equal(h.saved.active.recorded,true);assert.ok(find(h.panel,'Review your answer'));assert.equal(h.assessments.length,1);
 }
}));

test('middle-clicking a cited source is assisted once; other auxiliary buttons do not mark study',()=>withDOM(()=>{
 const h=harness({pool:[formItem],uid:'middle-click'});h.render();click(h.panel,'Start adaptive practice');
 const link=nodes(h.panel,n=>n.tagName==='a'&&n.href?.startsWith('https://suttacentral.net/'))[0];assert.ok(link);
 link.dispatch('auxclick',{button:2});assert.equal(h.saved.active.assisted,false);assert.equal(h.studies.length,0);
 link.dispatch('auxclick',{button:1});link.dispatch('auxclick',{button:1});link.dispatch('click');
 assert.equal(h.saved.active.assisted,true);assert.equal(h.studies.length,1);
 type(h).value='maggaṁ';type(h).oninput();submit(h.panel);assert.equal(h.assessments[0].assisted,true);assert.equal(h.ledger.get(formItem.id).attempts,undefined);assert.equal(h.ledger.has(formItem.choiceId),false);
}));

test('two completed answers lead to a timed waiting state and checking at the due time resumes practice',()=>withDOM(()=>{
 const h=harness({pool:words.slice(0,2)});h.render();click(h.panel,'Start adaptive practice');const first=h.saved.active.id;
 chooseCorrect(h);submit(h.panel);
 const firstDue=h.ledger.get(first).due;
 assert.ok([...walk(h.panel)].indexOf(find(h.panel,'Next exercise'))<[...walk(h.panel)].findIndex(n=>n.className==='ps-extended-solution'),'next control precedes the long explanation');
 click(h.panel,'Next exercise');assert.notEqual(h.saved.active.id,first);chooseCorrect(h);submit(h.panel);click(h.panel,'Next exercise');
 assert.equal(h.saved.active,null);assert.equal(h.assessments.length,2);
 assert.equal(find(h.panel,'Start adaptive practice'),undefined);
 assert.ok(find(h.panel,'Your recent answers are resting before the next review. Continue with another course unit in the meantime.'));
 assert.ok(nodes(h.panel,n=>n.textContent.startsWith('Next available review in about 2 minutes.')).length);
 click(h.panel,'Check for ready reviews');assert.equal(h.saved.active,null);assert.equal(find(h.panel,'Start adaptive practice'),undefined);
 h.setNow(firstDue);click(h.panel,'Check for ready reviews');assert.ok(find(h.panel,'Start adaptive practice'));click(h.panel,'Start adaptive practice');
 assert.equal(h.saved.active.id,first);assert.equal(h.assessments.length,2);
 chooseCorrect(h);submit(h.panel);assert.equal(h.ledger.get(first).streak,2);assert.ok(h.ledger.get(first).due>=firstDue+480000);
}));

test('a failed single written form waits before retrying and never generates a premature fallback',()=>withDOM(()=>{
 const h=harness({pool:[formItem]});h.render();click(h.panel,'Start adaptive practice');type(h).value='maggo';type(h).oninput();submit(h.panel);
 assert.equal(h.assessments[0].correct,false);const due=h.ledger.get(formItem.id).due;
 assert.ok(find(h.panel,'Review this item again after a short gap.'));click(h.panel,'Next exercise');
 assert.equal(h.saved.active,null);assert.equal(find(h.panel,'Start adaptive practice'),undefined);
 h.render();assert.equal(h.saved.active,null);assert.equal(h.assessments.length,1);
 h.setNow(due);click(h.panel,'Check for ready reviews');click(h.panel,'Start adaptive practice');assert.equal(h.saved.active.id,formItem.id);assert.equal(h.assessments.length,1);
}));

test('saved questions respect later assessed cooldowns while feedback remains read-only',()=>withDOM(()=>{
 for(const streak of [0,1]){
  const h=harness({pool:[formItem],uid:'cooldown-'+streak});h.render();click(h.panel,'Start adaptive practice');type(h).value='magg';type(h).oninput();
  h.ledger.set(formItem.id,{attempts:1,streak,due:130000});h.render();
  assert.equal(h.saved.active,null);assert.equal(type(h),undefined);assert.equal(h.assessments.length,0);assert.ok(find(h.panel,'Check for ready reviews'));
 }
}));
