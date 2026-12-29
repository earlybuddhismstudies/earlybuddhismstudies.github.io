/* Keep the static homepage's readable, no-JavaScript navigation aligned with the common menu. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { siteSections } from '../assets/white-lotus.js';
const source=await readFile(new URL('../index.html',import.meta.url),'utf8');
const groups=[...source.matchAll(/<section class="home-directory-group"[^>]*>\s*<h2[^>]*>([^<]+)<\/h2>([\s\S]*?)<\/section>/g)];
const actual=groups.map(m=>[m[1].replace(/&amp;/g,'&'),...[...m[2].matchAll(/<a class="(?:home-directory-link|dhamma-path)" href="([^"]+)"/g)].map(a=>a[1])]);
const expected=siteSections.filter(([heading])=>heading).map(([heading,...entries])=>[
 heading,...(heading==='Pāli Language Studies'?entries.filter(([href])=>href==='/pali/'):entries).map(([href])=>href),
 ...(heading==='Reading & Inspiration'?['/quotations.html']:[])
]);
assert.deepEqual(actual,expected,'Homepage groups and links must follow the common menu; Pāli only has the overview and quotations remain available.');
assert(/<a class="dhamma-path" href="\/texts\/dhamma-path\.html">\s*<img[^>]*src="\/assets\/lotus\/buddhapada\.webp\?[^"]+"/.test(source),'Featured path must retain its Buddha-footprints illustration.');
assert(!source.includes('data-voice-home'),'Homepage must link to Voices of Awakening rather than embed a second quotation.');
console.log('Homepage directory: '+actual.length+' navigation groups, '+actual.reduce((n,g)=>n+g.length-1,0)+' unique destination rows.');
