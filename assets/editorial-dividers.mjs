/* Single-line boundaries for editorial reading flows. Keep the following
   section's top rule; do not strip enclosing cards, table borders or controls. */
export function editorialDividerConflicts(){
  if(!document.body.matches('.ps-shell.wl-site'))return [];
  const root=document.querySelector('main,.home-shell,.text-shell,.world-shell,article.hub');
  if(!root)return [];
  const selector=':is(.ts-hero,.article-heading,.directory-intro,.faq-hero,.world-hero,.themes-heading,.guide-hero,.text-hero,.vocab-hero,.search-intro,.concept-masthead,.themes-hero,.home-hero,.ts-section,.guide-section,.article-section,.study-part,.study-topic,.history-section,.faq-group,.world-group,.ts-reading-nav,.ebs-section-nav,.directory-register,section:has(>h2,>h3))';
  const visible=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden],[aria-hidden="true"]');
  const opaque=c=>c!=='transparent'&&c!=='rgba(0, 0, 0, 0)'&&c!=='none';
  const line=(s,edge)=>parseFloat(s['border'+edge+'Width'])>.1&&parseFloat(s['border'+edge+'Width'])<=3&&!['none','hidden'].includes(s['border'+edge+'Style'])&&opaque(s['border'+edge+'Color']);
  const framed=s=>line(s,'Left')||line(s,'Right')||parseFloat(s.borderLeftWidth)>3||parseFloat(s.borderRightWidth)>3;
  const pseudoLine=(e,p)=>{const s=getComputedStyle(e,p),h=parseFloat(s.height),w=parseFloat(s.width);
    const thinBackground=s.backgroundImage!=='none'&&s.backgroundRepeat==='no-repeat'&&/^100%\s+[\d.]+px$/.test(s.backgroundSize)&&parseFloat(s.backgroundSize.split(' ')[1])<=3;
    return s.content!=='none'&&s.content!=='normal'&&s.display!=='none'&&w>50&&((h<=3&&(opaque(s.backgroundColor)||s.backgroundImage!=='none'||line(s,'Top')||line(s,'Bottom')))||thinBackground)};
  const findings=[];
  for(const e of root.querySelectorAll(selector)){
    if(!visible(e)||e.closest('aside,dialog,form,table,figure'))continue;
    const s=getComputedStyle(e);if(framed(s))continue;
    const end=line(s,'Bottom'),after=pseudoLine(e,'::after');
    if(end&&after)findings.push({kind:'same-block',previous:e,next:e,border:false,pseudo:true});
    if(!end&&!after)continue;
    let next=e.nextElementSibling;
    while(next&&(!visible(next)||next.matches('script,style,template,link')))next=next.nextElementSibling;
    if(!next?.matches(selector)||next.closest('aside,dialog,form,table,figure'))continue;
    const ns=getComputedStyle(next);if(framed(ns)||!line(ns,'Top'))continue;
    const a=e.getBoundingClientRect(),b=next.getBoundingClientRect(),overlap=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    if(a.width<50||b.width<50||overlap<.8*Math.min(a.width,b.width)||b.top<a.bottom-2)continue;
    // Both rules enclose only empty vertical spacing. Keep the next top rule.
    findings.push({kind:'adjacent-blocks',previous:e,next,border:end,pseudo:after});
  }
  return findings;
}

export function mountEditorialDividers(){
  if(!document.body.matches('.ps-shell.wl-site'))return;
  const root=document.querySelector('main,.home-shell,.text-shell,.world-shell,article.hub');
  if(!root)return;
  const classes=['ebs-joined-end','ebs-joined-after','ebs-joined-start'];
  let frame=0;
  const reconcile=()=>{
    frame=0;
    for(const node of root.querySelectorAll(classes.map(c=>'.'+c).join(',')))node.classList.remove(...classes);
    const conflicts=editorialDividerConflicts();
    for(const f of conflicts){
      if(f.border)f.previous.classList.add('ebs-joined-end');
      if(f.pseudo)f.previous.classList.add('ebs-joined-after');
      if(f.kind==='adjacent-blocks')f.next.classList.add('ebs-joined-start');
    }
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(reconcile)};
  reconcile();
  addEventListener('resize',schedule,{passive:true});
  const observer=new MutationObserver(schedule);
  observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-ebs-night']});
  observer.observe(root,{childList:true,subtree:true});
}
