"""Read the pinned pilot divisions in memory. Never print or serialize their text."""
import json
from pathlib import Path
import runpy
import xml.etree.ElementTree as ET

index = runpy.run_path(str(Path(__file__).with_name('index-cbeta-parallels.py')))
CB, TEI, ID, digest = (index[k] for k in ('CB','TEI','ID','digest'))


def reading(node):
    # Keep tails after excluded elements. A gap or unresolved glyph breaks a match.
    tag = node.tag.split('}')[-1]
    if tag in {'note','anchor','lb','pb','milestone','head','mulu','jhead','byline'}:
        return ''
    if tag in {'g','gap','space','app','choice','del'}:
        return '\ufffc'
    return (node.text or '') + ''.join(reading(x)+(x.tail or '') for x in node)


def blocks(div):
    for child in div:
        if child.tag in {TEI+'p',TEI+'lg'}:
            yield child
        elif child.tag not in {TEI+'note',TEI+'head',CB+'mulu',CB+'juan',TEI+'byline'}:
            yield from blocks(child)


def extract(folder, maps):
    manifest = json.loads((folder/'manifest.json').read_bytes())
    wanted = {}
    packets = {}
    for name in index['PILOT']:
        data = json.loads((maps/(name+'.json')).read_bytes())
        if data['source_commit'] != manifest['commit'] or data['sources'] != manifest['records']:
            raise ValueError('Mismatched provenance '+name)
        if set(data['records']) != set(data['links'].values()):
            raise ValueError('Packet location mismatch '+name)
        packets[name] = data['links']
        for sid,row in data['records'].items():
            if wanted.setdefault(sid,row) != row:
                raise ValueError('Conflicting witness '+sid)
    documents = dict(iter_documents(folder,manifest,wanted))
    return manifest,packets,documents


def iter_documents(folder,manifest,wanted):
    """Stream distinct source divisions, validating every paragraph against the index."""
    seen = set()
    for src in manifest['records']:
        filename = Path(src['path']).name
        targets = {row['paragraph_ids'][0]:sid for sid,row in wanted.items()
                   if sid.startswith(Path(filename).stem+':')}
        if not targets:
            continue
        raw = (folder/filename).read_bytes()
        if digest(raw) != src['sha256']:
            raise ValueError('Checksum mismatch '+filename)
        root = ET.fromstring(raw)
        if root.get(ID) != Path(filename).stem:
            raise ValueError('Wrong XML identity '+filename)
        body = root.find('.//'+TEI+'body')
        for div in body.iter(CB+'div'):
            if not any(m.get('type')=='經' for m in div.findall(CB+'mulu')):
                continue
            ids = [p.get(ID) for p in div.iter(TEI+'p') if p.get(ID)]
            if not ids or ids[0] not in targets:
                continue
            sid = targets[ids[0]]
            if sid in seen or ids != wanted[sid]['paragraph_ids']:
                raise ValueError('Changed boundaries '+sid)
            segments = [(b.get(ID),reading(b)) for b in blocks(div)]
            keys = [k for k,_ in segments]
            if None in keys or len(set(keys)) != len(keys) or not set(ids)<=set(keys):
                raise ValueError('Missing or duplicated block IDs '+sid)
            if not any(t.strip() for _,t in segments):
                raise ValueError('Empty witness '+sid)
            seen.add(sid)
            yield sid,segments
    if seen != wanted.keys():
        raise ValueError('Missing source divisions '+str(sorted(wanted.keys()-seen)[:3]))
