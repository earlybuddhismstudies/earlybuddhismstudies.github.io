"""Audit missing EBS forms against exact DPD lookup keys.
Usage: python scripts/audit-dpd-coverage.py DPD.db vocabulary-missing.tsv
Lookup-key presence is not proof of a usable definition.
"""
import sqlite3,pathlib,sys,csv,json,unicodedata
db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
def norm(s):return unicodedata.normalize('NFC',s.lower().replace('ṁ','ṃ'))
keys={}
for key,headwords in db.execute('SELECT lookup_key,headwords FROM lookup'):
 if key and headwords and str(headwords).strip() not in ('','[]','{}','null'):
  keys.setdefault(norm(key),[]).append(key)
rows=list(csv.DictReader(open(sys.argv[2],encoding='utf-8'),delimiter='\t'))
matched=[];unmatched=[]
for r in rows:
 k=norm(r['surface_form'])
 if k in keys:matched.append(dict(r,dpd_keys=keys[k]))
 else:unmatched.append(r)
def stats(rs):return dict(forms=len(rs),tokens=sum(int(r['occurrences']) for r in rs))
out=dict(dpd_release='v0.4.20261124',matched=stats(matched),unmatched=stats(unmatched),license='CC BY-NC-SA 4.0',source='https://github.com/digitalpalidictionary/dpd-db')
pathlib.Path('dpd-coverage.json').write_text(json.dumps(out,indent=2),encoding='utf-8')
pathlib.Path('dpd-matched-candidates.json').write_text(json.dumps(matched,ensure_ascii=False),encoding='utf-8')
print(json.dumps(out))
db.close()
