import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const profile=await mkdtemp(join(tmpdir(),'ebs-library-'));
const chrome=spawn(process.argv[2]||'google-chrome',['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const wait=async(fn,label)=>{for(let i=0;i<200;i++){try{const x=await fn();if(x)return x}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('Timed out: '+label)};
let socket;
try{
 const port=await wait(async()=>(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0],'Chrome');
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 socket=new WebSocket(pages.find(x=>x.type==='page').webSocketDebuggerUrl);
 await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
 let id=0;const pending=new Map();
 socket.addEventListener('message',e=>{const d=JSON.parse(e.data);if(pending.has(d.id)){const f=pending.get(d.id);pending.delete(d.id);d.error?f.reject(Error(d.error.message)):f.resolve(d.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const seq=++id;const timer=setTimeout(()=>{pending.delete(seq);reject(Error(method+' timeout'))},15000);pending.set(seq,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});socket.send(JSON.stringify({id:seq,method,params}))});
 const evaluate=async expression=>{const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.text);return x.result.value};
 await call('Page.enable');await mkdir('research-library-preview',{recursive:true});
 for(const [width,height] of [[1440,1000],[820,1180],[390,844]]){
  await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false});
  await call('Page.navigate',{url:'http://127.0.0.1:8765/research-library.html?lang=en'});
  await wait(()=>evaluate("document.readyState==='complete' && document.querySelector('.ebs-language-switch') && document.querySelector('h1')?.textContent==='The Research Library'"),'shared layout and EN');
  assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth+1"),'horizontal overflow at '+width);
  assert.ok(await evaluate("!!document.querySelector('a[href=\"/research-library.html\"]')"),'main menu link missing');
  assert.ok(await evaluate("document.querySelectorAll('.rl-entry').length===13"),'collection links');
  const screenshot=async suffix=>{const {data}=await call('Page.captureScreenshot',{format:'png'});await writeFile('research-library-preview/'+width+'-'+suffix+'.png',Buffer.from(data,'base64'))};
  await screenshot('en');
  await evaluate("document.querySelector('#rl-query').value='jhana';document.querySelector('#rl-search form').requestSubmit()");
  await wait(()=>evaluate("!!document.querySelector('#rl-results article')"),'search results');
  assert.ok(await evaluate("document.querySelector('#rl-results').textContent.toLowerCase().includes('jhāna')"),'real jhāna result');
  await screenshot('search');
  await evaluate("document.querySelector('#rl-type').value='concepts';document.querySelector('#rl-type').dispatchEvent(new Event('change'))");
  await wait(()=>evaluate("document.querySelectorAll('#rl-results section').length===1 && document.querySelector('#rl-results h2')?.textContent.includes('Concept Studies')"),'filter');
  await evaluate("document.querySelector('.ebs-language-switch [data-locale=sv]').click()");
  await wait(()=>evaluate("document.querySelector('h1')?.textContent==='Forskningsbiblioteket' && document.documentElement.lang==='sv'"),'Swedish');
  assert.ok(await evaluate("document.querySelector('#rl-query').placeholder.includes('t.ex.')"),'Swedish search');
  await screenshot('sv-search');
  console.log('Passed '+width+'×'+height+': layout, menu, search, collection filter, locale');
 }
}finally{socket?.close();chrome.kill();await new Promise(r=>setTimeout(r,200));await rm(profile,{recursive:true,force:true})}
