// Run from a checkout with Playwright and Chromium installed. No external requests.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const widths=[390,320,768,980,1024,1440];
const origin='http://127.0.0.1:8080';
const cache=new Map();
const directory=fs.readFileSync(path.join(root,'concepts.html'),'utf8');
const theme=fs.readFileSync(path.join(root,'thematic-studies.html'),'utf8');
async function local(route){
 const url=new URL(route.request().url());
 if(url.origin!==origin)return route.abort();
 const file=path.resolve(root,'.'+decodeURIComponent(url.pathname).replace(/\/$/,'/index.html'));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
 const ext=path.extname(file).slice(1);
 const type={html:'text/html;charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png'}[ext];
 if(!cache.has(file))cache.set(file,fs.readFileSync(file));
 return route.fulfill({contentType:type||'application/octet-stream',body:cache.get(file)});
}
// Look up expected subjects independently of the client-side illustration map.
// A generic fallback can load successfully while still being the wrong picture.
function expectedArt(file) {
 if (/^themes\/vinaya\/[^/]+\.html$/.test(file)) return 'themes/vinaya-ethical-purification';
 // The editorial pilot supplies its own source-cited opening composition.
 if (file==='study/anapanasati/index.html') return 'anapanasati/training';
 const study = file.match(/^study\/([^/]+)\/index\.html$/);
 const discourse = file.match(/^texts\/([a-z]+\d[\d.-]*)\.html$/);
 if (study && directory.includes('href="/'+file+'"')) return 'concepts/'+study[1];
 if (discourse) return 'suttas/'+discourse[1];
 if (theme.includes('href="/'+file+'" class="theme-entry"') || file==='buddhas-world.html')
   return 'themes/'+file.slice(0,-5);
 if (file==='index.html') return 'lotus';
 if (/^(study\/|concepts(?:-archive)?\.html)/.test(file)) return 'bodhi';
 if (/^(pali\/|dhammapada|research\.html)/.test(file)) return 'manuscript';
 return 'grove';
}
function review(file,grid,c) {
 const issues=[];
 if(c.win!==c.width || c.scroll>c.width+1) issues.push('page width');
 const visible=c.images.filter(img=>img.visible);
 const has=src=>visible.some(img=>img.src.split('?')[0]==='/assets/lotus/'+src+'.webp');
 const art=expectedArt(file);
 const collapsed=file==='pali/study/index.html' && (c.width<=980||c.reading);
 if(!c.images.length) issues.push('no artwork loaded');
 if(!has(art)&&!collapsed) issues.push('missing expected '+art);
 if(file==='index.html' && (!has('dhamma-wheel-sepia') || visible.filter(im=>im.src.includes('/lotus/lotus.')).length!==1)) issues.push('homepage');
 if(file==='pali/index.html' && visible.filter(im=>im.position==='pl-library-art').length!==2) issues.push('reader cards');
 if(file==='texts/dhamma-path.html'){
  const paths=visible.filter(im=>im.src.includes('/lotus/path/'));
  if(paths.length<10||new Set(paths.map(im=>im.src)).size!==paths.length) issues.push('path illustrations');
 }
 if(grid && (!c.rows||visible.filter(im=>im.src.includes('/similes/')).length!==c.rows)) issues.push('gallery count');
 if(c.conceptArt) issues.push(...c.conceptArt.errors);
 for(const im of c.images) if(im.issues.length) issues.push(im.src+' '+im.issues.join(', '));
 return issues;
}

async function inspect(page,file,grid){
 const url=origin+'/'+file.replace(/index\.html$/,'');
 const concept=/^study\/[^/]+\/index\.html$/.test(file)&&directory.includes('href="/'+file+'"');
 const conceptAudit=concept?(await import('./concept-art-audit.mjs')).auditConceptArtwork:null;
 await page.setViewportSize({width:390,height:844});

 await page.goto(url,{waitUntil:'load',timeout:120000});
 if(concept){
  await page.waitForFunction(()=>document.documentElement.dataset.ebsConceptMagazineReady==='1'&&
    document.querySelector('.article-flow img[data-concept-opening-art]'),null,{timeout:120000});
 }else await page.waitForFunction(()=>document.querySelector('.wl-art'),null,{timeout:120000});
 if(file==='similes.html'){
  const mode=grid?'grid':'list';
  if(await page.locator('#simile-list').getAttribute('data-view')!==mode)await page.locator('button[data-view="'+mode+'"]').click({timeout:120000});
  await page.locator('#simile-list[data-view="'+mode+'"]').waitFor({state:'attached'});
 }
 await page.evaluate(async()=>{
   await Promise.all([...document.images].map(im=>{im.loading='eager';return im.decode().catch(()=>{})}));
   await document.fonts.ready;
 });
 const checks=[];
 // Revisit mobile on the same document to exercise the reverse transition.
 for(const width of [...widths,390]){
  await page.setViewportSize({width,height:844});
  const data=await page.evaluate(async()=>{
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   const images=[...document.images].map(img=>{
    const rect=img.getBoundingClientRect(),css=getComputedStyle(img);
    const src=img.getAttribute('src')||'', issues=[];
    const visible=!!img.getClientRects().length&&css.visibility!=='hidden'&&css.opacity!=='0';
    if(!img.complete||!img.naturalWidth||!img.naturalHeight)issues.push('missing');
    if(visible){
     if(!rect.width||!rect.height)issues.push('empty');
     if(rect.x< -1||rect.right>innerWidth+1)issues.push('outside');
     if(!['contain','scale-down'].includes(css.objectFit)&&Math.abs(rect.height-rect.width*img.naturalHeight/img.naturalWidth)>1)issues.push('ratio');
     for(let el=img.parentElement;el;el=el.parentElement){
      const s=getComputedStyle(el),b=el.getBoundingClientRect();
      if(['hidden','clip','auto','scroll'].includes(s.overflowX)&&(rect.left<b.left-1||rect.right>b.right+1)){issues.push('clipped');break}
     }
    }
    const rail=!!img.closest('.wl-rail,.evidence-rail');
    if(/\/lotus\/(themes|suttas|concepts)\//.test(src)){
     if(!visible||!img.alt||css.maskImage!=='none')issues.push('study art');
     // Concept openings are checked by the shared article audit below.
     if(!document.body.classList.contains('concept-article-page')&&
       (innerWidth>980?!rail:img.dataset.conceptArt?img.previousElementSibling?.tagName!=='H1':!img.closest('.ts-hero,.faq-hero,.world-hero')))issues.push('placement');
    }
    if(img.matches('.pg-illustration')&&(!visible||!img.alt||!img.closest('.path-guide')))issues.push('path placement');
    if(img.matches('.simile-illustration')&&(!visible||!img.closest('a')?.textContent.trim()||!img.closest('a')?.pathname.endsWith('/'+src.split('/').pop().replace('.webp','.html'))))issues.push('gallery');
    return {src,visible,issues,position:rail?'rail':img.parentElement.className,width:Math.round(rect.width)};
   });
   return {images,reading:document.body.dataset.view==='read',win:innerWidth,scroll:document.documentElement.scrollWidth,rows:document.querySelectorAll('.simile-title').length};
  });
  if(conceptAudit)data.conceptArt=await page.evaluate(conceptAudit,{expectedSource:'/assets/lotus/'+expectedArt(file)+'.webp'});
  if(checks.length===widths.length){
   const back=review(file,grid,{width,...data});
   if(back.length)throw Error('Return to mobile: '+back.join(', '));
  }else checks.push({width,...data});
 }
 return checks;
}
(async()=>{
 // Reuse the site's definition of a public page, including missing entrypoints.
 const inventoryCode = `
import json, pathlib, sys
sys.path.insert(0, "scripts")
from check_feedback_coverage import audit
print(json.dumps(audit(pathlib.Path("."))))
`;
 const inventory=JSON.parse(execFileSync('python3',['-B','-c',inventoryCode],{cwd:root}));
 const jobs=[...inventory.covered,...inventory.missing].filter(x=>!process.argv[2]||new RegExp(process.argv[2]).test(x));
 if(!jobs.length)throw Error('No matching pages');
 let views=0, failed=0;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu']});
 try{
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},async()=>{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  await page.route('**/*',local);
  while(jobs.length){
   const file=jobs.shift();
   for(const grid of (file==='similes.html'?[false,true]:[false])){
    try{
     const checks=await inspect(page,file,grid);
     for(const c of checks){
      c.problems=review(file,grid,c);
      views++;
      if(c.problems.length){
       failed++;
       console.error(file,grid?'grid':'',c.width,c.problems.join(', '));
      }
     }
     console.log(JSON.stringify({file,grid,checks}));
     if(checks.some(c=>c.problems.length))process.exitCode=1;
    }catch(error){
     failed++;
     console.error(file,String(error));
     console.log(JSON.stringify({file,grid,error:String(error)}));
     process.exitCode=1;
    }
   }
  }
 }));
 }finally{
  await browser.close();
  console.error(views+' viewport checks, '+failed+' failures (including page errors)');
 }
})().catch(err=>{console.error(err);process.exitCode=1});
