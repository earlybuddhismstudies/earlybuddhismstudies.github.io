"""Resolve indexed CBETA UIDs in memory. The audit file contains no transcriptions."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import sys
from cbeta_pilot import iter_documents, digest


def resolve(manifest, index, uids=None):
    if (manifest['commit']!=index['source_commit'] or manifest['records']!=index['sources']
            or manifest['repository']!=index['repository']):
        raise ValueError('Source inventory mismatch')
    rows = index['locations']
    requested = index['by_uid'] if uids is None else uids
    wanted = {}
    for uid in requested:
        candidates = index['by_uid'].get(uid,[])
        if len(candidates)!=1:
            raise ValueError('Missing or ambiguous UID '+uid)
        sid = candidates[0]
        row = rows[sid]
        if uid not in row['members'] or sid!=row['source_id']:
            raise ValueError('Wrong membership '+uid)
        wanted[sid] = row
    if uids is None:
        if not wanted or wanted.keys()!=rows.keys():
            raise ValueError('Unlinked source division')
        for sid,row in rows.items():
            for uid in row['members']:
                if index['by_uid'].get(uid)!=[sid]:
                    raise ValueError('Incomplete reverse mapping '+uid)
    return wanted


def extract(folder, maps, uids=None):
    """Yield (source metadata, ordered blocks) once even for shared references."""
    manifest = json.loads((folder/'manifest.json').read_bytes())
    index = json.loads((maps/'locations.json').read_bytes())
    wanted = resolve(manifest,index,uids)
    for sid,segments in iter_documents(folder,manifest,wanted):
        yield wanted[sid],segments


def audit(folder,maps):
    counts = defaultdict(Counter)
    docs = {}
    block_ids = set()
    for row,blocks in extract(folder,maps):
        sid = row['source_id']
        source = sid.split(':')[0]
        c = counts[source]
        entries = []
        for key,text in blocks:
            if (source,key) in block_ids:
                raise ValueError('Reused block '+key)
            block_ids.add((source,key))
            barriers = text.count('\ufffc')
            empty = not text.replace('\ufffc','').strip()
            entries.append([key,len(text),barriers,empty])
            c['blocks'] += 1
            c['empty_blocks'] += int(empty)
            c['marked_blocks'] += int(bool(barriers))
            c['barriers'] += barriers
        if all(e[3] for e in entries):
            raise ValueError('No readable blocks '+sid)
        c['divisions'] += 1
        c['uids'] += len(row['members'])
        c['combined'] += int(row['scope']=='combined')
        c['marked_divisions'] += int(any(e[2] for e in entries))
        docs[sid] = dict(members=row['members'],scope=row['scope'],start=row['start'],
                         end=row['end'],blocks=entries)
    meta = json.loads((folder/'manifest.json').read_bytes())
    return dict(repository=meta['repository'],commit=meta['commit'],sources=meta['records'],
                index_sha256=digest((maps/'locations.json').read_bytes()),
                fields=['block_id','codepoints','barriers','empty'],
                status='structural extraction only',counts=counts,documents=docs)


def main(folder,maps,out):
    result = audit(folder,maps)
    totals = Counter()
    for key,c in sorted(result['counts'].items()):
        print('CBETA audit',key,dict(c))
        totals.update(c)
    print('CBETA total',dict(totals))
    if len(result['counts'])!=5 or totals['divisions']!=2439:
        raise ValueError('Pinned inventory changed')
    result['totals']=totals
    out.write_text(json.dumps(result,sort_keys=True,separators=(',',':'))+'\n')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
