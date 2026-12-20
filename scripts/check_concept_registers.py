"""Reproduce the two pilot register screens from the pinned shared index."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import os
import re
import sqlite3
import sys
from urllib.parse import urlsplit

from check_concept_quality import ROOT

SAN = re.compile(r'[^\W\d_]*(?:saññ[āaīi]|sañjān|saññupādā|saññuppād|saññupaya|saññūpāya|sañño\b)[^\W\d_]*', re.I)
SKIP = re.compile(r'saññat(?:[aāo]|vā|i)|saññatti|saññāpe|saññāpan|saññāpet|saññatt|saññāto|saññāte', re.I)
ANA = re.compile('ānāpānass?at[iī]', re.I)


def scan(db):
    files, breathing = defaultdict(list), defaultdict(list)
    for ref, path, text in db.execute("SELECT ref,file,original FROM segments WHERE scope='core' ORDER BY id"):
        uid, anchor = ref.split(':')
        if anchor.startswith('0.'):
            continue
        if not path.startswith('kn/kp/') and any(not SKIP.search(w) for w in SAN.findall(text)):
            files[Path(path).name.split('_')[0]].append(ref)
        if ANA.search(text):
            breathing[uid].append(ref)
    return dict(files), dict(breathing)


def diff(expected, rows):
    counts = Counter(rows)
    return dict(missing=sorted(set(expected)-counts.keys()), extra=sorted(counts.keys()-set(expected)),
                duplicates={k: n for k, n in counts.items() if n > 1})


def section(page):
    return page.split('id="occurrence-register">', 1)[1].split('</section>', 1)[0]


def sanna(expected, landing, register):
    links = re.findall(r'href="https://suttacentral.net/([^"/#]+)"', section(landing))
    rows = re.findall(r'<li><a href="https://suttacentral.net/([^/]+)/pli/ms#([^"]+)">([^ ]+) · (\d+) matching segments?', register)
    result = dict(landing=diff(expected, links), register=diff(expected, [r[2] for r in rows]),
                  counts={}, anchors={}, segments=expected)
    result['heading_candidates'] = [r for refs in expected.values() for r in refs
                                    if r.endswith(('.0', ':0'))]
    for uid, part, file, n in rows:
        refs = expected.get(file, [])
        if len(refs) != int(n):
            result['counts'][file] = [int(n), len(refs)]
        if uid + ':' + part not in refs or uid + ':' + part in result['heading_candidates']:
            result['anchors'][file] = uid + ':' + part
    return result


def declared_count(text, pattern):
    values = re.findall(pattern, text)
    if len(values) != 1:
        raise ValueError('Missing or ambiguous register count: ' + pattern)
    return int(values[0])


def formulation_count(page):
    return declared_count(page, r'(\d+) provisional formulation(?: posts|s)\b')


def witness_id(href):
    url = urlsplit(href)
    if url.hostname == 'github.com' and url.path.startswith('/cbeta-org/xml-p5/'):
        match = re.search(r'/T\d+n(\d+)([a-zA-Z]?)\.xml
    body = section(landing)
    links = re.findall(r'<tr><td><a href="([^"]+)">', body)
    ids = [witness_id(h) for h in links]
    claimed = declared_count(body, r'id="register-count">\s*(?:The register has )?(\d+)\b')
    if len(links) != claimed or len(links) != body.count('<tr><td>'):
        raise ValueError('Check breathing register row count or markup')
    result = diff(expected, ids)
    result['other_rows'] = result.pop('extra')
    result.update(rows=len(ids), segments=expected)
    return result


def records(read, landing, breathing_page):
    # Count stable editorial IDs, never merge articles by shared wording.
    catalog = read('sanna/contents.html')
    targets = re.findall(r'href="/study/sanna/([a-z]+)\.html#(SAN-R\d+)"', catalog)
    actual = []
    audit = {}
    for part in ('dn', 'mn', 'sn', 'an', 'kn'):
        ids = re.findall(r'<article id="(SAN-R\d+)"', read('sanna/' + part + '.html'))
        actual.extend(ids)
        audit[part] = diff(ids, [key for name, key in targets if name == part])
        claimed = int(re.search(r'\b' + part.upper() + r' (\d+)\b', section_coverage(landing))[1])
        if claimed != len(ids):
            audit[part]['count'] = [claimed, len(ids)]
    count = int(re.search(r'(\d+) existing research records', section_coverage(landing))[1])
    formulations = re.findall(r'id="(ANA-F\d+)"', breathing_page)
    expected = formulation_count(breathing_page)
    audit['articles'] = diff([f'SAN-R{i:03}' for i in range(1, count+1)], actual)
    audit['contents'] = diff(actual, [key for _,key in targets])
    audit['formulations'] = diff([f'ANA-F{i:03}' for i in range(1, expected+1)], formulations)
    print('Record audit', len(actual), len(targets), len(formulations))
    return audit


def section_coverage(page):
    return page.split('id="research-coverage">', 1)[1].split('</section>', 1)[0]


def problems(san, ana, records):
    checks = [san['landing'], san['register'], *records.values()]
    return bool(any(any(check.values()) for check in checks) or san['counts'] or san['anchors']
                or ana['missing'] or ana['duplicates'])


def main():
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
        meta = dict(db.execute('SELECT * FROM metadata'))
        files, uids = scan(db)
    read = lambda p: (ROOT/'study'/p).read_text(encoding='utf-8')
    san = sanna(files, read('sanna/index.html'), read('sanna/occurrences.html'))
    ana = breathing(uids, read('anapanasati/index.html'))
    record_checks = records(read, read('sanna/index.html'), read('anapanasati/index.html'))
    report = dict(records=record_checks, revision=os.getenv('GITHUB_SHA'), corpus=meta, sanna=san, anapanasati=ana,
                  patterns=[SAN.pattern, SKIP.pattern, ANA.pattern],
                  scope='Candidate screen. Exclude 0.* headings. Saññā excludes Kp. No semantic completeness claim.')
    Path('concept-registers.json').write_text(json.dumps(report, indent=1, ensure_ascii=False)+'\n')
    print('Sanna audit', len(files), sum(map(len, files.values())), san['landing'], san['register'],
          'counts', len(san['counts']), 'anchors', len(san['anchors']))
    print('Breathing audit', len(uids), sum(map(len, uids.values())), ana['rows'], ana['missing'], ana['duplicates'])
    if not files or not uids or problems(san, ana, record_checks):
        raise ValueError('Register coverage, counts, anchor or duplicate error. Inspect concept-registers.json')


if __name__ == '__main__':
    main()
, url.path)
        if not match:
            raise ValueError('Check CBETA identifier: ' + href)
        return 't' + str(int(match[1])) + match[2].lower()
    if url.hostname in ('suttacentral.net', 'www.suttacentral.net'):
        return url.path.strip('/').split('/')[0]
    raise ValueError('Check register source: ' + href)


def breathing(expected, landing):
    body = section(landing)
    links = re.findall(r'<tr><td><a href="([^"]+)">', body)
    ids = [urlsplit(h).path.strip('/').split('/')[0] for h in links]
    claimed = declared_count(body, r'id="register-count">\s*(?:The register has )?(\d+)\b')
    if len(links) != claimed or len(links) != body.count('<tr><td>'):
        raise ValueError('Check breathing register row count or markup')
    result = diff(expected, ids)
    result['other_rows'] = result.pop('extra')
    result.update(rows=len(ids), segments=expected)
    return result


def records(read, landing, breathing_page):
    # Count stable editorial IDs, never merge articles by shared wording.
    catalog = read('sanna/contents.html')
    targets = re.findall(r'href="/study/sanna/([a-z]+)\.html#(SAN-R\d+)"', catalog)
    actual = []
    audit = {}
    for part in ('dn', 'mn', 'sn', 'an', 'kn'):
        ids = re.findall(r'<article id="(SAN-R\d+)"', read('sanna/' + part + '.html'))
        actual.extend(ids)
        audit[part] = diff(ids, [key for name, key in targets if name == part])
        claimed = int(re.search(r'\b' + part.upper() + r' (\d+)\b', section_coverage(landing))[1])
        if claimed != len(ids):
            audit[part]['count'] = [claimed, len(ids)]
    count = int(re.search(r'(\d+) existing research records', section_coverage(landing))[1])
    formulations = re.findall(r'id="(ANA-F\d+)"', breathing_page)
    expected = formulation_count(breathing_page)
    audit['articles'] = diff([f'SAN-R{i:03}' for i in range(1, count+1)], actual)
    audit['contents'] = diff(actual, [key for _,key in targets])
    audit['formulations'] = diff([f'ANA-F{i:03}' for i in range(1, expected+1)], formulations)
    print('Record audit', len(actual), len(targets), len(formulations))
    return audit


def section_coverage(page):
    return page.split('id="research-coverage">', 1)[1].split('</section>', 1)[0]


def problems(san, ana, records):
    checks = [san['landing'], san['register'], *records.values()]
    return bool(any(any(check.values()) for check in checks) or san['counts'] or san['anchors']
                or ana['missing'] or ana['duplicates'])


def main():
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
        meta = dict(db.execute('SELECT * FROM metadata'))
        files, uids = scan(db)
    read = lambda p: (ROOT/'study'/p).read_text(encoding='utf-8')
    san = sanna(files, read('sanna/index.html'), read('sanna/occurrences.html'))
    ana = breathing(uids, read('anapanasati/index.html'))
    record_checks = records(read, read('sanna/index.html'), read('anapanasati/index.html'))
    report = dict(records=record_checks, revision=os.getenv('GITHUB_SHA'), corpus=meta, sanna=san, anapanasati=ana,
                  patterns=[SAN.pattern, SKIP.pattern, ANA.pattern],
                  scope='Candidate screen. Exclude 0.* headings. Saññā excludes Kp. No semantic completeness claim.')
    Path('concept-registers.json').write_text(json.dumps(report, indent=1, ensure_ascii=False)+'\n')
    print('Sanna audit', len(files), sum(map(len, files.values())), san['landing'], san['register'],
          'counts', len(san['counts']), 'anchors', len(san['anchors']))
    print('Breathing audit', len(uids), sum(map(len, uids.values())), ana['rows'], ana['missing'], ana['duplicates'])
    if not files or not uids or problems(san, ana, record_checks):
        raise ValueError('Register coverage, counts, anchor or duplicate error. Inspect concept-registers.json')


if __name__ == '__main__':
    main()
