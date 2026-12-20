"""Prepare immutable register shards from the verified CI snapshot. Metadata and normalized readings only."""
from pathlib import Path
import json
import sys


def pack(source,out):
    d=json.loads(source.read_text())
    out.mkdir(exist_ok=True,parents=True)
    records=d['phrases']
    groups=[]
    for slug,modes in d['register'].items():
        ids=set(modes['anchors']+modes['extended'])
        groups.append((sum(len(json.dumps(records[k])) for k in ids),slug,ids))
    batches=[(set(),[]) for _ in range(12)]
    weights=[0]*len(batches)
    for size,slug,ids in sorted(groups,reverse=True):
        i=weights.index(min(weights))
        weights[i]+=size
        batches[i][0].update(ids)
        batches[i][1].append(slug)
    def write(name,data):
        (out/name).write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
    directory={}
    for i,(ids,slugs) in enumerate(batches):
        keys=sorted(ids)
        positions={k:n for n,k in enumerate(keys)}
        index={slug:{mode:[positions[k] for k in values] for mode,values in d['register'][slug].items()} for slug in slugs}
        refs=sorted({ref for k in keys for ref,_ in records[k][1]})
        lookup={ref:n for n,ref in enumerate(refs)}
        entries=[[k,records[k][0],[[lookup[r],j] for r,j in records[k][1]]] for k in keys]
        write(str(i)+'.json',dict(index=index,refs=refs,entries=entries))
        directory.update({s:i for s in slugs})
    write('index.json',dict(shards=directory,supplementary=d['supplementary'],commit=d['commit'],totals=d['totals']))


if __name__=='__main__':
    pack(*map(Path,sys.argv[1:]))
