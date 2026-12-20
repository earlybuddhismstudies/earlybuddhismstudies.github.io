"""Search shared SQLite corpus with a JSON profile.
Usage: python scripts/query-corpus-index.py INDEX.sqlite PROFILE.json
Regex search scans normalized segments, not source files.
"""
import json,pathlib,re,sqlite3,sys,collections
profile=json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
patterns={k:re.compile(v) for k,v in profile['patterns'].items()}
db=sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro',uri=True)
meta=dict(db.execute('SELECT key,value FROM metadata'))
counts=dict(db.execute('SELECT scope,count(DISTINCT file) FROM segments GROUP BY scope'))
records=[]
for ref,file,scope,heading,original,normalized in db.execute('SELECT ref,file,scope,heading,original,normalized FROM segments ORDER BY id'):
 hits={name:sorted({m.group() for m in p.finditer(normalized)}) for name,p in patterns.items()}
 hits={k:v for k,v in hits.items() if v}
 if hits: records.append(dict(file=file,segment=ref,scope=scope,heading=bool(heading),text=original,matched=hits))
for segment in profile.get('required_segments',[]):
 if not any(r['segment']==segment for r in records): raise SystemExit('Missing expected segment: '+segment)
print(json.dumps(dict(profile=profile['id'],commit=meta['commit'],files_scanned=counts,records=records),ensure_ascii=False,indent=2))
db.close()
