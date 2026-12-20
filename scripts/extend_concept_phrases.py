"""Extend repeated anchors pairwise within Bilara segments. Preserve branch evidence."""
from collections import defaultdict, Counter
from itertools import combinations
from pathlib import Path
import hashlib
import json
import sqlite3
import sys
from pali_pericopes import tokens


def digest(seq):
    return hashlib.sha256(' '.join(seq).encode()).hexdigest()


def extend(seqs, hits, width):
    """Emit maximal common contexts, never joining non-coincident anchors."""
    for (a,i),(b,j) in combinations(hits,2):
        x,y = seqs[a],seqs[b]
        left=0
        while left<min(i,j) and x[i-left-1]==y[j-left-1]:
            left+=1
        right=width
        while i+right<len(x) and j+right<len(y) and x[i+right]==y[j+right]:
            right+=1
        if left or right>width:
            yield x[i-left:i+right],(a,i-left),(b,j-left),left


def assemble(seqs,anchors):
    merged={}
    memberships=defaultdict(set)
    linked=defaultdict(set)
    for row in anchors:
        hits=[tuple(h) for h in row['occurrences']]
        width=row.get('width',5)
        key=row['id']
        if len(hits)<2 or len(set(hits))!=len(hits):
            raise ValueError('Missing or duplicated evidence '+key)
        for ref,i in hits:
            words=seqs[ref][i:i+width]
            if i<0 or len(words)!=width or digest(words)!=key:
                raise ValueError('Stale source offsets '+ref)
        for phrase,a,b,offset in extend(seqs,hits,width):
            entry=merged.setdefault(phrase,set())
            entry.update((a,b))
            memberships[phrase].update(row['concepts'])
            linked[phrase].add((key,offset))
    # Every linked anchor must be present at the recorded offset in every witness.
    evidence={r['id']:set(map(tuple,r['occurrences'])) for r in anchors}
    rows=[]
    for phrase,hits in sorted(merged.items(),key=lambda item:(-len(item[0]),item[0])):
        for ref,i in hits:
            if seqs[ref][i:i+len(phrase)]!=phrase:
                raise ValueError('Non-identical witness '+ref)
            if any((ref,i+d) not in evidence[key] for key,d in linked[phrase]):
                raise ValueError('Incomplete anchor chain '+ref)
        rows.append(dict(id=digest(phrase),length=len(phrase),concepts=sorted(memberships[phrase]),
                         anchors=sorted(linked[phrase]),occurrences=sorted(hits)))
    return rows


def main(dbpath,source,out):
    data=json.loads(source.read_text())
    secondary=data['secondary_review']
    split=secondary['split_title']
    additional=secondary['windows']+[dict(id=digest(('anupubbiṁ','kathaṁ')),width=2,
        concepts=[split['concept']],occurrences=[[r,i] for r,i,_ in split['hits']])]
    if len(split['hits'])<2:
        additional=secondary['windows']
    primary={r['id'] for r in data['windows']}
    extra={r['id']:r['concepts'] for r in additional}
    anchors={}
    for row in data['windows']+additional:
        key=row['id']
        if key in anchors:
            if row['occurrences']!=anchors[key]['occurrences']:
                raise ValueError('Inconsistent repeat set')
            anchors[key]['concepts']=sorted(set(row['concepts']+anchors[key]['concepts']))
        else:
            anchors[key]=row.copy()
    refs={ref for row in anchors.values() for ref,_ in row['occurrences']}
    with sqlite3.connect(dbpath.resolve().as_uri()+'?mode=ro',uri=True) as db:
        if dict(db.execute('SELECT key,value FROM metadata'))!=data['source']:
            raise ValueError('Revision mismatch')
        seqs={r:tokens(t) for r,t in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0") if r in refs}
    rows=assemble(seqs,anchors.values())
    directory={slug:dict(extended=[],anchors=[]) for slug in data['summary']}
    for row in rows:
        for slug in row['concepts']:
            directory[slug]['extended'].append(row['id'])
    for row in anchors.values():
        for slug in row['concepts']:
            directory[slug]['anchors'].append(row['id'])
    totals=dict(anchors=len(anchors),extended=len(rows),occurrences=sum(len(r['occurrences']) for r in rows),
                across=sum(len({ref.split(':')[0] for ref,_ in r['occurrences']})>1 for r in rows),
                linked=sum(bool(r['extended']) for r in directory.values()),concepts=len(directory))
    print('Extended totals',totals)
    print('No longer match',[k for k,v in directory.items() if not v['extended']])
    for slug in ('sanna','phassa','anapanasati','sati','anupubbikatha'):
        print('Register',slug,len(directory[slug]['extended']),len(directory[slug]['anchors']))
    out.mkdir(exist_ok=True)
    report=dict(status='unreviewed',source=data['source'],totals=totals,registers=directory,
                supplementary=extra,primary=sorted(primary),extended=rows,
                offsets='[segment,start] zero-based; anchor offsets relative to extended start')
    (out/'extended.json').write_text(json.dumps(report,separators=(',',':')))
    # Compact read-only snapshot. Human review remains separate.
    def compact(row):
        hits=row['occurrences']
        ref,i=hits[0]
        words=seqs[ref][i:i+row.get('length',row.get('width',5))]
        return [row['id'][:20],' '.join(words),hits]
    unique={r['id']:r for r in anchors.values()}
    unique.update({r['id']:r for r in rows})
    short_ids={k[:20] for k in unique}
    if len(short_ids)!=len(unique):
        raise ValueError('Display ID collision')
    snapshot=dict(commit=data['source']['commit'],totals=totals,
                  register={k:{mode:[v[:20] for v in ids] for mode,ids in d.items()} for k,d in directory.items()},
                  phrases={k[:20]:compact(r)[1:] for k,r in unique.items()},
                  supplementary=sorted({s for values in extra.values() for s in values}))
    (out/'snapshot.json').write_text(json.dumps(snapshot,ensure_ascii=False,separators=(',',':')))


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
