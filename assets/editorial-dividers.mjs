/* Single-line boundaries for editorial reading flows. Prefer the following
   section's top rule, except after a table: preserve its closing edge. */
export function editorialDividerConflicts(){
  if(!document.body.matches('.ps-shell:is(.wl-site,.wl-language)'))return [];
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
  // A full-width table often closes with the last row's cell borders, not
  // a border on its section or wrapper. Keep that data-table line intact.
  // Descend only through the last visible block of the preceding section;
  // never join across a caption, paragraph or other intervening content.
  const excluded='aside,dialog,form,figure,nav,[role="dialog"]';
  const trailingTable=e=>{
    let n=e;
    while(n&&!n.matches('table')){
      if(!n.matches('section,article,div,main')||n.matches(excluded))return null;
      const children=[...n.childNodes].filter(c=>c.nodeType===3?!!c.textContent.trim():c.nodeType===1&&visible(c)&&!c.matches('script,style,template,link'));
      n=children[children.length-1];
      if(!n||n.nodeType!==1)return null;
    }
    return n||null;
  };
  const lastTableLine=(t,next)=>{
    const rows=[...t.rows].filter(visible);
    const row=rows[rows.length-1];
    if(!row)return false;
    const cells=[...row.cells].filter(visible);
    const cellLine=cells.length>0&&cells.every(c=>line(getComputedStyle(c),'Bottom'));
    const tableLine=line(getComputedStyle(t),'Bottom');
    const rowLine=line(getComputedStyle(row),'Bottom');
    if(!cellLine&&!tableLine&&!rowLine)return false;
    const r=(tableLine?t:row).getBoundingClientRect(), b=next.getBoundingClientRect();
    const wrap=t.parentElement.getBoundingClientRect();
    const l=Math.max(r.left,wrap.left),right=Math.min(r.right,wrap.right);
    // Do not suppress a chapter rule for a short or inset table, or for
    // visually separate blocks. A bottom caption is intervening content.
    const caption=t.caption;
    if(caption&&visible(caption)&&caption.getBoundingClientRect().top>=row.getBoundingClientRect().bottom-2&&!tableLine)return false;
    return b.width>=50&&Math.min(right,b.right)-Math.max(l,b.left)>=.85*b.width&&b.top>=r.bottom-2&&b.top-r.bottom<=96;
  };
  const findings=[];
  for(const e of root.querySelectorAll(selector)){
    if(!visible(e)||e.closest('aside,dialog,form,table,figure'))continue;
    const s=getComputedStyle(e);if(framed(s))continue;
    const end=line(s,'Bottom'),after=pseudoLine(e,'::after');
    if(end&&after)findings.push({kind:'same-block',previous:e,next:e,border:false,pseudo:true});
    let next=e.nextElementSibling;
    while(next&&(!visible(next)||next.matches('script,style,template,link')))next=next.nextElementSibling;
    if(!next?.matches(selector)||next.closest('aside,dialog,form,table,figure'))continue;
    const ns=getComputedStyle(next);if(framed(ns)||!line(ns,'Top'))continue;
    const a=e.getBoundingClientRect(),b=next.getBoundingClientRect(),overlap=Math.min(a.right,b.right)-Math.max(a.left,b.left);
    if(a.width<50||b.width<50||overlap<.8*Math.min(a.width,b.width)||b.top<a.bottom-2)continue;
    // Both rules enclose only empty vertical spacing. Keep the next top rule,
    // except when the previous block ends in a table whose rule stays intact.
    const table=trailingTable(e);
    if(table&&lastTableLine(table,next)){
      findings.push({kind:'table-to-section',previous:e,next,border:end,pseudo:after,nextTop:true});
    }else if(end||after)findings.push({kind:'adjacent-blocks',previous:e,next,border:end,pseudo:after});
  }
  // A table/wrapper may also be a direct sibling, rather than a section's
  // last child. Reuse the same geometric and structural checks.
  for(const next of root.querySelectorAll(selector)){
    if(!visible(next)||next.closest(excluded+',table'))continue;
    const ns=getComputedStyle(next);
    if(framed(ns)||!line(ns,'Top'))continue;
    let prev=next.previousElementSibling;
    while(prev&&(!visible(prev)||prev.matches('script,style,template,link')))prev=prev.previousElementSibling;
    if(!prev||prev.matches(selector)||prev.closest(excluded))continue;
    const table=trailingTable(prev);
    if(table&&lastTableLine(table,next))findings.push({kind:'table-to-section',previous:prev,next,border:false,pseudo:false,nextTop:true});
  }
  return findings;
}

export function mountEditorialDividers(){
  if(!document.body.matches('.ps-shell:is(.wl-site,.wl-language)'))return;
  const root=document.querySelector('main,.home-shell,.text-shell,.world-shell,article.hub');
  if(!root)return;
  const classes=['ebs-joined-end','ebs-joined-after','ebs-joined-start','ebs-table-joined-start'];
  let frame=0;
  const reconcile=()=>{
    frame=0;
    for(const node of root.querySelectorAll(classes.map(c=>'.'+c).join(',')))node.classList.remove(...classes);
    const conflicts=editorialDividerConflicts();
    for(const f of conflicts){
      if(f.border)f.previous.classList.add('ebs-joined-end');
      if(f.pseudo)f.previous.classList.add('ebs-joined-after');
      if(f.nextTop)f.next.classList.add('ebs-table-joined-start');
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
