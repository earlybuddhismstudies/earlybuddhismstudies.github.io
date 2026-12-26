"""Locate review leads, never promote a page to verified status."""
from collections import Counter
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
from check_concept_quality import ROOT, PARTIAL, Page

PALI = re.compile(r'\b(?:DN|MN|SN|AN|Dhp|Ud|Iti|Snp|Thag|Thig)\s*\d+(?:\.\d+)*\b', re.I)
OTHER = re.compile(r'\b(?:(?:MĀ|SĀ|EĀ|DĀ|SĀ²|SĀ³|T|Uv|SF)\s*\d+(?:\.\d+)*\b|Tibetan\b|Sanskrit\b|Chinese\b|CBETA\b|[a-zāṃ]*āgama[s]?\b)', re.I)
LINK = re.compile(r'/(?:ma|sa|ea|da|sa-[23]\.|t|uv|uv-kg|sf)\d+(?:[./#?-]|$)|#parallels\b|//(?:[^/]+\.)?cbeta\.org/', re.I)
SKIP = {'nav','footer','header','aside','script','style','template'}
BLOCK = {'p','li','tr','dd','figcaption','summary','h3','h4','blockquote'}


class Leads(HTMLParser):
    def __init__(self, raw):
        super().__init__()
        self.skip = 0
        self.rows = []
        self.stack = []
        self.feed(raw)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        if self.skip:
            return
        if tag in ('td', 'th', 'br') and self.stack:
            self.stack[-1][2].append(' ')
        if tag in BLOCK:
            self.stack.append((tag, self.getpos(), [], []))
        if tag == 'a':
            href = dict(attrs).get('href') or ''
            if LINK.search(href):
                if self.stack:
                    self.stack[-1][3].append(href)
                else:
                    self.rows.append(dict(position=self.getpos(), links=[href], paired=False, markers=[]))

    def handle_data(self, data):
        if self.stack and not self.skip:
            self.stack[-1][2].append(data)

    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skip = max(0, self.skip-1)
        if self.skip or not self.stack or self.stack[-1][0] != tag:
            return
        _, pos, parts, links = self.stack.pop()
        body = ' '.join(''.join(parts).split())
        markers = sorted(set(OTHER.findall(body)))
        if markers or links:
            pali = sorted(set(PALI.findall(body)))
            self.rows.append(dict(position=pos, markers=markers, pali=pali, links=links,
                                  paired=bool(pali and markers), caution=bool(PARTIAL.search(body))))


def assess(raw, files):
    page = Page(raw)
    sections = {k:' '.join(' '.join(page.content[k]).split())
                for k in ('comparative studies','research coverage')}
    pending = bool(re.search(r'\bparallel (?:coverage|collation) (?:remains )?pending\b',
                             sections['comparative studies'], re.I))
    rows = {path: hits for path, html in files if (hits := Leads(html).rows)}
    paired = sum(r['paired'] for hits in rows.values() for r in hits)
    status = 'co-mention' if paired else 'lead only' if rows else 'no signal'
    numbered = sum(r['paired'] and any(re.search(r'\d', m) for m in r['markers'])
                   for hits in rows.values() for r in hits)
    return dict(numbered_blocks=numbered, signal=status, pending=pending, paired_blocks=paired, evidence=rows,
                coverage_caution=bool(PARTIAL.search(sections['research coverage'])),
                section_starts={k:v[:240] for k,v in sections.items()})


def main():
    directory = json.loads(Path('concept-quality.json').read_text())
    pages = {}
    lines = ['## Comparative research leads', '', 'Static signals only. No automatic verification.',
             '', '| Concept | Signal | Paired blocks | Numbered co-mentions | Pending template |', '|---|---|---:|---:|---|']
    for path in sorted(directory['pages']):
        folder = (ROOT/path).parent
        files = ((str(f.relative_to(ROOT)), f.read_text()) for f in sorted(folder.rglob('*.html')))
        row = assess((ROOT/path).read_text(), files)
        pages[folder.name] = row
        lines.append(f"| {folder.name} | {row['signal']} | {row['paired_blocks']} | {row['numbered_blocks']} | {row['pending']} |")
    if not pages or len(pages) != len(directory['pages']):
        raise ValueError('Check directory membership')
    counts = Counter((r['signal'], r['pending']) for r in pages.values())
    print('Parallel signals', sorted(counts.items()))
    print('No signals', [s for s,r in pages.items() if not r['evidence']])
    report = dict(revision=os.getenv('GITHUB_SHA'), concepts=pages,
                  scope='Static leads only. One-based line and zero-based column. No judgment of equivalence or completeness.')
    Path('concept-parallels.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as out:
            out.write('\n'.join(lines)+'\n')


if __name__ == '__main__':
    main()
