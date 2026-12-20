// Check the MN 19 teaching data against the published SuttaCentral Bilara text.
// Usage: node scripts/test-mn19-guided.mjs [local-pali.json local-english.json]
// If local files are omitted, retrieve the CC0 Mahāsaṅgīti/Sujato source segments.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {notes,readerUnits,unitAlignment,selectReadingUnit} from '../pali/study/reading-notes.js';
import {segments,guidedLines,suttaPaths,grammarEligible,orderEligible,vocabularyEligible,sourceAbbreviated} from '../pali/study/curriculum.js';
import {words} from '../assets/pali-db.js';
const source=suttaPaths('mn19');
const read=async(path,url)=>path?JSON.parse(await readFile(path,'utf8')):await fetch(url).then(r=>{if(!r.ok)throw Error('Source unavailable: '+url);return r.json()});
const [pi,en]=await Promise.all([read(process.argv[2],source.pi),read(process.argv[3],source.en)]);
const all=segments('mn19',pi,en),guided=guidedLines('mn19');
const sourceIds=all.map(l=>l.id.slice(3)),noteIds=Object.keys(notes).filter(k=>k.startsWith('mn19:'));
assert.deepEqual(noteIds,sourceIds.slice(0,noteIds.length),'Notes form a continuous reviewed prefix');
assert.ok(guided.length>0);
for(const line of guided){
  const key=line.id.slice(3),note=notes[key];
  const original=all.find(l=>l.id===line.id);
  assert.ok(original, key);
  assert.equal(note.pi,pi[key].trim(),key+' Pāli');
  assert.equal(note.en,(en[key]||'').trim(),key+' English');
  assert.deepEqual(note.rows.map(r=>r[0]),words(note.pi),key+' token order');
  assert.equal(note.align.length,note.rows.length,key+' alignment length');
  assert.ok(note.lesson.trim().length>0,key+' sentence lesson');
  assert.ok(note.rows.every(r=>r.slice(1,4).every(Boolean)),key+' contextual fields');
  for(const a of note.align){
    assert.ok(a.every(i=>Number.isInteger(i)&&i>=0&&i<words(note.en).length),key+' alignment index');
    assert.equal(new Set(a).size,a.length,key+' duplicate alignment');
  }
  assert.equal(original.lesson,note.lesson,key+' full-discourse note application');
  assert.deepEqual(original.alignment,note.align,key+' full-discourse alignment application');
  assert.ok(original.tokens.every(t=>t.context.length===1),key+' context applied');
}
assert.equal(all.filter(l=>l.lesson).length,guided.length);
assert.equal(guided.length,all.length);
assert.equal(guided.filter(l=>l.en).length,120);
for(const line of guided){
 const units=readerUnits(line);
 assert.deepEqual(units.flatMap(t=>t.members||[t]),line.tokens,line.id+' original tokens');
 assert.equal(units.filter(u=>u.phrase).length,(line.phrases||[]).length,line.id+' all group definitions validated');
 for(const unit of units.filter(u=>u.phrase))assert.ok(unit.phrase.meaning&&unit.phrase.grammar,line.id+' phrase analysis');
}
console.log('MN 19:',guided.length,'guided segments,',guided.reduce((n,l)=>n+l.tokens.length,0),'Pāli token occurrences;',all.filter(l=>l.en).length,'bilingual and',all.length,'Pāli segments.');
console.log('Next:',sourceIds[noteIds.length]||'complete');

const six=guided.find(l=>l.id==='sc/mn19:6.1');
const units=readerUnits(six),phrase=units.find(t=>t.text==='tathā tathā');
assert.equal(phrase.text,'tathā tathā');
assert.deepEqual(phrase.members.map(t=>t.j),[5,6]);
assert.deepEqual(units.flatMap(t=>t.members||[t]),six.tokens);
assert.equal(units.length,six.tokens.length-six.phrases.reduce((count,p)=>count+p.indices.length-1,0));
assert.deepEqual(unitAlignment(phrase,six.alignment),[]);
assert.match(phrase.phrase.translationNote,/without translating/);
assert.deepEqual(unitAlignment(phrase,{5:[3,4],6:[4,7]}),[3,4,7]);
assert.equal(readerUnits({...six,phrases:[]}).length,six.tokens.length);
const alternative=segments('mn19',{'mn19:6.1':six.pi},{'mn19:6.1':'A different rendering.'})[0];
assert.ok(readerUnits(alternative).find(t=>t.phrase));
assert.equal(alternative.phrases[0].translationNote,undefined);
assert.equal(alternative.alignment,undefined);
console.log('Reviewed phrase grouping and translation-specific alignment: passed');

let a=selectReadingUnit(null,5,5,'preview');
assert.equal(a.mode,'phrase');assert.equal(a.clicked,false);
a=selectReadingUnit(a,5,5,'click');assert.equal(a.mode,'phrase');
a=selectReadingUnit(a,5,5,'click');assert.equal(a.mode,'word');
a=selectReadingUnit(a,5,5,'click');assert.equal(a.mode,'phrase');
a=selectReadingUnit(a,6,5,'click');assert.equal(a.mode,'phrase');
a=selectReadingUnit(a,6,5,'click');assert.equal(a.mode,'word');
a=selectReadingUnit(a,7,null,'click');assert.equal(a.mode,'word');
a=selectReadingUnit(a,5,5,'click');assert.equal(a.mode,'phrase');
console.log('First activation selects phrase, second selects individual word, third restores phrase: passed');

assert.equal(notes['mn19:6.1'].rows.find(r=>r[0]==='cetaso')[4],'masc gen sg');
assert.equal(notes['mn19:3.5'].rows.find(r=>r[0]==='abbhatthaṁ')[4],'nt acc sg');
assert.deepEqual(notes['mn19:11.2'].align[5],[12,13]);
console.log('Editorial regression checks: passed');

const glossed=guided.flatMap(l=>l.tokens).filter(t=>t.context[0]?.componentGlosses?.length);
assert.equal(glossed.length,131);
for(const t of glossed) assert.equal(t.context[0].componentGlosses.length,t.context[0].parts.length);
assert.match(notes['mn19:21.1'].lesson,/majjhime.*Dutiyā/);
assert.match(notes['mn19:24.1'].lesson,/pacchime.*Tatiyā/);
assert.match(notes['mn19:11.2'].lesson,/nekkhammavitakkaṃ/);
assert.match(notes['mn19:3.9'].rows.find(r=>r[0]==='pajahameva')[3],/uncertain/);
console.log('Contextual components and lesson regression checks: passed');

const flagged=guided.flatMap(l=>l.tokens).filter(t=>t.context[0]?.review?.status==='open');
assert.equal(flagged.length,7);assert.ok(flagged.every(t=>!grammarEligible(t)));
const abbrev=guided.flatMap(l=>l.tokens).filter(t=>t.context[0]?.review?.status==='abbreviation');
assert.equal(abbrev.length,7);assert.ok(abbrev.every(t=>!grammarEligible(t)));
assert.equal(guided.filter(l=>!orderEligible(l)).length,23);
assert.ok(abbrev.every(t=>!vocabularyEligible(t)));
assert.equal(guided.filter(sourceAbbreviated).length,6);
assert.ok(orderEligible(guided.find(l=>l.id==='sc/mn19:8.4')));
assert.ok(!orderEligible(guided.find(l=>l.id==='sc/mn19:23.2')));
const garaha=guided.find(l=>l.id==='sc/mn19:7.4').tokens.find(t=>t.text==='garahaṁ');
assert.equal(garaha.context[0].tag,'fem acc sg');assert.equal(garaha.context[0].review.skillLemma,'garaha / garahā');assert.ok(grammarEligible(garaha));
console.log('Source review and assessment eligibility: passed');
