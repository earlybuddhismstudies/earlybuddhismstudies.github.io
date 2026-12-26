"""Cross-check explicit citations against direct, versioned SC relationships."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import os
import re
from unicodedata import normalize
from urllib.parse import urlsplit
from check_concept_parallels import ROOT, Leads

BASE = re.compile(r'(?:mn|dn)\d+|(?:an|sn)\d+\.\d+')
WITNESS = re.compile(r'(?:sa-[23]\.\d+|(?:ma|sa|ea|da|sf|t|uv)\d+(?:\.\d+)?[a-z]?)')
REF = re.compile(r'\b(DN|MN|AN|SN|MĀ|SĀ²|SĀ³|SĀ|EĀ|DĀ|SF|T|Uv)\s*(\d+(?:\.\d+)?[a-z]?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?\b', re.I)


def citations(body, links):
    for prefix, number, end in REF.findall(normalize('NFC', body)):
        stem = {'sā²':'sa-2.', 'sā³':'sa-3.'}.get(prefix.lower(),prefix.lower().replace('ā','a'))
        uid = stem + number.lower()
        if end:
            last = uid.rsplit('.', 1)[0]+'.'+end if '.' in uid and '.' not in end else stem+end
            a, b = [re.fullmatch(r'(.+?)(\d+)', x) for x in (uid, last)]
            if a and b and a[1] == b[1] and 0 <= int(b[2])-int(a[2]) <= 100:
                for n in range(int(a[2]), int(b[2])+1):
                    yield a[1]+str(n)
            continue
        yield uid
    for href in links:
        url = urlsplit(href)
        if url.hostname in ('suttacentral.net','www.suttacentral.net'):
            yield url.path.strip('/').split('/')[0].lower()
        elif url.hostname == 'canon.pragmaticdharma.org' and url.path.startswith('/t/'):
            yield url.path.split('/')[2].lower()
        elif not url.netloc and url.path.startswith('/texts/') and url.path.endswith('.html'):
            yield Path(url.path).stem.lower()


class References(Leads):
    def __init__(self, raw):
        self.refs = defaultdict(set)
        self.article_depth = 0
        self.label = None
        super().__init__(raw)

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        if not self.skip and tag == 'article':
            self.article_depth += 1
        if not self.skip and self.article_depth and tag in ('small', 'h2') and not self.stack:
            self.label = (tag, self.getpos(), [])
        if not self.skip and tag == 'a':
            pos = self.stack[-1][1] if self.stack else self.getpos()
            self.record(pos, '', [dict(attrs).get('href') or ''])

    def handle_data(self, data):
        if not self.skip and self.label:
            self.label[2].append(data)
        super().handle_data(data)

    def record(self, pos, body, links):
        for uid in citations(body, links):
            if BASE.fullmatch(uid) or WITNESS.fullmatch(uid):
                self.refs[uid].add(pos)

    def handle_endtag(self, tag):
        if not self.skip and self.label and self.label[0] == tag:
            self.record(self.label[1], ''.join(self.label[2]), [])
            self.label = None
        if not self.skip and tag == 'article':
            self.article_depth = max(0, self.article_depth-1)
            self.label = None
        if not self.skip and self.stack and self.stack[-1][0] == tag:
            _, pos, parts, _ = self.stack[-1]
            self.record(pos, ''.join(parts), [])
        super().handle_endtag(tag)


def assess(files, index):
    refs = defaultdict(set)
    for path, html in files:
        for uid, points in References(html).refs.items():
            refs[uid].update((path, *pos) for pos in points)
    pairs = defaultdict(set)
    excluded = set()
    bases = sorted(k for k in refs if BASE.fullmatch(k))
    for base in bases:
        for src, kind, dst in index.get(base, []):
            left, right = src.split('#')[0], dst.split('#')[0]
            other = right if left == base else left
            if kind in ('full','partial') and WITNESS.fullmatch(other):
                pairs[base, other].add((src, kind, dst))
            else:
                excluded.add((src, kind, dst))
    rows, review = [], []
    for (base, other), edges in sorted(pairs.items()):
        together = refs[base] & refs.get(other, set())
        state = 'same-block' if together else 'elsewhere' if other in refs else 'not-detected'
        scopes = sorted({'section' if '#' in src or '#' in dst or kind == 'partial'
                         else 'unanchored' for src, kind, dst in edges})
        bucket = rows if other.startswith(('ma','sa','ea','da')) else review
        bucket.append(dict(base=base, witness=other, status=state, relations=sorted(edges),
                           scopes=scopes, shared_blocks=sorted(together)))
    return dict(locations={k:sorted(v) for k,v in sorted(refs.items())},
                bases=bases, unindexed=[k for k in bases if k not in index],
                excluded=sorted(excluded), other_for_review=review, pairs=rows)


def main():
    data = json.loads(Path('parallel-index.json').read_text())
    pages = json.loads(Path('concept-quality.json').read_text())['pages']
    report = {}
    lines = ['## Direct Āgama candidates', '', 'Check passages manually before drawing conclusions.',
             '', '| Concept | Cited DN/MN/SN/AN | Same block | Elsewhere | Not detected | Of these, section only |',
             '|---|---:|---:|---:|---:|---:|']
    for path in sorted(pages):
        folder = (ROOT/path).parent
        files = ((str(f.relative_to(ROOT)), f.read_text()) for f in sorted(folder.rglob('*.html')))
        row = report[folder.name] = assess(files, data['index'])
        c = Counter(p['status'] for p in row['pairs'])
        sections = sum(p['status']=='not-detected' and p['scopes']==['section'] for p in row['pairs'])
        lines.append(f"| {folder.name} | {len(row['bases'])} | {c['same-block']} | {c['elsewhere']} | {c['not-detected']} | {sections} |")
    if not report or not any(p['base']=='mn78' and p['witness']=='ma179'
                             and p['status']=='same-block' for p in report['sila']['pairs']):
        raise ValueError('Check directory, relation types and SIL-R002')
    out = dict(revision=os.getenv('GITHUB_SHA'), source={k:v for k,v in data.items() if k!='index'},
               scope='Explicit DN/MN/SN/AN citations to MA/SA/EA/DA. Other materials require separate eligibility review. Locations are file, line, zero-based column. Direct candidates only. No textual validation.',
               concepts=report)
    Path('parallel-gaps.json').write_text(json.dumps(out, ensure_ascii=False)+'\n')
    print('Parallel gaps', len(report), Counter(p['status'] for r in report.values() for p in r['pairs']))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write('\n'.join(lines)+'\n')


if __name__ == '__main__':
    main()
