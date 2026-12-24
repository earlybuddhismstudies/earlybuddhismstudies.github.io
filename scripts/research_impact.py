"""Trace changed editorial blocks to other studies using exact passage addresses."""
from collections import defaultdict
from functools import lru_cache
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import subprocess
import unicodedata

from concept_briefs import Findings, ROOT
from hypothesis_evidence import cards, quotations
from research_database import reference
from study_briefs import Article, Directory, HUBS, chapters


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, stderr=subprocess.PIPE).decode()


def source(revision):
    paths = set(git('ls-tree','-rz','--name-only',revision).split('\0'))

    @lru_cache(None)
    def read(path):
        return git('show', revision+':'+path)

    return paths, read


def catalogue(paths, read, indexed):
    pages = {f'concept/{p.split("/")[1]}':p for p in paths
             if re.fullmatch(r'study/[a-z0-9-]+/index.html',p)}
    for kind, hub in HUBS.items():
        for slug,path in Directory(kind,read(hub)).entries.items():
            pages[kind+'/'+slug] = path
    if 'buddhas-world.html' in paths:
        pages['atlas/buddhas-world'] = 'buddhas-world.html'
    for key,path in list(pages.items()):
        if key == 'thematic/vinaya-ethical-purification':
            for child in chapters(key.split('/')[1],Article(read(path)).links):
                pages[key+'@'+child] = child
    return {k:p for k,p in pages.items() if not k.startswith('concept/') or k in indexed}


def records(read):
    groups = defaultdict(lambda: defaultdict(list))
    for row in json.loads(read('scripts/concept-reviews.json')):
        if row.get('finding'):
            groups['concept/'+row['concept']][row['finding']['id']].append(row)
    return groups


def block(study,page,anchor,text,links,extra=(),refs=(),position=None,warning=False):
    links = sorted(set(links))
    text = unicodedata.normalize('NFC',' '.join(text.split()))
    addresses = set(refs) | {r for link in links if (r:=reference(link))}
    return dict(study=study,page=page,anchor=anchor,position=position,
                excerpt=text[:180],refs=sorted(addresses),edition_warning=warning,
                fingerprint=digest([study,page,anchor,text,links,extra,sorted(addresses)]))


def page_blocks(study,path,html,ledger,edition):
    if study.startswith('concept/'):
        parser = Findings(ledger)
        parser.feed(html)
        parser.close()
        rows = parser.rows
    else:
        rows = Article(html).rows
    for row in rows:
        key = row.get('anchor') or row.get('id')
        evidence = sorted(ledger.get(key,[]),key=digest)
        refs = set()
        warning = False
        for item in evidence:
            original = item['originals']
            if original['bilara'] == edition and (ref:=reference(original['pali'])):
                refs.add(ref)
            else:
                warning = True
        yield block(study,path,key,row['text'],row['links'],evidence,refs,
                    row.get('position'),warning)


def hypotheses(read, edition):
    ledger = json.loads(read('scripts/hypothesis-evidence.json'))
    for key,html in cards(read('research.html')).items():
        profile = ledger['profiles'].get(key,{})
        warning = bool(profile and ledger['bilara'] != edition)
        refs = set() if warning else {ref for e in profile.get('evidence',[])
                                      for ref in e.get('segments',{})}
        refs.update(q['ref'] for q in quotations(html,lambda ref:None) if 'ref' in q)
        article = Article(html)
        yield block('research/'+key,'research.html',key,re.sub('<[^>]+>',' ',html),
                    article.links,[profile,re.findall(r'data-status="([^"]+)"',html)],refs,
                    warning=warning)


def difference(before, after):
    """Match unchanged blocks even after line moves. Keep both sides of edits."""
    buckets = defaultdict(list)
    for row in before:
        buckets[row['fingerprint']].append(row)
    changes = []
    for row in after:
        prior = buckets[row['fingerprint']]
        if prior:
            prior.pop()
        else:
            changes.append(dict(row,side='added'))
    changes.extend(dict(row,side='removed') for prior in buckets.values() for row in prior)
    return sorted(changes,key=lambda r:(r['study'],r['page'],r['side'],r['fingerprint']))


def trace(db, changes, current_cards):
    targets = defaultdict(lambda:defaultdict(set))
    for ref,study,page,anchor,pos in db.execute('SELECT DISTINCT ref,study,page,anchor,position FROM passage_notes'):
        targets[ref][study].add((page,anchor or '',pos))
    for card in current_cards:
        for ref in card['refs']:
            targets[ref][card['study']].add((card['page'],card['anchor'],'null'))
    base = {study.split('/')[1]:study for study, in db.execute(
        "SELECT study FROM studies WHERE study LIKE 'textual/%'")}
    queue = defaultdict(set)
    for number,row in enumerate(changes,1):
        row['id'] = number
        row['unmatched'] = []
        for ref in row['refs']:
            other = set(targets[ref]) - {row['study']}
            for study in other:
                queue['direct',study,ref].add(number)
            uid = ref.partition(':')[0]
            primary = base.get(uid)
            if primary and primary != row['study'] and primary not in other and db.execute(
                    "SELECT 1 FROM uses WHERE study=? AND ref=? AND role='base'",(primary,ref)).fetchone():
                queue['base',primary,ref].add(number)
                other.add(primary)
            if not other:
                row['unmatched'].append(ref)
    return [dict(reason=reason,target=study,ref=ref,changes=sorted(ids),
                 locations=[dict(page=p,anchor=a,position=json.loads(pos))
                            for p,a,pos in sorted(targets[ref][study])])
            for (reason,study,ref),ids in sorted(queue.items(),key=lambda x:(x[0][0]!='direct',x[0]))]


def compare(db,base,head):
    revision,edition,sc = db.execute('SELECT * FROM editions').fetchone()
    if revision != head:
        raise ValueError('Database does not match HEAD')
    result = dict(base=base,head=head,bilara=edition,sc_data=sc)
    if not re.fullmatch('[a-f0-9]{40}',base) or base == '0'*40:
        return dict(result,status='baseline-required',reason='No valid starting revision')
    try:
        old,previous = source(base)
        new,current = source(head)
        paths = set(git('diff','--name-only','--no-renames','-z',base,head,'--').split('\0'))-{''}
        indexed = dict(db.execute('SELECT study,article FROM studies'))
        deleted = {'concept/'+p.split('/')[1] for p in old-new if re.fullmatch(r'study/[a-z0-9-]+/index.html',p)}
        left = catalogue(old,previous,set(indexed)|deleted)
        right = catalogue(new,current,indexed)
        a,b = records(previous),records(current)
        now = list(hypotheses(current,edition))
        before,after = list(hypotheses(previous,edition)),list(now)
        for key in sorted(left.keys()|right.keys()):
            study = key.partition('@')[0]
            if left.get(key)==right.get(key) and right[key] not in paths and a[study]==b[study]:
                continue
            if key in left:
                before.extend(page_blocks(study,left[key],previous(left[key]),a[study],edition))
            if key in right:
                after.extend(page_blocks(study,right[key],current(right[key]),b[study],edition))
    except (subprocess.CalledProcessError,ValueError,KeyError,IndexError,TypeError) as error:
        return dict(result,status='baseline-required',reason='Check revisions and source formats: '+type(error).__name__)
    changes = difference(before,after)
    queue = trace(db,changes,now)
    return dict(result,status='compared',changes=changes,queue=queue,
                changed_files=sorted(paths),targets=sorted({r['target'] for r in queue}))


def report(result):
    lines = ['## Cross-study impact review','',
             'Download research-impact and filter index.json by target or change ID.',
             'Base '+(result['base'] if re.fullmatch('[a-f0-9]{40}',result['base']) else 'unavailable')+' → '+result['head'],'']
    if result['status']!='compared':
        return '\n'.join(lines+['**Comparison unavailable.** '+result['reason']+
            '. Run the audit with the last reviewed full commit SHA.'])
    changes,queue = result['changes'],result['queue']
    lines += [f"{len(changes)} added or removed blocks, {len(queue)} review items across {len(result['targets'])} targets.",
              f"Blocks without precise addresses to inspect manually: {sum(not r['refs'] for r in changes)}.",
              'An edit may appear on both sides. Removed blocks refer to the base revision. Check edition warnings and unmatched references.',
              'Direct means a shared address in a block or evidence record. Base means coverage in the main discourse only. Neither implies a contradiction or requires an edit.',
              'Scope covers indexed concept findings, textual and thematic packet blocks, the atlas and Research Findings cards. Other prose and unlinked paraphrases can be missed.',
              '', 'First 20 items in the queue','']
    for row in queue[:20]:
        lines.append("- {target} · {ref} · {reason} · changes ".format(**row)+', '.join(map(str,row['changes'][:10])))
    return '\n'.join(lines)+'\n'


if __name__ == '__main__':
    out = Path('research-impact')
    out.mkdir(exist_ok=True)
    with sqlite3.connect('file:research-database/research.sqlite?mode=ro',uri=True) as db:
        data = compare(db,os.environ.get('REVIEW_BASE',''),git('rev-parse','HEAD').strip())
    (out/'index.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    summary = report(data)
    (out/'review.md').write_text(summary)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(summary,file=f)
    if data['status']!='compared':
        print('::warning::Impact comparison unavailable. Check research-impact/review.md.')
