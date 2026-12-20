"""Expand simple same-collection numeric ranges without guessing cross-chapter ranges.
Preserve parent range and flag missing exact files.
"""
import json,pathlib,re,sys,collections
root=pathlib.Path(sys.argv[1]); packets=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True)
index=collections.defaultdict(list)
for f in sorted((root/'root').rglob('*_root-*.json')):index[f.name.split('_root-',1)[0]].append(f)
for p in sorted(packets.glob('*.json')):
 d=json.loads(p.read_text(encoding='utf-8'))
 for w in d['witnesses']:
  m=re.fullmatch(r'([a-z]+(?:\d+\.)?)(\d+)-(\d+)',w['uid'])
  if not m:continue
  prefix,start,end=m.groups();start,end=int(start),int(end)
  if not 0<=end-start<=100:continue
  members=[]
  for n in range(start,end+1):
   uid=prefix+str(n);files=index.get(uid,[])
   members.append(dict(uid=uid,status='exact-file-found' if files else 'unresolved',texts=[dict(path=str(f.relative_to(root)),segments=json.loads(f.read_text(encoding='utf-8'))) for f in files]))
  w['range_members']=members
  print(p.stem,w['uid'],sum(bool(x['texts']) for x in members),'of',len(members),'members found')
 (out/p.name).write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
