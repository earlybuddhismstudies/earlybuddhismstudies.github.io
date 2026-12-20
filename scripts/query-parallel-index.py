"""Produce a deduplicated candidate packet for a requested discourse.
Usage: python scripts/query-parallel-index.py INDEX.json UID
Preserve original directions, anchors and types; no transitive inference.
"""
import json,sys,collections
d=json.load(open(sys.argv[1],encoding='utf-8'));uid=sys.argv[2]
groups=collections.defaultdict(list)
for source,kind,target in d['index'].get(uid,[]):
 other=target if source.split('#')[0]==uid else source
 groups[other.split('#')[0]].append(dict(source=source,type=kind,target=target))
print(json.dumps(dict(uid=uid,source=d['source'],commit=d['commit'],candidates=[dict(uid=k,relations=v) for k,v in sorted(groups.items())]),ensure_ascii=False,indent=2))
