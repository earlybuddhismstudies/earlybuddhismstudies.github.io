"""Attach exact-UID Bilara root texts to parallel packets.
Usage: python scripts/enrich-parallel-packets.py BILARA_DIR PACKET_DIR OUTPUT_DIR
No range expansion or guessed alignment; absent witnesses explicitly recorded.
"""
import json,pathlib,sys,collections,subprocess
root=pathlib.Path(sys.argv[1]); packets=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True)
index=collections.defaultdict(list)
for f in sorted((root/'root').rglob('*_root-*.json')):
 uid=f.name.split('_root-',1)[0];index[uid].append(f)
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
for p in sorted(packets.glob('*.json')):
 d=json.loads(p.read_text(encoding='utf-8'));uids=sorted({d['uid'],*(r['uid'] for r in d['candidates'])})
 witnesses=[]
 for uid in uids:
  files=index.get(uid,[])
  witnesses.append(dict(uid=uid,status='exact-file-found' if files else 'unresolved-exact-uid',texts=[dict(path=str(f.relative_to(root)),segments=json.loads(f.read_text(encoding='utf-8'))) for f in files]))
 d['bilara_commit']=commit;d['witnesses']=witnesses
 (out/p.name).write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
 print(p.stem,'found',sum(bool(w['texts']) for w in witnesses),'of',len(witnesses),'exact UIDs; unresolved:',[w['uid'] for w in witnesses if not w['texts']])
