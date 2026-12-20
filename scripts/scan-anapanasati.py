"""Raw Bilara breathing candidate scan; run with a local Bilara checkout.
Usage: python scripts/scan-anapanasati.py BILARA_DIR > candidates.json
No semantic completeness claim; headings and abbreviated passages retained separately.
"""
import json, pathlib, re, sys, unicodedata, subprocess
root=pathlib.Path(sys.argv[1])
base=root/'root/pli/ms/sutta'
early_kn={'dhp','snp','ud','iti','thag','thig','kp'}
patterns={
 'lexical':r'ānāpān(?:a|ā|e)[\w]*',
 'breath':r'\b(?:assās|passās|assas|passas)[\w]*',
 'whole_body':r'sabbakāyap{1,2}aṭisaṁved',
 'calming':r'passambhay\w*\s+kāyasaṅkhār',
}
def norm(s): return unicodedata.normalize('NFC',s.lower()).replace('ṃ','ṁ')
files=sorted(base.rglob('*_root-pli-ms.json'))
if not files: raise SystemExit('No corpus files found')
records=[]; counts={}
for f in files:
 rel=f.relative_to(base); parts=rel.parts
 scope='core' if parts[0] in {'dn','mn','sn','an'} or (parts[0]=='kn' and parts[1] in early_kn) else 'scope-review'
 counts[scope]=counts.get(scope,0)+1
 data=json.loads(f.read_text(encoding='utf-8'))
 for key,value in data.items():
  hits={name:sorted(set(m.group() for m in re.finditer(p,norm(value)))) for name,p in patterns.items()}
  hits={k:v for k,v in hits.items() if v}
  if hits: records.append(dict(file=str(rel),segment=key,scope=scope,heading=':0.' in key,text=value,matched=hits))
try: commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
except (OSError,subprocess.CalledProcessError): commit=None
print(json.dumps(dict(commit=commit,files_scanned=counts,records=records),ensure_ascii=False,indent=2))
