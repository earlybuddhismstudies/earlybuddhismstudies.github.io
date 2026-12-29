"""Read-only EBS research triage. The order is editorial, never a confidence score."""
from collections import Counter, defaultdict
import json
import os
from pathlib import Path
import re
import sqlite3

from research_impact import compare, digest, git
from research_dependencies import Dependencies, SCHEMA_VERSION, task_identity
from parallel_library import pair_path

POLICY = {
    0:'Restore missing comparisons or investigate audit errors',
    1:'Check sources, edition warnings and direct impacts',
    2:'Advance comparisons, coverage and high-priority leads',
    3:'Inspect open profiles, registers and contextual leads',
    4:'Screen broader candidates and check final-review prerequisites',
}


def load(path):
    return json.loads(Path(path).read_text())


def impact_items(add, impact):
    if impact['status'] != 'compared':
        add(0,'project','baseline','Restore the queue comparison baseline',impact)
        return
    changes = {r['id']:r for r in impact['changes']}
    def evidence(ids):
        return sorted([dict(study=changes[i]['study'],side=changes[i]['side'],
                            fingerprint=changes[i]['fingerprint']) for i in ids],key=digest)
    for row in impact['queue']:
        direct = row['reason']=='direct'
        add(1 if direct else 3,row['target'],'impact-'+row['reason'],
            'Review changed evidence at '+row['ref'],
            dict(ref=row['ref'],sources=evidence(row['changes'])))
    grouped = defaultdict(list)
    for row in changes.values():
        if row['edition_warning'] or not row['refs'] or row['unmatched']:
            grouped[row['study'],row['edition_warning']].append(row['id'])
    for (study,warning),ids in grouped.items():
        add(1 if warning else 3,study,'impact-edition' if warning else 'impact-manual',
            'Check edition' if warning else 'Inspect changes without a matched target',evidence(ids))


def pairs(db,add):
    for study,base,witness,stage,raw in db.execute('SELECT * FROM parallels'):
        if stage=='finding':
            continue
        row = json.loads(raw)
        if stage=='comparison':
            rank,task = 2,'Assess the documented comparison'
        elif stage=='originals':
            rank,task = 2,'Compare the recorded originals'
        elif stage=='catalogue':
            rank = 2 if row['focus']=='base' else 3 if row['status']=='same-block' else 4
            task = 'Check existing discussion and relevance'
        elif stage=='identified':
            rank = {1:2,2:3,3:4,None:3}[row['priority']]
            task = 'Check relevance and locate original passages'
        else:
            raise ValueError('Unknown parallel stage '+stage)
        add(rank,study,'parallel',task+' '+base+' / '+witness,
            dict(base=base,witness=witness,stage=stage,status=row['status'],
                 focus=row.get('focus'),lead_priority=row.get('priority'),
                 reason=row.get('reason'),refs=row.get('relevant_refs',[]),
                 evidence=digest(row.get('evidence'))))


def studies(db,add):
    for study,article,raw in db.execute('SELECT * FROM studies'):
        r = json.loads(raw)
        if study.startswith('concept/'):
            coverage = r.get('open_coverage')
            if coverage:
                for gap in coverage:
                    add(2,study,'definitions','Check definition coverage for '+gap['tradition'],gap)
            elif r['definitions']!='complete':
                add(2,study,'definitions','Build or review the structured definition catalogue',r['definitions'])
            if r['uncited']:
                add(3,study,'register','Check uncited lexical candidates in context',
                    dict(count=r['uncited'],ids=r['uncited_ids']))
            if not r['final_record']:
                add(4,study,'final-review','Check prerequisites before documenting final review',
                    dict(definitions=r['definitions'],identified=r['identified'],uncited=r['uncited']))
        else:
            for address in r['addresses_to_check']:
                add(1,study,'address','Verify source address',address)
            if r['unindexed_bases']:
                add(3,study,'catalogue','Check coverage outside the relationship index',sorted(r['unindexed_bases']))
            if not r['exact_anchors']:
                add(3,study,'anchors','Check whether precise Pāli links are appropriate',article)
            for action in r['actions']:
                if action.startswith('Check related.jsonl'):
                    add(3,study,'base-coverage',action,article)
    for study,ref,anchor,edition in db.execute('SELECT * FROM recheck'):
        add(1,study,'edition','Compare Bilara revisions before reuse at '+ref,
            dict(ref=ref,anchor=anchor,earlier=edition))


def audits(add,quality,quotes,brief):
    for path,row in quality['pages'].items():
        study = 'concept/'+path.split('/')[1]
        for message in row['errors']:
            add(0,study,'quality-error',message,path)
        for message in row['review']:
            add(3,study,'quality-review',message,path)
    grouped = defaultdict(list)
    for row in quotes['rows']:
        status = row['status']
        if status in ('unresolved','multiple-matches','conflict') or status.endswith('-review'):
            grouped[row['path'],status].append(dict(ref=row.get('ref'),offset=row['offset']))
    for (path,status),items in grouped.items():
        priority = 1 if status in ('unresolved','conflict') else 3
        if 'preview' in path and status!='conflict':
            priority = 4
        add(priority,'concept/'+path.split('/')[1],'quotation','Inspect quotation flags in '+path,
            dict(path=path,status=status,locations=items))
    if quotes['conflicts']:
        add(0,'project','quotation-conflict','Investigate quotation conflicts',quotes['conflicts'])
    for key in brief['pending']:
        add(3,'research/'+key,'profile','Document the evidence profile','research.html#'+key)
    for key,issues in brief['review'].items():
        add(1,'research/'+key,'evidence','Review the full finding and its references',issues)
    if brief['errors']:
        add(0,'project','evidence-error','Check hypothesis evidence errors',brief['errors'])


def order(rows):
    # One task per study per round within each priority.
    counts = Counter()
    for r in sorted(rows,key=lambda x:(x['priority'],x['category'],x['action'],x['id'])):
        key = r['priority'],r['study']
        counts[key] += 1
        r['round'] = counts[key]
    return sorted(rows,key=lambda x:(x['priority'],x['round'],x['category'],x['study'],x['id']))


def build(db,impact,quality,quotes,brief,ledger,source_reader=None,resource_reader=None):
    head,bilara,sc = db.execute('SELECT * FROM editions').fetchone()
    if (impact['head']!=head or impact['base']!=ledger['baseline'] or
            any(r['revision']!=head for r in [quality,quotes,brief]) or
            brief['edition']!=bilara or quotes['corpus']['commit']!=bilara):
        raise ValueError('Inconsistent queue inputs')
    reviewed = ledger['reviewed']
    for key,decision in reviewed.items():
        if (not isinstance(key,str) or not re.fullmatch('[a-f0-9]{64}',key) or not isinstance(decision,dict)
                or not isinstance(decision.get('reason'),str) or not decision['reason'].strip()
                or not isinstance(decision.get('source'),str) or not decision['source'].strip()):
            raise ValueError('Each reviewed snapshot needs a reason and source')
        if ('task_key' in decision or 'dependency_hash' in decision) and any(
                not isinstance(decision.get(field),str) or not re.fullmatch('[a-f0-9]{64}',decision[field])
                for field in ('task_key','dependency_hash')):
            raise ValueError('Reviewed task metadata needs both task_key and dependency_hash')
        if 'migrated_from' in decision and (not isinstance(decision['migrated_from'],str)
                or not re.fullmatch('[a-f0-9]{64}',decision['migrated_from'])
                or decision['migrated_from'] not in reviewed or decision['migrated_from']==key
                or 'task_key' not in decision or 'dependency_hash' not in decision):
            raise ValueError('An explicit migration needs the retained old decision and current task metadata')
    pages = dict(db.execute('SELECT study,article FROM studies'))
    snapshots = {}
    for study,body,links in db.execute('SELECT study,body,links FROM notes ORDER BY id'):
        snapshots.setdefault(study,[]).append((body,links))
    versions = {s:digest(rows) for s,rows in snapshots.items()}
    profiles = {}
    for key in brief.get('pending',[]):
        profile = load('review-brief/'+key+'.json')
        versions['research/'+key] = digest(profile)
        profiles['research/'+key] = profile
    for key in brief.get('review',{}):
        if 'research/'+key not in profiles:
            path = Path('review-brief/'+key+'.json')
            profiles['research/'+key] = load(path) if path.is_file() else None
    dependencies = Dependencies(db,source_reader,profiles,resource_reader)
    active = {}
    closed = set()
    legacy_candidates = []
    protected = set()
    identities = {}
    def add(rank,study,category,action,detail):
        page = pages.get(study)
        if study.startswith('research/'):
            page = 'research.html#'+study.split('/')[1]
        # Preserve the exact old algorithm for an auditable, read-only migration
        # candidate report. An old ID never closes a newly computed snapshot.
        legacy = digest([study,category,action,detail,versions.get(study),bilara,sc])
        task_key = task_identity(study,category,action,detail)
        dependency = dependencies.build(rank,study,category,action,detail)
        key = digest(['research-queue-snapshot-v2',task_key,dependency['dependency_hash']])
        if task_key in identities and identities[task_key]!=key:
            raise ValueError('Ambiguous stable task identity in current queue')
        identities[task_key] = key
        row = dict(id=key,task_key=task_key,legacy_snapshot_id=legacy,**dependency,
                   priority=rank,study=study,page=page,category=category,action=action,detail=detail)
        if legacy in reviewed:
            legacy_candidates.append(dict(legacy_snapshot_id=legacy,id=key,task_key=task_key,
                dependency_hash=dependency['dependency_hash'],dependency_scope=dependency['dependency_scope'],
                study=study,category=category,requires_full_context_check=True,
                match_basis='Exact legacy task, study-note and edition snapshot; no automatic migration'))
        if key in reviewed and 'task_key' in reviewed[key] and (
                reviewed[key]['task_key']!=task_key or reviewed[key]['dependency_hash']!=dependency['dependency_hash']):
            raise ValueError('Reviewed snapshot metadata does not match current task')
        if key in reviewed and (rank>=2 or category in ('impact-direct','quotation','edition','impact-edition')):
            closed.add(key)
            return
        if key in reviewed:
            protected.add(key)
        active[key] = row
    impact_items(add,impact)
    audits(add,quality,quotes,brief)
    studies(db,add)
    pairs(db,add)
    rows = order(list(active.values()))
    for row in rows:
        row['packet'] = 'tasks/'+row['id']+'.json'
        if row['category']=='parallel':
            row['library'] = pair_path(row['detail']['base'],row['detail']['witness'])
    migrations = defaultdict(list)
    for key in sorted(closed):
        if 'migrated_from' in reviewed[key]:
            migrations[reviewed[key]['migrated_from']].append(key)
    # This records an explicit, grounded new decision. It does not use a stable
    # key, an old hash or migration metadata to close any other snapshot.
    legacy_candidates = [r for r in legacy_candidates if r['id'] not in closed]
    candidates = {r['legacy_snapshot_id'] for r in legacy_candidates}
    decisions = [dict(id=key,reason=reviewed[key]['reason'],source=reviewed[key]['source'],
                      status='reused' if key in closed else 'protected-task' if key in protected else
                      'migrated-legacy' if key in migrations else
                      'legacy-candidate' if key in candidates else 'unmatched',
                      decision=reviewed[key],migrated_to=migrations.get(key,[])) for key in sorted(reviewed)]
    return dict(schema_version=2,dependency_schema_version=SCHEMA_VERSION,
                revision=head,bilara=bilara,sc_data=sc,baseline=impact['base'],
                comparison=impact['status'],policy=POLICY,reviewed=sorted(closed),
                unmatched_decisions=sorted(set(reviewed)-closed-set(migrations)),total=len(rows),
                migrated_decisions=sorted(migrations),
                review_decisions=decisions,legacy_review_candidates=sorted(legacy_candidates,key=lambda r:r['id']),
                legacy_decisions=sorted(key for key in reviewed if key not in closed and 'task_key' not in reviewed[key]),
                priorities=dict(sorted(Counter(x['priority'] for x in rows).items())),
                categories=dict(sorted(Counter(x['category'] for x in rows).items())),
                indexed_studies=len(pages),pending_by_study=dict(sorted(Counter(x['study'] for x in rows).items())),
                queue=rows)


def write(out,data,impact):
    out.mkdir(exist_ok=True)
    # The machine queue repeats dependency manifests across tasks. Preserve every
    # value and hash, but omit indentation so the bounded consumer can read it.
    index_path = out/'index.json'
    with index_path.open('w', encoding='utf-8') as stream:
        json.dump(data, stream, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
        stream.write('\n')
    print(f'Research queue index bytes: {index_path.stat().st_size}')
    (out/'impact.json').write_text(json.dumps(impact,ensure_ascii=False,indent=2)+'\n', encoding='utf-8')
    lines = ['## EBS research queue','',
             f"Revision {data['revision']}. Cumulative comparison from {data['baseline']} ({data['comparison']}).",
             f"{data['total']} open tasks. Review candidates only. Check earlier work before starting a comparison.",
             '','### Priority counts','']
    lines[4:4] = [f"{len(data.get('reviewed',[]))} exact snapshots reused; "
                   f"{len(data.get('unmatched_decisions',[]))} earlier decisions retained but not applied.",
                   f"{len(data.get('migrated_decisions',[]))} legacy decisions retained with explicit migration provenance.",
                   'Stable task keys track continuity. Dependency hashes cover complete relevant editorial sections, '
                   'uncertain context and pinned source editions; missing context uses a conservative fallback.']
    for rank,label in POLICY.items():
        lines.append(f"- P{rank} · {data['priorities'].get(rank,0)} · {label}")
    lines.extend(['','### First 15 tasks',''])
    for n,r in enumerate(data['queue'][:15],1):
        lines.append(f"{n}. P{r['priority']} · {r['study']} · {r['action']} · {r['id'][:12]}")
    if data.get('legacy_review_candidates'):
        lines.extend(['','### Earlier snapshot decisions','',
            f"{len(data['legacy_review_candidates'])} exact legacy snapshots have migration candidates in index.json. "
            'They remain open. Check the original decision and full source context before explicitly recording a new snapshot; '
            'retain the old decision and migration provenance.'])
    lines.extend(['','Open the packet path in task-packets from this run first. For more context use the parallel-library path. Filter index.json by study, category or full ID. For impacts, match source fingerprints in impact.json to inspect the two revisions. Use the same-run database and the relevant research packet. Check _maintainers/project-handbook.md#research-queue for review rules.'])
    summary = '\n'.join(lines)+'\n'
    (out/'start.md').write_text(summary)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(summary,file=f)


if __name__=='__main__':
    ledger = load('scripts/queue-reviews.json')
    with sqlite3.connect('file:research-database/research.sqlite?mode=ro',uri=True) as db:
        impact = compare(db,ledger['baseline'],git('rev-parse','HEAD').strip())
        data = build(db,impact,load('concept-quality.json'),load('concept-quotes.json'),
                     load('review-brief/index.json'),ledger)
        write(Path('research-queue'),data,impact)
