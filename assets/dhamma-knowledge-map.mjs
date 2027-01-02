/* Source-backed, deterministic visitor map. No AI service, account or external data request. */
export const symbols={conditional:"→",convergence:"⋈",condensed:"⇢",reciprocal:"↔",continuation:"···→",practice:"↦",discernment:"◇",support:"+",definition:"≋",cessation:"⊣","cessation-definition":"≋","cessation-at":"⊙",membership:"∈",classification:"▦",characteristic:"○",designation:"≔",object:"◎",distinction:"≠"};
export const labels={conditional:"Conditional sequence",convergence:"Joint convergence",condensed:"Condensed connection",reciprocal:"Reciprocal relation",continuation:"Textual continuation",practice:"Practice relationship",discernment:"Discernment",support:"Path support",definition:"Textual definition",cessation:"Conditional cessation","cessation-definition":"Cessation description","cessation-at":"Cessation in context",membership:"Group membership",classification:"Classification",characteristic:"Characteristic",designation:"Condition for designation",object:"Object of a relation",distinction:"Distinction"};
export function indexData(data){
 if(data.schema!==1)throw new Error("Unsupported map schema");
 const nodes=new Map(data.nodes.map(n=>[n.id,n]));
 const sources=new Map(data.sources.map(s=>[s.id,s]));
 const edges=new Map(data.edges.map(e=>[e.id,e]));
 const routes=new Map(data.routes.map(r=>[r.id,r]));
 if(!nodes.has(data.defaultNode)||nodes.size!==data.nodes.length||sources.size!==data.sources.length||edges.size!==data.edges.length||routes.size!==data.routes.length)throw new Error("Invalid map IDs");
 for(const n of nodes.values())if(n.studyKind&&n.studyKind!=="context"||n.studyKind==="context"&&!n.definitionSource)throw new Error("Invalid concept context");
 for(const e of edges.values())if(!nodes.has(e.from)||!nodes.has(e.to)||!e.sources.length||e.sources.some(s=>!sources.has(s)||!e.references?.[s]?.href)||!labels[e.type])throw new Error("Invalid map relationship");
 const routeEdges=new Map();
 for(const r of routes.values()){
   if(!sources.has(r.source)||r.nodes.length<2||new Set(r.nodes).size!==r.nodes.length||r.nodes.some(n=>!nodes.has(n))||(r.kind&&r.kind!=="network"))throw new Error("Invalid map formulation");
   const members=new Set(r.nodes);
   const ids=r.kind==="network"?r.edges:r.nodes.slice(1).map((n,i)=>[...edges.values()].find(e=>e.from===r.nodes[i]&&e.to===n&&e.sources.includes(r.source))?.id);
   if(!ids?.length||new Set(ids).size!==ids.length||ids.some(id=>{const e=edges.get(id);return !e||!members.has(e.from)||!members.has(e.to)||!e.sources.includes(r.source)}))throw new Error("Invalid map formulation: relationships");
   if(r.mode&&(r.mode!=="cessation"||ids.some(id=>edges.get(id).type!=="cessation")))throw new Error("Invalid map formulation: cessation mode");
   if(!r.mode&&ids.some(id=>edges.get(id).type==="cessation"))throw new Error("Invalid map formulation: cessation mode required");
   const connected=new Set([r.nodes[0]]);
   for(let i=0;i<r.nodes.length;i++)for(const id of ids){const e=edges.get(id);if(connected.has(e.from)||connected.has(e.to)){connected.add(e.from);connected.add(e.to)}}
   if(connected.size!==members.size)throw new Error("Invalid map formulation: disconnected network");
   routeEdges.set(r.id,new Set(ids));
 }
 if(new Set([...routeEdges.values()].flatMap(ids=>[...ids])).size!==edges.size)throw new Error("Unmapped relationship");
 return {nodes,sources,edges,routes,routeEdges,defaultNode:data.defaultNode};
}
export function related(index,concept,route="all"){
 const r=index.routes.get(route);
 return [...index.edges.values()].filter(e=>(e.from===concept||e.to===concept)&&(!r||index.routeEdges.get(r.id).has(e.id)));
}
export function initialState(index,query){
 const params=new URLSearchParams(query),route=index.routes.has(params.get("route"))?params.get("route"):"all";
 const r=index.routes.get(route);let concept=params.get("concept");
 if(!index.nodes.has(concept)||r&&!r.nodes.includes(concept))concept=r?r.nodes[0]:index.defaultNode;
 const eligible=related(index,concept,route);
 return {concept,route,edge:eligible.some(e=>e.id===params.get("edge"))?params.get("edge"):eligible[0]?.id||null};
}
// Search is local, accent-insensitive and keeps source variants individually selectable.
const normalizeSearch=value=>String(value??"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
const compactSearch=value=>normalizeSearch(value).replace(/[^\p{L}\p{N}]+/gu,"");
export function filterOptions(index,query="",route="all"){
 const tokens=normalizeSearch(query).trim().split(/\s+/).filter(Boolean);
 const matches=values=>{const hay=normalizeSearch(values.join(" ")),compact=compactSearch(hay);return tokens.every(t=>hay.includes(t)||(compactSearch(t)&&compact.includes(compactSearch(t))))};
 const nvalues=n=>[n.id,n.term,n.label,n.labelSv,n.definitionRefs,...(n.aliases||[])];
 const routes=[...index.routes.values()].filter(r=>{const s=index.sources.get(r.source);return matches([r.id,r.label,r.labelSv,s.label,s.labelSv,s.ref,...r.nodes.flatMap(id=>nvalues(index.nodes.get(id)))])}).map(r=>r.id);
 const current=index.routes.get(route);
 const candidates=current?current.nodes:[...index.nodes.keys()].sort((a,b)=>index.nodes.get(a).term.localeCompare(index.nodes.get(b).term));
 const concepts=candidates.filter(id=>matches(nvalues(index.nodes.get(id))));
 return {routes,concepts};
}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const link=(href,text)=>{const a=el("a","",text);a.href=href;return a};
const option=(id,name)=>{const o=el("option","",name);o.value=id;return o};
export function mountMap(data,root=document){
 const index=indexData(data), $=id=>root.getElementById(id);
 const local=(obj,key)=>{try{return localStorage.getItem("ebs.reader.language")==="sv"?(obj[key+"Sv"]||obj[key]):obj[key]}catch{return obj[key]}};
 const routeControl=$("km-route"), conceptControl=$("km-concept"), searchControl=$("km-search"), searchStatus=$("km-search-status"), graph=$("km-map"), detail=$("km-detail"), evidence=$("km-evidence");
 let state=initialState(index,location.search);
 const label=id=>index.nodes.get(id).term;
 const nodeLabel=id=>label(id)+" — "+local(index.nodes.get(id),"label");
 const graphNode=(id,focus=false,routeNode=false)=>{
   const n=index.nodes.get(id),b=el("button",routeNode?"":"km-node");
   b.type="button";b.dataset.node=id;b.setAttribute("aria-pressed",String(id===state.concept));b.setAttribute("aria-label","Explore "+nodeLabel(id));
   if(routeNode){const title=getRoute()?.mode==="cessation"?"Cessation of "+n.term:n.term;b.textContent=title;b.setAttribute("aria-label","Explore "+title)}else b.append(el("strong","",n.term),el("span","",local(n,"label")));
   if(focus)b.dataset.focusNode="";
   b.addEventListener("click",()=>chooseConcept(id,routeNode?"route":"graph"));return b;
 };
 const getRoute=()=>index.routes.get(state.route);
 function syncUrl(){
   const u=new URL(location.href);u.searchParams.set("concept",state.concept);
   if(state.route==="all")u.searchParams.delete("route");else u.searchParams.set("route",state.route);
   if(state.edge)u.searchParams.set("edge",state.edge);else u.searchParams.delete("edge");
   history.replaceState(null,"",u);
 }
 function chooseConcept(id,origin){
   if(!index.nodes.has(id))return;
   if(getRoute()&&!getRoute().nodes.includes(id))state.route="all";
   state.concept=id;state.edge=related(index,id,state.route)[0]?.id||null;render();
   if(origin==="graph")graph.querySelector("[data-focus-node]")?.focus({preventScroll:true});
   if(origin==="route")$("km-route-view").querySelector("button[aria-pressed=true]")?.focus({preventScroll:true});
 }
 function chooseEdge(id){
   if(!related(index,state.concept,state.route).some(e=>e.id===id))return;
   state.edge=id;syncUrl();
   for(const b of graph.querySelectorAll("button[data-edge]"))b.setAttribute("aria-pressed",String(b.dataset.edge===id));
   renderEvidence();
   $("km-announcement").textContent="Showing evidence for "+relationshipTitle(index.edges.get(id))+".";
 }
 function relationshipTitle(e){if(e.type==="cessation-at")return "Cessation of "+label(e.from)+" in "+label(e.to);const from=e.type.startsWith("cessation")?"Cessation of "+label(e.from):label(e.from);const to=e.type==="cessation"?"cessation of "+label(e.to):label(e.to);return from+" "+symbols[e.type]+" "+to}
 function renderRoute(){
   const r=getRoute(),view=$("km-route-view"),title=$("km-route-title"),note=$("km-route-note");
   view.replaceChildren();$("km-route-wrap").hidden=!r;if(!r){
     title.textContent="All mapped relationships";note.textContent="Choose a textual formulation to explore its connections, or choose a focus concept to explore the full local network.";return;
   }
   const source=index.sources.get(r.source);title.replaceChildren(link(source.study,local(source,"label")));
   const network=r.kind==="network";const list=el(network?"ul":"ol","km-route");
   r.nodes.forEach((id,i)=>{
     const item=el("li");if(i&&!network){const e=[...index.edges.values()].find(e=>e.from===r.nodes[i-1]&&e.to===id&&e.sources.includes(r.source));const arrow=el("span","km-route-arrow",symbols[e.type]);arrow.setAttribute("aria-label",labels[e.type]);item.append(arrow)}
     item.append(graphNode(id,false,true));list.append(item);
   });
   view.append(list);note.textContent=(r.mode==="cessation"?"Read each link as cessation of a condition and cessation of what depends on it; a network is not an ordered sequence. ":network?"Related concepts, not successive stages. ":"")+local(source,"note");
 }
 function renderGraph(){
   graph.replaceChildren();
   const all=related(index,state.concept,state.route);
   const lhs=[],rhs=[];
   for(const e of all){if(e.type==="reciprocal"){rhs.push(e);continue}if(e.to===state.concept)lhs.push(e);else rhs.push(e)}
   function column(items,left){
     const col=el("div","km-column km-column-"+(left?"left":"right")+(items.length?"":" km-column-empty"));
     col.append(el("div","km-column-title",left?"Connections to this concept":"Connections from / reciprocal"));
     if(!items.length)col.append(el("p","km-empty","No connection in this view"));
     for(const e of items){
       const entry=el("div","km-neighbor"),other=e.from===state.concept?e.to:e.from;
       const b=el("button","km-relation-button");b.type="button";b.dataset.edge=e.id;b.dataset.type=e.type;b.setAttribute("aria-pressed",String(e.id===state.edge));b.setAttribute("aria-label","Show evidence: "+relationshipTitle(e));
       const arrow=el("span","km-arrow",symbols[e.type]);arrow.setAttribute("aria-hidden","true");b.append(arrow,el("span","",labels[e.type]));b.addEventListener("click",()=>chooseEdge(e.id));
       const node=graphNode(other);if(left)entry.append(node,b);else entry.append(b,node);col.append(entry);
     }
     return col;
   }
   const center=el("div","km-center");center.append(el("div","km-column-title","Selected concept"),graphNode(state.concept,true));
   graph.dataset.layout=lhs.length&&rhs.length?"both":lhs.length?"incoming":rhs.length?"outgoing":"isolated";
   const dense=all.length>=6;
   graph.dataset.density=dense?"dense":"simple";
   if(dense)graph.append(center,column(lhs,true),column(rhs,false));
   else graph.append(column(lhs,true),center,column(rhs,false));
   $("km-announcement").textContent=nodeLabel(state.concept)+": "+all.length+" mapped relationship"+(all.length===1?"":"s")+" in this view.";
 }
 function renderDetail(){
   const n=index.nodes.get(state.concept);detail.replaceChildren();
   const h=el("h3","",n.term);h.id="km-detail-heading";h.append(el("small","",local(n,"label")));
   const refs=el("p","km-note","Representative definition and usage references: "+n.definitionRefs+".");
   const links=el("p","km-detail-links");if(n.studyKind==="context"){links.append(link(n.href,"Read the related EBS study"));detail.append(h,el("p","",local(n,"definition")),refs,el("p","km-note","Source-based map entry. No dedicated Concept Study is available yet."),links);}else{links.append(link(n.href,"Read the Concept Study"),link(n.definitions,"Definitions and textual usages"));detail.append(h,el("p","",local(n,"definition")),refs,links);}
   if(n.definitionSource)links.append(link(n.definitionSource,"Original definition passage"));
 }
 function renderEvidence(){
   evidence.replaceChildren();
   const h=el("h3","","Relationship evidence");h.id="km-evidence-heading";evidence.append(h);
   const edge=index.edges.get(state.edge);
   if(!edge){evidence.append(el("p","km-note","Choose a relationship to inspect its evidence."));return}
   evidence.append(el("p","km-route-title",relationshipTitle(edge)+" · "+labels[edge.type]),el("p","",local(edge,"statement")),el("p","km-note",local(edge,"limit")));
   const list=el("ul","km-evidence-list"),r=getRoute();
   const ids=r?[r.source,...edge.sources.filter(s=>s!==r.source)]:edge.sources;
   for(const id of ids){
     const s=index.sources.get(id),li=el("li"),sh=el("h4");sh.append(link(s.study,local(s,"label")));const ref=edge.references[id];const exact=el("p","km-note");exact.append(link(ref.href,ref.label));li.append(sh,exact,el("p","",local(s,"note")));
     const links=el("p","km-detail-links");links.append(link(s.comparison,"Context & comparison"));li.append(links);
     if(s.quote?.edges?.includes(edge.id)){
       const d=el("details"),sum=el("summary","","Read a source excerpt");d.append(sum);
       const q=el("div","km-passage"),p=el("p","",s.quote.original);p.lang="pi";
       const tr=el("p","",s.quote.translation);tr.lang="en";const cite=el("p","km-attribution");cite.append(document.createTextNode("EBS translation · "),link(s.quote.href,s.quote.ref));
       q.append(p,tr,cite);d.append(q);li.append(d);
     }
     list.append(li);
   }
   evidence.append(list);
 }
 function renderControls(){
   const query=searchControl?.value||"",found=filterOptions(index,query,state.route);
   const routes=found.routes.includes(state.route)||state.route==="all"?found.routes:[state.route,...found.routes];
   const concepts=found.concepts.includes(state.concept)?found.concepts:[state.concept,...found.concepts];
   routeControl.replaceChildren(option("all","All mapped relationships"),...routes.map(id=>option(id,local(index.routes.get(id),"label")+" — "+index.sources.get(index.routes.get(id).source).ref)));
   routeControl.value=state.route;
   conceptControl.replaceChildren(...concepts.map(id=>option(id,nodeLabel(id))));
   conceptControl.value=state.concept;
   if(searchStatus){searchStatus.hidden=!query.trim();searchStatus.textContent=found.routes.length+" matching formulations · "+found.concepts.length+" matching concepts"+(getRoute()?" in this formulation":"")+". Current selections stay available.";}
 }
 function render(){
   renderControls();renderRoute();renderGraph();renderDetail();renderEvidence();syncUrl();
 }
 searchControl?.addEventListener("input",renderControls);
 root.addEventListener?.("ebs-reader-language",()=>render());
 routeControl.addEventListener("change",()=>{
   state.route=routeControl.value;const r=getRoute();
   if(r&&!r.nodes.includes(state.concept))state.concept=r.nodes[0];
   state.edge=related(index,state.concept,state.route)[0]?.id||null;render();
 });
 conceptControl.addEventListener("change",()=>chooseConcept(conceptControl.value));
 render();$("km-app").hidden=false;$("km-fallback").hidden=true;
 return {index,getState:()=>({...state})};
}
if(typeof document!=="undefined"&&document.getElementById("km-app")){
 fetch("/assets/dhamma-knowledge-map.json?v=path-groups-9",{credentials:"same-origin"})
   .then(response=>{if(!response.ok)throw new Error("Map unavailable");return response.json()})
   .then(data=>mountMap(data))
   .catch(error=>{console.warn(error);const msg=document.getElementById("km-error");msg.textContent="The interactive map could not be loaded. The source and concept links above remain available.";msg.hidden=false});
}
