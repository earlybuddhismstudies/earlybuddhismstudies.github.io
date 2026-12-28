import test from 'node:test';
import assert from 'node:assert/strict';
import {findTextMatches} from '../assets/page-find.mjs';
test('page find is case and Latin diacritic insensitive, preserving original offsets',()=>{
 const input='jhāna, JHĀNA, jha\u0304na.';
 assert.deepEqual(findTextMatches(input,'jhana').map(({start,end})=>input.slice(start,end)),['jhāna','JHĀNA','jha\u0304na']);
 assert.deepEqual(findTextMatches('CAFE\u0301','café'),[{start:0,end:5}]);
});
test('page find supports repeated words, phrases and whitespace without changing text',()=>{
 const text='First  noble\npath, noble path; noble paths';
 assert.deepEqual(findTextMatches(text,'noble path').map(({start,end})=>text.slice(start,end)),['noble\npath','noble path','noble path']);
 assert.deepEqual(findTextMatches('two two two','two',2),[{start:0,end:3},{start:4,end:7}]);
 assert.deepEqual(findTextMatches('abc','  '),[]);
});
test('non-Latin script and supplementary character offsets remain exact',()=>{
 const text='𐄀 佛法 佛法 སྐད';
 assert.deepEqual(findTextMatches(text,'佛法').map(({start,end})=>text.slice(start,end)),['佛法','佛法']);
 assert.deepEqual(findTextMatches(text,'𐄀'),[{start:0,end:2}]);
 assert.deepEqual(findTextMatches('ཀྱ ཀ','ཀྱ').map(({start,end})=>'ཀྱ ཀ'.slice(start,end)),['ཀྱ']);
});