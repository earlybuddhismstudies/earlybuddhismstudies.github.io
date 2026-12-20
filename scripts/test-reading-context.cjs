// Run node scripts/test-reading-context.cjs against a local checkout served on port 8000, or pass its URL.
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
  const read=async id=>{
   await page.goto(base+'/pali/study/?reading=an5.57:'+id+'#read');
   await page.locator('.ps-word').first().waitFor({timeout:8000});
  };
  await read('7.5');
  const verb=page.getByRole('button',{name:/^bhāvayato ·/}),other=page.getByRole('button',{name:/^sabbaso ·/});
  await tap(verb);await tap(verb);
  if(width>980)await other.hover();
  await check(/^bhāvayato$/,1);
  await tap(page.getByText('Compare AN 5.57:7.4',{exact:true}));
  assert.ok(await page.getByText('They cultivate, develop, and make much of it.',{exact:true}).isVisible());
  if(width>980){
   await other.click();await check(/^saṁyojanāni sabbaso pahīyanti$/,3);
   await page.keyboard.press('Escape');
   assert.equal(await active.count(),0);
   await verb.hover();await check(/^āsevato bhāvayato bahulīkaroto$/,3);
   await verb.press('Enter');await check(/^āsevato bhāvayato bahulīkaroto$/,3);
   await verb.press('Space');await check(/^bhāvayato$/,1);
  }
  for(const [id,word,index,expected] of [['11.3','maggo',0,'Tassa taṁ ṭhānaṁ abhiṇhaṁ paccavekkhato maggo sañjāyati.'],['5.2','caranti',2,null]]){
   await read(id);
   const button=page.getByRole('button',{name:new RegExp('^'+word+' ·')}).nth(index);
   await tap(button);await tap(button);
   await check(new RegExp('^'+word+'$'),1);
   const pi=await page.locator('.passage').textContent();
   if(expected)assert.equal(pi,expected);
   await tap(page.getByText('Word details & examples',{exact:true}));
   await tap(page.getByRole('button',{name:'Practise this analysis',exact:true}));
   const mark=page.locator('#app mark');
   await mark.waitFor({timeout:5000});
   assert.equal(await mark.innerText(),word);
   assert.equal(await mark.locator('..').textContent(),pi);
   assert.equal(await mark.evaluate(m=>m.previousSibling.textContent.split(m.textContent).length-1),index);
   await tap(page.getByRole('link',{name:'Return to reading',exact:true}));
   await page.locator('.passage').waitFor();
   assert.equal(await page.locator('.passage').textContent(),pi);
  }
  console.log(width,'passed');
  assert.deepEqual(errors,[]);
  await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
