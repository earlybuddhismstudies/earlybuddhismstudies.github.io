"""Read-only EBS research triage. The order is editorial, never a confidence score."""
from collections import Counter, defaultdict
import json
import os
from pathlib import Path
import re
import sqlite3

from research_impact import compare, digest, git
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


def build(db,impact,quality,quotes,brief,ledger):
    head,bilara,sc = db.execute('SELECT * FROM editions').fetchone()
    if (impact['head']!=head or impact['base']!=ledger['baseline'] or
            any(r['revision']!=head for r in [quality,quotes,brief]) or
            brief['edition']!=bilara or quotes['corpus']['commit']!=bilara):
        raise ValueError('Inconsistent queue inputs')
    reviewed = ledger['reviewed']
    for key,decision in reviewed.items():
        if (not re.fullmatch('[a-f0-9]{64}',key) or not decision['reason'].strip()
                or not decision['source'].strip()):
            raise ValueError('Each reviewed snapshot needs a reason and source')
    pages = dict(db.execute('SELECT study,article FROM studies'))
    snapshots = {}
    for study,body,links in db.execute('SELECT study,body,links FROM notes ORDER BY id'):
        snapshots.setdefault(study,[]).append((body,links))
    versions = {s:digest(rows) for s,rows in snapshots.items()}
    for key in brief.get('pending',[]):
        versions['research/'+key] = digest(load('review-brief/'+key+'.json'))
    active = {}
    closed = set()
    def add(rank,study,category,action,detail):
        page = pages.get(study)
        if study.startswith('research/'):
            page = 'research.html#'+study.split('/')[1]
        key = digest([study,category,action,detail,versions.get(study),bilara,sc])
        if key in reviewed and (rank>=2 or category in ('impact-direct','quotation','edition','impact-edition')):
            closed.add(key)
            return
        active[key] = dict(id=key,priority=rank,study=study,page=page,category=category,
                           action=action,detail=detail)
    impact_items(add,impact)
    audits(add,quality,quotes,brief)
    studies(db,add)
    pairs(db,add)
    rows = order(list(active.values()))
    for row in rows:
        row['packet'] = 'tasks/'+row['id']+'.json'
        if row['category']=='parallel':
            row['library'] = pair_path(row['detail']['base'],row['detail']['witness'])
    return dict(revision=head,bilara=bilara,sc_data=sc,baseline=impact['base'],
                comparison=impact['status'],policy=POLICY,reviewed=sorted(closed),
                unmatched_decisions=sorted(set(reviewed)-closed),total=len(rows),
                priorities=dict(sorted(Counter(x['priority'] for x in rows).items())),
                categories=dict(sorted(Counter(x['category'] for x in rows).items())),
                indexed_studies=len(pages),pending_by_study=dict(sorted(Counter(x['study'] for x in rows).items())),
                queue=rows)


def write(out,data,impact):
    out.mkdir(exist_ok=True)
    for filename,obj in [('index',data),('impact',impact)]:
        (out/(filename+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
    lines = ['## EBS research queue','',
             f"Revision {data['revision']}. Cumulative comparison from {data['baseline']} ({data['comparison']}).",
             f"{data['total']} open tasks. Review candidates only. Check earlier work before starting a comparison.",
             '','### Priority counts','']
    for rank,label in POLICY.items():
        lines.append(f"- P{rank} · {data['priorities'].get(rank,0)} · {label}")
    lines.extend(['','### First 15 tasks',''])
    for n,r in enumerate(data['queue'][:15],1):
        lines.append(f"{n}. P{r['priority']} · {r['study']} · {r['action']} · {r['id'][:12]}")
    lines.extend(['','Open the packet path in task-packets from this run first. For more context use the parallel-library path. Filter index.json by study, category or full ID. For impacts, match source fingerprints in impact.json to inspect the two revisions. Use the same-run database and the relevant research packet. Check Project Guide #research-queue for review rules.'])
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
