(async()=>{'use strict';
const $=id=>document.getElementById(id), query=new URLSearchParams(location.search), q=(query.get('q')||'').trim().slice(0,150), types=['all','concepts','texts','language','themes','history','comparative'], type=types.includes(query.get('type'))?query.get('type'):'all';
$('site-query').value=q;$('site-type').value=type;if(!q)return;
const {loadIndex,rank,labels,essayURL}=await import('/assets/site-search-index.mjs?v=header-tools-1');
const local=(href)=>{try{const u=new URL(href,location.origin);return u.origin===location.origin?u.pathname+u.search+u.hash:''}catch{return''}};
const wanted=g=>type==='all'||type===g;
$('search-status').textContent='Searching the available study indexes…';
const {groups,errors}=await loadIndex(type);

function el(tag,cls,content){const node=document.createElement(tag);if(cls)node.className=cls;if(content!=null)node.textContent=content;return node}
function link(href,label){const a=el('a',null,label);a.href=href;return a}
function renderItem(item){const box=el('div','ebs-search-result');box.append(el('div','result-kind',item.kind));const a=link(item.href,item.title);if(item.external)a.append(document.createTextNode(' ↗'));box.append(a);if(item.description)box.append(el('p',null,item.description));if(item.related?.length){const p=el('p','result-related','Linked in: ');item.related.forEach(([url,title],i)=>{if(i)p.append(' · ');const href=local(url);if(href&&!essayURL(href))p.append(link(href,title))});box.append(p)}return box}
function render(){const root=$('search-results');root.replaceChildren();let total=0;
for(const [group,items] of Object.entries(groups)){if(!wanted(group))continue;const matches=rank(items,q);total+=matches.length;if(!matches.length)continue;
const section=el('section','ebs-search-group'),h=el('h2',null,labels[group]);h.append(el('small',null,matches.length.toLocaleString('en')+' matches'));section.append(h);let shown=0,step=type==='all'?6:25;const list=el('div');section.append(list);const more=el('button','ebs-search-more');more.type='button';function append(){const stop=Math.min(shown+step,matches.length);for(let i=shown;i<stop;i++)list.append(renderItem(matches[i].item));shown=stop;more.hidden=shown===matches.length;more.textContent='Show '+Math.min(step,matches.length-shown)+' more'}more.addEventListener('click',append);section.append(more);append();root.append(section)}
$('search-status').textContent=total?total.toLocaleString('en')+' matching results for “'+q+'”':'No results for “'+q+'”. Try an English term, a Pāli spelling without diacritics, or a text ID (e.g. MN 56).';if(errors.length)$('search-status').textContent+=' Some indexes could not be loaded: '+errors.join(', ')+'. Results may be incomplete.';}
render();})().catch(error=>{console.warn(error);const status=document.getElementById('search-status');if(status)status.textContent='Search could not load. Please try again.'});