"""Read-only EBS corpus morphology register. No automatic contextual decisions."""
from collections import Counter, defaultdict
from pathlib import Path
import hashlib
import json
import os
import sqlite3
import sys

from pali_pericopes import tokens, norm


def unpack(raw):
    if not raw:
        return []
    value = json.loads(raw)
    if value is None:
        return []
    if not isinstance(value, list):
        raise ValueError('Expected DPD list: '+str(raw)[:80])
    return [v for v in value if v]


def index(rows):
    hits = defaultdict(list)
    for ref, original in rows:
        for i, word in enumerate(tokens(original)):
            if word != 'pe':
                hits[word].append((ref, i))
    return hits


def lookup(db, wanted):
    result = defaultdict(list)
    ids = set()
    for key, heads, grammar, splits in db.execute(
            'SELECT lookup_key,headwords,grammar,deconstructor FROM lookup'):
        form = norm(key)
        if form not in wanted:
            continue
        headwords = sorted(set(map(int, unpack(heads))))
        ids.update(headwords)
        result[form].append(dict(key=key, ids=headwords, grammar=unpack(grammar),
                                 splits=unpack(splits)))
    columns = 'id,lemma_1,pos,compound_type,compound_construction,meaning_1,meaning_2'
    entries = {row[0]:dict(zip(columns.split(',')[1:], row[1:]))
               for row in db.execute('SELECT '+columns+' FROM dpd_headwords') if row[0] in ids}
    if ids - entries.keys():
        raise ValueError('Unresolved DPD headword IDs')
    return result, entries


def flags(rows, entries):
    ids = {i for row in rows for i in row['ids']}
    yield 'total'
    if ids:
        yield 'headword'
    if len(ids) > 1:
        yield 'multiple_headwords'
    if any(row['grammar'] for row in rows):
        yield 'grammar'
    if any(row['splits'] for row in rows):
        yield 'splits'
    if any(entries[i]['compound_construction'] for i in ids):
        yield 'compound_construction'
    if not ids and not any(row['grammar'] or row['splits'] for row in rows):
        yield 'no_analysis'
        yield 'lookup_without_headword' if rows else 'no_lookup_key'


def register(hits, matches, entries):
    counts = defaultdict(Counter)
    forms = {}
    for word in sorted(hits):
        rows = sorted(matches.get(word, []), key=lambda r:r['key'])
        labels = list(flags(rows, entries))
        for label in labels:
            counts[label].update(forms=1, occurrences=len(hits[word]))
        forms[word] = dict(labels=labels[1:], candidates=rows, occurrences=hits[word])
    return dict(counts=counts, forms=forms, headwords=entries)


def readonly(path):
    return sqlite3.connect(path.resolve().as_uri()+'?mode=ro', uri=True)


def main(corpus, dictionary, archive, out):
    with readonly(corpus) as db:
        meta = dict(db.execute('SELECT key,value FROM metadata'))
        hits = index(db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"))
        expected = dict(db.execute("""SELECT token,sum(t.count) FROM tokens t
            JOIN segments s ON s.id=t.segment_id WHERE scope='core' AND heading=0
            AND token!='pe' GROUP BY token"""))
        if not hits or expected != {k:len(v) for k,v in hits.items()}:
            raise ValueError('Occurrence mismatch with corpus index')
    with readonly(dictionary) as db:
        matches, entries = lookup(db, hits)
    report = register(hits, matches, entries)
    with archive.open('rb') as f:
        checksum = hashlib.file_digest(f, 'sha256').hexdigest()
    report.update(source=meta, revision=os.environ.get('GITHUB_SHA'), dpd_archive_sha256=checksum,
        attribution='Digital Pāḷi Dictionary v0.4.20261124 by Bodhirasa Bhikkhu and contributors, https://github.com/digitalpalidictionary/dpd-db . EBS exact-form selection and occurrence index, CC BY-NC-SA 4.0 https://creativecommons.org/licenses/by-nc-sa/4.0/',
        status='Unreviewed candidates. Splits are surface proposals. Compound fields belong to headwords.',
        scope='Core, headings and pe excluded. [Bilara reference, zero-based token offset] before pe exclusion.')
    print('Morphology totals', json.dumps(report['counts']))
    with out.open('w') as stream:
        json.dump(report, stream, ensure_ascii=False, separators=(',',':'))


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
