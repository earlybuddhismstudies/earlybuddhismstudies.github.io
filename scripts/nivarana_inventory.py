"""Record the whole non-Pāli sutta file inventory and proximity matches including line breaks."""
import json,re,pathlib,html,unicodedata
def emit(k,x):print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
for lang,pat in [('lzh',r'五(?:種|陰|隂|障|心)?[蓋盖葢覆纏障]|[欲貪疑恚眠悔掉][蓋葢]|貪欲.{0,18}瞋.{0,20}眠.{0,20}掉.{0,12}疑'),('san',r'n[īi]v[aā]r[aā]?[ṇn]|pañca\s*āvar'),('xct',r'sgrib.{0,30}lnga|lnga.{0,30}sgrib|སྒྲིབ.{0,20}ལྔ|ལྔ.{0,20}སྒྲིབ'),('pgd',r'[nṇ][iī][vw][aā]r[aā]?[ṇn]')]:
 root=pathlib.Path('sc-data/html_text')/lang/'sutta'
 for f in sorted(root.rglob('*.html')):
  rows=f.read_text().splitlines();hits=0
  cleaned=[]
  for t in rows:
   t=unicodedata.normalize('NFC',html.unescape(re.sub('<[^>]*>','',t)))
   if lang=='lzh':t=re.sub(r'T\s*\d{4}[abc]\d+|\s','',t)
   cleaned.append(t)
  for i,t in enumerate(cleaned):
   if not t:continue
   j=''.join(cleaned[i:i+4]) if lang=='lzh' else t
   for m in re.finditer(pat,j,re.I):
    if m.start()>=len(t):break
    hits+=1
    emit('hit',[str(f.relative_to('sc-data')),i+1,m[0],j[max(0,m.start()-38):m.end()+50]])
  emit('inv',[str(f.relative_to('sc-data')),hits])
