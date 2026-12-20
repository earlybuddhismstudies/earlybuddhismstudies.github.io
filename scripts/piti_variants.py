"""Pīti candidate audit from pinned EBS indices. Run with corpus.sqlite, parallel-index.json and sc-data."""
import json,re,sqlite3,sys,pathlib,html,unicodedata,collections
db=sqlite3.connect(sys.argv[1])
rel=json.load(open(sys.argv[2]))['index']
def emit(k,x):print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
emit('meta',dict(db.execute('select * from metadata')))
emit('scope',db.execute("select scope,count(distinct file),count(*) from segments group by scope").fetchall())
for ref,raw,n in db.execute("select ref,original,normalized from segments where scope='core' order by id"):
 if any(not re.search(r'pīt[iīy]',w) for w in re.findall(r'[^\W\d_]*pīt[^\W\d_]*',n)) or re.search(r'\bpitito\b|pityā|pīt[iī]?[ūoā]panis',n):emit('extra',[ref,raw])
