"""Compare corpus surface forms with existing licensed EBS DPD-derived lookup.
Usage: python scripts/audit-corpus-vocabulary.py vocabulary.tsv
Writes coverage JSON and missing-form TSV; no automatic lexical definitions.
"""
import csv,json,pathlib,sys,unicodedata,re
root=pathlib.Path(__file__).resolve().parents[1]
lookup=json.loads((root/'assets/pali-lookup-data/index.json').read_text(encoding='utf-8'))['forms']
def norm(s):return unicodedata.normalize('NFC',s.lower().replace('ṁ','ṃ'))
known={norm(k) for k,v in lookup.items() if v}
rows=list(csv.DictReader(open(sys.argv[1],encoding='utf-8'),delimiter='\t'))
missing=[]; excluded=[]; covered=[]
for r in rows:
 k=norm(r['surface_form'])
 if not re.fullmatch(r'[a-zāīūṅñṭḍṇḷṃ]+',k):excluded.append(r)
 elif k in known:covered.append(r)
 else:missing.append(r)
def stats(rs):return {'forms':len(rs),'tokens':sum(int(r['occurrences']) for r in rs)}
out={'covered':stats(covered),'missing':stats(missing),'excluded_nonstandard':stats(excluded),'total':stats(rows)}
assert sum(out[k]['forms'] for k in ('covered','missing','excluded_nonstandard'))==len(rows)
pathlib.Path('vocabulary-coverage.json').write_text(json.dumps(out,indent=2),encoding='utf-8')
with open('vocabulary-missing.tsv','w',encoding='utf-8',newline='') as f:
 w=csv.DictWriter(f,fieldnames=['surface_form','occurrences','segments','source_files'],delimiter='\t');w.writeheader();w.writerows(missing)
print(json.dumps(out))
