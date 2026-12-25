"""Index recurring Pāli phrases across EBS studies without interpreting matches."""
from collections import Counter, defaultdict
from pathlib import Path
import hashlib, os, re, sqlite3, sys
from pali_pericopes import tokens
from research_memory import load, encode, git

WIDTH = 8
MIN_FULL = 5
BREAK = re.compile(r'…|\.{2,}|(?:^|\W)pe(?:\W|$)|[⸺¶\[\]<>]|\d+',re.I)
MEM = Path('research-memory')


def study(page):
    if page.startswith('study/'):
        return '/'.join(page.split('/')[:2])
    if page.startswith('themes/vinaya/'):
        return 'vinaya-ethical-purification.html'
    return page


def different(pairs):
    return len({uid for uid,p in pairs})>1 and len({study(p) for uid,p in pairs})>1


def runs(rows):
    for ref,original in rows:
        parts = BREAK.split(original)
        for part,raw in enumerate(parts):
            words = tokens(raw)
            if len(words)>=MIN_FULL:
                yield ref,part,words,len(parts)==1


def groups(blocks):
    full,windows = defaultdict(list),defaultdict(list)
    for i,(_,_,words,whole) in enumerate(blocks):
        if whole:
            full[words].append((i,0))
        for j in range(len(words)-WIDTH+1):
            windows[words[j:j+WIDTH]].append((i,j))
    # A shorter wording survives if its occurrence set differs from a longer one.
    emitted = set()
    for seed,hits in windows.items():
        if len(hits)<2:
            continue
        i,j = hits[0]
        first = blocks[i][2]
        if j and all(pos and blocks[n][2][pos-1]==first[j-1] for n,pos in hits):
            continue
        end = WIDTH
        while j+end<len(first) and all(pos+end<len(blocks[n][2]) and
                blocks[n][2][pos+end]==first[j+end] for n,pos in hits):
            end+=1
        words = first[j:j+end]
        emitted.add(words)
        yield words,hits
    # A frequent prefix with divergent continuations can mask a whole segment.
    for words,hits in full.items():
        if words not in emitted and len(hits)>1:
            yield words,hits


def generate(rows,citations,index,cards):
    exact, broad = defaultdict(set),defaultdict(set)
    for ref,paths in citations.items():
        if ':' in ref:
            exact[ref.split(':')[0]].update(paths)
    for ref,paths in citations.items():
        if ':' not in ref:
            broad[ref] = set(paths)-exact[ref]
    blocks = list(runs(rows))
    for words,hits in groups(blocks):
        direct,possible = set(),set()
        locations = []
        for n,pos in hits:
            ref,part,body,whole = blocks[n]
            uid = ref.partition(':')[0]
            direct.update((uid,p) for p in citations.get(ref,()))
            possible.update((uid,p) for p in broad.get(uid,()))
            locations.append((ref,part,pos,whole and len(words)==len(body)))
        if not direct or not different(direct|possible):
            continue
        confirmed = different(direct)
        refs = sorted({x[0] for x in locations})
        earlier = {ref:sorted(k for k in index.get(ref,[]) if k in cards and
                   not cards[k]['flags'] and cards[k]['kind'] in ('definition','parallel','event')
                   and cards[k]['state']!='open') for ref in refs}
        phrase = ' '.join(words)
        key = hashlib.sha256(phrase.encode()).hexdigest()[:24]
        yield key,dict(words=phrase,complete=sum(x[3] for x in locations),
                       locations=locations,segments=refs,earlier={r:v for r,v in earlier.items() if v},
                       scope='segment' if confirmed else 'discourse-lead'),direct,possible


def build(database,out):
    rev = load(MEM/'stats.json')['revision']
    if rev!=git('rev-parse','HEAD').strip() or os.getenv('GITHUB_SHA',rev)!=rev:
        raise ValueError('Stale memory')
    index = load(MEM/'index.json')
    cards = load(MEM/'reuse/cards.json')
    citations = {k:set(v) for k,v in load(MEM/'citations.json').items()}
    targets = set(load(MEM/'pages.json'))
    records = load(MEM/'records.json')
    for key,r in records.items():
        if r['type']=='thesis':
            targets.update(r['pages'])
    for ref,paths in citations.items():
        for key in index.get(ref,[]):
            if records[key]['type']=='thesis':
                paths.update(records[key]['pages'])
    # Do not count the Research Findings hub and a section of it as separate studies.
    for paths in citations.values():
        paths.discard('research.html')
    with sqlite3.connect('file:'+str(database)+'?mode=ro',uri=True) as db:
        pin = dict(db.execute('SELECT * FROM metadata'))['commit']
        if not re.fullmatch('[a-f0-9]{40}',pin) or pin!=os.environ.get('BILARA_PIN',pin):
            raise ValueError('Wrong Bilara revision')
        rows = list(db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"))
    found,per_page = {},defaultdict(dict)
    counts = Counter()
    for key,g,direct,possible in generate(rows,citations,index,cards):
        if key in found:
            raise ValueError('Non-unique phrase key')
        found[key] = g
        counts[g['scope']]+=1
        for uid,p in possible:
            per_page[p][key] = 'discourse-only'
        for uid,p in direct:
            per_page[p][key] = g['scope']
    per_page['research.html'] = {}
    for page in sorted(targets):
        if page.startswith('research.html#'):
            for k,v in per_page[page].items():
                if per_page['research.html'].get(k)!='segment':
                    per_page['research.html'][k] = v
    out.mkdir(exist_ok=True)
    stats = dict(revision=rev,bilara=pin,segments=len(rows),groups=dict(counts),
                 with_earlier=sum(bool(g['earlier']) for g in found.values()),
                 pages=len(targets),matched=sum(bool(per_page[p]) for p in targets),
                 precise=sum('segment' in per_page[p].values() for p in targets))
    (out/'stats.json').write_text(encode(stats)+'\n')
    (out/'groups.json').write_text(encode(found)+'\n')
    cited = defaultdict(set)
    for ref,paths in citations.items():
        if ':' in ref:
            cited[ref.partition(':')[0]].update(paths)
    (out/'broad.json').write_text(encode({k:sorted(v-cited[k]) for k,v in citations.items() if ':' not in k})+'\n')
    (out/'citations.json').write_text(encode({k:sorted(v) for k,v in citations.items()})+'\n')
    (out/'cards.json').write_text(encode({k:cards[k] for g in found.values() for ids in g['earlier'].values() for k in ids})+'\n')
    for page in sorted(targets):
        scoped = per_page[page]
        order = sorted(scoped,key=lambda k:(['segment','discourse-lead','discourse-only'].index(scoped[k]),
                       not found[k]['earlier'],-found[k]['complete'],-len(found[k]['words'].split()),k))
        dest = out/'pages'/(page+'.md')
        dest.parent.mkdir(parents=True,exist_ok=True)
        md = ['# '+page,'',rev,'',f'{len(order)} candidate groups. See adjacent JSON for all IDs.',
              'Check the exact passage and any earlier analysis. Repetition never transfers an interpretation.','']
        for k in order[:5]:
            g = found[k]
            md.append(f"- {k} · {scoped[k]} · "+g['words']+
                      f" · {len(g['segments'])} segments · {len(g['earlier'])} with earlier work")
            refs = sorted(g['segments'],key=lambda x:(page not in citations.get(x,()),x not in g['earlier'],x))
            other = next(x for x in refs if x.split(':')[0]!=refs[0].split(':')[0])
            md.append('  '+' · '.join('['+r+'](https://suttacentral.net/'+r.replace(':','/pli/ms#')+')' for r in [refs[0],other]))
        if not order:
            md.append('No eligible link in this search. Check source coverage and variant wording.')
        dest.write_text('\n'.join(md)+'\n')
        dest.with_suffix('.json').write_text(encode(scoped)+'\n')
    (out/'start.md').write_text("""# Recurring wording

Open pages/<page path>.md or run python3 read.py study/jhana/index.html followed by an optional group ID.
The short list prioritizes exact citations. Use the adjacent JSON to see all matches.
The search compares Pāli core segments using NFC, lowercase and equivalent nasal spelling.
Whole segments need five tokens. Contiguous windows need eight. Identical windows extend while every occurrence agrees.
Offsets are zero-based tokens within a part, split at abbreviations, numbers and marked breaks.
No crossing segment boundaries, restoration, translation or inference of shared meaning.
Segment requires different studies citing matching wording in different discourses.
Discourse-lead needs an additional broad citation. Discourse-only means the current page lacks an exact segment match.
Check attribution, negation, omissions and variants in the linked original before reusing a prior record.
""")
    (out/'read.py').write_bytes(Path(__file__).with_name('formulation_reader.py').read_bytes())
    print(encode(stats))


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
