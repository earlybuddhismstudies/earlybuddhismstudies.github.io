"""Cross-language discovery. Preserve file paths, line numbers and contextual windows."""
import json,re,pathlib,html,unicodedata
def emit(k,x):print('NIVDATA',k,json.dumps(x,ensure_ascii=False,separators=(',',':')))
for lang,pat in [('lzh',r'五[障陰隂]?([蓋盖葢覆纏])|[欲貪疑恚眠悔掉]蓋|五種蓋|五種障'),('san',r'n[īi]var[aā][ṇn]|nivara|pañca\s*āvar'),('bo',r'sgrib\s*pa.{0,14}lnga|lnga.{0,12}sgrib|སྒྲིབ་པ.{0,15}ལྔ'),('pgd',r'n[iī]v[aā]r[aā][ṇn]|[nṇ]i[vw]ara')]:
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
for f in sorted(pathlib.Path('cbeta/T').glob('T0[12]/*.xml')):
 if f.stem not in ['T01n0001','T01n0022','T01n0026','T02n0099','T02n0100','T02n0125','T01n0036','T01n0037','T01n0047']:continue
 import xml.etree.ElementTree as ET
 root=ET.parse(f).getroot()
 def walk(e):
  if e.tag.split('}')[-1] in ('note','rdg','teiHeader','back'):return
  if e.tag.endswith('}lb') and e.get('ed')=='T':yield '\n'+e.get('n')+'|'
  if e.text:yield e.text.strip()
  for c in e:
   yield from walk(c)
   if c.tail:yield c.tail.strip()
 lines=[(r.split('|',1)) for r in ''.join(walk(root)).splitlines() if '|' in r]
 t=''.join(x[1] for x in lines); pos=0
 for n,line in lines:
  for m in re.finditer('五[障陰隂]?[蓋盖葢覆纏]|[欲貪疑恚眠悔掉]蓋|五種蓋|五種障',t[pos:pos+len(line)+5]):
   if m.start()>=len(line):break
   emit('cb',[f.stem,n,m[0],t[max(0,pos+m.start()-45):pos+m.end()+60]])
  pos+=len(line)
 emit('book',[f.stem,len(lines)])
