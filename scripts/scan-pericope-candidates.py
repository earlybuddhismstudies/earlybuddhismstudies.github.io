"""Corpus-wide exact phrase discovery (not a completed semantic classification).
Usage: python scripts/scan-pericope-candidates.py BILARA_DIR > candidates.tsv
Count each phrase once per early discourse file. Preserve abbreviated texts as written.
"""
import collections,json,pathlib,re,sys,unicodedata
root=pathlib.Path(sys.argv[1])/'root/pli/ms/sutta'
early_kn={'dhp','snp','ud','iti','thag','thig','kp'}
files=[f for f in root.rglob('*_root-pli-ms.json') if f.relative_to(root).parts[0]!='kn' or f.relative_to(root).parts[1] in early_kn]
docs=[]
for f in sorted(files):
 s=' '.join(v for k,v in json.loads(f.read_text()).items() if ':0.' not in k)
 s=unicodedata.normalize('NFC',s.lower()).replace('ṃ','ṁ')
 s=re.sub(r'[‘’“”\'"]','',s)
 docs.append(re.findall(r'\w+',s))
# Apriori: every prefix of a frequent sequence must itself be frequent.
prev=None
for n in range(3,9):
 c=collections.Counter()
 for w in docs:
  c.update({tuple(w[i:i+n]) for i in range(len(w)-n+1) if prev is None or tuple(w[i:i+n-1]) in prev})
 prev={k for k,v in c.items() if v>=10}
 for k in sorted(prev,key=lambda k:(-c[k],k)):
  print(n,c[k],' '.join(k),sep='\t')
 print(f'{n}: {len(prev)} candidates from {len(files)} files',file=sys.stderr)
