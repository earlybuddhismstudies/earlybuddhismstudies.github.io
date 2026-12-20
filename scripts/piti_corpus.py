"""Pīti candidate audit from pinned EBS indices. Run with corpus.sqlite, parallel-index.json and sc-data."""
import json,re,sqlite3,sys,pathlib,html,unicodedata,collections
db=sqlite3.connect(sys.argv[1])
rel=json.load(open(sys.argv[2]))['index']
def emit(k,x):print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
emit('meta',dict(db.execute('select * from metadata')))
emit('scope',db.execute("select scope,count(distinct file),count(*) from segments group by scope").fetchall())
ids=set(); short=collections.Counter()
for ref,h,raw,n in db.execute("select ref,heading,original,normalized from segments where scope='core' order by id"):
 if re.search('pīt[iīy]',n):
  emit('p',[ref,h,raw])
  ids.add(ref.split(':')[0])
 for w in re.findall(r'[^\W\d_]*pit[iī][^\W\d_]*',n):short[w]+=1
emit('short',short)
for uid in sorted(ids):
 emit('rel',[uid,[(a,b,c) for a,b,c in rel.get(uid,[]) if a.split('#')[0]==uid and re.match(r'(?:ma|da|sa|ea|sf|sht|up|t|uv|gdhp)[\d-]',c)]])
for lang,pat in [('lzh',r'喜覺[分支意]|離生喜|定生喜|喜樂|歡喜.{0,6}喜|喜.{0,4}身[猗安]|離喜|無喜|有喜|喜根|喜受'),('san',r'pr[īi]t[iīye]|pr[īi]ty'),('xct',r'དགའ་བ.{0,10}བདེ|དགའ་བ.{0,9}བྱང་ཆུབ|དགའ་བ་དང་བྲལ|dga.{0,9}bde'),('pgd',r'pr[iī]d[iī]|pr[iī]t[iī]|prid[iī]|pridi')]:
 for f in sorted((pathlib.Path(sys.argv[3])/'html_text'/lang/'sutta').rglob('*.html')):
  hits=[];broad=0
  for i,t in enumerate(f.read_text().splitlines()):
   t=unicodedata.normalize('NFC',html.unescape(re.sub('<[^>]*>','',t)))
   if lang=='lzh':t=re.sub(r'T\s*\d{4}[abc]\d+|\s','',t);broad+=t.count('喜')
   if lang=='xct':broad+=t.count('དགའ')
   for m in re.finditer(pat,t,re.I):hits.append([i+1,m[0]])
  emit('inv',[str(f.relative_to(sys.argv[3])),broad,hits])
