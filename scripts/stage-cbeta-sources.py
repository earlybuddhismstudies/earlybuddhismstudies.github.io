"""Fetch selected CBETA source XML documents into a provenance manifest.
Does not infer individual sutra boundaries; source-level staging only.
"""
import pathlib,sys,json,hashlib,subprocess
root=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2]);out.mkdir(exist_ok=True)
sources={'ma':'T/T01/T01n0026.xml','sa':'T/T02/T02n0099.xml','sa-2':'T/T02/T02n0100.xml','ea':'T/T02/T02n0125.xml'}
if (root/'T/T02/T02n0101.xml').is_file():
 sources['sa-3']='T/T02/T02n0101.xml'
records=[]
for collection,path in sources.items():
 f=root/path
 if not f.is_file():records.append(dict(collection=collection,path=path,status='missing'));continue
 raw=f.read_bytes();(out/f.name).write_bytes(raw)
 records.append(dict(collection=collection,path=path,status='source-staged',sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw)))
commit=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
(out/'manifest.json').write_text(json.dumps(dict(repository='cbeta-org/xml-p5',commit=commit,records=records,limitation='Collection-level XML only; individual discourse boundaries and licensing for redistribution require review.'),indent=2),encoding='utf-8')
print('CBETA revision',commit)
print(json.dumps(records))
if any(r['status']!='source-staged' or not r['bytes'] for r in records):
 raise SystemExit('Incomplete CBETA source inventory')
