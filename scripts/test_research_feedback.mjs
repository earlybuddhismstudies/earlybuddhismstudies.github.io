import test from 'node:test';
import assert from 'node:assert/strict';
import {issueLink,categories,ISSUE_ENDPOINT} from '../assets/research-feedback.mjs';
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
