"""Cross-language discovery. Preserve file paths, line numbers and contextual windows."""
import json,re,pathlib,html,unicodedata
def emit(k,x):print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
for lang,pat in [('xct',r'sgrib.{0,30}lnga|lnga.{0,30}sgrib|སྒྲིབ.{0,20}ལྔ|ལྔ.{0,20}སྒྲིབ')]:
 root=pathlib.Path('sc-data/html_text')/lang/'sutta'
 for f in sorted(root.rglob('*.html')):
  if lang=='lzh' and not re.fullmatch(r'(?:ma|sa|sa-2|sa-3|ea|ea-2|da|t)\d+(?:[.-]\d+)*',f.stem):continue
  rows=f.read_text().splitlines();hits=0
  for i,t in enumerate(rows):
   t=unicodedata.normalize('NFC',html.unescape(re.sub('<[^>]*>','',t))).strip()
   for m in re.finditer(pat,t,re.I):
    hits+=1
    emit('hit',[str(f.relative_to('sc-data')),i+1,m[0],t[max(0,m.start()-48):m.end()+64]])
  emit('inv',[str(f.relative_to('sc-data')),hits])

for f in sorted(pathlib.Path('bilara/root/pli/ms/sutta').rglob('*.json')):
 if not re.match(r'(dn|mn|sn|an|kn/(dhp|snp|ud|iti|thag|thig|kp))/',str(f).split('sutta/')[1]):continue
 lines=json.loads(f.read_text()); t=' '.join(lines.values()).lower()
 if re.search('n[īi]vara[ṇn]',t):continue
 if all(re.search(p,t) for p in ('kāmacchand|abhijjh','[bv]yāpād|[bv]yāpajj','th[īi]na','uddhacc','vicikicch')):
  emit('list',[f.stem.split('_')[0],{r:v for r,v in lines.items() if re.search('th[īi]namiddh',v,re.I)}])
