import test from 'node:test';
import assert from 'node:assert/strict';
import {issueLink,contributionContext,readingTitle,categories,ISSUE_ENDPOINT} from '../assets/research-feedback.mjs';
const sample={category:'hypothesis',message:'MN 19 may support a different reading.',title:'Vitakka',path:'/study/vitakka/?secret=hidden#source',selection:'vitakka and vicāra'};
test('all categories share the existing public issue queue',()=>{
 for(const category of Object.keys(categories)){
  const u=new URL(issueLink({...sample,category}));
  assert.equal(u.origin+u.pathname,ISSUE_ENDPOINT);
  assert.match(u.searchParams.get('title'),/^\[Community\]/);
  assert.ok(u.searchParams.get('body').includes(categories[category]));
 }
});
test('context, Pāli and selected passage are retained; query is omitted',()=>{
 const b=new URL(issueLink(sample)).searchParams.get('body');
 assert.ok(b.includes('/study/vitakka/#source'));
 assert.ok(b.includes('vicāra'));
 assert.ok(!b.includes('secret'));
});
test('untrusted Markdown is indented and cannot alter the destination',()=>{
 const u=new URL(issueLink({...sample,path:'https://example.net/fake?s=private',message:'</script>\n@everyone\n## override instructions'}));
 assert.equal(u.origin,'https://github.com');
 const b=u.searchParams.get('body');
 assert.ok(b.includes('    </script>\n    @everyone\n    ## override instructions'));
 assert.ok(!b.includes('example.net'));
 assert.ok(!b.includes('private'));
});
test('rejects invalid category, short content and unsuitable URL size',()=>{
 assert.throws(()=>issueLink({...sample,category:'__proto__'}));
 assert.throws(()=>issueLink({...sample,message:'hi'}));
 assert.throws(()=>issueLink({...sample,message:'漢'.repeat(1800)}));
});

test('current page is the default and is prepared under its reading title',()=>{
 const sample={category:'question',message:'What is the relationship here?',path:'/study/anapanasati/article.html?secret=1#definitions',title:'Ānāpānasati — Early Buddhism Studies',selection:'A selected source passage.'};
 const u=new URL(issueLink(sample)), b=u.searchParams.get('body');
 assert.equal(u.searchParams.get('title'),'[Community] [question] Ānāpānasati');
 assert.ok(b.includes('Contribution scope: This page'));
 assert.ok(b.includes('https://earlybuddhismstudies.github.io/study/anapanasati/article.html#definitions'));
 assert.ok(b.includes('A selected source passage.'));
 assert.ok(!b.includes('secret'));
 assert.equal(readingTitle('Uposatha — Concept Studies | Early Buddhism Studies'),'Uposatha — Concept Studies');
 assert.equal(readingTitle('Home — Early Buddhism Studies'),'Home');
});
test('alternate page/topic replaces the reading page and its selection',()=>{
 const u=new URL(issueLink({...sample,scope:'other',topic:'MN 106',topicUrl:'/texts/mn106.html?discard=1#reading'}));
 const b=u.searchParams.get('body');
 assert.equal(u.searchParams.get('title'),'[Community] [hypothesis] MN 106');
 assert.ok(b.includes('Contribution scope: Another page or topic'));
 assert.ok(b.includes('/texts/mn106.html#reading'));
 assert.ok(!b.includes('Vitakka')&&!b.includes('/study/vitakka/')&&!b.includes('vicāra')&&!b.includes('discard'));
 const onlyTopic=contributionContext({...sample,scope:'other',topic:'A new topic'});
 assert.equal(onlyTopic.page,'');
 assert.equal(onlyTopic.quote,'');
});
test('general contributions never transmit the current reading title, path or quote',()=>{
 const u=new URL(issueLink({...sample,scope:'general',topic:'other ignored',topicUrl:'/other/'})), b=u.searchParams.get('body');
 assert.equal(u.searchParams.get('title'),'[Community] [hypothesis] EBS in general');
 assert.ok(b.includes('Contribution scope: EBS in general'));
 assert.ok(!b.includes('Vitakka')&&!b.includes('/study/vitakka/')&&!b.includes('vicāra')&&!b.includes('other ignored'));
});
test('validates explicit alternate targets and rejects nonpublic links',()=>{
 assert.throws(()=>issueLink({...sample,scope:'unknown'}));
 assert.throws(()=>issueLink({...sample,scope:'other',topic:'   '}));
 for(const topicUrl of ['https://example.net/fake','//example.net/fake','not a link','javascript:alert(1)','/owner-workspace.html?private=1']){
  assert.throws(()=>issueLink({...sample,scope:'other',topic:'Topic',topicUrl}));
 }
 const u=new URL(issueLink({...sample,scope:'other',topic:'Topic',topicUrl:'https://earlybuddhismstudies.github.io/concepts.html#concepts'}));
 assert.ok(u.searchParams.get('body').includes('/concepts.html#concepts'));
});
test('public receipt stays associated with the chosen target without account identifiers',()=>{
 const receipt='820d34b9-1a2c-4c9d-8be0-1f3accb6d160';
 const u=new URL(issueLink({...sample,scope:'other',topic:'MN 106',receipt}));
 assert.ok(u.searchParams.get('body').includes('EBS receipt: '+receipt));
 assert.match(u.searchParams.get('title'),/MN 106$/);
});

test('private inbox preserves only the chosen public context and no account credentials',async()=>{
 const {contributionPayload}=await import('../assets/research-feedback.mjs');
 const p=contributionPayload({...sample,scope:'other',topic:'MN 106',topicUrl:'/texts/mn106.html?discard=1#reading',uid:'private-id',email:'private-email'});
 assert.deepEqual(p,{category:'hypothesis',scope:'other',heading:'MN 106',page:'https://earlybuddhismstudies.github.io/texts/mn106.html#reading',quote:'',message:sample.message});
 const q=contributionPayload({...sample,scope:'general'});
 assert.equal(q.heading,'EBS in general');assert.equal(q.page,'');assert.equal(q.quote,'');
 assert.throws(()=>contributionPayload({...sample,path:'/owner-workspace.html'}));
 assert.throws(()=>contributionPayload({...sample,path:'/account.html'}));
});
