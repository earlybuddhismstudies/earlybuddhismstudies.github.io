"""Attach exact legacy HTML witnesses to unresolved Bilara packet entries.
Preserve raw HTML and source paths; no inferred equivalence or alignment.
"""
import json,pathlib,sys,collections,subprocess
root=pathlib.Path(sys.argv[1]); packets=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[3]);out.mkdir(exist_ok=True)
index=collections.defaultdict(list)
for f in sorted((root/'html_text').rglob('*.html')):index[f.stem].append(f)
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
for p in sorted(packets.glob('*.json')):
 d=json.loads(p.read_text(encoding='utf-8'));d['legacy_commit']=commit
 for w in d['witnesses']:
  files=index.get(w['uid'],[])
  w['legacy_candidates']=[dict(path=str(f.relative_to(root)),html=f.read_text(encoding='utf-8')) for f in files]
  if files and not w['texts']:w['status']='legacy-exact-filename-candidate'
 (out/p.name).write_text(json.dumps(d,ensure_ascii=False,indent=2),encoding='utf-8')
 print(p.stem,'legacy candidates:',[w['uid'] for w in d['witnesses'] if w['legacy_candidates']], 'still unresolved:',[w['uid'] for w in d['witnesses'] if not w['texts'] and not w['legacy_candidates']])
