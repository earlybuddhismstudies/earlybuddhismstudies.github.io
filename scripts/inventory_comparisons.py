"""Locate existing comparative prose for editorial review. Never update status."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import os
import re
from check_parallel_gaps import BASE, ROOT, citations

SKIP = {'nav','footer','header','script','style','template'}
CONTAINERS = {'aside','article','details'}
BLOCKS = {'p','li','tr','dd','figcaption'}
AGAMA = re.compile(r'(?:sa-[23]\.\d+|(?:ma|sa|ea|da)\d+(?:\.\d+)?[a-z]?)')
CUE = re.compile(r'\b(?:both|whereas|unlike|parallel|versions?|agreement|agree[s]?|'
                 r'differ(?:s|ence|ent)?|omit[s]?|add[s]?|instead|contrast|corresponds?|'
                 r'retains?|shares?|preserves?|reads?|compares?|comparison)\b', re.I)
CAUTION = re.compile(r'\b(?:pending|unchecked|unverified|unreviewed|not yet|not checked|paraphrase only|not independently (?:verified|collated|checked)|'
                     r'not compared|requires? (?:review|verification)|remain[s]? to be)\b', re.I)


class Passages(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.skip = 0
        self.stack = []
        self.matches = []
        self.feed(raw)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        if self.skip:
            return
        a = dict(attrs)
        if tag in BLOCKS | CONTAINERS:
            self.stack.append((tag, a.get('id'), self.getpos(), [], []))
        for _, _, _, parts, links in self.stack:
            if tag in BLOCKS | {'td','th','br','h2','h3','h4'}:
                parts.append(' ')
            if tag == 'a' and a.get('href'):
                links.append(a['href'])

    def handle_data(self, data):
        if not self.skip:
            for _, _, _, parts, _ in self.stack:
                parts.append(data)

    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skip = max(0, self.skip-1)
            return
        if self.skip or not self.stack or self.stack[-1][0] != tag:
            return
        _, anchor, pos, parts, links = self.stack.pop()
        if tag in CONTAINERS and not anchor:
            return
        body = ' '.join(''.join(parts).split())
        cue = CUE.search(body)
        if not cue or len(re.findall(r'[a-zA-Z]{3,}', body)) < 12:
            return
        refs = set(citations(body, links))
        bases = sorted(r for r in refs if BASE.fullmatch(r))
        witnesses = sorted(r for r in refs if AGAMA.fullmatch(r))
        if len(bases) != 1 or len(witnesses) != 1:
            return
        pair = bases[0], witnesses[0]
        if not anchor:
            anchor = next((s[1] for s in reversed(self.stack) if s[1]), None)
        direct = sorted(set(u for u in links if set(citations('', [u])) & set(pair)))
        linked = set(citations('', direct))
        self.matches.append((pair, dict(tag=tag, anchor=anchor, position=pos,
            cue=cue[0], caution=bool(CAUTION.search(body)), links=direct,
            both_linked=set(pair) <= linked, digest=hashlib.sha256(body.encode()).hexdigest())))


def inventory(rows, files):
    pending = {(r['base'], r['witness']):r for r in rows if r['stage']=='identified'}
    found = defaultdict(list)
    for path, html in files:
        for key, block in Passages(html).matches:
            if key in pending:
                found[key].append(dict(path=path, **block))
    output = []
    for key, row in sorted(pending.items()):
        evidence = found[key]
        available = [b for b in evidence if not b['caution']]
        if any(b['both_linked'] for b in available):
            label = 'two-links'
        elif available:
            label = 'prose'
        elif evidence:
            label = 'caution'
        else:
            label = 'no-match'
        output.append(dict(base=key[0], witness=key[1], citation=row['citation'],
                           signal=label, passages=evidence))
    return output


def resembling(group, rows):
    known = {(r['base'], r['witness']) for r in rows}
    pairs = defaultdict(list)
    for left, kind, right in group['excluded']:
        if kind != 'resembling':
            continue
        a, b = left.split('#')[0], right.split('#')[0]
        if AGAMA.fullmatch(a):
            a, b = b, a
        if BASE.fullmatch(a) and AGAMA.fullmatch(b) and (a,b) not in known:
            pairs[a,b].append([left,kind,right])
    return pairs


def main():
    source = json.loads(Path('research-status.json').read_text())
    gaps = json.loads(Path('parallel-gaps.json').read_text())
    if source['revision'] != gaps['revision'] or source['concepts'].keys() != gaps['concepts'].keys():
        raise ValueError('Different inventories')
    report, related = {}, {}
    lines = ['## Existing comparisons to inspect', '', 'Signals only. Review each passage before recording a stage.', '',
             '| Concept | Both linked | Other prose | Caution only | No match | Resembling leads |','|---|---:|---:|---:|---:|---:|']
    for slug, rows in source['concepts'].items():
        folder = ROOT/'study'/slug
        files = ((str(f.relative_to(ROOT)),f.read_text()) for f in sorted(folder.rglob('*.html')))
        extra = resembling(gaps['concepts'][slug], rows)
        candidates = [dict(base=a,witness=b,stage='identified',citation='resembling') for a,b in extra]
        group = report[slug] = []
        related[slug] = []
        for record in inventory(rows + candidates, files):
            pair = record['base'], record['witness']
            if pair not in extra:
                group.append(record)
            elif record['passages']:
                related[slug].append(dict(record, relations=extra[pair]))
        counts = Counter(r['signal'] for r in group)
        lines.append('| '+slug+' | '+' | '.join(str(counts[k]) for k in
                     ('two-links','prose','caution','no-match'))+f' | {len(related[slug])} |')
    for slug, base, witness, anchor in [('sila','mn78','ma179','SIL-R002'),
                                         ('sanna','mn43','ma211','mn43-tibetan')]:
        if not any((r['base'],r['witness']) == (base,witness) for r in source['concepts'][slug]+related[slug]):
            raise ValueError('Missing reference pair '+anchor)
        for row in report[slug]+related[slug]:
            if (row['base'],row['witness']) == (base,witness):
                if not any(p['anchor']==anchor for p in row['passages']):
                    raise ValueError('Check comparison locator '+anchor)
    print('Inventory', len(report), Counter(r['signal'] for group in report.values() for r in group))
    out = dict(revision=source['revision'], source=source['source'], concepts=report,
               resembling_leads=related, scope='Unregistered direct pairs and separately listed resemblance leads. Position is line and zero-based column. No semantic validation.')
    Path('comparison-inventory.json').write_text(json.dumps(out, ensure_ascii=False)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            f.write('\n'.join(lines)+'\n')


if __name__ == '__main__':
    main()
