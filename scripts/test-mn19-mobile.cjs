// Run with local repository served over HTTP and Playwright installed with Chromium.
// Example: node scripts/test-mn19-mobile.cjs http://127.0.0.1:8000
const {chromium}=require('playwright');
const base=process.argv[2]||'http://127.0.0.1:8000';
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,args:[]});
 for(const width of [320,375,430,1280]){
  const context=await browser.newContext({viewport:{width,height:800},isMobile:width<981,hasTouch:width<981,deviceScaleFactor:1});
  await context.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const open=async(id,term='')=>{await page.goto(base+'/pali/study/?reading=mn19:'+id+(term?'&term='+encodeURIComponent(term):'')+'#read');await page.locator('.ps-word').first().waitFor({timeout:15000});};
  await open('3.5');
  const word=page.getByRole('button',{name:/abbhatthaṁ · part of/});
  const rail=page.locator('#rail'),active=page.locator('.ps-word[aria-pressed=true]');
  const check=async(mode,n)=>{assert.equal(await active.count(),n);assert.match(await page.locator('#details h2').innerText(),mode);assert.ok(await rail.isVisible());assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));};
  const tap=async loc=>width<981?loc.tap({timeout:3000}):loc.click({timeout:3000});
  await tap(word);await check(/abbhatthaṁ gacchati/,2);
  await tap(word);await check(/^abbhatthaṁ$/,1);
  await tap(word);await check(/abbhatthaṁ gacchati/,2);
  const close=page.getByRole('button',{name:'Close word analysis'});await tap(close);
  assert.equal(await active.count(),0);assert.equal(await page.locator('.rendering .matched').count(),0);
  await open('8.4','nibbānasaṁvattaniko');
  await page.getByText('Word components',{exact:true}).click();
  assert.ok(await page.locator('#details li').filter({hasText:'nibbāna — extinguishment'}).first().isVisible());
  assert.ok(await page.locator('#details li').filter({hasText:'saṃvattanika — leading to'}).first().isVisible());
  await open('3.9','pajahameva');
  assert.ok(await page.getByText('Morphology open · not a scored grammar question.').isVisible());
  await page.getByText('Word details & examples',{exact:true}).click();
  assert.equal(await page.getByRole('button',{name:'Practise this analysis'}).count(),0);
  await open('6.3','pe');
  assert.equal(await page.getByRole('button',{name:'Save word',exact:true}).count(),0);
  await tap(page.getByRole('button',{name:'Close word analysis'}));
  await page.getByRole('button',{name:'Reading settings'}).click();
  const bulk=await page.getByRole('button',{name:/Save new words/}).innerText();
  await tap(page.getByRole('button',{name:/Save new words/}));
  await page.waitForURL(/#words$/);
  assert.ok(!(await page.evaluate(()=>JSON.parse(localStorage.getItem('ebs-pali-study-v1-guest')||'{}').items?.['w:pe'])));
  await open('3.5');
  await page.locator('.reader-tools [data-focus-mode]').click();
  await tap(page.getByRole('button',{name:/abbhatthaṁ · part of/}));
  if(width<981)assert.ok(await rail.isVisible(),'Mobile Focus mode displays selected word analysis');
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({width,phraseCycle:'pass',componentGloss:'pass',uncertainty:'pass',abbreviationSave:'individual blocked',bulk,focusRailVisible:await rail.isVisible(),errors}));
  await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
