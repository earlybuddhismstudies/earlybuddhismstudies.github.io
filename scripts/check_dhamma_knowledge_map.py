#!/usr/bin/env python3
"""Check the evidence map's IDs, source-backed routes and internal targets."""
import json
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT=Path(__file__).resolve().parents[1]
class Ids(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=set()
    def handle_starttag(self,tag,attrs):
        self.ids.update(v for k,v in attrs if k=='id')
def target(value):
    url=urlsplit(value)
    assert not url.scheme and not url.netloc and url.path.startswith('/'), value
    p=ROOT/url.path.lstrip('/')
    if p.is_dir(): p=p/'index.html'
    assert p.is_file(), value
    if url.fragment:
        parser=Ids(); parser.feed(p.read_text(encoding='utf-8'))
        assert url.fragment in parser.ids, value
def indexed(rows):
    result={row['id']: row for row in rows}
    assert len(result)==len(rows)
    return result
def validate(data,check_target=target):
    assert data['schema']==1
    nodes=indexed(data['nodes']); edges=indexed(data['edges']); sources=indexed(data['sources']); routes=indexed(data['routes'])
    assert data['defaultNode'] in nodes
    for n in nodes.values():
        assert all(n[k] for k in ('term','label','definition','definitionRefs'))
        check_target(n['href']);check_target(n['definitions'])
        if 'studyKind' in n: assert n['studyKind']=='context' and n.get('definitionSource')
        if 'definitionSource' in n: assert n['definitionSource'].startswith('https://')
    for s in sources.values():
        assert all(s[k] for k in ('ref','label','note'))
        check_target(s['study']);check_target(s['comparison'])
        assert s['original'].startswith('https://')
        if 'quote' in s:
            assert all(s['quote'][k] for k in ('original','translation','ref','href'))
    for e in edges.values():
        assert e['from'] in nodes and e['to'] in nodes and e['from']!=e['to']
        assert e['type'] in {'conditional','convergence','condensed','reciprocal','continuation','practice','discernment','support','definition','cessation','cessation-definition','cessation-at','membership','classification','characteristic','designation','object','distinction'}
        assert e['statement'] and e['limit'] and e['sources']
        assert set(e['sources']) <= sources.keys()
        assert set(e['references']) == set(e['sources'])
        assert all(r['label'] and r['href'].startswith('https://') for r in e['references'].values())
    covered=set()
    for r in routes.values():
        assert r['source'] in sources and len(r['nodes'])>=2
        assert set(r['nodes']) <= nodes.keys()
        assert len(set(r['nodes']))==len(r['nodes'])
        if r.get('kind')=='network':
            ids=r['edges']; assert ids and len(set(ids))==len(ids)
        else:
            assert 'kind' not in r and 'edges' not in r
            ids=[]
            for a,b in zip(r['nodes'],r['nodes'][1:]):
                matches=[e['id'] for e in edges.values() if e['from']==a and e['to']==b and r['source'] in e['sources']]
                assert len(matches)==1, (r['id'],a,b)
                ids.extend(matches)
        if 'mode' in r:
            assert r['mode']=='cessation' and all(edges[e]['type']=='cessation' for e in ids)
        else: assert all(edges[e]['type']!='cessation' for e in ids)
        connected={r['nodes'][0]}
        for eid in ids:
            e=edges[eid]
            assert e['from'] in r['nodes'] and e['to'] in r['nodes'] and r['source'] in e['sources']
        for _ in r['nodes']:
            for eid in ids:
                e=edges[eid]
                if {e['from'],e['to']} & connected: connected.update((e['from'],e['to']))
        assert connected==set(r['nodes']),r['id']
        covered.update(ids)
    # Every mapped node and relationship participates in at least one source-specific formulation.
    assert set(nodes)=={n for r in routes.values() for n in r['nodes']}
    assert covered==set(edges)
    return len(nodes),len(edges),len(routes)
if __name__=='__main__':
    data=json.loads((ROOT/'assets/dhamma-knowledge-map.json').read_text(encoding='utf-8'))
    print('Map validated:',validate(data))
