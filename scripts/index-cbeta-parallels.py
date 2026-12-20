"""CBETA metadata index. Display labels are distinct from internal sequence IDs."""
import hashlib
import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET

CB = '{http://www.cbeta.org/ns/1.0}'
TEI = '{http://www.tei-c.org/ns/1.0}'
ID = '{http://www.w3.org/XML/1998/namespace}id'
SOURCES = {'ma':'T01n0026', 'sa':'T02n0099', 'sa-2':'T02n0100',
           'sa-3':'T02n0101', 'ea':'T02n0125'}
PILOT = {
    'mn18': {'ma115':'0603b09','sa304':'0086c23','ea40.10':'0743a04'},
    'mn19': {'ma102':'0589a11'},
    'mn62': {'ea17.1':'0581c01','sa-3.15':'0497a02','sa803':'0206a14','sa815':'0209b15'},
    'mn118': {'sa-3.15':'0497a02','sa803':'0206a14','sa810':'0208a09',
              'sa811':'0208c10','sa812':'0208c10','sa815':'0209b15'},
}


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def divisions(raw, collection):
    root = ET.fromstring(raw)
    source = SOURCES[collection]
    if root.get(ID) != source:
        raise ValueError('Wrong source for '+collection)
    body = root.find('.//'+TEI+'body')
    prefix = collection + ('.' if collection.startswith('sa-') else '')
    chapter = None
    line = None
    positions = {}
    chapters = {}
    for node in body.iter():
        if node.tag == TEI+'lb' and node.get('ed') == 'T':
            line = node.get('n')
        if node.tag == CB+'mulu' and node.get('type') == '品':
            match = re.match(r'^([0-9]+)(?:\s|$)', ''.join(node.itertext()).strip())
            chapter = match[1] if match else None
        if node.tag == CB+'mulu':
            chapters[node] = chapter
        positions[node] = line
    accepted = set()
    records = []
    markers = {m for m in chapters if m.get('type') == '經'}
    for div in body.iter(CB+'div'):
        direct = [m for m in div.findall(CB+'mulu') if m in markers]
        if len(direct) != 1 or any(n in markers and n is not direct[0] for n in div.iter()):
            continue
        m = direct[0]
        label = ''.join(m.itertext()).strip()
        # T99 short endings are attested here only. Do not repair arbitrary reversals.
        label = {('sa','0199b03','755-7'):'755-757',
                 ('sa','0201b11','772-4'):'772-774'}.get((collection,positions[m],label),label)
        match = re.fullmatch(r'([0-9]+)(?:-([0-9]+))?(?:\s+.+)?',label)
        if not match or (collection == 'ea' and not chapters[m]):
            continue
        first, last = int(match[1]), int(match[2] or match[1])
        if first < 1 or not 0 <= last-first <= 100:
            continue
        ids = [p.get(ID) for p in div.iter(TEI+'p') if p.get(ID)]
        start, end = positions[m], positions[list(div.iter())[-1]]
        if not ids or not start or not end or start > end:
            continue
        stem = prefix + (chapters[m]+'.' if collection=='ea' else '')
        members = [stem+str(i) for i in range(first,last+1)]
        accepted.add(m)
        records.append(dict(source_id=source+':'+start+':'+ids[0], members=members,
                            start=start,end=end,paragraph_ids=ids,mulu_n=m.get('n'),
                            scope='single' if first==last else 'combined'))
    missing = sorted((positions[m] or '?',m.get('n') or '?') for m in markers-accepted)
    if missing:
        print(collection,'excluded markers (line, sequence)',missing)
    return records, len(missing)


def build(folder):
    meta = json.loads((folder/'manifest.json').read_text())
    lookup = {}
    counts = {}
    for item in meta['records']:
        key = item['collection']
        raw = (folder/Path(item['path']).name).read_bytes()
        if key in counts or digest(raw) != item['sha256']:
            raise ValueError('Duplicate collection or checksum mismatch '+key)
        rows, skipped = divisions(raw,key)
        if not rows:
            raise ValueError('Empty collection '+key)
        counts[key] = dict(indexed=len(rows),skipped=skipped)
        for row in rows:
            for uid in row['members']:
                lookup.setdefault(uid,[]).append(row)
    if counts.keys() != SOURCES.keys():
        raise ValueError('Incomplete inventory')
    for first, line in ((755,'0199b03'),(772,'0201b11')):
        ids = ['sa'+str(n) for n in range(first,first+3)]
        for uid in ids:
            row, = lookup[uid]
            if row['members'] != ids or row['start'] != line:
                raise ValueError('Unexpected abbreviated range '+uid)
    print('CBETA divisions',counts,'ambiguous UIDs',sum(len(v)>1 for v in lookup.values()))
    return meta,counts,lookup


def link(lookup, uids, required):
    links, records, pending = {}, {}, {}
    for uid in sorted(uids):
        hits = lookup.get(uid,[])
        if len(hits)!=1:
            pending[uid] = 'ambiguous' if hits else 'unresolved'
            continue
        row = hits[0]
        links[uid] = row['source_id']
        records[row['source_id']] = row
    for uid,start in required.items():
        if uid not in links or records[links[uid]]['start'] != start:
            raise ValueError('Missing, ambiguous or shifted pilot location '+uid)
    if 'sa811' in required and links['sa811'] != links['sa812']:
        raise ValueError('Combined witness split')
    return dict(links=links,records=records,pending=pending)


def main(folder,out,packets=None):
    meta, counts, lookup = build(folder)
    out.mkdir(exist_ok=True)
    index = dict(source_commit=meta['commit'],repository=meta['repository'],
                 sources=meta['records'],counts=counts,status='candidate-locations-only',
                 locations={row['source_id']:row for rows in lookup.values() for row in rows},
                 by_uid={uid:[r['source_id'] for r in rows] for uid,rows in lookup.items()})
    if len(index['locations']) != sum(c['indexed'] for c in counts.values()):
        raise ValueError('Source ID collision')
    (out/'locations.json').write_text(json.dumps(index,sort_keys=True)+'\n')
    for name, required in PILOT.items():
        info = dict(source_commit=meta['commit'],repository=meta['repository'],
                    sources=meta['records'],counts=counts,status='candidate-locations-only')
        uids = set(required)
        if packets:
            raw = (packets/(name+'.json')).read_bytes()
            info.update(packet_sha256=digest(raw))
            uids = {i['uid'] for w in json.loads(raw)['witnesses']
                    for i in [w]+w.get('range_members',[])
                    if re.fullmatch(r'(?:ma|sa|sa-[23]\.|ea\d+\.)\d+',i['uid'])}
        result = link(lookup,uids,required)
        print(name,'CBETA links',result['links'],'pending',result['pending'])
        (out/(name+'.json')).write_text(json.dumps({**info,**result},indent=2)+'\n')


if __name__ == '__main__':
    main(*map(Path,sys.argv[1:]))
