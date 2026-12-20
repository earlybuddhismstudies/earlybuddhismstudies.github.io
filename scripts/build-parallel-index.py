"""Build a provenance-preserving index of SuttaCentral relationship candidates.
Usage: python scripts/build-parallel-index.py SC_DATA_DIR OUTPUT.json
Preserves directed relations and section anchors; no inferred equivalence.
"""
import json,pathlib,sys,subprocess,collections
root=pathlib.Path(sys.argv[1]); src=root/'relationship/new_parallels.json'
raw=json.loads(src.read_text(encoding='utf-8')); edges=[]; unknown=collections.Counter()
def walk(source,node):
 if not isinstance(node,dict):raise ValueError('Unexpected relationship node')
 for kind,targets in node.items():
  if kind=='sections' and isinstance(targets,dict):
   for anchor,child in targets.items():walk(anchor,child)
  elif isinstance(targets,list) and all(isinstance(t,str) for t in targets):
   for target in targets:edges.append((source,kind,target))
  else:unknown[kind]+=1
for source,node in raw.items():walk(source,node)
edges=sorted(set(edges))
index=collections.defaultdict(list)
for source,kind,target in edges:
 for uid in {source.split('#')[0],target.split('#')[0]}:index[uid].append([source,kind,target])
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
out=dict(source='suttacentral/sc-data/relationship/new_parallels.json',commit=commit,edge_count=len(edges),types=dict(collections.Counter(e[1] for e in edges)),unparsed_fields=dict(unknown),index=dict(sorted(index.items())))
pathlib.Path(sys.argv[2]).write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
assert index.get('mn118')
print(json.dumps({k:v for k,v in out.items() if k!='index'}))
print('MN118 candidate relations:',json.dumps(index['mn118'],ensure_ascii=False)[:4000])
