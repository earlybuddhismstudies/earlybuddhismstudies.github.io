#!/usr/bin/env python3
"""Replay bounded collection-summary checks against pinned EBS texts.
Checks source locators, not speculative one-to-one title reconstructions."""
import argparse, hashlib, json, sqlite3, xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser()
for k in ('witness-db','pali-db','tibetan-transcription','ma'):p.add_argument('--'+k,required=True,type=Path)
a=p.parse_args()
def db(path):
 c=sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True)
 c.execute('PRAGMA temp_store=memory')
 return c
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
w=db(a.witness_db); c=db(a.pali_db)
counts=w.execute("select collection,count(*),count(distinct path) from witnesses where language in ('san','pra') group by collection order by collection").fetchall()
markers=w.execute("""select ref,original from witnesses where language in ('san','pra') and (lower(original) like '%uddāna%' or lower(original) like '%udāna%') order by ref""").fetchall()
assert counts==[('prakrit-bilara',942,22),('sanskrit-bilara',968,2)], counts
assert {r for r,_ in markers}=={'sf36:33.1','sf36:65.1','sf36:177.1'},markers
def wit(r):return w.execute('select original from witnesses where ref=?',(r,)).fetchone()[0]
def pali(r):return c.execute('select original from segments where ref=?',(r,)).fetchone()[0]
sfrefs=['sf36:33.1','sf36:34.1','sf36:34.2','sf36:65.1','sf36:66.1','sf36:66.2','sf36:66.3','sf36:66.4','sf36:177.1','sf36:178.1','sf36:178.2','sf36:19.1','sf36:20.1']
assert 'gotraṃ vṛkṣāś' in wit('sf36:34.1') and '<supplied>' not in wit('sf36:34.1')
assert all(wit(f'sf36:{n}.1').strip()=='Sanskrit text is completely lost' for n in (19,20))
assert '<supplied>' in wit('sf36:65.1') and '<supplied>' not in wit('sf36:33.1')
palirefs=['dn14:1.6.1','dn14:1.7.1','dn14:1.8.1','dn14:1.9.1','dn14:1.10.1']
assert all(t in pali(r) for r,t in zip(palirefs,['gottena','āyuppamāṇa','pāṭaliyā mūle','sāvakayuga','sannipāt']))
assert digest(a.tibetan_transcription)=='7c774ccd0fd12f963876618f6dfaddf3062347deab01e0f5b5a852c54864fec7'
lines=a.tibetan_transcription.read_text().splitlines(); l4=next(x for x in lines if x.startswith('[235b.4]'));l5=next(x for x in lines if x.startswith('[235b.5]'))
tib=l4.split('ལུང་བར་མ་ལས། ',1)[1]+l5.split(']',1)[1].split('ཅེས་བྱ་བ',1)[0]
assert 'དགེ་སྦྱོང་དགེ་སྦྱོང' in tib and 'ཆེན་པོ་བཞི་བཅུ་སྟོང་ཉིད་གཉིས' in tib
assert 'སྡོམ་གྱི་མཐའི་མདོ' in l5
assert digest(a.ma)=='898e6c22a994cd098c73d62f01dc84ae87c2eb78c69ebeec35adda7c7dfb43f0'
root=ET.parse(a.ma).getroot(); chapters=[]
for d in root.iter():
 if d.tag.endswith('div') and d.attrib.get('type')=='pin':
  h=d.find('{*}head')
  if h is not None and '雙品' in ''.join(h.itertext()):
   lg=d.find('{*}lg'); chapters.append({'heading':''.join(h.itertext()),'locator':lg.attrib['{http://www.w3.org/XML/1998/namespace}id'],'verse':''.join(lg.itertext()),'titles':[e.find('{*}mulu').text for e in d if e.tag.endswith('div')]})
assert [x['locator'] for x in chapters]==['lgT01p0724c1501','lgT01p0732a1901']
assert [int(t.split()[0]) for x in chapters for t in x['titles']]==list(range(182,192))
print(json.dumps({'counts':counts,'marker_candidates':markers,'sanskrit_summary_readings':{r:wit(r) for r in sfrefs},'pali_diagnostic_readings':{r:pali(r) for r in palirefs},'tibetan_summary':tib,'ma_chapters':chapters},ensure_ascii=False,indent=2))
