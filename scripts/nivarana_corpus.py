"""Nīvaraṇa discovery. Input: EBS corpus and relationship indices, Bilara roots."""
import json,re,sqlite3,sys,pathlib,collections
db=sqlite3.connect(sys.argv[1])
rel=json.load(open(sys.argv[2]))['index']
root=pathlib.Path(sys.argv[3])/'root'
def emit(k,x): print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
emit('meta',dict(db.execute('select * from metadata')))
emit('scope',db.execute("select scope,count(distinct file),count(*) from segments group by scope").fetchall())
ids=set()
for ref,h,scope,raw,n in db.execute("select ref,heading,scope,original,normalized from segments"):
 if re.search('n[īi]vara[ṇn]',n):
  emit('p',[ref,h,scope,raw])
  if scope=='core' and not h:ids.add(ref.split(':')[0])
for uid in sorted(ids):
 emit('rel',[uid,rel.get(uid,[])])
for lang,pattern in [('lzh','五[障陰隂]?蓋|五盖|五[障陰隂]?葢|五覆|五纏|貪欲蓋|疑蓋'),('san','n[īi]vara[ṇn]'),('pli','NOMATCH')]:
 if lang=='pli':continue
 count=0
 for f in sorted((root/lang).rglob('*.json')):
  if 'sutta' not in f.parts: continue
  count+=1
  for ref,t in json.loads(f.read_text()).items():
   if isinstance(t,str) and re.search(pattern,t,re.I):emit(lang,[ref,t])
 emit('files',[lang,count])
