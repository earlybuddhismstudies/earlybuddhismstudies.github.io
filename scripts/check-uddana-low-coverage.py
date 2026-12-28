import argparse,json,re,hashlib,xml.etree.ElementTree as ET
from pathlib import Path
parser=argparse.ArgumentParser(description="Review five low-coverage received uddāna windows in pinned EBS data; not a full parallel collation.")
parser.add_argument("--t99",type=Path,required=True)
parser.add_argument("--t100",type=Path,required=True)
parser.add_argument("--parallel-index",type=Path,required=True)
args=parser.parse_args()
idxp=args.parallel_index
files={"sa":args.t99,"sa-2.":args.t100}
sha=lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
pins={"T02n0099.xml":sha(args.t99),"T02n0100.xml":sha(args.t100),"parallel-index.json":sha(idxp)}
expected={"T02n0099.xml":"f3feac589d7714d819c78934b674e232a7a0bbe55d35dc4ea337487cb862019e","T02n0100.xml":"b877128ea12518590ae0d1f1b14abea26ea7ea7e862c236fe12b7c40899d9ab5","parallel-index.json":"57b3e526e83741cf3281b6244ae33d0e1e89344f905846f3737903a3e5d37d5f"}
if pins!=expected: raise SystemExit("Input checksum mismatch; use the pinned EBS witnesses and parallel index.")
idx=json.loads(idxp.read_text())["index"]
windows=[('sa',25,29),('sa',59,64),('sa',65,68),('sa-2.',199,213),('sa-2.',288,297)]
xr={}; tag=lambda e:e.tag.split('}')[-1]; txt=lambda e:' '.join(''.join(e.itertext()).split())
for pref,p in files.items():
 root=ET.parse(p).getroot()
 for e in root.iter():
  if tag(e)!='div':continue
  m=next((x for x in e if tag(x)=='mulu' and x.get('type')=='經'),None)
  if m is None or not txt(m).isdigit():continue
  xr[pref+txt(m)]=[(tag(x),x.get('{http://www.w3.org/XML/1998/namespace}id'),txt(x)) for x in e if tag(x) in ('p','lg')]
def keys_for(p,n):
 u=p+str(n);out={u}
 for k in idx:
  if k.startswith(u+'#'):out.add(k)
  if not k.startswith(p):continue
  z=re.fullmatch(re.escape(p)+r'(\d+)-(\d+)(?:#.*)?',k)
  if z and int(z[1])<=n<=int(z[2]):out.add(k)
 return out
def edges(p,n):
 res=set()
 for k in keys_for(p,n):
  for a,r,b in idx.get(k,[]):
   if a==k:res.add((k,r,b))
   elif b==k:res.add((k,r,a))
 return sorted(res)
def cat(e,u):
 a,r,b=e
 if r!='full':return r
 if a==u and re.fullmatch(r'sn\d+\.\d+',b):return 'exact_sn'
 if re.fullmatch(r'sn\d+\.\d+(?:-\d+)?(?:#.*)?',b):return 'range_or_segment_sn'
 if re.fullmatch(r'(?:dn\d+|mn\d+|an\d+\.\d+|ud\d+\.\d+)(?:-\d+)?(?:#.*)?',b):return 'other_pali_collection'
 if re.fullmatch(r'sa(?:-2\.)?\d+(?:-\d+)?(?:#.*)?',b):return 'chinese_kin'
 return 'other_full'
rows=[]
for p,lo,hi in windows:
 block=[]
 for n in range(lo,hi+1):
  u=p+str(n);e=edges(p,n);q=xr[u]
  block.append({'id':u,'first_xml':q[0][1],'last_xml':q[-1][1],'index_edges':[{'matched_endpoint':a,'type':r,'other_endpoint':b,'classification':cat((a,r,b),u)} for a,r,b in e]})
 counts={k:sum(any(e['classification']==k for e in u['index_edges']) for u in block) for k in ['exact_sn','range_or_segment_sn','other_pali_collection','chinese_kin','other_full','resembling']}
 rows.append({'window':f'{p}{lo}–{hi}','numbered_ids':hi-lo+1,'summary_xml':xr[p+str(hi)][-1][1],'summary_text':xr[p+str(hi)][-1][2],'coverage':counts,'any_index_relation':sum(bool(u['index_edges']) for u in block),'units':block})
print(json.dumps({'pins_sha256':pins,'windows':rows},ensure_ascii=False,indent=2))
