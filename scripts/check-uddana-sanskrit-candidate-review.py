#!/usr/bin/env python3
"""Replay source identity, candidate boundaries and counts, not human philology."""
import argparse,hashlib,json,re
from pathlib import Path
from lxml import html
ROOT=Path(__file__).resolve().parents[1]
RX=re.compile(r'(?i)(?:[au]dd[āa]n|[ao]dd[āa]n|udd[āa]ṇ|odd[āa]ṇ)')
ES=".//p|.//h1|.//h2|.//h3|.//h4|.//h5|.//li|.//div"
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-dir',type=Path,required=True);p.add_argument('--ma',type=Path);p.add_argument('--vinaya',type=Path);a=p.parse_args()
 record=json.loads((ROOT/'_collections/uddana-sanskrit-candidate-review-20270101.json').read_text())
 previous=json.loads((ROOT/record['prior_record']).read_text())
 expected=[x for x in previous['screen']['files'] if x['lexical_hits'] or x['uddana_class_elements']]
 assert len(expected)==record['counts']['files']
 check=[]
 for f in expected:
  name=Path(f['path']).stem;b=(a.source_dir/(name+'.html')).read_bytes()
  sha=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest();assert sha==f['sha'],name
  s=html.fromstring(b.decode('utf-8-sig'));classes=s.xpath('//*[contains(concat(" ",normalize-space(@class)," ")," uddana ")]')
  elems=[e for e in s.xpath('//p|//h1|//h2|//h3|//h4|//h5|//li|//div') if not e.xpath(ES)]
  for i,e in enumerate(elems):
   hits=len(RX.findall(' '.join(''.join(e.itertext()).split())));marked=e in classes
   if hits or marked:
    ids=e.xpath('.//*[@id]');anchor=e.get('id') or next((x.get('id') for x in ids if x.get('id','').startswith('sc')),None) or next((x.get('id') for x in ids),None)
    check.append(dict(witness=name,element_index=i,anchor=anchor,line=e.sourceline,source_sha=sha,lexical_hits=hits,marked=marked))
 actual=[{k:v for k,v in x.items() if k not in ('role','note')} for x in record['candidates']]
 assert check==actual,'Candidate boundaries differ'
 for p,k in [(a.ma,'T26_sha256'),(a.vinaya,'T1425_sha256')]:
  if p: assert hashlib.sha256(p.read_bytes()).hexdigest()==record['source_files'][k],k
 print('Verified',len(check),'candidate elements across',len(expected),'pinned files, with exact locators; scholarly roles recorded, not machine-certified.')
if __name__=='__main__':main()
