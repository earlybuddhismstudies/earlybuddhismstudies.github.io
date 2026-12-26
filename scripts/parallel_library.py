"""Bundle each exact direct pair once without promoting any study's evidence."""
from functools import lru_cache
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sqlite3

from check_research_status import ROOT, stage
from research_database import reference


def pair_path(base,witness):
    for uid in (base,witness):
        if not re.fullmatch(r'(?:sa-[23]\.[0-9]+|[a-z]+[0-9]+(?:[.-][0-9]+)*)',uid):
            raise ValueError('Invalid pair identifier '+uid)
    return f'pairs/{base}/{witness}.json'


class Prose(HTMLParser):
    def __init__(self,html):
        super().__init__()
        self.parts = []
        self.links = []
        self.feed(html)
        self.close()
        self.text = ' '.join(''.join(self.parts).split())

    def handle_starttag(self,tag,attrs):
        if tag in ('p','br'):
            self.parts.append(' ')
        href = dict(attrs).get('href')
        if tag=='a' and href:
            self.links.append(href)

    def handle_data(self,text):
        self.parts.append(text)


def extract(study,page,row,edition,read):
    ev = row['evidence']
    if (study,row['base'],row['witness']) != ('concept/'+ev['concept'],ev['base'],ev['witness']):
        raise ValueError('Evidence assigned to another study or pair')
    captured = {}
    if stage(ev,read(page),captured) != row['stage']:
        raise ValueError('Review stage mismatch')
    originals = ev['originals']
    item = dict(study=study,page=page,stage=row['stage'],originals=originals,
                ref=reference(originals['pali']),edition_check=originals['bilara']!=edition)
    for name,html in captured.items():
        prose = Prose(html)
        item[name] = dict(anchor=ev[name]['id'],sha256=ev[name]['sha256'],
                          text=prose.text,links=prose.links)
    return item


def collect(db,queue,inventory,read):
    head,bilara,sc = db.execute('SELECT * FROM editions').fetchone()
    if (queue['revision'],queue['bilara'],queue['sc_data'],inventory['revision']) != (head,bilara,sc,head):
        raise ValueError('Mismatched library revisions')
    leads = {}
    for slug,rows in inventory['concepts'].items():
        for r in rows:
            if r['passages']:
                leads['concept/'+slug,r['base'],r['witness']] = dict(
                    signal=r['signal'],passages=r['passages'])
    groups = {}
    seen = set()
    for study,base,witness,status,raw,page in db.execute(
            'SELECT p.*,s.article FROM parallels p JOIN studies s USING(study) ORDER BY base,witness,study'):
        key = (study,base,witness)
        if key in seen:
            raise ValueError('Duplicate study pair')
        seen.add(key)
        row = json.loads(raw)
        if (row['base'],row['witness'],row.get('stage','catalogue')) != (base,witness,status):
            raise ValueError('Pair metadata mismatch')
        group = groups.setdefault((base,witness),dict(base=base,witness=witness,revision=head,
            bilara=bilara,sc_data=sc,records=[],leads=[],tasks=[],relations=[]))
        for relation in row['relations']:
            if relation not in group['relations']:
                group['relations'].append(relation)
        if status in ('finding','comparison','originals'):
            group['records'].append(extract(study,page,row,bilara,read))
        elif status in ('identified','catalogue'):
            if key in leads:
                group['leads'].append(dict(study=study,**leads.pop(key)))
            elif row.get('shared_blocks'):
                group['leads'].append(dict(study=study,signal='same-block',
                                           locations=row['shared_blocks']))
        else:
            raise ValueError('Unknown stage')
    if leads:
        raise ValueError('Unmatched direct lead')
    assigned = set()
    for n,task in enumerate(queue['queue'],1):
        if task['category']!='parallel':
            continue
        detail = task['detail']
        a,b = detail['base'],detail['witness']
        key = (task['study'],a,b)
        if key not in seen or key in assigned or task['library']!=pair_path(a,b):
            raise ValueError('Missing or duplicated task routing')
        assigned.add(key)
        groups[a,b]['tasks'].append(dict(study=task['study'],rank=n,priority=task['priority'],
                                        id=task['id'],refs=detail['refs'],stage=detail['stage']))
    return groups


def summary(groups):
    index = []
    for (a,b),group in groups.items():
        tasks = group['tasks']
        comparisons = [r for r in group['records'] if 'comparison' in r]
        warnings = sum(r['edition_check'] for r in comparisons)
        index.append(dict(base=a,witness=b,path=pair_path(a,b),tasks=len(tasks),
                          first_rank=tasks[0]['rank'] if tasks else None,
                          comparisons=len(comparisons),edition_checks=warnings,
                          same_edition=len(comparisons)-warnings,lead_studies=len(group['leads'])))
    return sorted(index,key=lambda x:(x['first_rank'] is None,x['first_rank'],x['path']))


def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')


def publish(out,groups,queue):
    index = summary(groups)
    for key,group in groups.items():
        save(out/pair_path(*key),group)
    active = [r for r in index if r['tasks']]
    stats = dict(pairs=len(index),queued_pairs=len(active),tasks=sum(r['tasks'] for r in active),
                 repeated_pairs=sum(r['tasks']>1 for r in active),
                 comparisons=sum(r['comparisons'] for r in index),
                 documented_pairs=sum(r['comparisons']>0 for r in index),
                 edition_checks=sum(r['edition_checks'] for r in index),
                 queued_with_same_edition=sum(r['same_edition']>0 for r in active),
                 tasks_with_same_edition=sum(r['tasks'] for r in active if r['same_edition']))
    save(out/'index.json',dict(revision=queue['revision'],statistics=stats,pairs=index))
    lines = ['## Parallel analysis library','',queue['revision'],'',
        f"{stats['tasks']} open tasks across {len(active)} direct pairs. {stats['comparisons']} documented comparisons.",
        'Read the library path from a parallel task in research-queue/index.json. Each file retains its own source versions and exact study IDs.',
        'Records include editorial prose with the original HTML block hash and links. Resolve relative links against page at revision. Check the original witnesses and the question in the target study.',
        'Same edition compares only the recorded Bilara commit. Inspect each CBETA line range and revision independently. Recheck records marked edition_check before reuse.',
        'Leads are unverified locators. A task may concern another passage in the same discourse. No review or conclusion transfers. Resemblance leads remain outside this direct-pair library.',
        '', '### Frequently requested pairs with a prior comparison on the current Bilara revision','']
    for row in sorted([r for r in active if r['same_edition']],key=lambda r:-r['tasks'])[:10]:
        lines.append("- {path} · {tasks} tasks · {same_edition} comparisons".format(**row))
    text = '\n'.join(lines)+'\n'
    (out/'start.md').write_text(text)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(text,file=f)
    print(stats)


if __name__=='__main__':
    @lru_cache(None)
    def read(page):
        return (ROOT/page).read_text()
    queue = json.loads(Path('research-queue/index.json').read_text())
    inventory = json.loads(Path('comparison-inventory.json').read_text())
    with sqlite3.connect('file:research-database/research.sqlite?mode=ro',uri=True) as db:
        groups = collect(db,queue,inventory,read)
    publish(Path('parallel-library'),groups,queue)
