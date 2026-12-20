"""Read-only lexical coverage screen across the current EBS concept directory."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import hashlib
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import unquote, urlsplit, urljoin

from concept_pericopes import directory, lexicon, lexical_sources, FRAGMENTS, split_title
from pali_pericopes import ROOT, norm, paradigms, tokens

RECORD = re.compile(r'[A-Z][A-Z0-9]*-(?:R)?\d+[a-z]?', re.I)


class Register(HTMLParser):
    def __init__(self, raw, path="index.html", targets=None):
        self.path = path
        self.targets = targets or {}
        super().__init__()
        self.sections = []
        self.rows = []
        self.records = []
        self.stack = []
        self.raw = raw
        self.offsets = [0] + [n.end() for n in re.finditer(r'\n', raw)]
        self.feed(raw)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        ident = a.get('id') or ''
        if tag == 'section':
            self.sections.append(ident)
        if tag == 'article':
            line, col = self.getpos()
            self.stack.append((ident, self.offsets[line-1] + col))
        if tag == 'a' and 'occurrence-register' in self.sections:
            url = urlsplit(a.get('href') or '')
            if url.hostname == 'suttacentral.net':
                uid = url.path.strip('/').split('/')[0]
                if uid:
                    self.rows.append(uid)

    def handle_endtag(self, tag):
        if tag == 'article' and self.stack:
            ident, start = self.stack.pop()
            if RECORD.fullmatch(ident):
                line, col = self.getpos()
                body = self.raw[start:self.offsets[line-1]+col]
                # Resolve local references in the page where the article actually appears.
                def resolve(m):
                    href = m[2]
                    if not href or urlsplit(href).scheme or href.startswith('//'):
                        return m[0]
                    resolved = urljoin('/' + self.path, href)
                    path, _, key = resolved.partition('#')
                    # The target article itself is compared independently across every copy.
                    if key and key in self.targets.get(path, set()):
                        resolved = 'record:' + key
                    return m[1] + resolved + m[3]
                body = re.sub(r"""(\shref=["'])([^"']+)(["'])""", resolve, body)
                self.records.append((ident, hashlib.sha256(body.encode()).hexdigest()))
        if tag == 'section' and self.sections:
            self.sections.pop()


# Exact surface forms only. The profile names are editorial search labels.
# Never infer a specific meaning from an occurrence of the verb maññati.
FORMS = {
    'dhammavicaya': {
        'awakening-factor': {'dhammavicayasambojjhaṅgo', 'dhammavicayasambojjhaṅgaṁ',
                             'dhammavicayasambojjhaṅgassa'},
    },
    'mannana': {
        'mannita': {'maññitaṁ', 'maññitametaṁ', 'maññitāni', 'maññitānaṁ', 'sabbamaññitānaṁ'},
        'mannassava': {'maññassavā', 'maññassave'},
    },
}
RELATED = {'maññati', 'maññanti', 'maññantī', 'maññantīti', 'maññanto',
           'maññasi', 'maññatha', 'maññāmi', 'maññāma', 'maññi', 'maññantu', 'maññeyya'}
CHECKS = {'anupubbikatha': {'mn56:18.1','an5.159:2.4'},
          'dhammavicaya': {'sn46.51:7.1','sn46.51:19.1'},
          'mannana': {'mn140:31.1','mn140:31.2','mn140:31.3'}}
PROFILE = {word:(slug, group) for slug, groups in FORMS.items()
           for group, words in groups.items() for word in words}


def profile(seq):
    # Return word positions (one-based) without duplicating segment counts.
    for i, word in enumerate(seq):
        if word in PROFILE:
            slug, group = PROFILE[word]
            yield slug, group, word, i+1, True
        if word in RELATED:
            group = 'verb-review'
            if i >= 2 and seq[i-2:i] == ('taṁ','kiṁ'):
                group = 'question'
            elif i and seq[i-1] in ('mā', 'na'):
                group = seq[i-1] + '-verb'
            yield 'mannana', group, word, i+1, False
    for i in split_title(seq):
        yield 'anupubbikatha', 'two-word-expression', 'anupubbiṁ kathaṁ', i+1, True


def scan(db, lookup, cards, evidence=None):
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
        for slug, group, form, pos, primary in profile(seq):
            if slug not in cards:
                continue
            if evidence is not None:
                evidence[slug][group][ref].append((pos, form))
            if primary:
                hits[slug][ref].add(form)
            else:
                extra[slug].add(ref)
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
    for path, key, fingerprint in records:
        groups[key].append((path, fingerprint))
    identical = {}
    differences = {}
    for key, group in groups.items():
        if len(group) < 2:
            continue
        paths = [p for p, _ in group]
        if len(set(paths)) == len(paths) and len({digest for _,digest in group}) == 1:
            identical[key] = paths
        else:
            differences[key] = paths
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
                identical_copies=identical, conflicting_records=differences)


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
    evidence = defaultdict(lambda: defaultdict(lambda: defaultdict(list)))
    hits, extra = scan(db, lookup, cards, evidence)
    for slug, refs in CHECKS.items():
        if not refs <= hits[slug].keys():
            raise ValueError('Missing source anchor for ' + slug)
        print('Profile', slug, len(hits[slug]), {k: len(v) for k,v in evidence[slug].items()})
    for group, ref in [('verb-review','mn1:3.3'), ('mā-verb','mn1:27.2'),
                       ('na-verb','mn1:51.2'), ('question','mn56:11.1')]:
        if ref not in evidence['mannana'][group]:
            raise ValueError('Check verb context ' + ref)
    results = {}
    lines = ['## Pāli candidate coverage', '',
             'Counts are screening leads. Direct links do not establish editorial review.',
             '', '| Concept | Candidate IDs | Register | Elsewhere | No direct link | Identical copies (IDs) | Check article IDs |',
             '|---|---:|---:|---:|---:|---:|']
    for slug in sorted(cards):
        folder = 'study/' + slug + '/'
        pages = [p for p in sources['pages'] if p.startswith(folder)]
        records, rows = [], []
        raw = {p: (ROOT/p).read_text() for p in pages}
        targets = {'/'+p: {key for key, _ in Register(body, p).records} for p,body in raw.items()}
        for path in pages:
            page = Register(raw[path], path, targets)
            records.extend((path, key, digest) for key, digest in page.records)
            if path == folder+'index.html':
                rows = page.rows
        r = assess(hits[slug], extra[slug], rows, [sources['pages'][p] for p in pages], records)
        r.update(profile_evidence=evidence.get(slug, {}), terms=cards[slug], aliases=aliases.get(slug, []), pages=len(pages),
                 pilot=slug in ('sanna','anapanasati'))
        results[slug] = r
        partition = [len(r[k]) for k in ('register_matches','cited_elsewhere','no_direct_citation')]
        if sum(partition) != r['candidate_uids']:
            raise ValueError(slug)
        lines.append('| '+' | '.join(map(str,[slug, r['candidate_uids'], *partition, len(r['identical_copies']), len(r['conflicting_records'])]))+' |')
    report = dict(revision=os.getenv('GITHUB_SHA'), corpus=meta, concepts=results,
                  scope='Candidate screen only. Headings excluded. Secondary forms separate. No claim of semantic completeness.')
    Path('all-registers.json').write_text(json.dumps(report, ensure_ascii=False, sort_keys=True)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as out:
            out.write('\n'.join(lines)+'\n')
    print('All concepts', len(results), 'no token hits', [k for k,r in results.items() if not r['candidate_uids']])
    print('Identical IDs', sum(len(r['identical_copies']) for r in results.values()))
    print('Check IDs', {k: list(r['conflicting_records']) for k,r in results.items() if r['conflicting_records']})
    print('Repeated targets', {k: len(r['repeated_register_targets']) for k,r in results.items() if r['repeated_register_targets']})
    if any(not r['candidate_segments'] and not r['secondary_only'] for r in results.values()):
        raise ValueError('No candidate evidence. Check title, aliases and search scope before relying on coverage.')
    if any(r['conflicting_records'] for r in results.values()):
        raise ValueError('Check inconsistent article copies in all-registers.json')
    if not results or not any(hits.values()):
        raise ValueError('Empty directory or lexical index')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
        audit(db, json.loads(Path('concept-sources.json').read_text()))
