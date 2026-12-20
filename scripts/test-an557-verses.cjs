// Run node scripts/test-an557-verses.cjs against a local checkout served on port 8000, or pass its URL.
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
  for(const [id,term,scored,phrase] of [['12.3','dhammā',false,true],['13.2','dhammesu',true,true],['13.3','patirūpassa',true,true],['15.1','abhibhosmi',false,false],['15.2','daṭṭhu',true,true],['16.3','Anivatti',false,true]]){
   await page.goto(base+'/pali/study/?reading=an5.57:'+id+'#read');
   const wordButton=page.getByRole('button',{name:new RegExp('^'+term+' ·')});
   await wordButton.waitFor({timeout:8000});await tap(wordButton);
   const comparison=page.getByText('Compare early texts',{exact:true});
   await comparison.waitFor({state:'visible',timeout:3000});
   if(phrase)await tap(wordButton);
   await check(new RegExp('^'+term+'$'),1);
   await tap(comparison);
   const links=page.locator('#details details[open] a[href*="suttacentral.net/"]');
   assert.ok(await links.count()>=2,term);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await tap(page.getByText('Word details & examples',{exact:true}));
   assert.equal(await page.getByRole('button',{name:'Practise this analysis'}).count(),Number(scored),term);
   console.log(width,term,scored);
  }
  assert.deepEqual(errors,[]);
  await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
