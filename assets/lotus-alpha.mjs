/* Prepared artwork has actual alpha pixels. Use the same image node and
   source across layout changes; select the prepared day/night variant. */
const seed={"/assets/lotus/buddhapada.webp":{"source":"e2ece06d7867b48e7f2d4a99fa52b0e8283702da","day":"/assets/lotus/alpha/day/buddhapada.webp?v=b1cb11f2","night":"/assets/lotus/alpha/night/buddhapada.webp?v=e1888156"},"/assets/lotus/lotus.webp":{"source":"f18aa2442f98135e86e47b2f14ada1ff245aeca6","day":"/assets/lotus/alpha/day/lotus.webp?v=db871833","night":"/assets/lotus/alpha/night/lotus.webp?v=39e358f4"}};
let variants={...seed};
const original=new WeakMap();
const root=document.documentElement;
function update(img){
 if(!(img instanceof HTMLImageElement))return;
 let path;try {path=new URL(img.getAttribute('src')||'',location.href).pathname;} catch{return;}
 let source=original.get(img);
 if(variants[path]){source=path;original.set(img,source);}
 else if(source && ![variants[source]?.day,variants[source]?.night].some(v=>v?.split('?')[0]===path)){
   original.delete(img);delete img.dataset.lotusAlpha;return;
 }
 if(!source)return;
 const set=variants[source];if(!set)return;
 const night=root.hasAttribute('data-ebs-night');
 const next=night?set.night:set.day;
 if(!next)return;
 img.dataset.lotusAlpha=night?'night':'day';
 if(img.getAttribute('src')!==next){
   img.removeAttribute('srcset');
   img.src=next;
 }
}
function scan(node=document){if(node instanceof HTMLImageElement)update(node);for(const img of node.querySelectorAll?.('img')||[])update(img);}
function mount(){
 scan();
 const observer=new MutationObserver(records=>{for(const r of records){
   if(r.type==='attributes'){if(r.target===root)scan();else update(r.target);}
   else for(const n of r.addedNodes)if(n.nodeType===1)scan(n);
 }});
 observer.observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['src','data-ebs-night']});
 fetch('/assets/lotus/alpha/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(m=>{if(m?.images){variants={...seed,...m.images};scan();}}).catch(console.warn);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
