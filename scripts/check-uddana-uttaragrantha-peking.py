#!/usr/bin/env python3
"""Replay catalogue and OCR location checks against pinned rKTs/BDRC sources.
Image hashes verify identity, not visual readings. Run with independently retrieved files.
"""
import argparse, collections, hashlib, json, re, xml.etree.ElementTree as ET
from pathlib import Path
REC=Path(__file__).resolve().parents[1]/'_collections/uddana-uttaragrantha-peking-20270102.json'
RX=re.compile(r'(?<![A-Za-z])(?:sdom la|mdor na)(?![A-Za-z])')
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def scan(d):
    out={}
    for name,file,start,end in [('Q1036','Q105.txt',1,1371),('Q1037-pe','Q105.txt',1372,4504),('Q1037-phe','Q106.txt',1,4703)]:
        lines=(d/file).read_text().splitlines();hits=[]
        for i in range(start,end+1):
            line=lines[i-1]
            for m in RX.finditer(line):
                hits.append([i,line.split('(')[0],m.start(),m.group()])
        out[name]={'file':file,'lines':[start,end],'counts':dict(collections.Counter(h[3] for h in hits)),'hits':hits}
    return out
def catalog(d):
    root=ET.parse(d/'Q.xml').getroot()
    return [{e.tag:e.text for e in el} for el in root.iter('item') if el.findtext('ref') in ('Q1036','Q1037')]
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-dir',type=Path,required=True);p.add_argument('--images',action='store_true');args=p.parse_args();d=args.source_dir
    rec=json.loads(REC.read_text())
    for name,src in rec['sources'].items(): assert sha(d/name)==src['sha256'],name
    assert catalog(d)==rec['catalogue']
    assert scan(d)==rec['ocr_screen']
    maps=json.loads((d/'1PD106756.json').read_text())
    for f,im in rec['images'].items():
        assert next(x['file'] for x in maps.values() if x['pagination']==f)==im['id']
        if args.images: assert sha(d/('Q-'+f+'.jpg'))==im['sha256'],f
    for c in rec['ocr_controls']:
        line=(d/c['file']).read_text().splitlines()[c['line']-1];assert line.startswith(c['folio']+'(') and c['exact_ocr'] in line,c
    print('Catalogue, source hashes, OCR occurrence register, image mapping and',len(rec['ocr_controls']),'OCR controls verified; visual readings require human inspection.')
if __name__=='__main__': main()
