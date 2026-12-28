"""Discover concept windows and match source-checked phrases inside Pāli segments."""
import hashlib
import html
import json
import re
import sqlite3
import sys
from collections import Counter, defaultdict
from pathlib import Path
from pali_pericopes import ROOT, SEEDS, tokens, norm, paradigms, compare

WIDTH = 5


def directory(raw):
    cards = re.findall(r'class="study-card"[^>]* href="/study/([^/]+)/index.html"[^>]*>'
                       r'<span class="study-card-title">([^<]+)</span>', raw)
    if not cards or len(cards) != raw.count('class="study-card"') or len(dict(cards)) != len(cards):
        raise ValueError('Check directory markup or duplicate concepts')
    return {slug:tokens(html.unescape(title)) for slug,title in cards}


def lexical_sources(root):
    for path in sorted((root/'pali/vocabulary/data').glob('cards-*.json')):
        for lemma,_,_,examples,_,example,*rest in json.loads(path.read_text()):
            for form in [example,*examples]:
                if form:
                    yield norm(form),lemma,'card'
    for path in sorted((root/'assets/dpd-fallback').glob('*.json')):
        for word,entries in json.loads(path.read_text()).items():
            for entry in entries:
                yield norm(word),entry['lemma'],'dpd-fallback'


def lexicon(cards,aliases,forms,additional=(),audit=None):
    keys = defaultdict(set)
    for slug,terms in cards.items():
        for term in terms + tuple(map(norm,aliases.get(slug,[]))):
            keys[term].add(slug)
    result = {}
    def include(word,label,source):
        # Remove only the dictionary homonym index. Retain the full reading for review.
        term = re.sub(r' \d+(?:\.\d+)*$', '', norm(label))
        if term in keys:
            result.setdefault(word,set()).update(keys[term])
            if audit is not None:
                audit[word].add((label,source))
    for word in keys:
        include(word,word,'title-or-alias')
    for word,entries in forms.items():
        for entry in entries:
            include(word,entry[0],'paradigm')
    for word,lemma,source in additional:
        include(word,lemma,source)
    return result


def windows(seq,lookup):
    starts = set()
    for i,word in enumerate(seq):
        if word in lookup:
            starts.update(range(max(0,i-WIDTH+1),min(i+1,len(seq)-WIDTH+1)))
    for i in sorted(starts):
        yield seq[i:i+WIDTH],i


def sources(db,cards,config):
    if set(config['aliases'])-cards.keys():
        raise ValueError('Unknown concept alias')
    seeds = defaultdict(list)
    for p in config['phrases']+[dict(concept='anapanasati',ref=k) for k in SEEDS]:
        ref = p['ref']
        raw, = db.execute("SELECT original FROM segments WHERE ref=? AND scope='core' AND heading=0",
                          (ref,)).fetchone()
        seq,phrase = tokens(raw),tokens(p.get('words',raw))
        offsets = [i for i in range(len(seq)) if seq[i:i+len(phrase)]==phrase]
        if len(phrase)<WIDTH or not offsets or p['concept'] not in cards:
            raise ValueError('Invalid phrase at '+ref)
        seeds[phrase].append(dict(concept=p['concept'],ref=ref,starts=offsets))
    return seeds


def inside(seq,first,forms):
    """Match both endpoints. Keep changes strictly inside the source phrase."""
    for i,word in enumerate(seq):
        hits = []
        for a in first.get(word,()):
            for size in (len(a),len(a)-1,len(a)+1):
                end=i+size
                if end>len(seq) or seq[end-1]!=a[-1]:
                    continue
                b = seq[i:end]
                evidence = compare(a,b,forms)
                if not evidence:
                    continue
                if evidence['kind'] in ('extra','absent'):
                    last=max(size,len(a))-1
                    if 0 in evidence['positions'] or last in evidence['positions']:
                        continue
                hits.append((a,end,evidence))
        # Prefer exact matches over near matches for the same span only.
        exact = {end for _,end,e in hits if e['kind']=='exact'}
        for a,end,e in hits:
            if e['kind']=='exact' or end not in exact:
                yield a,i,end,e


# Substrings for manual review only. Never feed these into the lexical counts.
FRAGMENTS = {'anupubbikatha':('anupubbikath','anupubbīkath'),
             'anussati':('anussati','anussatī'),
             'dhammavicaya':('dhammavicay',),'mannana':('maññan',),
             'sotapatti':('sotāpatti',),'vossagga':('vossagg',)}


def split_title(seq):
    # MN 56:18.1 has two words. Require both in order within one segment.
    return [i for i in range(len(seq)-1) if seq[i:i+2]==('anupubbiṁ','kathaṁ')]


def secondary(db,cards):
    if FRAGMENTS.keys()-cards.keys():
        raise ValueError('Review fragment profiles')
    lookup = defaultdict(set)
    for word, in db.execute('SELECT DISTINCT token FROM tokens'):
        for slug,parts in FRAGMENTS.items():
            if any(part in word for part in parts):
                lookup[word].add(slug)
    groups=defaultdict(list)
    refs=defaultdict(list)
    split_hits=[]
    for ref,raw in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
        seq=tokens(raw)
        if 'pe' in seq or '…' in raw:
            continue
        for i in split_title(seq):
            split_hits.append((ref,i,i+2))
        for i,w in enumerate(seq):
            if w in lookup:
                for slug in lookup[w]:
                    refs[slug].append((ref,i,w))
        for phrase,i in windows(seq,lookup):
            groups[phrase].append((ref,i))
    summary,rows=summarize(groups,FRAGMENTS,lookup)
    for slug in FRAGMENTS:
        print('Fragment',slug,dict(summary[slug]),len(refs[slug]),refs[slug][:2])
    print('Split title pattern',len(split_hits),split_hits[:4])
    if ('mn56:18.1',5,7) not in split_hits:
        raise ValueError('Check MN 56:18.1')
    return dict(status='unreviewed fragments and separate two-token pattern',patterns=FRAGMENTS,
                split_title=dict(concept='anupubbikatha',source='mn56:18.1',hits=split_hits),
                token_hits=refs,summary=summary,windows=rows)


def candidates(db,cards,config):
    seeds = sources(db,cards,config)
    first = defaultdict(list)
    for phrase in seeds:
        first[phrase[0]].append(phrase)
    wanted = {w for seq in list(seeds)+list(cards.values()) for w in seq}
    wanted.update(norm(w) for words in config['aliases'].values() for w in words)
    forms = paradigms(wanted)
    audit = defaultdict(set)
    lookup = lexicon(cards,config['aliases'],forms,lexical_sources(ROOT),audit)
    groups = defaultdict(list)
    matches = []
    stats = Counter()
    for ref,raw in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
        stats['screened']+=1
        seq = tokens(raw)
        if 'pe' in seq or '…' in raw:
            stats['excluded_ellipsis']+=1
            continue
        for phrase,i in windows(seq,lookup):
            groups[phrase].append((ref,i))
        for a,i,end,e in inside(seq,first,forms):
            origins = [p for p in seeds[a] if p['ref']!=ref or i not in p['starts']]
            if origins:
                matches.append(dict(sources=origins,ref=ref,start=i,end=end,
                                    embedded=i>0 or end<len(seq),**e))
    return groups,matches,stats,lookup,audit


def summarize(groups,cards,lookup):
    summary = {k:Counter() for k in cards}
    refs = {k:set() for k in cards}
    result = []
    for phrase,hits in groups.items():
        if len(hits)<2:
            continue
        slugs = sorted(set().union(*(lookup.get(w,()) for w in phrase)))
        ids = {ref.split(':')[0] for ref,_ in hits}
        key = hashlib.sha256(' '.join(phrase).encode()).hexdigest()
        result.append(dict(id=key,concepts=slugs,occurrences=hits,source_uids=len(ids)))
        for slug in slugs:
            refs[slug].update(ids)
            summary[slug].update(groups=1,windows=len(hits),cross_uid=int(len(ids)>1))
    for slug in cards:
        summary[slug]['source_uids']=len(refs[slug])
    return summary,result


def main(path,out):
    config = json.loads(Path(__file__).with_name('concept-phrases.json').read_text())
    cards = directory((ROOT/'concepts.html').read_text())
    with sqlite3.connect(path.resolve().as_uri()+'?mode=ro',uri=True) as db:
        meta = dict(db.execute('SELECT key,value FROM metadata'))
        groups,matches,stats,lookup,audit = candidates(db,cards,config)
        secondary_review = secondary(db,cards)
    summary,repeated = summarize(groups,cards,lookup)
    out.mkdir(exist_ok=True)
    stats.update(concepts=len(cards),groups=len(repeated),
                 occurrences=sum(len(r['occurrences']) for r in repeated),
                 cross_uid=sum(r['source_uids']>1 for r in repeated))
    print('Window totals',dict(stats))
    print('No repeated window',sorted(k for k,c in summary.items() if not c['groups']))
    for slug in ('anapanasati','sanna','phassa','sati'):
        print('Window summary',slug,dict(summary[slug]))
    for slug in sorted({p['concept'] for r in matches for p in r['sources']}):
        subset=[r for r in matches if any(p['concept']==slug for p in r['sources'])]
        print('Phrase summary',slug,len(subset),dict(Counter(r['kind'] for r in subset if r['embedded'])),
              len({r['ref'] for r in subset if r['embedded']}))
    for source,target in [('mn18:16.1','mn18:16.6'),('mn118:21.1','mn118:27.1')]:
        found=[(p['concept'],r['start'],r['end']) for r in matches for p in r['sources']
               if p['ref']==source and r['ref']==target and r['embedded'] and r['kind']=='exact']
        print('Embedded check',source,target,found)
        if (source=='mn18:16.1' and sorted(found)!=[('phassa',6,11),('sanna',11,19)]) or (source=='mn118:21.1' and found!=[('anapanasati',4,12)]):
            raise ValueError('Missing embedded phrase '+target)
    report = dict(source=meta,status='unreviewed candidates',width=WIDTH,config=config,
                  mn118_refs=SEEDS,summary=summary,stats=stats,
                  offsets='zero-based token indices, exclusive end; windows store [ref,start]',
                  lexical_candidates={w:dict(concepts=sorted(lookup[w]),evidence=sorted(audit[w])) for w in sorted(lookup)},
                  attribution='Digital Pali Dictionary v0.4.20261124 by Bodhirasa Bhikkhu and contributors, CC BY-NC-SA 4.0, https://github.com/digitalpalidictionary/dpd-db . EBS selection and normalized candidate links',
                  phrases=matches,windows=repeated,secondary_review=secondary_review)
    (out/'concept-candidates.json').write_text(json.dumps(report,ensure_ascii=False)+'\n')


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
