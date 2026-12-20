"""Summarize raw breathing candidates without semantic claims.
Usage: python scripts/summarize-anapanasati.py candidates.json > summary.json
"""
import collections,json,sys
d=json.load(open(sys.argv[1],encoding='utf-8'))
groups=collections.defaultdict(list)
for r in d['records']:
    m=r['matched']
    category=('heading' if r['heading'] else 'lexical' if 'lexical' in m else 'formula' if {'whole_body','calming'} & m.keys() else 'breath-context')
    groups[(r['scope'],category)].append(r)
out={'commit':d['commit'],'files_scanned':d['files_scanned'],'candidate_segments':len(d['records']),'groups':[]}
for (scope,category),rs in sorted(groups.items()):
    byfile=collections.defaultdict(list)
    for r in rs: byfile[r['file']].append(r['segment'])
    out['groups'].append(dict(scope=scope,category=category,segments=len(rs),files=len(byfile),index=dict(sorted(byfile.items()))))
assert sum(g['segments'] for g in out['groups'])==len(d['records'])
print(json.dumps(out,ensure_ascii=False,indent=2))
