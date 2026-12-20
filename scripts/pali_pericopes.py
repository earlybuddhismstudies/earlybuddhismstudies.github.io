"""Compare complete Pāli segments against MN 118 via the EBS SQLite corpus index."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import re
import sqlite3
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
SEEDS = ['mn118:16.1','mn118:17.1','mn118:17.2'] + [
    f'mn118:{n}.{m}' for n in range(18,22) for m in range(1,5)] + ['mn118:22.1']


def norm(s):
    return unicodedata.normalize('NFC', s.lower()).replace('ṃ','ṁ')


def tokens(s):
    return tuple(re.findall(r'[^\W\d_]+', norm(s)))


def paradigms(wanted):
    forms = defaultdict(lambda: defaultdict(set))
    paths = sorted((ROOT/'pali/inflections/data').glob('words-*.json'))
    if not paths:
        raise ValueError('Missing EBS inflection tables')
    for path in paths:
        for lemma,kind,gender,_,pattern,rank,cells,*_rest in json.loads(path.read_text()):
            candidates = [(grammar,norm(form)) for grammar,spellings in cells
                          for form in spellings if form]
            if any(w in wanted for _,w in candidates):
                for grammar,w in candidates:
                    forms[w][(lemma,kind,gender,pattern,rank)].add(grammar)
    return forms


def compare(a,b,forms):
    """At most one edit type. Retain every possible position for repeated words."""
    if a==b:
        return dict(kind='exact')
    if len(a)!=len(b):
        short,long = (a,b) if len(a)<len(b) else (b,a)
        if len(long)!=len(short)+1:
            return
        positions = [i for i in range(len(long)) if long[:i]+long[i+1:]==short]
        if positions:
            return dict(kind='extra' if len(b)>len(a) else 'absent',
                        positions=positions,word=long[positions[0]])
        return
    diff = [i for i in range(len(a)) if a[i]!=b[i]]
    if Counter(a)==Counter(b):
        return dict(kind='reordered',positions=diff)
    x,y = a[diff[0]],b[diff[0]]
    if any((a[i],b[i])!=(x,y) for i in diff) or len(diff)>2:
        return
    left,right = forms.get(x,{}),forms.get(y,{})
    common = [dict(entry=k,left=sorted(left[k]),right=sorted(right[k]))
              for k in sorted(left.keys() & right.keys(),key=str)]
    # A doubled consonant is an observable spelling difference, not a lemma decision.
    double = re.sub(r'([kgcjṭḍtdpbmnlsvyrṅñṇḷ])\1',r'\1',x)==re.sub(
        r'([kgcjṭḍtdpbmnlsvyrṅñṇḷ])\1',r'\1',y)
    return dict(kind='doubling' if double else 'shared_paradigm' if common else 'replacement',
                positions=diff,left=x,right=y,paradigms=common)


def scan(db):
    meta = dict(db.execute('SELECT key,value FROM metadata'))
    seeds = {key:tokens(db.execute('SELECT original FROM segments WHERE ref=?',
                                   (key,)).fetchone()[0]) for key in SEEDS}
    wanted = set().union(*seeds.values())
    forms = paradigms(wanted)
    by_length = defaultdict(list)
    for key,a in seeds.items():
        for size in (len(a)-1,len(a),len(a)+1):
            by_length[size].append((key,a,set(a)))
    counts = Counter()
    rows = []
    for ref,original in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
        if ref.startswith('mn118:'):
            continue
        counts['screened'] += 1
        b = tokens(original)
        if 'pe' in b or '…' in original:
            counts['abbreviated_or_ellipsis'] += 1
            continue
        if len(b) not in by_length or sum(w in wanted for w in b)<len(b)-2:
            continue
        matches = []
        for key,a,vocab in by_length[len(b)]:
            if sum(w not in vocab for w in b)>2:
                continue
            result = compare(a,b,forms)
            if result:
                matches.append(dict(seed=key,ref=ref,**result))
        # Prefer an exact step to similar steps sharing the breathing refrain.
        exact = [m for m in matches if m['kind']=='exact']
        selected = exact or matches
        if not exact and any(m['kind']!='replacement' for m in selected):
            selected = [m for m in selected if m['kind']!='replacement']
        counts['suppressed_pairs'] += len(matches)-len(selected)
        for m in selected:
            m['ambiguous_seed'] = len(selected)>1
            rows.append(m)
    return meta,counts,rows


def main(path,out):
    with sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True) as db:
        meta,counts,rows = scan(db)
    by_kind = Counter(r['kind'] for r in rows)
    refs = {r['ref'] for r in rows}
    totals = dict(counts,segments=len(refs),files=len({r.split(':')[0] for r in refs}),
                  pairs=len(rows),ambiguous_segments=len({r['ref'] for r in rows if r['ambiguous_seed']}))
    print('Pali totals',totals,by_kind)
    pairs = {(r['seed'],r['ref']):r['kind'] for r in rows}
    for ref,kind in [('mn10:4.6','exact'),('mn62:26.3','doubling'),('sn54.1:2.3','doubling')]:
        if pairs.get(('mn118:18.3',ref))!=kind:
            raise ValueError('Unexpected alignment '+ref)
    for kind in sorted(by_kind):
        print('Examples',kind,[(r['seed'],r['ref']) for r in rows if r['kind']==kind][:4])
    print('MN62',[(r['seed'],r['ref'],r['kind']) for r in rows if r['ref'].startswith('mn62:')])
    out.write_text(json.dumps(dict(status='unreviewed candidates',source=meta,
        seeds=SEEDS,position_base=0,totals=totals,by_kind=by_kind,records=rows,
        morphology='EBS DPD paradigm tables, see pali/inflections; possible analyses only'),
        ensure_ascii=False,indent=2)+'\n')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
