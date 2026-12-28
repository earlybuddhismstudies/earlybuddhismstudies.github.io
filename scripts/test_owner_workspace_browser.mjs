/* Real-time Chromium check of browser-native IndexedDB key cloning.
   Only a localhost fixture with synthetic data; no live Firebase or credentials. */
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';

const base=process.argv[2]||'http://127.0.0.1:8765';
const executable=process.argv[3]||'google-chrome';
const profile=await mkdtemp(join(tmpdir(),'ebs-owner-key-'));
const chrome=spawn(executable,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,label,ms=20000){
  const until=Date.now()+ms;let last;
  while(Date.now()<until){try{const result=await fn();if(result)return result}catch(error){last=error}await pause(100)}
  throw Error('Timed out: '+label+(last?' ('+last.message+')':''));
}
let socket;
try{
  const port=await waitFor(async()=>{return (await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]},'Chromium startup');
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  socket=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  let id=0;const pending=new Map(),exceptions=[];
  socket.addEventListener('message',e=>{
    const data=JSON.parse(e.data);
    if(data.method==='Runtime.exceptionThrown'){exceptions.push(data.params.exceptionDetails.text+' '+(data.params.exceptionDetails.exception?.description||''));return}
    const item=pending.get(data.id);if(!item)return;
    pending.delete(data.id);if(data.error)item.reject(Error(data.error.message));else item.resolve(data.result);
  });
  const call=(method,params={})=>new Promise((resolve,reject)=>{
    const seq=++id;pending.set(seq,{resolve,reject});socket.send(JSON.stringify({id:seq,method,params}));
  });
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Page.navigate',{url:base+'/.github/fixtures/owner-workspace-key-smoke.html'});
  const result=await waitFor(async()=>{
    const probe=await call('Runtime.evaluate',{expression:"JSON.stringify({result:document.body?.dataset.result||'',text:document.getElementById('result')?.textContent||''})",returnByValue:true});
    const state=JSON.parse(probe.result.value||'{}');
    if(state.result==='pass'||state.result==='fail')return state;
    if(exceptions.length)return {result:'fail',text:exceptions.join(' | ')};
    return null;
  },'IndexedDB key test');
  assert.equal(result.result,'pass',result.text);
  console.log('PASS: non-extractable CryptoKey survived IndexedDB reopen, decrypted fixture, remained separate by account, and was removed by Forget.');
}finally{
  socket?.close();chrome.kill();
  await pause(300);
  await rm(profile,{recursive:true,force:true}).catch(()=>{});
}
