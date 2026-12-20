// Regression test of optional DPD fallback with mocked fetch; no network.
import assert from 'node:assert/strict';
globalThis.fetch=async url=>{
 const fixtures={
 '/assets/pali-lookup-data/index.json':{forms:{dhamma:[1]}},
 '/pali/vocabulary/data/cards-01.json?v=2':[['dhamma',1,[['noun','curated meaning']],[],null,'dhamma','EBS']],
 '/assets/dpd-fallback/76.json':{'vītataṇhaṃ':[{id:123,lemma:'vītataṇha',pos:'adj',meaning_1:'free from craving',meaning_2:''},{id:124,lemma:'vītataṇha 2',pos:'adj',meaning_1:'without craving',meaning_2:''}]}
 };
 return {ok:Object.hasOwn(fixtures,url),json:async()=>fixtures[url]};
};
const {lookup}=await import('../assets/pali-db.js');
const curated=await lookup('dhamma');
assert.equal(curated.dhamma.s[0][1],'curated meaning');
const fallback=await lookup('vītataṇhaṁ');
assert.equal(Object.keys(fallback).length,2);
assert.equal(fallback.vītataṇha.s[0][1],'free from craving');
assert.match(fallback.vītataṇha.m[0],/CC BY-NC-SA/);
assert.deepEqual(fallback.vītataṇha.analyses,[]);
assert.equal(Object.keys(await lookup('zzzz')).length,0);
console.log('DPD fallback mock regression passed');
