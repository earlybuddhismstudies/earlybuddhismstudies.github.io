"""Rebuild source cards and private working drafts. No publishing or status changes."""
from collections import defaultdict
from hashlib import sha256
from html import escape
import json
import os
from pathlib import Path
import re
import sqlite3

REF = re.compile(r'[a-z]+[0-9]+(?:[.-][0-9]+)*:[0-9]+(?:[.-][0-9]+)*')
STUDY = re.compile(r'study/([a-z0-9_-]+)/')
LIMIT = 8192


def raw(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':')).encode()


def save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(raw(value))


def read(path):
    return json.loads(Path(path).read_bytes())


def fetch(rows, wanted):
    result = {}
    for ref, text in rows:
        if ref not in wanted:
            continue
        if ref in result:
            raise ValueError('Ambiguous segment '+ref)
        result[ref] = text
    return result


def segment(ref, text, pin, studies, links, notes, arguments):
    uid, point = ref.split(':')
    fingerprint = sha256(text.encode()).hexdigest() if text else None
    prepared = []
    for n in notes:
        if not n.get('provenance') or n.get('status') not in ('reviewed','provisional'):
            raise ValueError('Missing note provenance or status')
        if n.get('translation') and not (n.get('translator') and n.get('licence')):
            raise ValueError('Unattributed translation')
        prepared.append(dict(n, recheck=not fingerprint or n['bilara']!=pin or n['sha256']!=fingerprint))
    return dict(ref=ref, bilara=pin, sha256=fingerprint, original=text,
                url='https://suttacentral.net/'+uid+'/pli/ms#'+point,
                studies=sorted(studies), memory=sorted(links), notes=prepared, evidence=arguments)


def draft(slug, rows, pin):
    title = escape(slug.replace('-', ' ').title())
    body = ['<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">',
            '<title>'+title+' · Research draft</title>',
            '<style>body{max-width:65rem;margin:3rem auto;padding:0 1rem;color:#39291b;background:#fffcf5;font:18px/1.55 Georgia}a{color:#75451f}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #d5c7ac;text-align:left;padding:.6rem;vertical-align:top;overflow-wrap:anywhere}small{color:#70543b}h2{margin-top:2em}</style>',
            '<small>EARLY BUDDHISM STUDIES · EDITORIAL DRAFT</small><h1>'+title+'</h1>',
            '<p>Linked Pāli segments at Bilara '+escape(pin)+'. Check the full discourse, speaker, omissions, '
            'attribution and counterevidence. Citation proximity does not establish a definition.</p>',
            '<h2>Occurrence register</h2><table><tr><th>Reference</th><th>Original</th><th>Other studies</th></tr>']
    forms = defaultdict(list)
    roles, memory, questions = set(),set(),set()
    annotations = []
    for r in rows:
        link = '<a href="'+escape(r['url'],quote=True)+'">'+escape(r['ref'])+'</a>'
        others = [s for s in r['studies'] if s!=slug]
        body.append('<tr><td>'+link+'</td><td lang="pi">'+escape(r['original'] or 'Unresolved')+
                    '</td><td>'+escape(', '.join(others) or '—')+'</td></tr>')
        if r['sha256']:
            forms[r['sha256']].append(link)
        memory.update(r['memory'])
        for note in r['notes']:
            if note['recheck']:
                annotations.append(r['ref']+' · source changed, review before use')
            else:
                annotations.append(' · '.join(str(note.get(k,'')) for k in
                    ('ref','status','translation','translator','speaker','context')))
                if note.get('question'):
                    questions.add(note['question'])
        for e in r['evidence']:
            roles.add(e['id']+' · '+e['role']+' · '+e['reason'])
            questions.add(e['question'])
    body.append('</table>')
    for heading, items in [('Exact repeated segments', [', '.join(v) for v in forms.values() if len(v)>1]),
                           ('Attributed reading notes', [escape(k) for k in annotations]),
                           ('Definition and comparison records', [escape(k) for k in sorted(memory)]),
                           ('Evidence in its original research question', [escape(k) for k in sorted(roles)]),
                           ('Open questions', [escape(k) for k in sorted(questions)])]:
        body.append('<h2>'+heading+'</h2><ul>'+(''.join('<li>'+s+'</li>' for s in items)
                    or '<li>No linked entry in this selection. Coverage remains open.</li>')+'</ul>')
    body.append('<h2>Editorial review</h2><p>Compare independent witnesses and record variant readings, '
                'limits and alternatives before proposing any interpretation. See the segment cards for source details.</p></html>')
    return '\n'.join(body)


def build(root, core, out, rev, pin):
    memory = root/'research-memory'
    if read(memory/'stats.json')['revision']!=rev:
        raise ValueError('Stale memory')
    index = read(memory/'index.json')
    citations = read(memory/'citations.json')
    cards = read(memory/'reuse/cards.json')
    pages = read(memory/'pages.json')
    notes = read(root/'_research-memory/segment-notes.json')
    h = read(root/'scripts/hypothesis-evidence.json')
    if h['bilara']!=pin or notes['schema']!=1:
        raise ValueError('Mixed editions or schema')
    grouped, extra, evidence = defaultdict(set),defaultdict(list),defaultdict(list)
    for ref, paths in citations.items():
        if REF.fullmatch(ref):
            for path in paths:
                match = STUDY.match(path)
                if match:
                    grouped[ref].add(match[1])
    for n in notes['notes']:
        if not REF.fullmatch(n['ref']):
            raise ValueError('Invalid segment reference')
        extra[n['ref']].append(n)
    for key, profile in h['profiles'].items():
        for item in profile['evidence']:
            for ref in item['segments']:
                if REF.fullmatch(ref):
                    evidence[ref].append(dict(id=key,role=item['role'],reason=item['reason'],
                                              question=profile['open_question']))
    wanted = set(grouped)|set(extra)|set(evidence)|{r for r in index if REF.fullmatch(r)}
    with sqlite3.connect(core.resolve().as_uri()+'?mode=ro', uri=True) as db:
        if dict(db.execute('SELECT key,value FROM metadata'))['commit']!=pin:
            raise ValueError('Wrong Bilara edition')
        originals = fetch(db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0"),wanted)
    library, studies, hashes = {}, defaultdict(list), {}
    for path in pages:
        if match := re.fullmatch(r'study/([a-z0-9_-]+)/index.html',path):
            studies[match[1]]
    for ref in sorted(wanted):
        r = segment(ref,originals.get(ref),pin,grouped[ref],index.get(ref,[]),extra.get(ref,[]),evidence.get(ref,[]))
        library[ref] = r
        hashes[ref] = sha256(raw([r, [cards.get(k) for k in r['memory']]])).hexdigest()
        for slug in r['studies']:
            studies[slug].append(r)
    if not studies or not originals:
        raise ValueError('No indexed concept sources')
    summary = dict(revision=rev,bilara=pin,studies=len(studies),addresses=len(library),
                   resolved=len(originals),unresolved=len(wanted)-len(originals),
                   uses=sum(len(grouped[k]) for k in originals),
                   distinct_study_segments=sum(bool(grouped[k]) for k in originals),
                   shared=sum(len(grouped[k])>1 for k in originals),
                   linked_evidence=sum(bool(card['evidence']) for card in library.values()), supplements=sorted(notes['supplements']))
    save(out/'segments.json',library)
    save(out/'memory-links.json',{k:cards[k] for k in sorted({k for r in library.values()
                                 for k in r['memory'] if k in cards})})
    save(out/'summary.json',summary)
    (out/'read_segments.py').write_bytes(Path(__file__).with_name('read_segments.py').read_bytes())
    save(out/'pending-supplements.json',notes['supplements'])
    save(memory/'reuse/segment-summary.json',dict(summary,hashes=hashes))
    (out/'drafts').mkdir(exist_ok=True)
    links = []
    for slug, rows in sorted(studies.items()):
        (out/'drafts'/(slug+'.html')).write_text(draft(slug,rows,pin),encoding='utf-8')
        links.append(f'- [{slug}](drafts/{slug}.html) · {len(rows)} addresses')
    (out/'start.md').write_text('# Editorial drafts\n\n'+rev+'\n\nUse segments.json by exact reference. '
        'Pending supplements require separate source review. No draft is approved for publication.\n\n'+'\n'.join(links)+'\n')
    print('Segment coverage',summary)


def budget(report, old, tasks, stats, out):
    if report['revision']!=stats['revision']:
        raise ValueError('Mismatched segment report')
    hashes=report['hashes']
    result={k:v for k,v in report.items() if k!='hashes'}
    result.update(baseline_available=old is not None, questions_changed=stats['changes'].get('changed',0),
                  added_tasks=stats['changes'].get('added',0), queue_entries=stats['tasks'],
                  shared_pair_lookups=stats['shared_lookups'], initial_read_limit_bytes=LIMIT)
    if old is not None:
        result.update(new_cards=len(hashes.keys()-old.keys()), removed_cards=len(old.keys()-hashes.keys()),
                      changed_cards=sum(hashes[k]!=old[k] for k in hashes.keys() & old.keys()))
    selected=[t for t in tasks.values() if t['study']=='concept/sanna' and t['category']=='register']
    result['matching_register_tasks']=len(selected)
    result['priority_sample']=[{k:t[k] for k in ('task_key','id','dependency_hash','route','packet','change')}
                    for t in selected[:1]]
    result['scope']='First read only. Validate fresh work state and reservations. Keep full texts and contrary evidence.'
    if len(raw(result))>LIMIT:
        raise ValueError('Initial reading budget exceeded')
    result['initial_payload_bytes']=0
    for _ in range(4):
        result['initial_payload_bytes']=len(raw(result))
    if len(raw(result))>LIMIT:
        raise ValueError('Budget metadata too large')
    save(out/'budget.json',result)
    if os.getenv('GITHUB_STEP_SUMMARY') and 'studies' in result:
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('### Research resource report', file=f)
            for k,v in result.items():
                if type(v) in (bool,int):
                    print(f'- {k} = {v}',file=f)
    return result


if __name__=='__main__':
    build(Path('.'),Path('core.sqlite'),Path('segment-memory'),os.environ['GITHUB_SHA'],os.environ['BILARA_PIN'])
