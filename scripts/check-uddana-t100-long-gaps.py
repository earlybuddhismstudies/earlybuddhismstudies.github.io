#!/usr/bin/env python3
"""Replay the bounded T100 verse/boundary scan, including lists appended inside quoted lg."""
import argparse, hashlib, json, re, xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--t100',type=Path,required=True)
a=p.parse_args()
pin=hashlib.sha256(a.t100.read_bytes()).hexdigest()
if pin!='b877128ea12518590ae0d1f1b14abea26ea7ea7e862c236fe12b7c40899d9ab5':raise SystemExit('T100 checksum mismatch')
tag=lambda e:e.tag.split('}')[-1]
txt=lambda e:' '.join(''.join(e.itertext()).split())
eid=lambda e:e.get('{http://www.w3.org/XML/1998/namespace}id')
root=ET.parse(a.t100).getroot()
body=next(e for e in root.iter() if tag(e)=='body')
seq=[];u=None;sc=None
for e in body.iter():
    if tag(e)=='mulu':
        if e.get('type')=='卷':sc=int(e.get('n'))
        if e.get('type')=='經':u=int(txt(e))
    if u and tag(e) in ('head','p','lg'):
        seq.append((u,sc,tag(e),eid(e),txt(e)))
known={'lgT02p0419c2501','lgT02p0439a0101','lgT02p0461c0401','lgT02p0474a1901'}
embedded='lgT02p0409c2601'
ranges=[(84,121),(161,180),(224,249),(250,287)]
out=[]
for low,high in ranges:
    rows=[r for r in seq if low<=r[0]<=high]
    verses=[]
    for i,(u,sc,k,loc,s) in enumerate(rows):
        if k!='lg':continue
        prev=rows[i-1]
        suffix=s.rsplit('」',1)[-1] if '」' in s else ''
        verses.append({'unit':u,'scroll':sc,'xml':loc,'classification':'closing-list' if loc in known else 'teaching-verse-plus-closing-list' if loc==embedded else 'other-verse-not-identified-as-list','tail':s[-240:],'preceding_xml':prev[3],'preceding_tail':prev[4][-100:],'postquote_han_text':suffix if re.search(r'[\u3400-\u9fff]',suffix) else None})
    assert sorted({r[0] for r in rows})==list(range(low,high+1))
    out.append({'range':[low,high],'numbered_ids':high-low+1,'elements':{k:sum(r[2]==k for r in rows) for k in ['head','p','lg']},'verses':verses})
assert sum(w['elements']['lg'] for w in out)==287
# Entire witness suffix screen addresses the specific earlier false negative; another
# markup arrangement or a non-verse mnemonic may still pass unnoticed.
postquotes=[]
for u,sc,k,loc,s in seq:
    if k=='lg' and '」' in s:
        tail=s.rsplit('」',1)[-1]
        if re.search(r'[\u3400-\u9fff]',tail):
            postquotes.append({'unit':u,'xml':loc,'tail':tail,'review':'closing-list' if loc==embedded else 'narrative-verse-continuation'})
notes={}
for e in root.iter():
    if tag(e)=='note' and e.get('n') in ('0410001','0419011','0419012','0461009','0461010','0474001','0474002'):
        notes.setdefault(e.get('n'),[]).append({'type':e.get('type'),'text':txt(e)})
print(json.dumps({'witness_sha256':pin,'windows':out,'all_body_verse_elements':sum(r[2]=='lg' for r in seq),'whole_witness_postquote_screen':postquotes,'editorial_notes':notes},ensure_ascii=False,indent=2))
