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


def contiguous(uid, members):
    """Cover the filename interval exactly once, retaining abbreviated subranges."""
    m = re.fullmatch(r'([a-z]+(?:\d+\.)?)(\d+)-(\d+)', uid)
    if not m or not members:
        return False
    prefix, first, last = m.groups()
    cursor = int(first)
    intervals = []
    for member in members:
        part = re.fullmatch(re.escape(prefix) + r'(\d+)(?:-(\d+))?', member)
        if not part:
            return False
        intervals.append((int(part[1]), int(part[2] or part[1])))
    for start, end in sorted(intervals):
        if start != cursor or end < start:
            return False
        cursor = end + 1
    return cursor == int(last) + 1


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
            if not contiguous(uid, files[uid]):
                return 'invalid-group'
            return 'group-anchor-review' if anchor else 'group-file'
        return 'range-review' if '-' in uid else 'missing-uid'
    if not anchor:
        return 'discourse'
    if anchor in refs[uid]:
        return refs[uid][anchor]
    if not SEGMENT.fullmatch(anchor):
        return 'anchor-review'
    return 'missing-segment'


def index(db):
    refs, files = defaultdict(dict), defaultdict(set)
    for ref, file, heading, present in db.execute(
            "SELECT ref,file,heading,length(trim(original)) FROM segments WHERE scope='core'"):
        uid, anchor = ref.split(':', 1)
        files[Path(file).name.split('_')[0]].add(uid)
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
    groups = {}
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
                if status in ('group-file', 'invalid-group', 'group-anchor-review'):
                    uid = unquote(urlsplit(href).path).strip('/').split('/')[0]
                    groups[uid] = sorted(files[uid])
                pages[key][href] = [status, n]
                counts[status] += 1
        coverage[path] = dict(counts)
        totals.update(counts)
    report = dict(revision=os.getenv('GITHUB_SHA'), corpus=dict(db.execute('SELECT * FROM metadata')),
                  unit='Unique URL per HTML file. Values are [status, link count].',
                  scope='Static links in indexed study folders. Core Pali only. No wording check.',
                  totals=dict(totals), concepts=coverage, pages=pages, grouped_members=groups)
    Path('concept-sources.json').write_text(json.dumps(report, ensure_ascii=False, indent=1) + '\n')
    print('Source audit', len(paths), len(pages), dict(totals))
    if totals['invalid-group'] or totals['group-anchor-review'] or totals['range-review']:
        raise SystemExit('Check grouped sources and ambiguous anchors in concept-sources.json')
    if totals['missing-uid'] or totals['missing-segment']:
        raise SystemExit('Unresolved Pali source references. Inspect concept-sources.json')
    if not totals['segment']:
        raise ValueError('No matching segment links')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        audit(db)
