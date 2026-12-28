/* Local, rendered-page find. No query leaves the page and no reading text is rewritten. */
export const MAX_MATCHES=2000;
const latin=/\p{Script=Latin}/u, mark=/\p{M}/u, whitespace=/\s/u;
function folded(value){
  let normalized='',offset=0,previousLatin=false;
  const starts=[],ends=[];
  for(const char of String(value)){
    const start=offset;offset+=char.length;
    if(mark.test(char)&&previousLatin){
      if(ends.length)ends[ends.length-1]=offset;
      continue;
    }
    const isLatin=latin.test(char), isSpace=whitespace.test(char);
    previousLatin=isLatin;
    const token=isSpace?' ':isLatin?char.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase():char.toLowerCase();
    if(isSpace&&normalized.endsWith(' ')){
      ends[ends.length-1]=offset;
      continue;
    }
    normalized+=token;
    for(let i=0;i<token.length;i++){starts.push(start);ends.push(offset);}
  }
  return {normalized,starts,ends};
}
export function findTextMatches(text,query,limit=MAX_MATCHES){
  const needle=folded(query).normalized.trim(), haystack=folded(text);
  if(!needle||limit<=0)return [];
  const matches=[];
  for(let at=0;matches.length<limit;){
    const start=haystack.normalized.indexOf(needle,at);if(start<0)break;
    const end=start+needle.length;
    matches.push({start:haystack.starts[start],end:haystack.ends[end-1]});
    at=end;
  }
  return matches;
}
const matchesName='ebs-page-find-matches',activeName='ebs-page-find-active';
const exclude='script,style,noscript,template,textarea,input,select,option,nav,[role="navigation"],[role="dialog"],dialog,[aria-hidden="true"],#ps-account,#ebs-feedback,.ps-head,.wiki-sidebar,.ebs-global-nav,.ebs-header-search';
export function readingRoots(doc=document){
  const mains=[...doc.querySelectorAll('main,[role="main"]')].filter(e=>!e.parentElement?.closest('main,[role="main"]'));
  if(mains.length)return mains;
  const workspace=doc.querySelector('#workspace');
  return [workspace||doc.body].filter(Boolean);
}
function getRuns(doc,roots){
  const runs=[],win=doc.defaultView,styles=new WeakMap(),visible=new WeakMap();
  function style(e){if(!styles.has(e))styles.set(e,win.getComputedStyle(e));return styles.get(e)}
  function isVisible(e){
    if(!e)return true;
    if(visible.has(e))return visible.get(e);
    const s=style(e);
    const ok=!e.matches(exclude)&&!e.hidden&&s.display!=='none'&&s.visibility!=='hidden'&&s.visibility!=='collapse'&&
      !(e.parentElement?.tagName==='DETAILS'&&!e.parentElement.open&&e.tagName!=='SUMMARY')&&isVisible(e.parentElement);
    visible.set(e,ok);return ok;
  }
  function block(e,root){
    for(let n=e;n&&n!==root;n=n.parentElement){
      const display=style(n).display;
      if(/^(block|flow-root|flex|grid|list-item|table)/.test(display))return n;
    }
    return root;
  }
  for(const root of roots){
    const walker=doc.createTreeWalker(root,win.NodeFilter.SHOW_TEXT);
    let node,lastBlock=null,run=null;
    while(node=walker.nextNode()){
      const parent=node.parentElement;
      if(!node.data||!isVisible(parent))continue;
      // Preserve adjacent inline text (including Pāli word links); never join separate blocks.
      const owner=block(parent,root);
      if(owner!==lastBlock){
        run={text:'',pieces:[]};runs.push(run);lastBlock=owner;
      }
      run.pieces.push({node,start:run.text.length,end:run.text.length+node.data.length});
      run.text+=node.data;
    }
  }
  return runs;
}
function pieceAt(pieces,offset,end){
  let lo=0,hi=pieces.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(end?pieces[mid].end<offset:pieces[mid].end<=offset)lo=mid+1;else hi=mid;}
  return pieces[lo];
}
export function collectPageMatches(query,doc=document,limit=MAX_MATCHES){
  const ranges=[];let truncated=false;
  if(!folded(query).normalized.trim())return {ranges,truncated};
  for(const run of getRuns(doc,readingRoots(doc))){
    if(!run.text.trim())continue;
    for(const found of findTextMatches(run.text,query,limit-ranges.length+1)){
      if(ranges.length>=limit){truncated=true;break;}
      const first=pieceAt(run.pieces,found.start,false),last=pieceAt(run.pieces,found.end,true);
      if(!first||!last)continue;
      const range=doc.createRange();
      range.setStart(first.node,found.start-first.start);range.setEnd(last.node,found.end-last.start);
      // A closed disclosure, hidden tab or non-rendered span must not count.
      if(range.getClientRects().length)ranges.push(range);
    }
    if(truncated)break;
  }
  return {ranges,truncated};
}
export function createPageFinder(doc=document){
  const win=doc.defaultView;let ranges=[],truncated=false,index=-1,fallbackRange=null;
  const highlights=win.CSS?.highlights,Highlight=win.Highlight;
  const supported=!!(highlights&&Highlight);
  function paint(){
    if(!supported)return;
    highlights.delete(matchesName);highlights.delete(activeName);
    if(ranges.length){
      const all=new Highlight(...ranges);all.priority=0;highlights.set(matchesName,all);
      if(index>=0){const active=new Highlight(ranges[index]);active.priority=1;highlights.set(activeName,active);}
    }
  }
  function clearFallback(){
    if(!fallbackRange)return;
    const selection=doc.getSelection();
    if(selection?.rangeCount&&selection.getRangeAt(0)===fallbackRange)selection.removeAllRanges();
    fallbackRange=null;
  }
  function snapshot(){return {count:ranges.length,index,truncated,supported};}
  function clear(){ranges=[];truncated=false;index=-1;clearFallback();paint();return snapshot();}
  function find(query){
    clearFallback();
    ({ranges,truncated}=collectPageMatches(query,doc));index=-1;paint();return snapshot();
  }
  function step(direction=1){
    if(!ranges.length)return snapshot();
    index=index<0?(direction<0?ranges.length-1:0):(index+(direction<0?-1:1)+ranges.length)%ranges.length;
    paint();
    const range=ranges[index];
    if(!range.startContainer.isConnected){clear();return snapshot();}
    const rect=range.getBoundingClientRect();
    let ancestor=range.startContainer.parentElement;
    // Scroll a reading pane (e.g. the language studio) as well as the window.
    for(let e=ancestor;e&&e!==doc.body;e=e.parentElement){
      if(e.scrollHeight>e.clientHeight+1&&/auto|scroll/.test(win.getComputedStyle(e).overflowY)){
        const box=e.getBoundingClientRect(),r=range.getBoundingClientRect();
        e.scrollTop+=r.top-box.top-e.clientHeight/2;break;
      }
    }
    const current=range.getBoundingClientRect(),header=doc.querySelector('.ps-head')?.getBoundingClientRect().bottom||0;
    if(current.top<header+60||current.bottom>win.innerHeight-60||rect.height===0)
      win.scrollBy({top:current.top-(header+Math.max(0,win.innerHeight-header)/2),behavior:'instant'});
    if(!supported){
      clearFallback();const selected=doc.getSelection();selected?.removeAllRanges();selected?.addRange(range);fallbackRange=range;
    }
    return snapshot();
  }
  return {find,step,clear,snapshot};
}
