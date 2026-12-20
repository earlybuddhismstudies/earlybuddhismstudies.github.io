"""Read-only lexical coverage screen across the current EBS concept directory."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import unquote, urlsplit

from concept_pericopes import directory, lexicon, lexical_sources, FRAGMENTS, split_title
from pali_pericopes import ROOT, norm, paradigms, tokens

RECORD = re.compile(r'[A-Z][A-Z0-9]*-(?:R)?\d+[a-z]?', re.I)


class Register(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.sections = []
        self.rows = []
        self.records = []
        self.feed(raw)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        ident = a.get('id') or ''
        if tag == 'section':
            self.sections.append(ident)
        if tag == 'article' and RECORD.fullmatch(ident):
            self.records.append(ident)
        if tag == 'a' and 'occurrence-register' in self.sections:
            url = urlsplit(a.get('href') or '')
            if url.hostname == 'suttacentral.net':
                uid = url.path.strip('/').split('/')[0]
                if uid:
                    self.rows.append(uid)

    def handle_endtag(self, tag):
        if tag == 'section' and self.sections:
            self.sections.pop()


def scan(db, lookup, cards):
    hits = {slug: defaultdict(set) for slug in cards}
    extra = {slug: set() for slug in cards}
    fragments = defaultdict(set)
    for word, in db.execute('SELECT DISTINCT token FROM tokens'):
        for slug, parts in FRAGMENTS.items():
            if slug in cards and any(part in word for part in parts):
                fragments[word].add(slug)
    for ref, text in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
        if ref.endswith(('.0', ':0')):
            continue
        seq = tokens(text)
        for word in set(seq):
            for slug in lookup.get(word, ()):
                hits[slug][ref].add(word)
            for slug in fragments.get(word, ()):
                extra[slug].add(ref)
        if 'anupubbikatha' in cards and split_title(seq):
            extra['anupubbikatha'].add(ref)
    return hits, extra


def citations(pages):
    by_uid = set()
    exact = set()
    for links in pages:
        for href, (status, _) in links.items():
            if status not in ('segment', 'discourse'):
                continue
            url = urlsplit(href)
            uid = url.path.strip('/').split('/')[0]
            by_uid.add(uid)
            if status == 'segment':
                exact.add(uid + ':' + unquote(url.fragment))
    return by_uid, exact


def assess(hits, secondary, rows, links, records):
    candidates = {ref.split(':')[0] for ref in hits}
    cited, exact = citations(links)
    entries = Counter(rows)
    groups = defaultdict(list)
    for path, key in records:
        groups[key].append(path)
    return dict(candidate_segments={r: sorted(words) for r,words in sorted(hits.items())},
                candidate_uids=len(candidates),
                by_collection=dict(sorted(Counter(re.match('[a-z]+', u)[0] for u in candidates).items())),
                secondary_only=sorted(secondary-set(hits)),
                register_matches=sorted(candidates & entries.keys()),
                cited_elsewhere=sorted((candidates-entries.keys()) & cited),
                no_direct_citation=sorted(candidates-entries.keys()-cited),
                exact_segment_links=sorted(set(hits) & exact),
                repeated_register_targets={u:n for u,n in entries.items() if n>1},
                record_ids=len(groups),
                repeated_record_ids={k:v for k,v in groups.items() if len(v)>1})


def audit(db, sources):
    meta = dict(db.execute('SELECT * FROM metadata'))
    cards = directory((ROOT/'concepts.html').read_text())
    folders = {f'study/{slug}/index.html' for slug in cards}
    if folders != set(sources['concepts']) or meta['commit'] != sources['corpus']['commit']:
        raise ValueError('Directory or source revision mismatch')
    aliases = json.loads((ROOT/'scripts/concept-phrases.json').read_text())['aliases']
    wanted = {w for terms in cards.values() for w in terms}
    wanted.update(norm(w) for values in aliases.values() for w in values)
    lookup = lexicon(cards, aliases, paradigms(wanted), lexical_sources(ROOT))
    hits, extra = scan(db, lookup, cards)
    results = {}
    lines = ['## Pāli candidate coverage', '',
             'Counts are screening leads. Direct links do not establish editorial review.',
             '', '| Concept | Candidate IDs | Register | Elsewhere | No direct link | Repeated article IDs |',
             '|---|---:|---:|---:|---:|---:|']
    for slug in sorted(cards):
        folder = 'study/' + slug + '/'
        pages = [p for p in sources['pages'] if p.startswith(folder)]
        records, rows = [], []
        for path in pages:
            page = Register((ROOT/path).read_text())
            records.extend((path, key) for key in page.records)
            if path == folder+'index.html':
                rows = page.rows
        r = assess(hits[slug], extra[slug], rows, [sources['pages'][p] for p in pages], records)
        r.update(terms=cards[slug], aliases=aliases.get(slug, []), pages=len(pages),
                 pilot=slug in ('sanna','anapanasati'))
        results[slug] = r
        partition = [len(r[k]) for k in ('register_matches','cited_elsewhere','no_direct_citation')]
        if sum(partition) != r['candidate_uids']:
            raise ValueError(slug)
        lines.append('| '+' | '.join(map(str,[slug, r['candidate_uids'], *partition, len(r['repeated_record_ids'])]))+' |')
    report = dict(revision=os.getenv('GITHUB_SHA'), corpus=meta, concepts=results,
                  scope='Candidate screen only. Headings excluded. Secondary forms separate. No claim of semantic completeness.')
    Path('all-registers.json').write_text(json.dumps(report, ensure_ascii=False, sort_keys=True)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as out:
            out.write('\n'.join(lines)+'\n')
    print('All concepts', len(results), 'no token hits', [k for k,r in results.items() if not r['candidate_uids']])
    print('Repeated IDs', {k: len(r['repeated_record_ids']) for k,r in results.items() if r['repeated_record_ids']})
    print('Repeated targets', {k: len(r['repeated_register_targets']) for k,r in results.items() if r['repeated_register_targets']})
    if not results or not any(hits.values()):
        raise ValueError('Empty directory or lexical index')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
        audit(db, json.loads(Path('concept-sources.json').read_text()))
