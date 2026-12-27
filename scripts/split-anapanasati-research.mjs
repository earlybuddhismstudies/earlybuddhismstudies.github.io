#!/usr/bin/env node
// Derive the two public research views from the existing audited archive, with no AI calls.
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {join} from "node:path";
// The article is separately authored. Its presentation version comes from the
// authoritative archive, never from a hard-coded older version or an AI rewrite.
function versionOf(html) {
 const version=html.match(/<meta name="ebs-template-version" content="([A-Za-z0-9._-]+)">/)?.[1];
 if(!version)throw Error("Missing authoritative template version");
 return version;
}
const ruleFile=fileURLToPath(new URL("./template-rules.json",import.meta.url));
const templateAssets=new Set(JSON.parse(readFileSync(ruleFile,"utf8")).templates[0].assets.map(p=>"/"+p));
function syncArticlePresentation(article,version) {
 const headEnd=article.indexOf("</head>");
 if(headEnd<0)throw Error("Missing article head");
 // Exact known presentation tags only. Preserve the article and all source URLs.
 const tags=html=>html.replace(/(<(?:link|script)\b[^>]*?\b(?:href|src)=")(\/assets\/[a-z0-9-]+\.(?:css|js))(?:\?[^"]*)?(")/g,
   (all,open,path,close)=>templateAssets.has(path)?open+path+"?v="+version+close:all);
 const head=tags(article.slice(0,headEnd)).replace(/(<meta name="ebs-template-version" content=")[^"]+(")/,(_,a,b)=>a+version+b);
 if(versionOf(head)!==version)throw Error("Article version did not synchronize");
 const tailStart=article.lastIndexOf("</main>");
 if(tailStart<headEnd)throw Error("Missing article main boundary");
 return head+article.slice(headEnd,tailStart)+tags(article.slice(tailStart));
}
function splitViews(source, chapters) {
 const version=versionOf(source);
 const HEAD=source.slice(0,source.indexOf("</head>"));
 const root=source.indexOf('<article class="ana-main-article ana-magazine" id="ana-main-article">');
 const docs=source.indexOf('<div id="original-study" class="ana-documentation">');
 const end=source.indexOf('<footer class="article-end">',docs);
 if(root<0||docs<root||end<docs)throw Error("Unexpected archive structure");
 const body=source.slice(root,docs).trim();
 const register=source.slice(docs,end).trim();
 const ids=html=>new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 const sids=ids(body), rids=ids(register);
 const route=(html,which)=>html.replace(/href="#([^"]+)"/g,(all,id)=>{
   if(id==="top")return all;
   if(which==="research"&&rids.has(id))return `href="sources.html#${id}"`;
   if(which==="sources"&&sids.has(id))return `href="research.html#${id}"`;
   return all;
 });
 const materials=[["research.html#definitions","Definitions: detailed synthesis"],["research.html#sixteen-steps","The sixteen steps"],["research.html#preparation","Preparation and hindrances"],["research.html#reader-research","How practice changes the mind"],["research.html#breathing-and-jhana","Breathing and jhāna"],["research.html#textual-traditions","Textual traditions"],["research.html#research-findings","Research findings and questions"],["sources.html#definition-catalogue","Full definition catalogue"],["sources.html#unique-formulations","Source extracts and parallel wording"],["sources.html#occurrence-register","Occurrence register"],["sources.html#comparative-studies","Comparative studies"],["sources.html#lexical-analysis","Lexical analysis"],["sources.html#research-coverage","Research coverage and limits"]];
 const list=rows=>`<ul>${rows.map(([link,label])=>`<li><a href="${link}">${label}</a></li>`).join("")}</ul>`;
 const toc=rows=>`<nav aria-label="Article contents"><ol class="toc">${rows.map(([id,label])=>`<li class="ana-chapter-item"><a href="#${id}">${label}</a></li>`).join("")}</ol></nav>`;
 const archiveToc=source.match(/<nav aria-label="Article contents">[\s\S]*?<\/nav>/)[0].replace(/<li class="ana-chapter-item"><a href="#original-study">Research Documentation<\/a><\/li>/,"");
 const docsToc=[["original-study","Research documentation"],["definition-catalogue","Full definition catalogue"],["lexical-analysis","Lexical analysis"],["unique-formulations","Unique formulations"],["occurrence-register","Occurrence register"],["comparative-studies","Comparative studies"],["research-coverage","Research coverage"]];
 const rail=`<aside id="page-links" class="evidence-rail" aria-labelledby="evidence-title"><div class="evidence-header"><h2 id="evidence-title">Explore the research</h2><p class="evidence-caption">Source-based studies, 106 catalogue records and current research limits.</p><a class="evidence-button" href="article.html">Read the article</a></div><nav class="rail-desktop" aria-label="Research materials"><div class="evidence-group"><h3>Detailed research</h3>${list(materials.slice(0,7))}</div><div class="evidence-group"><h3>Original texts and registers</h3>${list(materials.slice(7))}</div></nav><details class="rail-mobile"><summary>Explore the research</summary><nav aria-label="Research materials">${list(materials)}</nav></details></aside>`;
 const endLinks=`<section id="explore-research" class="ana-chapter ts-section study-part"><h2>Explore the research</h2><p>Read the detailed study for arguments, counterevidence and unresolved interpretations, or go directly to the source catalogue and original-language records.</p>${list(materials)}</section>`;
 const shell=(title,subtitle,nav,content,kind)=>{
  const head=HEAD.replace(/<title>[^<]+<\/title>/,`<title>${title} — Early Buddhism Studies</title>`).replace(/<script data-ebs-concept-entry>[\s\S]*?<\/script>/,"");
  return `${head}<meta name="ebs-derived-concept-view" content="${kind}"></head><body data-branch="bodhi" class="concept-article-page ana-editorial-pilot"><header><div class="bar"><a href="/" class="brand">Early Buddhism Studies</a><nav class="headnav" aria-label="Site navigation"><a href="/concepts.html">Concept Studies</a><a href="/research.html">Research Findings</a></nav></div></header><div class="wrap"><aside class="sidebar"><p class="label">On this page</p>${nav}</aside><main id="top"><div class="article-heading ana-magazine-masthead"><p class="crumb"><a href="/">Home</a> / <a href="/concepts.html">Concept Studies</a> / <a href="article.html">Ānāpānasati</a>${kind==="article"?"":" / "+(kind==="research"?"Research":"Source registers")}</p><p class="eyebrow">Concept Studies${kind==="article"?"":" · Research"}</p><h1 lang="pi">Ānāpānasati${kind==="article"?"":kind==="research"?" — Research":" — Source registers"}</h1><p class="subtitle">${subtitle}</p></div>${rail}<div class="article-flow study-view reader-article"><details class="mobile-toc"><summary>Contents</summary>${nav}</details>${content}<footer class="article-end"><p>Early Buddhism Studies · Concept Studies · Source-based research in development, not independently specialist-reviewed. <a href="/project-guide.html#ai">About the research process</a>.</p><a href="article.html">Main article</a> · <a href="#top">Back to top</a> · <a href="/concepts.html">Concept Studies</a></footer></div></main></div><script src="/assets/site-breadcrumb.js?v=${version}"></script><script defer src="/assets/site-navigation.js?v=${version}"></script><script type="module" src="/assets/concept-article-layout.js?v=${version}"></script><script defer src="/assets/anapanasati-editorial.js?v=${version}"></script><script type="module">
const initialHash=location.hash;
if(initialHash){
  const align=async()=>{
    if(location.hash!==initialHash)return;
    let target;try{target=document.getElementById(decodeURIComponent(initialHash.slice(1)))}catch{return}
    if(!target)return;
    for(let node=target;node;node=node.parentElement)if(node.tagName==="DETAILS")node.open=true;
    await document.fonts?.ready;
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(location.hash===initialHash)target.scrollIntoView({block:"start",behavior:"instant"});
  };
  if(document.documentElement.dataset.ebsLayoutReady==="1")align();
  else{
    const observer=new MutationObserver(()=>{
      if(document.documentElement.dataset.ebsLayoutReady==="1"){observer.disconnect();align()}
    });
    observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-ebs-layout-ready"]});
    window.addEventListener("load",align,{once:true});
  }
}
</script></body></html>\n`;
 };
 const article=chapters&&shell("Ānāpānasati","From a single breath to liberation",toc([...chapters.map(([id,title])=>[id,title]),["explore-research","Explore the research"]]),`<article class="ana-main-article ana-magazine" id="ana-main-article">${chapters.map(([id,title,html])=>`<section id="${id}" class="ana-chapter ts-section study-part"><h2>${title}</h2>${html}</section>`).join("\n")}${endLinks}</article>`,"article");
 const research=shell("Ānāpānasati — Research","Detailed synthesis, textual evidence and unresolved questions",archiveToc,route(body,"research")+`<section class="ts-section"><h2>Original sources and registers</h2><p>Continue to the <a href="sources.html">complete research documentation</a> or return to the <a href="article.html">main article</a>.</p></section>`,"research");
 const sources=shell("Ānāpānasati — Source registers","Definitions, source formulations, occurrence records and textual comparisons",toc(docsToc),route(register,"sources"),"sources");
 return {article,research,sources};
}
const dir=fileURLToPath(new URL("../study/anapanasati/",import.meta.url));
const archive=readFileSync(join(dir,"index.html"),"utf8");
const originalArticle=readFileSync(join(dir,"article.html"),"utf8");
const article=syncArticlePresentation(originalArticle,versionOf(archive));
const {research,sources}=splitViews(archive);
const views={article,research,sources};
function ids(html){return [...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);}
for(const [name,html] of Object.entries(views)){
 const found=ids(html); if(new Set(found).size!==found.length)throw Error("Duplicate ID in "+name);
 for(const m of html.matchAll(/href="(?:(article|research|sources)\.html)?#([^"]+)"/g)){
  if(!ids(views[m[1]||name]).includes(m[2]))throw Error("Missing fragment in "+name+": "+m[0]);
 }
}
const articleSources=new Set([...article.matchAll(/https:\/\/suttacentral\.net\/([^/"#]+)/g)].map(m=>m[1]));
const archiveSources=new Set([...archive.matchAll(/https:\/\/suttacentral\.net\/([^/"#]+)/g)].map(m=>m[1]));
for(const uid of articleSources)if(!archiveSources.has(uid))throw Error("First record the new source in the authoritative archive: "+uid);
for(const name of ["article","research","sources"]){const path=join(dir,name+".html");if(process.argv.includes("--check")){if(readFileSync(path,"utf8")!==views[name])throw Error("Stale generated file: "+path)}else writeFileSync(path,views[name]);}
console.log("Ānāpānasati views: unique IDs, cross-page fragments, source scope and deterministic research derivation checked.");
