import test from 'node:test';
import assert from 'node:assert/strict';
import {issueLink} from '../assets/research-feedback.mjs';
import {readEntries,rememberPrepared,saveEntries,parseIssueNumber,matchReceipt,receiptOf,editorialComments,statusOf} from '../assets/community-contributions.mjs';
const receipt='9f552e83-18e7-4aeb-bad3-6dd677a429df';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}};
const sample={category:'hypothesis',message:'A proposed textual reading for editorial study.',title:'MN 19',path:'/study/?account=private',selection:'test',receipt};
const body=new URL(issueLink(sample)).searchParams.get('body');
test('opaque receipt included, private account or query not transmitted',()=>{
  assert.ok(body.includes('EBS receipt: '+receipt));
  assert.ok(!body.includes('account=private'));
  assert.ok(!new URL(issueLink({...sample,receipt:'unsafe\nextra'})).searchParams.get('body').includes('EBS receipt:'));
});
test('receipts remain separated by local account; no contribution text retained',()=>{
  const storage=memory();
  rememberPrepared('uidA',{receipt,title:'Study',category:'Hypothesis',message:'private draft',created:1},storage);
  rememberPrepared('uidA',{receipt,title:'Study',created:2},storage);
  assert.equal(readEntries('uidA',storage).length,1);
  assert.equal(readEntries('uidB',storage).length,0);
  assert.ok(!storage.getItem('ebs-community-v1:uidA').includes('private draft'));
  assert.throws(()=>saveEntries('',[],storage));
});
test('only exact receipt on a community issue links; duplicate matches fail closed',()=>{
  const issue={number:1,title:'[Community] [hypothesis] MN 19',body,state:'open'};
  assert.equal(receiptOf(issue),receipt);
  assert.equal(matchReceipt({receipt},[issue]).number,1);
  assert.equal(matchReceipt({receipt},[issue,{...issue,number:2}]),null);
  assert.equal(receiptOf({...issue,body:'    EBS receipt: '+receipt}),null);
  assert.equal(receiptOf({...issue,title:'[Vocabulary] sample'}),null);
});
test('manual recovery only accepts this repository and an integer issue number',()=>{
  assert.equal(parseIssueNumber('12'),12);
  assert.equal(parseIssueNumber('https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/12'),12);
  assert.equal(parseIssueNumber('https://evil.test/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/12'),null);
  assert.equal(parseIssueNumber('12?private=true'),null);
});
test('only marked editorial replies set status; closed state overrides contradictory open review',()=>{
  const replies=editorialComments([
    {author_association:'NONE',body:'EBS review status: resolved\nUntrusted'},
    {author_association:'OWNER',body:'EBS review status: under-investigation\nReviewing MN 19.',updated_at:'2026-12-20'},
    {author_association:'COLLABORATOR',body:'An ordinary unmarked discussion.'}
  ]);
  assert.equal(replies.length,1);
  assert.equal(statusOf({state:'open'},replies),'Under investigation');
  assert.equal(statusOf({state:'closed'},replies),'Closed on GitHub');
  assert.equal(statusOf({state:'open'},[]),'Awaiting review');
  assert.equal(statusOf(null,[]),'Not yet linked to GitHub');
});
