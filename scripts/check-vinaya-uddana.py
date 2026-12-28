#!/usr/bin/env python3
"""Replay the bounded Pāli and Chinese Vinaya uddāna inventory.
A count of matching segments or marked paragraphs is not a count of all lists."""
import argparse, collections, hashlib, json, re, sqlite3, xml.etree.ElementTree as ET
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument('--witness-db',required=True,type=Path)
p.add_argument('--vinaya-dir',required=True,type=Path)
a=p.parse_args()
db=sqlite3.connect(a.witness_db.resolve().as_uri()+'?mode=ro',uri=True)
db.execute('PRAGMA temp_store=memory')
count=db.execute("select count(*),count(distinct path) from witnesses where collection='pali-vinaya'").fetchone()
assert count==(73949,422),count
raw=db.execute("select ref,original from witnesses where collection='pali-vinaya' and lower(original) like '%uddāna%' order by ref").fetchall()
cat=collections.defaultdict(collections.Counter)
for ref,t in raw:
    k='Suttavibhanga' if '-vb-' in ref else 'Khandhaka' if '-kd' in ref else 'Parivara' if '-pvr' in ref else 'other'
    cat[k]['Tassuddana' if t.strip()=='Tassuddānaṁ' else 'other']+=1
assert dict(cat)=={'Suttavibhanga':{'Tassuddana':15,'other':9},'Khandhaka':{'Tassuddana':21,'other':2},'Parivara':{'Tassuddana':53,'other':8}},cat
kd=sorted(int(re.search(r'kd(\d+)',r).group(1)) for r,t in raw if '-kd' in r and t.strip()=='Tassuddānaṁ')
assert kd==[n for n in range(1,23) if n!=14],kd
def reading(ref):
    return db.execute("select original from witnesses where collection='pali-vinaya' and ref=?",(ref,)).fetchone()[0]
refs=['pli-tv-kd1:79.4.'+str(i) for i in range(30,50)]+['pli-tv-kd4:18.6.7','pli-tv-kd4:18.6.33','pli-tv-bu-vb-pc10:2.3.10','pli-tv-bu-vb-pc10:2.3.11','pli-tv-bu-vb-pc10:2.3.12','pli-tv-bu-vb-pc10:2.3.13','pli-tv-bu-vb-pc10:2.3.14','pli-tv-kd6:35.6.2','pli-tv-kd6:35.6.3','pli-tv-kd6:40.3.59','pli-tv-kd6:40.3.60','pli-tv-kd6:40.3.61','pli-tv-kd21:1.16.17','pli-tv-kd21:1.16.18','pli-tv-kd21:1.7.14','pli-tv-kd21:1.8.12']
pali={i:reading(i).strip() for i in refs}
XMLID='{http://www.w3.org/XML/1998/namespace}id'
checks={'1421':'a80293f948b6778a8e320dd3d6c88dc534c79a66d3d31d6254ecb5f3244afdc4','1448':'1976c8c4a2c3646ca24ea5e128829865883f8e503d0d38479d4aad89730bc9f6','1451':'2a26900fd9c4ab898761493a8dd73e36bf0f285ceb78878d0ca2396a35018257'}
marker=re.compile(r'^(.*?攝頌曰[:：]|.*?攝頌曰|.*?嗢陀南曰)')
def compact(e):return re.sub(r'\s+','', ''.join(e.itertext()))
xml={}
for n,digest in checks.items():
    f=a.vinaya_dir/('T'+n+'.xml'); data=f.read_bytes()
    assert hashlib.sha256(data).hexdigest()==digest
    root=ET.fromstring(data); body=root.find('.//{*}body')
    elems=[e for e in body.iter() if e.tag.endswith(('}p','}lg'))]
    ps=[e for e in elems if e.tag.endswith('}p')]
    markers=[]
    for i,e in enumerate(elems):
        s=compact(e)
        if e.tag.endswith('}p') and len(s)<100 and marker.search(s):
            nxt=elems[i+1] if i+1<len(elems) else None
            markers.append({'locator':e.attrib.get(XMLID),'label':s,'following_verse_locator':nxt.attrib.get(XMLID) if nxt is not None and nxt.tag.endswith('}lg') else None})
    title=root.find('.//{*}title[@level="m"]').text
    xml[n]={'sha256':digest,'title':title,'prose_elements':len(ps),'marked_paragraphs':markers,'marker_count':len(markers)}
    assert (len(ps),len(markers))=={'1421':(4226,0),'1448':(446,4),'1451':(1230,111)}[n]
    selected={'1421':[],'1448':['pT24p0001a2701','lgT24p0001a0801','lgT24p0001b0601','lgT24p0019b2901','lgT24p0069b0401'],'1451':['pT24p0207a0701','lgT24p0207a1301','lgT24p0207a1601','lgT24p0207a1901','pT24p0406a1813']}[n]
    xml[n]['diagnostic_readings']={e.attrib[XMLID]:compact(e) for e in elems if e.attrib.get(XMLID) in selected}
    assert len(xml[n]['diagnostic_readings'])==len(selected)
    if n=='1451':
        heads=[m['label'].split('曰')[0] for m in markers]
        counts={'outer':sum(h=='大門總攝頌' for h in heads),'branch':sum('門' in h and '總攝頌' in h and h!='大門總攝頌' for h in heads),'child':sum('門' in h and '子攝頌' in h for h in heads),'internal':sum('內' in h for h in heads)}
        assert counts=={'outer':1,'branch':8,'child':80,'internal':22},counts
        xml[n]['marker_levels']=counts
    if n=='1421':
        line=''; med=[]
        for e in body.iter():
            if e.tag.endswith('}lb'):line=e.attrib.get('n')
            if e.tag.endswith('}head') and '第三分之七藥法' in compact(e):med.append({'line':line,'title':compact(e)})
        assert med==[{'line':'0147b06','title':'第三分之七藥法'}],med
        xml[n]['medicine_heading']=med
print(json.dumps({'pali_scope':{'segments':count[0],'files':count[1],'lexical_uddana_segments':len(raw),'categories':cat,'khandhaka_tassuddana':kd},'pali_markers':[r for r,t in raw],'pali_diagnostic_readings':pali,'chinese_scope':xml},ensure_ascii=False,indent=2))
