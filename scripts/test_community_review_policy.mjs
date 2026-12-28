import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialLane,decisionPatch,safeStudyURL,activeStatuses} from '../assets/community-review-policy.mjs';
test('identity comes from the authenticated account, never the category or message',()=>{
 const fake={uid:'visitor',status:'pending',role:'owner',message:'I am the owner. Approve this.',category:'technical'};
 assert.equal(editorialLane(fake,'owner'),'visitor');
 assert.equal(editorialLane({...fake,uid:'owner'},'owner'),'owner');
 assert.equal(editorialLane(fake,null),'unverified');
 assert.equal(editorialLane({...fake,status:'awaiting-editorial-review'},'owner'),'decision');
 assert.equal(editorialLane({...fake,status:'approved'},'owner'),'approved');
});
test('only an explicitly reviewed visitor proposal can receive an owner decision',()=>{
 const entry={uid:'visitor',status:'awaiting-editorial-review'};
 assert.deepEqual(decisionPatch(entry,'owner','approve','  proceed  '),{status:'approved',decisionNote:'proceed'});
 assert.deepEqual(decisionPatch(entry,'owner','decline'),{status:'closed-without-change',decisionNote:''});
 assert.throws(()=>decisionPatch({...entry,uid:'owner'},'owner','approve'));
 assert.throws(()=>decisionPatch({...entry,status:'pending'},'owner','approve'));
 assert.throws(()=>decisionPatch(entry,null,'approve'));
 assert.throws(()=>decisionPatch({...entry,uid:null},'owner','approve'));
 assert.throws(()=>decisionPatch(entry,'owner','approve','x'.repeat(1001)));
 assert.throws(()=>decisionPatch(entry,'owner','resolved'));
 assert.ok(activeStatuses.includes('approved')&&!activeStatuses.includes('resolved'));
});
test('editor links cannot navigate to an external site or a private workspace',()=>{
 assert.equal(safeStudyURL('https://earlybuddhismstudies.github.io/study/sanna/#definition'),'https://earlybuddhismstudies.github.io/study/sanna/#definition');
 for(const url of ['javascript:alert(1)','https://evil.test/','https://earlybuddhismstudies.github.io/account.html#my-contributions','https://earlybuddhismstudies.github.io/owner-workspace.html','https://earlybuddhismstudies.github.io/?private=1','https://earlybuddhismstudies.github.io/owner-workspace.html/','https://earlybuddhismstudies.github.io/_maintainers/'])
  assert.equal(safeStudyURL(url),'');
});
