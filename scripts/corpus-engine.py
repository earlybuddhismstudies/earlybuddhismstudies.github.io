"""Shared profile-driven Bilara candidate engine.
Usage: python scripts/corpus-engine.py BILARA_DIR PROFILE.json
Outputs candidate segments, not semantic attestations.
"""
import json,pathlib,re,sys,unicodedata,subprocess,collections
root=pathlib.Path(sys.argv[1]); profile=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
base=root/'root/pli/ms/sutta'
patterns={k:re.compile(v) for k,v in profile['patterns'].items()}
early_kn=set(profile.get('early_kn',['dhp','snp','ud','iti','thag','thig','kp']))
def norm(s): return unicodedata.normalize('NFC',s.lower()).replace('ṃ','ṁ')
files=sorted(base.rglob('*_root-pli-ms.json'))
if not files: raise SystemExit('No corpus files found')
counts=collections.Counter(); records=[]
for f in files:
 rel=f.relative_to(base); parts=rel.parts
 scope='core' if parts[0] in {'dn','mn','sn','an'} or (parts[0]=='kn' and parts[1] in early_kn) else 'scope-review'
 counts[scope]+=1
 for key,value in json.loads(f.read_text(encoding='utf-8')).items():
  hits={name:sorted({m.group() for m in p.finditer(norm(value))}) for name,p in patterns.items()}
  hits={k:v for k,v in hits.items() if v}
  if hits: records.append(dict(file=str(rel),segment=key,scope=scope,heading=':0.' in key,text=value,matched=hits))
try: commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
except (OSError,subprocess.CalledProcessError): commit=None
for segment in profile.get('required_segments',[]):
 if not any(r['segment']==segment for r in records): raise SystemExit('Missing expected segment: '+segment)
print(json.dumps(dict(profile=profile['id'],commit=commit,files_scanned=dict(counts),records=records),ensure_ascii=False,indent=2))
