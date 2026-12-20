// Run node scripts/test-an557-alignment.cjs against a local checkout served on port 8000, or pass its URL.
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8000';
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:[]});
 for(const width of [320,375,430,1280]){
  const context=await browser.newContext({viewport:{width,height:800},isMobile:width<981,hasTouch:width<981,deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const rail=page.locator('#rail'),active=page.locator('.ps-word[aria-pressed=true]');
  const check=async(mode,n)=>{assert.equal(await active.count(),n);assert.match(await page.locator('#details h2').innerText(),mode);assert.ok(await rail.isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));};
  const tap=async loc=>width<981?loc.tap({timeout:3000}):loc.click({timeout:3000});
  for(const [id,word,phrase,source] of [['7.5','bhāvayato','By doing so','7.4'],['11.4','maggaṁ','it','11.3'],['11.2','karissanti','','1.8-9'],['1.4','abhiṇhaṁ','','1.3']]){
   await page.goto(base+'/pali/study/?reading=an5.57:'+id+'#read');
   const b=page.getByRole('button',{name:new RegExp('^'+word+' · part of')});
   await b.waitFor({timeout:8000});await tap(b);
   const marks=page.locator('.rendering .matched');
   assert.equal((await marks.allTextContents()).join(' '),phrase,id);
   await tap(b);assert.equal(await marks.count(),0);
   const comparison=page.getByText('Compare AN 5.57:'+source,{exact:true});
   await tap(comparison);
   const link=page.getByRole('link',{name:'Read AN 5.57:'+source,exact:true});
   assert.equal(await link.getAttribute('href'),'?reading=an5.57:'+source+'#read');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await tap(link);
   await page.getByRole('option',{name:'AN5.57:'+source,exact:true}).waitFor({state:'attached'});
   assert.equal(await page.getByRole('combobox',{name:'Passage'}).locator('option:checked').innerText(),'AN5.57:'+source);
   console.log(width,id,'passed');
  }
  assert.deepEqual(errors,[]);
  await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
