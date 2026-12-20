"""Replay a concept's declared search and check its published editorial record.

A successful run verifies consistency, never the truth or completeness of a reading.
"""
import csv
import json
from pathlib import Path
import re
import sqlite3
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
TOPICS = {'witnesses', 'counterexample', 'translation', 'divergence', 'consequences'}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def records(path, key):
    with path.open(encoding='utf-8', newline='') as source:
        rows = list(csv.DictReader(source))
    indexed = {row[key]: row for row in rows}
    require(rows and len(rows) == len(indexed), f'Empty or duplicate {key} in {path}')
    return indexed


def check_review(page, spec, root):
    require(set(spec['checks']) == TOPICS, 'Missing editorial question')
    for topic, anchor in spec['checks'].items():
        require(page.count(f'id="{anchor}"') == 1, f'{topic}: missing or duplicate {anchor}')
        body = page.split(f'id="{anchor}"', 1)[1]
        body = re.split(r'<h[123]\b|</section>', body, maxsplit=1)[0]
        require('<p>' in body and 'href="https://' in body, f'{topic}: missing evidence')
    require(spec['limits'].strip() in page, 'Disclose review limits')
    for target, fragment in spec['follow_up'].items():
        require(fragment in (root / target).read_text(encoding='utf-8'), f'Recheck {target}')


def check_register(folder, db, spec):
    screen = records(folder / 'screen.csv', 'segment')
    att = records(folder / 'attestations.csv', 'segment')
    require(dict(db.execute('select * from metadata'))['commit'] == spec['edition'], 'Edition changed')
    pattern = re.compile(spec['search'])
    token = re.compile(spec['forms'])
    candidates = {}
    for ref, raw, norm in db.execute("select ref,original,normalized from segments where scope='core'"):
        if pattern.search(norm):
            candidates[ref] = raw
    delta = candidates.keys() ^ screen.keys()
    require(not delta, f'Search decisions need review: {sorted(delta)[:12]}')
    for ref, row in screen.items():
        require(row['original'] == candidates[ref], 'Source changed at ' + ref)
        require(row['decision'] in spec['decisions'], 'Missing decision at ' + ref)
    require({k for k, v in screen.items() if v['decision'] == 'include'} == att.keys(),
            'Screen and register disagree')
    reader = (folder / 'register.html').read_text(encoding='utf-8')
    groups = dict(re.findall(r'<details id="([^"]+)">(.*?)</details>', reader, re.S))
    variants = {}
    words = []
    for ref, row in att.items():
        uid, seg = ref.split(':')
        source = f'https://suttacentral.net/{uid}/pli/ms#{seg}'
        raw = candidates[ref].strip()
        require(row['original'] == raw and row['source'] == source and row['language'] == 'pli', ref)
        forms = token.findall(unicodedata.normalize('NFC', raw.lower()).replace('ṃ', 'ṁ'))
        require(forms and forms == row['forms'].split(), 'Check tokens at ' + ref)
        words.extend(forms)
        family, variant = row['family'], row['variant']
        require(variants.setdefault(variant, (family, raw)) == (family, raw), 'Mixed variant ' + variant)
        group = groups.get(family, '')
        marker = f'id="v{variant}"'
        require(group.count(marker) == 1, 'Check family for ' + ref)
        entry = group.split(marker, 1)[1].split('<p id="v', 1)[0]
        require(raw in entry and f'href="{source}"' in entry, 'Reading mismatch at ' + ref)
        index = reader.partition(f'id="d-{uid}"')[2].partition('</p>')[0]
        require(f'href="#v{variant}">{seg} /' in index, 'Missing index link ' + ref)
    require(len(set(v[1] for v in variants.values())) == len(variants), 'Duplicate reading')
    require(len(re.findall(r'id="v\d+"', reader)) == len(variants), 'Orphan reading')
    totals = dict(decisions=len(screen), units=len({r.split(':')[0] for r in att}),
                  segments=len(att), tokens=len(words), forms=len(set(words)),
                  variants=len(variants), families=len({v[0] for v in variants.values()}))
    require(totals == spec['counts'], f'Check totals: {totals}')
    return totals


def main():
    profiles = json.loads((ROOT / 'scripts/concept-final-reviews.json').read_text())
    require(profiles, 'No review profiles')
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        for slug, spec in profiles.items():
            folder = ROOT / 'study' / slug
            check_review((folder / 'index.html').read_text(encoding='utf-8'), spec, ROOT)
            print(slug, 'documented review, register reconciled', check_register(folder, db, spec))


if __name__ == '__main__':
    main()
