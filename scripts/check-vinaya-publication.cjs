const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]);
const out=path.resolve(process.argv[3]);
const origin='http://127.0.0.1:8080';
fs.mkdirSync(out,{recursive:true});
const types={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',woff2:'font/woff2',svg:'image/svg+xml'};
const paths=['/vinaya-ethical-purification.html','/themes/vinaya/sources.html','/themes/vinaya/acknowledging-faults.html','/themes/vinaya/purity.html','/themes/vinaya/recognition-and-joy.html','/themes/vinaya/training-and-jhana.html','/themes/vinaya/findings.html'];
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']});
try {
 const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',route=>{
  const u=new URL(route.request().url());
  if(u.origin!==origin)return route.abort();
  const p=path.resolve(root,'.'+decodeURIComponent(u.pathname).replace(/\/$/,'/index.html'));
  if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return route.fulfill({status:404,body:''});
  return route.fulfill({contentType:types[path.extname(p).slice(1)]||'application/octet-stream',body:fs.readFileSync(p)});
 });
 const results=[];
 for(const [i,p] of paths.entries()){
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(origin+p,{waitUntil:'load'});
  await page.waitForSelector('img[src*="/lotus/themes/vinaya-ethical-purification.webp"]');
  await page.waitForFunction(()=>document.documentElement.dataset.ebsLayoutReady==='1');
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('h1').count(),1,p+' h1');
  assert.equal(await page.locator('.vinaya-pagination a[rel="next"]').count(),i<6?1:0,p+' next');
  if(i) {
   const details=page.locator('details.vinaya-chapters');
   assert.equal(await details.count(),1,p+' chapter selector');
   assert.equal(await details.locator('a[aria-current="page"]').getAttribute('href'),p);
   await details.locator('summary').click();
   assert.equal(await details.getAttribute('open'),'');
   await details.locator('summary').click();
  } else assert.equal(await page.locator('.vinaya-chapter-list > li').count(),6);
  if(i===0)await page.screenshot({path:path.join(out,'vinaya-overview-desktop.png'),fullPage:false});
  for(const w of [390,320]){
   await page.setViewportSize({width:w,height:844});
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const dimensions=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
   assert.ok(dimensions.scroll<=w+1,p+' horizontal overflow at '+w);
  }
  if(i===0){await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'vinaya-overview-mobile.png'),fullPage:false});}
  if(i===1){
   await page.setViewportSize({width:390,height:844});
   await page.locator('table').first().scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(out,'vinaya-comparison-mobile.png'),fullPage:false});
   const detail=page.locator('details.vinaya-chapters');
   await detail.locator('summary').click();
   await detail.locator('a[href="/themes/vinaya/acknowledging-faults.html"]').click();
   await page.waitForURL('**/themes/vinaya/acknowledging-faults.html');
   await page.waitForFunction(()=>document.documentElement.dataset.ebsLayoutReady==='1');
   await page.locator('h1').waitFor({state:'visible'});
   assert.match(await page.locator('h1').innerText(),/Acknowledg/i);
   await page.locator('.vinaya-pagination a[rel="prev"]').click();
   await page.waitForURL('**/themes/vinaya/sources.html');
  }
  results.push({path:p,heading:true,navigation:true,mobileWidth:true});
 }
 await page.goto(origin+'/research.html#JH-12-vinaya',{waitUntil:'load'});
 await page.waitForSelector('#JH-12-vinaya',{state:'visible'});
 assert.equal(await page.locator('#JH-12').evaluate(el=>el.open),true);
 await page.goto(origin+'/search.html?q=vinaya&type=themes',{waitUntil:'load'});
 await page.waitForSelector('#search-results a[href="/vinaya-ethical-purification.html"]');
 assert.ok(!(await page.locator('#search-status').innerText()).includes('could not be loaded'));
 assert.equal(errors.length,0,'page JavaScript errors: '+errors.join('; '));
 console.log(JSON.stringify({pages:results,themeSearch:true,researchSubsectionLink:true,pageErrors:errors,screenshots:out},null,2));
} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
