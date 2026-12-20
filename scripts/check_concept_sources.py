"""Audit static SuttaCentral references against the shared Bilara Pāli index."""
from collections import Counter, defaultdict
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import unquote, urlsplit

from check_concept_quality import ROOT, PILOTS, local, read

CORE = re.compile(r'(dn|mn|sn|an|dhp|snp|ud|iti|thag|thig|kp)\d')
SEGMENT = re.compile(r'\d+(?:\.\d+)*[a-z]?')


def classify(href, refs, files):
    url = urlsplit(href)
    uid, _, edition = unquote(url.path).strip('/').partition('/')
    anchor = unquote(url.fragment)
    if not CORE.match(uid):
        return 'outside-scope'
    if edition not in ('', 'pli/ms'):
        return 'other-edition'
    if uid not in refs:
        if uid in files:
            return 'group-review'
        return 'range-review' if '-' in uid else 'missing-uid'
    if not anchor:
        return 'discourse'
    if anchor in refs[uid]:
        return refs[uid][anchor]
    if not SEGMENT.fullmatch(anchor):
        return 'anchor-review'
    return 'missing-segment'


def index(db):
    refs, files = defaultdict(dict), set()
    for ref, file, heading, present in db.execute(
            "SELECT ref,file,heading,length(trim(original)) FROM segments WHERE scope='core'"):
        uid, anchor = ref.split(':', 1)
        files.add(Path(file).name.split('_')[0])
        refs[uid][anchor] = 'empty' if not present else 'heading' if heading or anchor.endswith('.0') or anchor == '0' else 'segment'
    return refs, files


def audit(db):
    refs, files = index(db)
    paths = {t[0] for _, href in read('concepts.html').links
             if (t := local('concepts.html', href)) and re.fullmatch('study/[^/]+/index.html', t[0])}
    if not PILOTS <= paths or not refs.get('mn118'):
        raise ValueError('Missing pilot sources')
    pages = {}
    totals = Counter()
    coverage = {}
    for path in sorted(paths):
        folder = (ROOT / path).parent
        if not (ROOT / path).is_file():
            raise ValueError(path)
        counts = Counter()
        for file in sorted(folder.rglob('*.html')):
            key = file.relative_to(ROOT).as_posix()
            links = Counter(h for _, h in read(key).links if urlsplit(h).hostname == 'suttacentral.net')
            pages[key] = {}
            for href, n in sorted(links.items()):
                status = classify(href, refs, files)
                pages[key][href] = [status, n]
                counts[status] += 1
        coverage[path] = dict(counts)
        totals.update(counts)
    report = dict(revision=os.getenv('GITHUB_SHA'), corpus=dict(db.execute('SELECT * FROM metadata')),
                  unit='Unique URL per HTML file. Values are [status, link count].',
                  scope='Static links in indexed study folders. Core Pali only. No wording check.',
                  totals=dict(totals), concepts=coverage, pages=pages)
    Path('concept-sources.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print('Source audit', len(paths), len(pages), dict(totals))
    if totals['missing-uid'] or totals['missing-segment']:
        raise SystemExit('Unresolved Pali source references. Inspect concept-sources.json')
    if not totals['segment']:
        raise ValueError('No matching segment links')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        audit(db)
