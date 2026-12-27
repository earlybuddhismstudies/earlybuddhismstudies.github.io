from lxml import etree
import pathlib,re,json,collections,bisect,argparse
args=argparse.ArgumentParser(description='Scan pinned CBETA Taishō 1–2 XML corpus for definition cues near effort terms.')
args.add_argument('xml_directory',type=pathlib.Path,help='Directory containing all 155 T01/T02 XML files')
args.add_argument('output_json',type=pathlib.Path)
opts=args.parse_args();p=opts.xml_directory
terms=['精進根','精進力','正精進','正方便','正勤','正斷','精進','精勤','勤精進']
pat=re.compile('|'.join(sorted(terms,key=len,reverse=True)))
cue=re.compile('七覺|覺支|覺分|覺意|七菩提|七覺道|七覺法|覺道|七覺品|念覺|念意|念法|精進覺|精進意|精進支|喜覺|喜意|擇覺')
records=[]
for f in sorted(p.glob('*.xml')):
 r=etree.parse(str(f));b=r.xpath('//*[local-name()="body"]')[0]
 coords=[];parts=[];pos=0;loc='';line=0
 def add(t):
  global pos
  if t:
   t=re.sub(r'\s+','',t)
   if t:
    coords.append((pos,loc,line));parts.append(t);pos+=len(t)
 def visit(n):
  global loc,line
  if not isinstance(n.tag,str):return
  tag=etree.QName(n.tag).localname
  if tag in {'note','rdg','mulu','ref','figure','byline','docNumber'}:return
  if tag=='lb':
   if n.get('ed')=='T':loc=n.get('n');line=n.sourceline
   return
  add(n.text)
  for ch in n:
   visit(ch);add(ch.tail)
 visit(b)
 doc=''.join(parts);keys=[x[0] for x in coords]
 for m in pat.finditer(doc):
  word=m.group(0);ctx=doc[max(0,m.start()-80):m.end()+80]
  broad=word in {'精進','精勤','勤精進'}
  precede=doc[max(0,m.start()-15):m.start()]; follow=doc[m.end():m.end()+10]
  if not (re.search(r'(?:云何|何等(?:為|是)?|何謂|何者(?:是|為)?|謂之|是名|名為|名曰|此名|名之為|是謂|世尊說)[^。！？；，：]{0,9}$',precede) or re.match(r'(?:者)?[？。]?(?:謂|是謂|是名|者謂)',follow)):continue
  i=bisect.bisect_right(keys,m.start())-1; _,loc,line=coords[i]
  records.append({'file':f.name,'taisho_line':loc,'xml_line':line,'term':word,'broad':broad,'factor_context':bool(cue.search(ctx)),'context':ctx})
opts.output_json.write_text(json.dumps(records,ensure_ascii=False,indent=2))
for f,c in collections.Counter(x['file'] for x in records).items():print(f,c)
print('total',len(records),'files',len(set(x['file'] for x in records)))
