"""Build reusable normalized segment and token index (SQLite).
Usage: python scripts/build-corpus-index.py BILARA_DIR OUTPUT.sqlite
Index is a candidate discovery resource, not a semantic concordance.
"""
import json,pathlib,re,sqlite3,sys,unicodedata,subprocess
root=pathlib.Path(sys.argv[1]); base=root/'root/pli/ms/sutta'; out=pathlib.Path(sys.argv[2])
if out.exists(): raise SystemExit('Output already exists; choose a fresh path')
files=sorted(base.rglob('*_root-pli-ms.json'))
if not files: raise SystemExit('No corpus files')
db=sqlite3.connect(out)
db.executescript('CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT); CREATE TABLE segments(id INTEGER PRIMARY KEY, ref TEXT UNIQUE, file TEXT, scope TEXT, heading INTEGER, original TEXT, normalized TEXT); CREATE TABLE tokens(token TEXT, segment_id INTEGER, count INTEGER, PRIMARY KEY(token,segment_id));')
from collections import Counter
early={'dhp','snp','ud','iti','thag','thig','kp'}
for f in files:
 rel=f.relative_to(base); parts=rel.parts
 scope='core' if parts[0] in {'dn','mn','sn','an'} or (parts[0]=='kn' and parts[1] in early) else 'scope-review'
 for ref,original in json.loads(f.read_text(encoding='utf-8')).items():
  norm=unicodedata.normalize('NFC',original.lower()).replace('ṃ','ṁ')
  sid=db.execute('INSERT INTO segments(ref,file,scope,heading,original,normalized) VALUES(?,?,?,?,?,?)',(ref,str(rel),scope,int(':0.' in ref),original,norm)).lastrowid
  db.executemany('INSERT INTO tokens VALUES(?,?,?)',((t,sid,n) for t,n in Counter(re.findall(r'[^\W\d_]+',norm)).items()))
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
db.executemany('INSERT INTO metadata VALUES(?,?)',[('commit',commit),('files',str(len(files))),('normalization','NFC lower ṃ→ṁ'),('schema','1')])
db.execute('CREATE INDEX tokens_segment ON tokens(segment_id)')
db.commit()
print('Corpus index:',len(files),'files;',db.execute('SELECT count(*) FROM segments').fetchone()[0],'segments;',db.execute('SELECT count(DISTINCT token) FROM tokens').fetchone()[0],'distinct tokens')
assert db.execute("SELECT count(*) FROM segments WHERE ref='mn118:17.2'").fetchone()[0]==1
db.close()
