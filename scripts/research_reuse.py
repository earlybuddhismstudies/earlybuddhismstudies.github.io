"""Assemble scoped reading lists from the matching EBS memory, without model calls."""
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
import os, json, shutil, sys
from research_memory import load, plain, encode, git, keys

ROOT = Path('research-memory')
OUT = ROOT/'reuse'
ORDER = ('recheck','open','prior','local','lead')
TITLES = ('Recheck before use','Open work and limits','Earlier work on the same segment',
          'Local editorial record','Reading leads only')


@lru_cache(maxsize=24)
def html(path):
    return Path(path).read_text()


@lru_cache(maxsize=None)
def catalogue(path,source):
    from check_concept_definitions import validate
    return validate(html(path),load(source),Path(source).stem)


def card(rec):
    kind,d = rec['type'],rec['data']
    if d.get('retired') or d.get('status')=='withdrawn' or kind=='queue-decision':
        return None
    c = dict(kind=kind,paths=rec['pages'],flags=list(d.get('recheck',[])),
             state=d.get('status',''),text='',limits='')
    if kind=='parallel':
        from check_research_status import stage
        row = d['record']
        c['sources'] = row['originals']
        c['state'] = 'recorded comparison'
        path = rec['pages'][0].split('#')[0]
        captured = {}
        try:
            if stage(row,html(path),captured)!='finding':
                c['flags'].append('incomplete finding')
        except (ValueError,FileNotFoundError) as err:
            c['flags'].append(str(err))
        if not c['flags']:
            c['text'] = plain(captured['finding'])
        c['label'] = row['base']+' / '+row['witness']
    elif kind=='definition':
        f = d['family']
        c.update(label=f['title'],state=d['profile'],limits=f['limits'],sources=f['sources'])
        path = rec['pages'][0].split('#')[0]
        try:
            c['flags'].extend(catalogue(path,d['source']))
        except FileNotFoundError:
            c['flags'].append('missing catalogue or article')
        if not c['flags']:
            c['text'] = f['summary']
    elif kind=='event':
        c.update(label=d['kind'],sources=d['sources'],limits=d['limits'],state=d['status'])
        if not c['flags']:
            c['text'] = d['note']
    elif kind=='thesis':
        c.update(label=d['title'],text=d['title'])
    elif kind=='coverage' and d.get('gaps'):
        c.update(label=d['tradition'],text=d['gaps'],limits=d['edition'])
    elif kind=='checkpoint' and d.get('status') not in ('complete','completed'):
        c.update(label=d['study'],text=d['action'],limits='Read fresh shared work state before continuing.')
    else:
        return None
    return c


def classify(c,local,shared):
    exact = any(':' in ref for ref in shared)
    if c['flags']:
        return 'recheck'
    if c['state']=='open' or c['kind'] in ('coverage','checkpoint'):
        return 'open' if local or exact else 'lead'
    if local:
        return 'local'
    if exact and (c['kind'] in ('parallel','definition') or
                  (c['kind']=='event' and c['state']=='reviewed')):
        return 'prior'
    return 'lead'


def select(local,refs,index,cards):
    matches = defaultdict(set)
    for ref in refs:
        for key in index.get(ref,[]):
            matches[key].add(ref)
    buckets = {k:[] for k in ORDER}
    for key in (set(matches)|set(local)) & cards.keys():
        shared = sorted(matches[key],key=lambda x:(':' not in x,x))
        section = classify(cards[key],key in local,shared)
        buckets[section].append(dict(id=key,shared=shared,local=key in local))
    for group in buckets.values():
        group.sort(key=lambda x:(not x['local'],-sum(':' in y for y in x['shared']),
                                 -len(x['shared']),x['id']))
    return buckets


def render(page,groups,cards,rev):
    lines = ['# '+page,'',rev,'',
             'Check the original passage, speaker, context and counterevidence. '
             'Scope and meaning can differ even at the same segment. No automatic task closure.']
    if not any(groups.values()):
        lines += ['', 'No eligible memory link. Start with the study packet and original sources.']
    for section,title in zip(ORDER,TITLES):
        entries = groups[section]
        if not entries:
            continue
        lines += ['',f'## {title} ({len(entries)})','']
        for item in entries[:3]:
            key = item['id']
            c = cards[key]
            why = ('local ' if item['local'] else '')+', '.join(item['shared'][:3])
            label = c['label'] if section!='recheck' else 'Check '+c['kind']
            lines.append(f"- {key} · {why} · {c['state']} · {label}")
            if c['flags']:
                lines.append('  '+', '.join(c['flags'][:2]))
            if c['paths']:
                lines.append('  '+c['paths'][0])
    lines += ['','Use python3 reuse.py with this page key and a record ID for full text and limits. '
              'Use --all for every ID. Check the memory and quality runs against the intended revision.']
    return '\n'.join(lines)+'\n'


def build():
    rev = load(ROOT/'stats.json')['revision']
    if rev!=git('rev-parse','HEAD').strip() or rev!=os.environ.get('GITHUB_SHA',rev):
        raise ValueError('Stale memory')
    pages,index,records,citations = [load(ROOT/(k+'.json')) for k in ('pages','index','records','citations')]
    cards = {k:v for k,r in records.items() if (v:=card(r))}
    refs,local = defaultdict(set),defaultdict(set)
    for ref,paths in citations.items():
        for path in paths:
            refs[path].add(ref)
    targets = set(pages)
    for key,rec in records.items():
        if rec['type']=='thesis':
            targets.update(rec['pages'])
        if rec['type']=='checkpoint':
            study = rec['data']['study']
            from research_memory import name
            for path in pages:
                if name(path)==study:
                    local[path].add(key)
    # A thesis task must not inherit citations from neighbouring theses.
    for ref,ids in index.items():
        if ref not in citations:
            continue
        for key in ids:
            if records[key]['type']=='thesis':
                refs[records[key]['pages'][0]].add(ref)
    OUT.mkdir(exist_ok=True)
    (OUT/'cards.json').write_text(encode(cards)+'\n')
    summary = {}
    counts = Counter()
    for path in sorted(targets):
        groups = select(set(index.get(path,[]))|local[path],refs[path],index,cards)
        summary[path] = {k:len(v) for k,v in groups.items()}
        for section,entries in groups.items():
            if entries:
                counts[section]+=1
        dest = OUT/(path+'.json')
        dest.parent.mkdir(parents=True,exist_ok=True)
        dest.write_text(encode(groups)+'\n')
        (OUT/(path+'.md')).write_text(render(path,groups,cards,rev))
    stats = dict(revision=rev,pages=len(pages),scoped_theses=len(targets)-len(pages),
                 targets_with_matches=counts,cards=len(cards),flagged=sum(bool(c['flags']) for c in cards.values()))
    (OUT/'index.json').write_text(encode(dict(stats=stats,targets=summary))+'\n')
    shutil.copyfile(Path(__file__).with_name('reuse_reader.py'),ROOT/'reuse.py')
    with (ROOT/'start.md').open('a') as f:
        f.write('\n## Earlier work\n\nRun python3 reuse.py study/jhana/index.html or supply a page key from reuse/index.json. '
                'Use the exact task page including a thesis anchor. Read full cards before using any conclusions. '
                'Segments are Pāli reference matches. A discourse match alone is only a lead.\n')
    print(encode(stats))


if __name__=='__main__':
    build()
