#!/usr/bin/env python3
"""Replay bounded counts, exact source readings and checksums without network access."""
import argparse,hashlib,json
from pathlib import Path
from lxml import etree as E
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--source-dir',required=True,type=Path);args=p.parse_args()
r=json.loads((Path(__file__).resolve().parents[1]/'_collections/uddana-remaining-recensions-20261229.json').read_text())
ns={'t':'http://www.tei-c.org/ns/1.0'};x='{http://www.w3.org/XML/1998/namespace}id'
def file(name,expected):
 f=args.source_dir/name
 assert hashlib.sha256(f.read_bytes()).hexdigest()==expected,(name,'checksum')
 return f
for n,d in r['chinese'].items():
 t=E.parse(str(file(f'T{n}.xml',d['sha256']))); p=t.xpath('//t:body//t:p',namespaces=ns);lg=t.xpath('//t:body//t:lg',namespaces=ns)
 assert (len(p),len(lg))==(d['paragraphs'],d['verse_groups'])
 cand=[e.get(x) for e in lg if '「' not in ''.join(e.itertext()) and (n!='1425' or e.get(x)>='lgT22p0339a')]
 assert cand==d['candidates']
 for i,s in d['diagnostic'].items():
  e=t.xpath(f'//*[@xml:id="{i}"]')[0];assert e.sourceline==s['xml_line'] and ''.join(e.itertext())==s['text']
for n,d in r['tibetan'].items():
 lines=file(f'kangyur{int(n):03}.txt',d['sha256']).read_text(encoding='utf-8-sig').splitlines()
 for i,s in d['diagnostic'].items():assert lines[s['line']-1]==s['text'] and s['text'].startswith('['+i+']')
file('plate-0473.jpg',r['sanskrit'][0]['sha256']);file('0-default.jpg',r['sanskrit'][0]['edition_sha256'])
print('Verified all three Chinese XML witnesses, Tibetan locators and SHT scan checksums; scholarly identifications remain editorial judgments.')
