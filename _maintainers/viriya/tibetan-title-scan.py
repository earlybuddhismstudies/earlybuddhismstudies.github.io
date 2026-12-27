import re,zipfile,unicodedata,bisect,json,sys
TARGET={31,33,34,35,36,37,38,40,41,42,43,318,322,326,327,328,329,330}
z=zipfile.ZipFile(sys.argv[1] if len(sys.argv)>1 else '/tmp/dvc-current/scope/tibetan/kangyur.zip')
matches={i:[] for i in sorted(TARGET)}
for n in z.namelist():
 if not re.search(r'/(034|072)-tagged.txt$',n):continue
 raw=z.read(n).decode()
 titles=list(re.finditer(r'\{T(\d+)\}',raw));starts=[m.start() for m in re.finditer(r'^',raw,re.M)]
 for k,m in enumerate(titles):
  i=int(m[1])
  if i not in TARGET:continue
  start=m.end();end=titles[k+1].start() if k+1<len(titles) else len(raw)
  if i==43: end=len(raw)
  tract=raw[start:end];out=[];mapping=[];pos=0
  for x in re.finditer(r'\[[^\]]+\]|\{[^}]+\}|\s+|.',tract,re.S):
   val=x[0]
   if val[0] in '[{' or val.isspace():continue
   for c in unicodedata.normalize('NFC',val).replace('༌','་'):
    out.append(c);mapping.append(start+x.start())
  text=''.join(out)
  for hit in re.finditer('བརྩོན་འགྲུས',text):
   idx=mapping[hit.start()];line=bisect.bisect_right(starts,idx);folio=list(re.finditer(r'\[(\d+[ab]\.\d+)\]',raw[max(0,idx-1000):idx]))[-1][1]
   matches[i].append({'title':i,'file':n.split('/')[-1],'line':line,'folio':folio,'context':text[max(0,hit.start()-90):hit.end()+120]})
print(json.dumps(matches,ensure_ascii=False,indent=2))
