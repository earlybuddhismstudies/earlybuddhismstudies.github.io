#!/usr/bin/env python3
"""Replay received SĀ 82–262 boundary/verse audit in the pinned CBETA witness.
List identifications reflect the bounded editorial review, not a universal classifier.
"""
import argparse, hashlib, json, re, xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--t99',type=Path,required=True)
a=p.parse_args()
pin=hashlib.sha256(a.t99.read_bytes()).hexdigest()
if pin!='f3feac589d7714d819c78934b674e232a7a0bbe55d35dc4ea337487cb862019e':
    raise SystemExit('T99 checksum mismatch')
tag=lambda e:e.tag.split('}')[-1]
txt=lambda e:' '.join(''.join(e.itertext()).split())
eid=lambda e:e.get('{http://www.w3.org/XML/1998/namespace}id')
root=ET.parse(a.t99).getroot()
body=next(e for e in root.iter() if tag(e)=='body')
seq=[]; units=[]; active=False; unit=None
for e in body.iter():
    if tag(e)=='mulu' and e.get('type')=='經':
        unit=txt(e)
        if unit=='82':active=True
        if unit=='263':active=False
        if active:units.append(unit)
    if active and tag(e) in ('p','lg','head'):
        seq.append((unit,tag(e),eid(e),txt(e)))
ids=[]
for u in units:
    ends=list(map(int,u.split('-')))
    ids.extend(range(ends[0],ends[-1]+1))
assert ids==list(range(82,263))
known={'lgT02p0037b2601','lgT02p0067a2001'}
verses=[]
for i,(u,k,loc,s) in enumerate(seq):
    if k=='lg':
        prev=seq[i-1]
        verses.append({'unit':u,'xml':loc,'classification':'closing-list' if loc in known else 'dialogue-or-teaching-verse','text':s,'preceding_xml':prev[2],'preceding_tail':prev[3][-180:]})
assert {v['xml'] for v in verses if v['classification']=='closing-list'}==known
assert len(verses)==36
# Store the adjacent editorial annotation, not an attribution to the early reciters.
notes={}
for e in root.iter():
    if tag(e)=='note' and e.get('n') in ('0008009','0037006','0067005','0067006'):
        notes.setdefault(e.get('n'),[]).append({'type':e.get('type'),'text':txt(e)})
print(json.dumps({'witness_sha256':pin,'received_range':[82,262],'numbered_ids':len(ids),'headings':len(units),'compound_labels':[u for u in units if '-' in u],'body_elements':{k:sum(s[1]==k for s in seq) for k in ('head','p','lg')},'verses':verses,'editorial_notes':notes},ensure_ascii=False,indent=2))
