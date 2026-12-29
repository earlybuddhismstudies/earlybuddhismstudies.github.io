/* Regression test for actual rendered table/section boundaries. */
import assert from 'node:assert/strict';
import { readFile,writeFile,mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
const source=await readFile(new URL('../assets/editorial-dividers.mjs',import.meta.url),'utf8');
const css=await readFile(new URL('../assets/white-lotus.css',import.meta.url),'utf8');
const rule=css.split('\n').find(l=>l.includes('.ebs-table-joined-start.ebs-table-joined-start')&&l.includes('border-top-color'));
assert(rule,'Shared correction CSS missing');
const table='<table><tbody><tr><th>One</th><td>Two</td></tr></tbody></table>';
const temp=await mkdtemp(join(tmpdir(),'ebs-divider-test-'));
try{
 for(const width of [320,390,900])for(const night of [false,true]){
  const html='<!doctype html><html'+(night?' data-ebs-night':'')+'><meta charset="utf-8"><style>main{width:'+width+'px} section{border-top:1px solid #999;padding:12px 0 30px} table{width:100%;border-collapse:collapse} th,td{border-bottom:1px solid #666;padding:12px} .narrow table{width:50%} .framed{border:1px solid #999} html[data-ebs-night] body.ps-shell :is(main,#paper) :is(section,#rail){border-color:#666!important} '+rule+'</style><body class="ps-shell wl-site"><main>'+
   '<section id="definition"><h2>Definitions</h2><div class="table-wrap">'+table+'</div></section><section id="join1"><h2>Ethical conduct</h2><p>Content.</p></section>'+
   '<div class="table-scroll">'+table+'</div><section id="join2"><h2>Another section</h2><p>Content.</p></section>'+
   '<section><h2>With prose</h2>'+table+'<p>Table commentary.</p></section><section id="keep1"><h2>Separate section</h2></section>'+
   '<section class="narrow"><h2>Short table</h2>'+table+'</section><section id="keep2"><h2>Separate section</h2></section>'+
   '<section><h2>Table</h2>'+table+'</section><section class="framed" id="keep3"><h2>Framed section</h2></section></main>'+
   '<script type="module">'+source+'\ntry{const expected=["join1","join2"];const ids=editorialDividerConflicts().filter(f=>f.kind==="table-to-section").map(f=>f.next.id);if(JSON.stringify(ids.sort())!==JSON.stringify(expected))throw Error("Wrong conflicts: "+ids);mountEditorialDividers();if(editorialDividerConflicts().length)throw Error("Remaining conflicts");for(const id of expected){const e=document.getElementById(id);if(getComputedStyle(e).borderTopWidth!=="0px")throw Error("Visible duplicate "+id)}for(const id of ["keep1","keep2","keep3"]){if(getComputedStyle(document.getElementById(id)).borderTopWidth==="0px")throw Error("Removed independent boundary "+id)}if([...document.querySelectorAll("td,th")].some(e=>getComputedStyle(e).borderBottomWidth!=="1px"))throw Error("Table borders modified");document.body.dataset.result="pass"}catch(e){document.body.dataset.result="fail";document.body.dataset.error=String(e)}<\/script>';
  const file=join(temp,'test.html');await writeFile(file,html);
  const output=execFileSync(process.argv[2]||'google-chrome',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--virtual-time-budget=2500','--dump-dom',pathToFileURL(file).href],{encoding:'utf8',stdio:['ignore','pipe','ignore'],timeout:30000});
  assert(output.includes('data-result="pass"'),output.match(/<body[^>]*>/)?.[0]||'Browser fixture did not finish');
  console.log('Editorial divider fixture passed: '+width+' CSS px '+(night?'night':'day')+'; both duplicate rules suppressed, independent boundaries and table borders preserved.');
 }
}finally{await rm(temp,{recursive:true,force:true})}
