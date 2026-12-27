/* Shared, source-preserving grouping of reviewed Concept definition families.
 * This module does not classify text, discover definitions or change research
 * status. It uses only an existing structured catalogue. */
export const ROLE_LABELS = {
  explicit: 'Explicit Definitions',
  classification: 'Classifications',
  functional: 'Functions and Supporting Conditions',
  context: 'Extended and Contextual Uses',
};
export const RELATION_LABELS = {
  'alternative-formulation': 'Alternative formulation',
  'extended-formulation': 'Extended formulation',
  'parallel-variation': 'Parallel variation',
  'extended-usage': 'Extended usage',
  'related-formulation': 'Related formulation',
  'lexical-attestation': 'Lexical attestation',
};

export function definitionPlan(families) {
  const groups = Object.fromEntries(Object.keys(ROLE_LABELS).map(key => [key, []]));
  const seen = new Set();
  for (const family of families) {
    const role = family.definition_role || family.kind;
    const relation = family.formulation_relation || null;
    if (!/^def-[a-z0-9-]+$/.test(family.id) || seen.has(family.id) ||
        !Object.hasOwn(groups, role) ||
        (family.kind !== 'variant' && family.kind !== role) ||
        (relation && !Object.hasOwn(RELATION_LABELS, relation)) ||
        (family.kind === 'variant' && !relation)) return null;
    seen.add(family.id);
    groups[role].push({id: family.id, role, relation});
  }
  return seen.size ? groups : null;
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
}
function fragment(link) {
  const href = link.getAttribute('href') || '';
  // Only article-local or dedicated research/source-view references are family pointers.
  const match = href.match(/^(?:(?:research|sources|index)\.html)?#([a-z0-9-]+)$/);
  return match?.[1];
}
function keyFor(node, known, aliases) {
  const keys = new Set([...node.querySelectorAll('a[href]')].map(fragment)
    .map(id => aliases.get(id) || id).filter(id => known.has(id)));
  return keys.size === 1 ? [...keys][0] : null;
}
function sameMembers(entries, known) {
  return entries.length === known.size && new Set(entries.map(e=>e.id)).size === known.size &&
    entries.every(e=>known.has(e.id));
}
function note(section, groups) {
  const p = el('p','ebs-definition-note', groups.explicit.length
    ? 'The groups describe the role of each recorded family. Textual variation is a separate qualifier; a variant may itself be an explicit definition.'
    : 'No explicit definition is currently recorded in this catalogue. The remaining groups describe the documented evidence; this is not a claim that no explicit definition exists in the early texts.');
  section.querySelector(':scope > h2')?.after(p);
}
function label(entry, meta, owner) {
  // Remove only redundant legacy labels, never a source link or substantive qualifier.
  for (const mark of entry.querySelectorAll('small, em')) {
    if (mark.querySelector('a, [id]') || mark.hasAttribute('id')) continue;
    const txt = mark.textContent.trim();
    const m = txt.match(/^(Explicit|Classification|Functional|Context|Variant)(?: description\.| definition| explicit identification)?(?: · (distinctive witness))?$/i);
    if (!m) continue;
    if (m[2]) mark.textContent = m[2];
    else {
      const previous = mark.previousElementSibling;
      if (previous?.tagName === 'BR' && !previous.id) previous.remove();
      mark.remove();
    }
  }
  if (meta.relation) owner.append(el('small','ebs-definition-relation',RELATION_LABELS[meta.relation]));
}
function addGroupHeading(parent, role, tag='h3') {
  parent.append(el(tag,'ebs-definition-group-title',ROLE_LABELS[role]));
}
function applyTables(section, tables, entries, groups, meta) {
  const first = tables[0];
  const header = first.tHead;
  const count = header?.rows[0]?.cells.length || entries[0].node.cells.length;
  // Do not collapse distinct table schemas or remove substantive captions/IDs.
  if (!header || tables.some(t=>t.tHead?.textContent.trim()!==header.textContent.trim() ||
        t.tHead.rows[0].cells.length!==count) ||
      tables.slice(1).some(t=>t.id || t.caption || t.tFoot ||
        t.querySelector('thead [id], tbody[id]'))) return false;
  const oldGroups = tables.flatMap(t=>[...t.tBodies]).flatMap(b=>[...b.rows])
      .filter(r=>!entries.some(e=>e.node===r));
  if (oldGroups.some(r=>r.id || r.querySelector('a, [id]') ||
      !r.querySelector('th[scope="rowgroup"]'))) return false;
  // Retain meaningful thematic labels as optional row-level reading aids.
  for (const table of tables) for (const body of table.tBodies) {
    const head = body.querySelector(':scope > tr > th[scope="rowgroup"]');
    if (head && !section.querySelector('.ana-definition')) {
      for (const row of body.rows) {
        const entry = entries.find(e=>e.node===row);
        if (entry && head.textContent.trim()) entry.theme=head.textContent.trim();
      }
    }
  }
  // Existing first table, header and caption remain; move original row nodes.
  // Collect old bodies before adding so no family row is duplicated.
  const oldBodies = tables.flatMap(t=>[...t.tBodies]);
  const firstParent = first.parentElement;
  for (const [role, list] of Object.entries(groups)) {
    if (!list.length) continue;
    const body = el('tbody','ebs-definition-group');
    body.dataset.definitionRole = role;
    const band = el('tr','ebs-definition-band');
    const th = el('th',null,ROLE_LABELS[role]); th.scope='rowgroup'; th.colSpan=count;
    band.append(th); body.append(band);
    for (const entry of entries.filter(e=>meta.get(e.id).role===role)) {
      entry.node.dataset.definitionFamily=entry.id;
      const owner=entry.node.cells[0];
      label(entry.node,meta.get(entry.id),owner);
      if (entry.theme) owner.append(el('small','ebs-definition-theme',entry.theme));
      body.append(entry.node);
    }
    first.append(body);
  }
  oldBodies.forEach(b=>b.remove());
  for (const t of tables.slice(1)) {
    const parent=t.parentElement;
    // The multiple-table legacy pattern has only a simple presentation heading.
    const wrap=parent.children.length===1 && !parent.id &&
      parent.matches('.ebs-editorial-table-wrap,.concept-magazine-table-scroll') ? parent : t;
    const prev=wrap.previousElementSibling;
    if (prev?.matches('h3:not([id])') && !prev.querySelector('a, [id]')) prev.remove();
    wrap.remove();
  }
  if (tables.length>1) {
    const prev=firstParent.previousElementSibling;
    if (prev?.matches('h3:not([id])') && !prev.querySelector('a, [id]')) prev.remove();
  }
  first.classList.add('ebs-definition-table','ebs-editorial-table');
  // Explicit native-equivalent roles keep the table readable to assistive
  // technology when CSS stacks its cells on narrow reading measures.
  first.setAttribute('role','table');
  for (const body of [first.tHead,...first.tBodies]) {
    body.setAttribute('role','rowgroup');
    for (const row of body.rows) {
      row.setAttribute('role','row');
      for (const cell of row.cells)
        cell.setAttribute('role',cell.tagName==='TD'?'cell':
          (body===first.tHead?'columnheader':'rowheader'));
    }
  }
  return true;
}
function applyList(list, entries, groups, meta) {
  const block=el('div','ebs-definition-groups');
  for (const [role, members] of Object.entries(groups)) {
    if (!members.length) continue;
    const group=el('div','ebs-definition-list-group');
    group.dataset.definitionRole=role;
    addGroupHeading(group,role);
    const ul=list.cloneNode(false); ul.removeAttribute('id');
    for (const entry of entries.filter(e=>meta.get(e.id).role===role)) {
      entry.node.dataset.definitionFamily=entry.id;
      label(entry.node,meta.get(entry.id),entry.node);
      ul.append(entry.node);
    }
    group.append(ul); block.append(group);
  }
  list.replaceWith(block);
}
function applyPairs(entries, groups, meta) {
  const block=el('div','ebs-definition-groups');
  entries[0].heading.before(block);
  for (const [role, members] of Object.entries(groups)) {
    if (!members.length) continue;
    const group=el('div','ebs-definition-list-group');
    group.dataset.definitionRole=role;
    addGroupHeading(group,role);
    for (const entry of entries.filter(e=>meta.get(e.id).role===role)) {
      const heading=el('h4','ebs-definition-family-title');
      for (const attr of entry.heading.attributes) if (attr.name!=='class') heading.setAttribute(attr.name,attr.value);
      heading.dataset.definitionFamily=entry.id;
      heading.append(...entry.heading.childNodes);
      label(entry.node,meta.get(entry.id),heading);
      group.append(heading,entry.node);
      entry.heading.remove();
    }
    block.append(group);
  }
}
export function groupDefinitionSection(section, families) {
  if (!section || section.dataset.ebsDefinitionGroups) return false;
  const groups=definitionPlan(families);
  if (!groups) return false;
  const meta=new Map(Object.values(groups).flat().map(x=>[x.id,x]));
  const aliases=new Map();
  // The archival breathing overview points to detailed family headings, which
  // themselves link to a stable catalogue family.
  for (const detail of section.querySelectorAll('.ana-definition')) {
    const id=detail.querySelector('[id]')?.id, key=keyFor(detail,meta,aliases);
    if (id && key) aliases.set(id,key);
  }
  const tables=[...section.querySelectorAll('table')].filter(t=>
    [...t.tBodies].flatMap(b=>[...b.rows]).some(r=>keyFor(r,meta,aliases)));
  const rows=tables.flatMap(t=>[...t.tBodies]).flatMap(b=>[...b.rows]);
  const entries=rows.flatMap(node=>{
    const id=keyFor(node,meta,aliases);
    return id?[{id,node}]:[];
  });
  let applied=false;
  if (tables.length && sameMembers(entries,meta)) {
    applied=applyTables(section,tables,entries,groups,meta);
  } else if (!tables.length) {
    const list=[...section.querySelectorAll(':scope > ul')].find(u=>[...u.children].some(n=>keyFor(n,meta,aliases)));
    if (list && !list.id) {
      const items=[...list.children].map(node=>({node,id:keyFor(node,meta,aliases)}));
      if (sameMembers(items,meta)) { applyList(list,items,groups,meta); applied=true; }
    } else {
      const pairs=[...section.querySelectorAll(':scope > h3')].filter(h=>keyFor(h,meta,aliases))
        .map(heading=>({heading,id:keyFor(heading,meta,aliases),node:heading.nextElementSibling}));
      if (sameMembers(pairs,meta)&&pairs.every(p=>p.node?.tagName==='P')) {
        applyPairs(pairs,groups,meta); applied=true;
      }
    }
  }
  if (!applied) return false; // unknown structure: leave the original entirely intact
  section.dataset.ebsDefinitionGroups='1';
  note(section,groups);
  return true;
}

export async function enhanceDefinitionGroups() {
  const match=location.pathname.match(/^\/study\/([a-z0-9-]+)\/(?:index\.html|article\.html|research\.html)?$/);
  const section=document.querySelector('section#definitions');
  if (!match || !section || section.dataset.ebsDefinitionGroups) return false;
  const response=await fetch('/scripts/concept-definitions/'+match[1]+'.json');
  if (!response.ok) return false; // a legacy study without a catalogue stays untouched
  const profile=await response.json();
  if (profile.concept!==match[1] || !Array.isArray(profile.families)) return false;
  if (!groupDefinitionSection(section,profile.families)) return false;
  if (!document.querySelector('link[data-ebs-definition-groups]')) {
    const link=el('link'); link.rel='stylesheet'; const v=document.querySelector('meta[name="ebs-template-version"]')?.content;
    link.href='/assets/definition-groups.css?v='+(/^[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/.test(v||'')?v:'2');
    link.dataset.ebsDefinitionGroups=''; document.head.append(link);
  }
  return true;
}
