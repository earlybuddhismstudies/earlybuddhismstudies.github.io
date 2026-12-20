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
    for uid, part, file, n in rows:
        refs = expected.get(file, [])
        if len(refs) != int(n):
            result['counts'][file] = [int(n), len(refs)]
        if uid + ':' + part not in refs:
            result['anchors'][file] = uid + ':' + part
    return result


def breathing(expected, landing):
    body = section(landing)
    links = re.findall(r'<tr><td><a href="([^"]+)">', body)
    ids = [urlsplit(h).path.strip('/').split('/')[0] for h in links]
    claimed = int(re.search(r'id="register-count">(\d+)', body)[1])
    if len(links) != claimed or len(links) != body.count('<tr><td>'):
        raise ValueError('Check breathing register row count or markup')
    result = diff(expected, ids)
    result['other_rows'] = result.pop('extra')
    result.update(rows=len(ids), segments=expected)
    return result


def main():
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
        meta = dict(db.execute('SELECT * FROM metadata'))
        files, uids = scan(db)
    read = lambda p: (ROOT/'study'/p).read_text(encoding='utf-8')
    san = sanna(files, read('sanna/index.html'), read('sanna/occurrences.html'))
    ana = breathing(uids, read('anapanasati/index.html'))
    report = dict(revision=os.getenv('GITHUB_SHA'), corpus=meta, sanna=san, anapanasati=ana,
                  patterns=[SAN.pattern, SKIP.pattern, ANA.pattern],
                  scope='Candidate screen. Exclude 0.* headings. Saññā excludes Kp. No semantic completeness claim.')
    Path('concept-registers.json').write_text(json.dumps(report, indent=1, ensure_ascii=False)+'\n')
    print('Sanna audit', len(files), sum(map(len, files.values())), san['landing'], san['register'],
          'counts', len(san['counts']), 'anchors', len(san['anchors']))
    print('Breathing audit', len(uids), sum(map(len, uids.values())), ana['rows'], ana['missing'], ana['duplicates'])
    if not files or not uids or san['landing']['duplicates'] or san['register']['duplicates'] or ana['duplicates']:
        raise ValueError('Empty scan or repeated register keys')


if __name__ == '__main__':
    main()
