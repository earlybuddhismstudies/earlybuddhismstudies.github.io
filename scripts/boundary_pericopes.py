"""Separate, unreviewed index of exact concept windows across one Bilara cut."""
import json
import os
import re
import sqlite3
import sys
from collections import Counter, defaultdict
from pathlib import Path

from concept_pericopes import windows, WIDTH
from extend_concept_phrases import digest
from pali_pericopes import tokens


def eligible(rows, counts):
    prev = None
    for ref, file, scope, heading, raw in rows:
        match = re.fullmatch(r'([^:-]+):([1-9]\d*)\.([1-9]\d*)', ref)
        if scope != 'core' or heading or not match:
            counts['outside_scope'] += 1
            prev = None
            continue
        seq = tokens(raw)
        if not seq or '…' in raw or '...' in raw or 'pe' in seq:
            counts['empty_or_abbreviated'] += 1
            prev = None
            continue
        uid, paragraph, number = match.groups()
        key = (file, uid, paragraph, int(number))
        left = prev[1] if prev and prev[0] == key else None
        yield ref, seq, left
        prev = ((file, uid, paragraph, int(number)+1), ref)


def verify(phrase, spans, seqs, links):
    if len(spans) == 2:
        (a, _, stop), (b, start, _) = spans
        if links.get(b) != a or stop != len(seqs[a]) or start != 0:
            raise ValueError('Invalid boundary')
    rebuilt = ()
    for ref, start, end in spans:
        if not 0 <= start < end <= len(seqs[ref]):
            raise ValueError('Invalid offset')
        rebuilt += seqs[ref][start:end]
    if rebuilt != phrase:
        raise ValueError('Window mismatch')


def scan(rows, lookup, known):
    counts, coverage = Counter(), Counter()
    hits = defaultdict(list)
    seqs, links = {}, {}
    for ref, seq, left in eligible(rows, counts):
        seqs[ref] = seq
        if left is None:
            continue
        links[ref] = left
        tail = seqs[left][1-WIDTH:]
        # Neither side alone has enough tokens for a window.
        for phrase, i in windows(tail + seq[:WIDTH-1], lookup):
            n = len(seqs[left])
            hits[phrase].append(((left, n-len(tail)+i, n), (ref, 0, i+WIDTH-len(tail))))
    counts.update(segments=len(seqs), adjacent_pairs=len(links), split_types=len(hits))
    for ref, seq in seqs.items():
        for phrase, i in windows(seq, lookup):
            if phrase in hits:
                hits[phrase].append(((ref, i, i+WIDTH),))
    groups = []
    for phrase, occurrences in hits.items():
        uids = {s[0][0].split(':')[0] for s in occurrences}
        if len(uids) < 2:
            continue
        for spans in occurrences:
            verify(phrase, spans, seqs, links)
        key = digest(phrase)
        slugs = sorted({c for w in phrase if w in lookup for c in lookup[w]['concepts']})
        coverage.update(slugs)
        singles = sum(len(s) == 1 for s in occurrences)
        counts.update(groups=1, split_hits=len(occurrences)-singles, single_hits=singles,
                      mixed_groups=int(bool(singles)), absent_from_previous_index=int(key not in known))
        groups.append(dict(id=key, concepts=slugs, source_uids=len(uids),
                           previously_indexed=key in known, occurrences=sorted(occurrences)))
    counts['concepts'] = len(coverage)
    return dict(totals=dict(counts), groups_per_concept=dict(sorted(coverage.items())),
                groups=sorted(groups, key=lambda g: g['id']))


def main(dbpath, source, out):
    data = json.loads(source.read_text())
    with sqlite3.connect(dbpath.resolve().as_uri()+'?mode=ro', uri=True) as db:
        meta = dict(db.execute('SELECT key,value FROM metadata'))
        if not meta.get('commit') or meta != data['source'] or data['width'] != WIDTH:
            raise ValueError('Source or window width mismatch')
        rows = db.execute('SELECT ref,file,scope,heading,original FROM segments ORDER BY id')
        report = scan(rows, data['lexical_candidates'], {g['id'] for g in data['windows']})
    if not report['totals'].get('mixed_groups'):
        raise ValueError('No mixed segmentation recovered')
    report.update(source=meta, revision=os.getenv('GITHUB_SHA'), width=WIDTH,
                  status='unreviewed candidates', attribution=data['attribution'],
                  scope='core, non-range UID, positive paragraph.segment, one consecutive cut within paragraph and file, no ellipsis or pe, at least two UIDs',
                  offsets='each occurrence contains one or two [ref,start,end] spans, zero-based tokens, exclusive end')
    out.write_text(json.dumps(report, ensure_ascii=False)+'\n')
    print('Boundary totals', report['totals'])


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
