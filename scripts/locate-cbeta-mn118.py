"""Locate MN 118 Chinese candidates by displayed Taishō number in T 99.
No transcription, automatic equivalence or inferred split of combined texts.
"""
import hashlib
import json
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

CB = '{http://www.cbeta.org/ns/1.0}'
TEI = '{http://www.tei-c.org/ns/1.0}'
XML = '{http://www.w3.org/XML/1998/namespace}'
EXPECTED = {'803': '0206a14', '810': '0208a09', '811-812': '0208c10', '815': '0209b15'}


def locate(raw):
    root = ET.fromstring(raw)
    if root.get(XML+'id') != 'T02n0099':
        raise ValueError('Expected Taishō T 99')
    body = root.find('.//'+TEI+'body')
    lines = {}
    current = None
    for node in body.iter():
        if node.tag == TEI+'lb' and node.get('ed') == 'T':
            current = node.get('n')
        lines[node] = current
    found = {}
    for div in body.iter(CB+'div'):
        if div.get('type') != 'jing':
            continue
        markers = [m for m in div.findall(CB+'mulu') if m.get('type') == '經']
        for m in markers:
            label = ''.join(m.itertext()).strip()
            if label not in EXPECTED:
                continue
            if len(markers) != 1 or label in found or lines[m] != EXPECTED[label]:
                raise ValueError('Ambiguous or shifted marker '+label)
            ids = [p.get(XML+'id') for p in div.iter(TEI+'p') if p.get(XML+'id')]
            if not ids:
                raise ValueError('Missing paragraph IDs '+label)
            members = ['sa811','sa812'] if label == '811-812' else ['sa'+label]
            found[label] = dict(source_id='T99:'+label, members=members,
                scope='combined' if len(members)>1 else 'single',
                mulu_n=m.get('n'), start=lines[m], end=lines[list(div.iter())[-1]],
                paragraph_ids=ids)
    if found.keys() != EXPECTED.keys():
        raise ValueError('Missing anchors '+str(EXPECTED.keys()-found.keys()))
    return list(found.values())


def main(folder, output, packet=None):
    manifest = json.loads((folder/'manifest.json').read_text())
    source, = [r for r in manifest['records'] if r['collection']=='sa']
    raw = (folder/Path(source['path']).name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != source['sha256']:
        raise ValueError('Source hash mismatch')
    records = locate(raw)
    result = dict(repository=manifest['repository'], commit=manifest['commit'],
        source=source, records=records, status='candidate-locations-only')
    if packet:
        data = json.loads(packet.read_text())
        links = {}
        for w in data['witnesses']:
            for item in [w]+w.get('range_members', []):
                for record in records:
                    if item['uid'] in record['members']:
                        links[item['uid']] = record['source_id']
        if len(links) != 5:
            raise ValueError('Unexpected MN 118 packet coverage '+str(links))
        result.update(packet=packet.name, packet_sha256=hashlib.sha256(packet.read_bytes()).hexdigest(),
                      links=links)
        print('MN 118 references', links)
    output.write_text(json.dumps(result, indent=2)+'\n')
    print('T99 candidate locations', [(r['source_id'],r['start'],r['end']) for r in records])


if __name__ == '__main__':
    main(*map(Path,sys.argv[1:]))
