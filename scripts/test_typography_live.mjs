/* Approved public typography regression: check representative EBS page families
   in real Chromium at phone, portrait tablet, landscape tablet and desktop.
   Shared CSS, not a screenshot approximation, is the source of truth. */
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const [base='http://127.0.0.1:8765',executable='google-chrome',flag=''] = process.argv.slice(2);
const pages=[
  {path:'/study/anapanasati/article.html',name:'Concept pilot',h2:'#preparation > h2',h3:'#ana-prep-hindrances',h4:'#sa801-802-808',p:'#sa801-802-808 + p',caption:'.ebs-illustrated-passage__media > figcaption',table:'#definitions table tbody td'},
  {path:'/study/jhana/index.html',name:'Concept study'},
  {path:'/texts/dn2.html',name:'Textual study',h2:'#study-context',h3:'#argument'},
  {path:'/speech-in-early-buddhism.html',name:'Thematic study',h2:'#reader-right-speech',h3:'#reader-roots-of-speech'},
  {path:'/history/world-of-the-buddha.html',name:'History',h2:'#a-landscape-of-encounters'},
  {path:'/texts/collections/vinaya.html',name:'Vinaya',h2:'#character > h2'},
  {path:'/going-forth/the-first-encounter-with-the-dhamma.html',name:'Early Buddhist Path',h2:'#the-grove'},
  {path:'/project-guide.html',name:'Project guide'},
  {path:'/pali/index.html',name:'Pāli language',h2:'#pl-start-title'},
  {path:'/voices-of-awakening.html',name:'Voices of Awakening',h2:'#moment-heading'},
  {path:'/quotations.html',name:'Sutta Quotes'},
  {path:'/thematic-studies.html',name:'Thematic directory'},
  {path:'/concepts.html',name:'Concept directory'},
  {path:'/?lang=en',name:'Homepage (English)',home:true,locale:'en'},
  {path:'/?lang=sv',name:'Homepage (Swedish)',home:true,locale:'sv'}
];
const widths=[
 {width:1440,height:1000,touch:false,sizes:[52,34,26,21,19,16]},
 {width:1024,height:768,touch:true,sizes:[44,31,24,20,18.5,15.5]},
 {width:768,height:1024,touch:true,sizes:[44,31,24,20,18.5,15.5]},
 {width:390,height:844,touch:true,sizes:[38,28,23,20,18,15]}
];
const skipLocalInventory = flag==='--public';
if(!skipLocalInventory){
  const paths=execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0').filter(p=>p.endsWith('.html')&&!p.split('/').some(s=>s.startsWith('.')||s.startsWith('_')||['assets','scripts','node_modules'].includes(s)));
  let direct=0,viaNavigation=0,redirectsOrFragments=0;
  const missing=[];
  for(const path of paths){
    const src=readFileSync(path,'utf8');
    // HTML fragments and explicit redirect stubs are read in their parent pages.
    if(!/<(?:!doctype\s+html|html\b|head\b|body\b)/i.test(src)||/<meta[^>]+http-equiv=["']?refresh/i.test(src)){redirectsOrFragments++;continue;}
    const css=[...src.matchAll(/<link\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>/gi)].map(x=>x[1]);
    if(css.some(h=>/(?:^|\/)assets\/(?:style|editorial-theme)\.css(?:[?#]|$)/.test(h))){direct++;continue;}
    if(/(?:^|\/)assets\/site-navigation\.js(?:[?"']|$)/m.test(src)){viaNavigation++;continue;}
    // Count standalone reader pages without the common entrypoint for review,
    // but do not misclassify private, external or legacy redirect stubs.
    if(/<meta[^>]+(?:noindex|robots)|location\.replace\(|location\.href\s*=|window\.location\s*=/i.test(src)){redirectsOrFragments++;continue;}
    missing.push(path);
  }
  console.log('EBS_TYPOGRAPHY_INVENTORY '+JSON.stringify({direct,viaNavigation,redirectsOrFragments,standaloneWithoutSharedEntry:missing}));
  assert.equal(missing.length,0,'Standalone pages missing the shared editorial stylesheet: '+missing.join(', '));
}
const profile=await mkdtemp(join(tmpdir(),'ebs-type-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,timeout=20000){const limit=Date.now()+timeout;let last;while(Date.now()<limit){try{const result=await fn();if(result)return result}catch(e){last=e}await sleep(150)}throw Error(label+' timed out'+(last?' '+last.message:''))}
let socket;
try{
  const port=await until(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome');
  const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((ok,no)=>{socket.addEventListener('open',ok,{once:true});socket.addEventListener('error',no,{once:true})});
  let seq=0;const pending=new Map();
  socket.addEventListener('message',e=>{const m=JSON.parse(e.data),p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);m.error?p.no(Error(m.error.message)):p.ok(m.result)});
  const call=(method,params={})=>new Promise((ok,no)=>{const id=++seq,timer=setTimeout(()=>{pending.delete(id);no(Error(method+' timeout'))},30000);pending.set(id,{ok,no,timer});socket.send(JSON.stringify({id,method,params}))});
  const evaluate=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
  await call('Page.enable');await call('Network.enable');await call('Network.setCacheDisabled',{cacheDisabled:true});
  const failures=[];let checks=0;
  for(const page of pages){
    for(const device of widths){
      try{
        await call('Emulation.setDeviceMetricsOverride',{width:device.width,height:device.height,deviceScaleFactor:1,mobile:device.touch});
        await call('Emulation.setTouchEmulationEnabled',{enabled:device.touch,maxTouchPoints:device.touch?5:1});
        await call('Page.navigate',{url:base+page.path+(page.path.includes('?')?'&':'?')+'typography='+Date.now()});
        await until(()=>evaluate('document.readyState==="complete" && document.documentElement.dataset.ebsLayoutReady==="1" && getComputedStyle(document.documentElement).getPropertyValue("--ebs-typography-version").trim()==="1"'),page.name+' shared layout and typography');
        if(page.locale)await until(()=>evaluate('document.documentElement.lang==='+JSON.stringify(page.locale)),page.name+' locale');
        for(const night of [false,true]){
          try{
            await evaluate(`(()=>{if(document.documentElement.hasAttribute('data-ebs-night')!==${night})document.querySelector('[data-ebs-night-toggle]')?.click()})()`);
            await until(()=>evaluate(`document.documentElement.hasAttribute('data-ebs-night')===${night}`),page.name+' theme');
            const state=await evaluate(`(async()=>{
              await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
              const config=${JSON.stringify(page)};
              const shown=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
              const selector='main h1,.guide-shell h1,.history-shell h1,.article-flow h1';
              const find=s=>s?[...document.querySelectorAll(s)].find(shown):undefined;
              const info=e=>e?{tag:e.tagName,text:e.textContent.trim().slice(0,100),size:parseFloat(getComputedStyle(e).fontSize),color:getComputedStyle(e).color,line:parseFloat(getComputedStyle(e).lineHeight),width:e.getBoundingClientRect().width,scroll:e.scrollWidth}:null;
              const root=getComputedStyle(document.documentElement),rem=parseFloat(root.fontSize);
              // The named samples are semantic article headings, not Figure/card/UI labels.
              const title=find(selector);
              const h2=find(config.h2),h3=find(config.h3),h4=find(config.h4),p=find(config.p),caption=find(config.caption),table=find(config.table);
              let home=null;
              if(config.home){
                const matches=[];const seen=new Set();
                function scan(sheet,rules,inLayer=false){
                  for(const rule of rules){
                    if(rule.styleSheet){if(!seen.has(rule.styleSheet)){seen.add(rule.styleSheet);try{scan(rule.styleSheet,rule.styleSheet.cssRules,inLayer)}catch{}}continue;}
                    const layer=inLayer||(rule.constructor.name==='CSSLayerBlockRule'&&rule.name==='ebs-typography');
                    if(rule.cssRules&&!rule.selectorText){scan(sheet,rule.cssRules,layer);continue;}
                    if(layer&&rule.selectorText&&rule.style&&['font-size','font-weight','font-family','color','line-height','margin-block'].some(p=>rule.style.getPropertyValue(p))){
                      if(document.querySelector(rule.selectorText))matches.push(rule.selectorText);
                    }
                  }
                }
                for(const sheet of document.styleSheets){try{scan(sheet,sheet.cssRules)}catch{}}
                const category=find('.home-directory-group h2'),link=find('.home-directory-link h3'),desc=find('.home-directory-link p');
                const style=e=>e?{size:parseFloat(getComputedStyle(e).fontSize),weight:getComputedStyle(e).fontWeight,transform:getComputedStyle(e).textTransform,margin:getComputedStyle(e).marginTop}:null;
                home={matches,category:style(category),link:style(link),desc:style(desc),locale:document.documentElement.lang};
              }
              return {home,width:innerWidth,scrollWidth:document.documentElement.scrollWidth,rem,h1:info(title),h2:info(h2),h3:info(h3),h4:info(h4),p:info(p),caption:info(caption),table:info(table),version:root.getPropertyValue('--ebs-typography-version').trim()};
            })()`);
            const expectedColor=night?'rgb(233, 223, 204)':'rgb(48, 45, 39)';
            const expectedMuted=night?'rgb(189, 178, 159)':'rgb(117, 99, 78)';
            const errs=[];
            const exact=(value,size,label,color=expectedColor)=>{
              if(!value){errs.push(label+' missing');return;}
              if(Math.abs(value.size-size*state.rem/16)>.25)errs.push(label+' size '+value.size+' expected '+(size*state.rem/16));
              if(value.color!==color)errs.push(label+' ink '+value.color+' expected '+color);
              if(value.scroll>value.width+3)errs.push(label+' text overflow');
            };
            // The masthead may be intentionally hidden by a page's own controls;
            // it is not optional on the named reading and directory routes.
            if(page.home){
              if(!state.h1||!state.home||state.home.locale!==page.locale)errs.push('homepage title or locale missing');
              if(state.home?.matches.length)errs.push('editorial typography overrides homepage: '+state.home.matches.join('; '));
              const {category,link,desc}=state.home||{};
              if(!category||Math.abs(category.size-.83*state.rem)>.25||category.transform!=='uppercase'||category.weight!=='400')errs.push('homepage category typography changed: '+JSON.stringify(category));
              if(!link||link.weight!=='400'||parseFloat(link.margin)!==0)errs.push('homepage link heading typography changed');
              if(!desc||Math.abs(desc.size-(device.width<=600?16:17))>.25)errs.push('homepage description typography changed');
            }else exact(state.h1,device.sizes[0],'H1');
            for(const [key,index] of [['h2',1],['h3',2],['h4',3],['p',4]])if(page[key])exact(state[key],device.sizes[index],key.toUpperCase());
            if(page.caption)exact(state.caption,14,'Caption',expectedMuted);
            if(page.table&&(!state.table||Math.abs(state.table.size-device.sizes[5]*state.rem/16)>.25))errs.push('table size '+state.table?.size+' expected '+(device.sizes[5]*state.rem/16));
            if(state.width!==device.width||state.scrollWidth>state.width+2)errs.push('page horizontal overflow '+state.scrollWidth+'/'+state.width);
            if(state.p&&Math.abs(state.p.line/state.p.size-1.65)>.03)errs.push('paragraph leading '+state.p.line/state.p.size);
            console.log('EBS_TYPE '+JSON.stringify({page:page.name,width:device.width,theme:night?'night':'day',h1:state.h1?.size,h2:state.h2?.size,h3:state.h3?.size,h4:state.h4?.size,p:state.p?.size,caption:state.caption?.size,table:state.table?.size,errors:errs}));
            checks++;
            if(errs.length)failures.push({page:page.name,width:device.width,theme:night?'night':'day',errors:errs});
          }catch(e){failures.push({page:page.name,width:device.width,theme:night?'night':'day',error:e.message});console.log('EBS_TYPE_ERROR '+JSON.stringify(failures.at(-1)));}
        }
      }catch(e){failures.push({page:page.name,width:device.width,error:e.message});console.log('EBS_TYPE_ERROR '+JSON.stringify(failures.at(-1)));}
    }
  }
  console.log('EBS_TYPOGRAPHY_SUMMARY '+JSON.stringify({checks,expected:pages.length*widths.length*2,failures:failures.length}));
  assert.equal(failures.length,0,JSON.stringify(failures.slice(0,20)));
  assert.equal(checks,pages.length*widths.length*2);
}finally{socket?.close();chrome.kill();await rm(profile,{recursive:true,force:true}).catch(()=>{});}
