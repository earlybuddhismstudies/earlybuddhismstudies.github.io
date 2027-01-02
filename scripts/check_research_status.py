"""Report explicit editorial evidence independently of citation proximity."""
from collections import Counter
from functools import lru_cache
import hashlib
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
STAGES = ('identified', 'originals', 'comparison', 'finding')
EDITIONS = {'ma': 'T01/T01n0026', 'sa': 'T02/T02n0099',
            'sa-2': 'T02/T02n0100', 'sa-3': 'T02/T02n0101',
            'ea': 'T02/T02n0125', 'da': 'T01/T01n0001'}


def require(condition, message):
    if not condition:
        raise ValueError(message)


ANAPANASATI_PILOT_CHAPTERS = (
    'reader-training', 'preparation', 'reader-research', 'breathing-and-jhana',
    'liberation', 'textual-traditions', 'research-findings', 'comparative-studies')


class SectionSpans(HTMLParser):
    """Locate balanced section bodies without changing their reviewed bytes."""

    def __init__(self, page):
        super().__init__(convert_charrefs=False)
        self.offsets = [0] + [match.end() for match in re.finditer(r'\n', page)]
        self.stack = []
        self.starts = Counter()
        self.spans = {}
        self.feed(page)
        self.close()

    def source_offset(self):
        line, column = self.getpos()
        return self.offsets[line - 1] + column

    def handle_starttag(self, tag, attrs):
        if tag != 'section':
            return
        name = dict(attrs).get('id')
        if name is not None:
            self.starts[name] += 1
        self.stack.append((name, self.source_offset() + len(self.get_starttag_text())))

    def handle_startendtag(self, tag, attrs):
        # A self-closing section cannot be a container for reviewed material.
        if tag == 'section':
            name = dict(attrs).get('id')
            if name is not None:
                self.starts[name] += 1

    def handle_endtag(self, tag):
        if tag == 'section' and self.stack:
            name, start = self.stack.pop()
            if name is not None:
                self.spans[name] = (start, self.source_offset())


@lru_cache(maxsize=16)
def section_spans(page):
    parser = SectionSpans(page)
    # Reject duplicate or unclosed section IDs, even if a reviewed anchor occurs
    # once. Only a uniquely identified, balanced enclosing section is eligible.
    return {name: span for name, span in parser.spans.items()
            if parser.starts[name] == 1}


def block(page, section, spec, pattern, editorial_pilot=False):
    key = spec['id']
    require(page.count(f'id="{key}"') == 1, 'Missing or duplicate anchor ' + key)
    # In the reading-first pilot, comparisons and findings are distributed
    # among topical chapters. Continue to verify unique anchors and the exact
    # previously reviewed passage hash; only its editorial location changes.
    sections = ANAPANASATI_PILOT_CHAPTERS if editorial_pilot else (section,)
    match = None
    for name in sections:
        span = section_spans(page).get(name)
        if span is not None:
            body = page[span[0]:span[1]]
            if editorial_pilot and section == 'comparative-studies':
                # A floating illustration can sit between the two reviewed nodes.
                # Never consume a paragraph or another heading. Hash both nodes unchanged.
                body = re.sub(
                    r'(</h3>)\s*<figure class="ana-visual-figure ana-visual-illustration">'
                    r'\s*<img\b[^>]*>\s*<figcaption>(?:[^<]|</?a\b[^>]*>)*</figcaption>'
                    r'\s*</figure>\s*(?=<p>)', r'\1', body)
                # The compact component places that same reviewed paragraph
                # beside an image, with its caption below both. Accept only the
                # exact one-paragraph structure; no headings, extra paragraphs
                # or other block content may disappear into the illustration.
                # Retain the heading, paragraph and inline links byte for byte.
                body = re.sub(
                    r'(?P<heading><h3 id="[^"]+">[^<]+</h3>)\s*'
                    r'<figure class="ebs-illustrated-passage(?: ebs-illustrated-passage--(?:stacked|compact))?">\s*'
                    r'<div class="ebs-illustrated-passage__body">\s*'
                    r'<img class="ebs-illustrated-passage__image"(?:\s+[^<>]+)?>\s*'
                    r'(?P<paragraph><p>(?:[^<]|</?a\b[^<>]*>)*</p>)\s*'
                    r'</div>\s*<figcaption>(?:[^<]|</?a\b[^<>]*>)*</figcaption>\s*'
                    r'</figure>',
                    lambda m: m['heading'] + m['paragraph'], body)
            match = re.search(pattern.replace('KEY', re.escape(key)), body, re.S)
            if match:
                break
    require(match and hashlib.sha256(match[0].encode()).hexdigest() == spec['sha256'],
            'Recheck changed passage ' + key)
    return match[0]


def stage(record, page, captured=None):
    if record is None:
        return 'identified'
    sources = record['originals']
    uid = record['base']
    witness = record['witness']
    alternate = re.fullmatch(r'(sa-[23])\.([0-9]+)', witness)
    require(not witness.startswith('sa-') or alternate, 'Invalid alternate SĀ identifier')
    edition = EDITIONS[alternate[1] if alternate else re.match('[a-z]+', witness)[0]]
    require(re.fullmatch('[a-f0-9]{40}', sources['bilara']) and
            re.fullmatch(r'https://suttacentral\.net/'+re.escape(uid)+r'/pli/ms#\d+(?:-\d+)?(?:\.\d+)+',
                         sources['pali']), 'Check Pāli identifier or revision')
    chinese = sources['chinese']
    require(isinstance(chinese, list) and chinese and all(re.fullmatch(
        r'https://github\.com/cbeta-org/xml-p5/blob/[a-f0-9]{40}/T/'+edition+r'\.xml#L\d+-L\d+', u)
        for u in chinese), 'Check CBETA edition, revision and lines')
    if 'comparison' not in record:
        require('finding' not in record, 'Finding without comparison')
        return 'originals'
    pilot = (record.get('concept') == 'anapanasati' and
             'class="concept-article-page ana-editorial-pilot"' in page)
    comparison = block(page, 'comparative-studies', record['comparison'],
                       r'<h3 id="KEY">[^<]+</h3>\s*<p>.*?</p>', pilot)
    require(all(f'href="{u}"' in comparison for u in [sources['pali'], *chinese]),
            'Missing source link')
    label = (({'sa-2':'SĀ² ', 'sa-3':'SĀ³ '}[alternate[1]] + alternate[2])
             if alternate else witness[0].upper() + 'Ā ' + witness[2:])
    require(re.search(re.escape(label)+r'\b(?!\.\d)', comparison), 'Wrong witness label')
    if captured is not None:
        captured['comparison'] = comparison
    if 'finding' not in record:
        return 'comparison'
    finding = block(page, 'research-findings', record['finding'], r'<p id="KEY">.*?</p>', pilot)
    require('href="#' + record['comparison']['id'] + '"' in finding, 'Missing comparison link')
    if captured is not None:
        captured['finding'] = finding
    return 'finding'


def audit(data, reviews, read):
    ledger = {}
    for item in reviews:
        key = item['concept'], item['base'], item['witness']
        require(key not in ledger, 'Duplicate review ' + str(key))
        ledger[key] = item
    report = {}
    for slug, group in data['concepts'].items():
        rows = []
        page = read(slug)
        for pair in group['pairs']:
            key = slug, pair['base'], pair['witness']
            item = ledger.pop(key, None)
            rows.append(dict(base=key[1], witness=key[2], citation=pair['status'],
                             stage=stage(item, page), evidence=item))
        report[slug] = rows
    require(not ledger, 'Review absent from current index ' + str(list(ledger)))
    return report


def main():
    data = json.loads(Path('parallel-gaps.json').read_text())
    reviews = json.loads((ROOT/'scripts/concept-reviews.json').read_text())
    require(reviews and data['concepts'], 'Empty review inventory or concept index')
    report = audit(data, reviews, lambda slug: (ROOT/'study'/slug/'index.html').read_text())
    lines = ['## Highest recorded stage per direct Āgama pair', '',
             'An unrecorded review may exist elsewhere.', '',
             '| Concept | Identified only | Originals | Comparison | Finding |',
             '|---|---:|---:|---:|---:|']
    for slug, rows in report.items():
        counts = Counter(r['stage'] for r in rows)
        lines.append('| '+slug+' | '+' | '.join(str(counts[k]) for k in STAGES)+' |')
    print('Research stages', len(report), Counter(r['stage'] for rows in report.values() for r in rows))
    out = dict(revision=data['revision'], source=data['source'], concepts=report,
               scope='Editorial records for direct Āgama pairs only. No automatic judgment of meaning.')
    Path('research-status.json').write_text(json.dumps(out, ensure_ascii=False)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write('\n'.join(lines)+'\n')


if __name__ == '__main__':
    main()

