"""Cross-witness phrase candidates. All offsets are zero-based, end exclusive."""
import collections
import itertools
import json
from pathlib import Path
import re
import sys
import unicodedata
from cbeta_pilot import extract, digest

MIN = 12
FLANK = 6


def spans(documents):
    for sid,blocks in sorted(documents.items()):
        for bid,raw in blocks:
            for part in re.finditer('[^\ufffc]+',raw):
                offsets = [i for i in range(*part.span()) if not raw[i].isspace()
                           and not unicodedata.category(raw[i]).startswith('P')]
                if len(offsets) >= MIN:
                    yield sid,bid,offsets,''.join(raw[i] for i in offsets)


def locate(span,start,end):
    sid,bid,positions,_ = span
    return sid,bid,positions[start],positions[end-1]+1


def compare(documents):
    pieces = list(spans(documents))
    windows = collections.defaultdict(list)
    for n,(_,_,_,s) in enumerate(pieces):
        for i in range(len(s)-FLANK+1):
            windows[s[i:i+FLANK]].append((n,i))
    groups = collections.defaultdict(set)
    variants = set()
    for hits in windows.values():
        for (a,i),(b,j) in itertools.combinations(hits,2):
            x,y = pieces[a],pieces[b]
            if x[0]==y[0]:
                continue
            u,v = x[3],y[3]
            if i and j and u[i-1]==v[j-1]:
                continue
            k = FLANK
            limit = min(len(u)-i,len(v)-j)
            while k<limit and u[i+k]==v[j+k]:
                k += 1
            if k>=MIN:
                key = digest(u[i:i+k].encode())
                groups[key].update((locate(x,i,i+k),locate(y,j,j+k)))
            # Only one differing character between two exact flanks.
            if k+1+FLANK<=limit and u[i+k+1:i+k+1+FLANK]==v[j+k+1:j+k+1+FLANK]:
                end = k+1+FLANK
                while end<limit and u[i+end]==v[j+end]:
                    end += 1
                variants.add((locate(x,i,i+end),locate(y,j,j+end),k))
    return {h:sorted(v) for h,v in sorted(groups.items())}, sorted(variants)


def main(folder,maps,out):
    meta,packets,documents = extract(folder,maps)
    exact,variants = compare(documents)
    summary = {sid:dict(block_ids=[k for k,_ in blocks],
                        barriers=sum(t.count('\ufffc') for _,t in blocks))
               for sid,blocks in documents.items()}
    report = dict(status='unreviewed candidates',source_commit=meta['commit'],
                  sources=meta['records'],packets=packets,documents=summary,
                  minimum=MIN,minimum_flank=FLANK,
                  offsets='[start,end) Unicode code points in extracted block before punctuation removal',
                  variants_format='left span, right span, normalized substitution index',
                  exact=exact,substitutions=variants)
    if len(documents)!=10 or sum(map(len,packets.values()))!=14:
        raise ValueError('Pilot scope changed')
    print('Pilot counts',len(documents),'divisions',sum(map(len,documents.values())),
          'blocks',len(exact),'exact groups',len(variants),'substitution pairs')
    print('Pilot block counts',[(k,len(v),summary[k]['barriers']) for k,v in documents.items()])
    out.write_text(json.dumps(report,indent=2)+'\n')


if __name__ == '__main__':
    main(*map(Path,sys.argv[1:]))
