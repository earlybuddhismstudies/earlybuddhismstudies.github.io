"""Combine same-run editorial evidence. Never infer completion from citation counts."""
from collections import Counter
import csv
import json
import os
from pathlib import Path
import re

from check_research_status import STAGES, ROOT


def read(path):
    return Path(path).read_text(encoding='utf-8')


def load(path):
    return json.loads(read(path))


def tasks(status, stages, queue, missing, coverage, final):
    actions = []
    # Advance recorded work before adding a new candidate. A finding ends this queue only.
    for stage, action in [('comparison', 'Assess the comparison for a finding'),
                          ('originals', 'Compare both original passages')]:
        for pair in sorted(stages):
            if stages[pair] == stage:
                actions.append(f'{action} ({" / ".join(pair)})')
                break
    for priority in (1, 2, 3):
        for row in queue:
            pair = row['base'], row['witness']
            if row['priority'] != priority or stages[pair] != 'identified':
                continue
            refs = row['overlap'] or row['linked'] or row['hits']
            base = refs[0] if refs else row['base']
            actions.append(f'Check P{priority} candidate {base} / {row["witness"]} ({row["reason"]})')
            break
        if priority == 1:
            if status == 'legacy-backlog':
                actions.append('Build the structured definition catalogue')
            elif coverage:
                actions.append('Review coverage for '+coverage[0]['tradition'])
            elif status != 'complete':
                actions.append('Reassess the open definition profile')
            if missing:
                actions.append('Check lexical candidate '+missing[0]+' in context')
    if 'identified' in stages.values() and not any(a.startswith('Check P') for a in actions):
        pair = min(p for p,v in stages.items() if v == 'identified')
        actions.append('Locate both original passages ('+' / '.join(pair)+')')
    if not final:
        actions.append('Document the final review and reconcile the register')
    return actions or ['Recheck scope and contrary evidence']


def build(reg, reviews, priorities, definitions, finals, profiles):
    revision = reg['revision']
    if not revision or any(r['revision'] != revision for r in (reviews, priorities)):
        raise ValueError('Revision mismatch')
    if priorities['relationships'] != reviews['source'] or reg['corpus'] != priorities['corpus']:
        raise ValueError('Source mismatch')
    ids = set(reg['concepts'])
    if (not ids or ids != set(reviews['concepts']) or ids != set(priorities['concepts'])
            or ids != set(definitions['concepts']) or not set(finals) <= ids):
        raise ValueError('Study inventory mismatch')
    result = {}
    for slug in sorted(ids):
        if not re.fullmatch('[a-z0-9-]+', slug):
            raise ValueError('Invalid slug')
        r = reg['concepts'][slug]
        stage_rows = reviews['concepts'][slug]
        queue = priorities['concepts'][slug]
        stages = {(p['base'], p['witness']):p['stage'] for p in stage_rows}
        expected = {(p['base'],p['witness']) for p in stage_rows if p['citation']=='not-detected'}
        actual = {(p['base'],p['witness']) for p in queue}
        if (len(stages)!=len(stage_rows) or set(stages.values())-set(STAGES)
                or actual!=expected or len(actual)!=len(queue)):
            raise ValueError('Pair mismatch '+slug)
        status = definitions['concepts'][slug]['status']
        profile = profiles.get(slug)
        if (profile is None) != (status == 'legacy-backlog') or (profile and profile['status'] != status):
            raise ValueError('Definition status mismatch '+slug)
        coverage = [c for c in profile['coverage'] if c['status']!='reviewed' or c.get('gaps')] if profile else []
        missing = r['no_direct_citation']
        final = slug in finals
        actions = tasks(status, stages, queue, missing, coverage, final)
        counts = Counter(stages.values())
        result[slug] = dict(definitions=status, final_record=final,
            candidate_ids=r['candidate_uids'], register_matches=len(r['register_matches']),
            cited_elsewhere=len(r['cited_elsewhere']), uncited=len(missing),
            **{s:counts[s] for s in STAGES},
            **{'p'+str(i):sum(p['priority']==i for p in queue) for i in (1,2,3)},
            next_action=actions[0], actions=actions, open_coverage=coverage if profile else None,
            uncited_ids=missing)
    return dict(revision=revision, corpus=reg['corpus'], relationships=reviews['source'],
                scope='Per-study signals only. Unrecorded work may exist. P1–P3 are citation leads, not verified parallels.',
                concepts=result)


def render(report):
    rows = report['concepts']
    lines = ['## Concept research overview', '',
             'Each study links to its article. Stages count direct Āgama pairs once per study, at the highest recorded stage.',
             'Uncited counts lexical candidate IDs without a detected direct citation. P1 counts high-priority citation leads. A final record covers its declared scope only.', '',
             '| Study | Definitions | Final record | Uncited | Identified | Originals | Comparison | Finding | P1 | Suggested first task |',
             '|---|---|---|---:|---:|---:|---:|---:|---:|---|']
    for slug, row in rows.items():
        fields = [f'[{slug}](https://earlybuddhismstudies.github.io/study/{slug}/)',
                  row['definitions'], 'yes' if row['final_record'] else '—',
                  *(str(row[k]) for k in ('uncited', *STAGES, 'p1')), row['next_action'].replace('|',r'\|')]
        lines.append('| '+' | '.join(fields)+' |')
    return '\n'.join(lines)+'\n'


def main():
    definitions = load('concept-definitions.json')
    profiles = {k:load(ROOT/'scripts/concept-definitions'/f'{k}.json')
                for k,v in definitions['concepts'].items() if v['status']!='legacy-backlog'}
    report = build(load('all-registers.json'), load('research-status.json'),
                   load('parallel-priorities.json'), definitions,
                   load(ROOT/'scripts/concept-final-reviews.json'), profiles)
    if os.getenv('GITHUB_SHA',report['revision']) != report['revision']:
        raise ValueError('Wrong checkout')
    rows = report['concepts']
    summary = render(report)
    Path('research-overview.md').write_text(summary)
    Path('research-overview.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    with open('research-overview.csv','w',encoding='utf-8-sig',newline='') as f:
        keys = [k for k in next(iter(rows.values())) if k not in ('actions','open_coverage','uncited_ids')]
        writer = csv.DictWriter(f, fieldnames=['study',*keys],extrasaction='ignore')
        writer.writeheader()
        for slug,row in rows.items():
            writer.writerow(dict(study=slug,**row))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            f.write('\n'+summary)
    print('Overview',len(rows),{k:sum(r[k] for r in rows.values()) for k in (*STAGES,'p1','uncited','final_record')})


if __name__ == '__main__':
    main()
