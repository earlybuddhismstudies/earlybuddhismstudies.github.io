"""Read-only concept audit. Passing structure never establishes research completeness."""
from collections import Counter
from functools import lru_cache
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
from urllib.parse import urljoin, urlsplit, unquote

ROOT = Path(__file__).resolve().parents[1]
SECTIONS = ('overview', 'lexical analysis', 'unique formulations',
            'complete occurrence register', 'comparative studies',
            'research findings', 'research coverage', 'related concepts')
# Daniel-approved pilot: synthesis is no longer hidden in a single disclosure.
# All original research sections remain present, but narrative sections precede
# individually expandable source registers; all other pages retain the standard.
ANAPANASATI_EDITORIAL_ORDER = (
    'overview', 'research findings', 'related concepts', 'lexical analysis',
    'unique formulations', 'complete occurrence register', 'comparative studies',
    'research coverage')
PILOTS = {'study/sanna/index.html', 'study/anapanasati/index.html'}
PARTIAL = re.compile(r'\b(candidate[s]?|preliminary|initial|partial|pending|unreviewed|incomplete|unverified|provisional|not exhaustive|not complete|ongoing|outstanding)\b', re.I)


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = Counter()
        self.concealed_ids, self.disclosures = set(), []
        self.links, self.headings, self.scripts = [], [], []
        self.content = {s: [] for s in SECTIONS}
        self.active = self.heading = None
        self.hidden = self.depth = self.level = 0
        self.sections = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ('script', 'style', 'template'):
            self.hidden += 1
            if tag == 'script':
                self.scripts.append(a.get('src') or '')
        if self.hidden:
            return
        if tag == 'details':
            self.disclosures.append('open' not in a)
        if a.get('id'):
            self.ids[a['id']] += 1
            if any(self.disclosures):
                self.concealed_ids.add(a['id'])
        if tag == 'section':
            self.depth += 1
            self.sections.append([a.get('id', ''), False])
        if tag == 'h2':
            self.heading = []
        if tag == 'a' and a.get('href'):
            self.links.append((self.active, a['href']))

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'template'):
            self.hidden -= 1
            return
        if self.hidden:
            return
        if tag == 'details' and self.disclosures:
            self.disclosures.pop()
        if tag == 'h2' and self.heading is not None:
            title = ' '.join(''.join(self.heading).lower().split())
            self.heading = None
            section, used = self.sections[-1] if self.sections else ('', False)
            if self.sections:
                self.sections[-1][1] = True
            # The approved reader titles retain their original semantic IDs.
            if section in ('concept-overview', 'overview') and title.startswith('what is ') and title.endswith('?'):
                title = 'overview'
            elif section == 'lexical-analysis' and title == 'meaning and terminology':
                title = 'lexical analysis'
            primary = not used and (not section or section in (
                title.replace(' ', '-'), 'concept-overview', 'occurrence-register', 'related-concepts-new'))
            if title in SECTIONS and primary:
                self.headings.append(title)
                self.active, self.level = title, self.depth
        if tag == 'section':
            if self.depth == self.level:
                self.active = None
            self.depth -= 1
            if self.sections:
                self.sections.pop()

    def handle_data(self, text):
        if self.hidden:
            return
        if self.heading is not None:
            self.heading.append(text)
        elif self.active:
            self.content[self.active].append(text)


@lru_cache(maxsize=256)
def read(path):
    return Page((ROOT / path).read_text(encoding='utf-8'))


def local(base, href):
    url = urlsplit(urljoin('/' + base, href))
    if url.scheme or url.netloc:
        return None
    path = unquote(url.path).lstrip('/')
    if '..' in Path(path).parts:
        return None
    if not path or path.endswith('/'):
        path += 'index.html'
    return path, unquote(url.fragment)


def inspect(path, page):
    errors, review, dynamic = [], [], []
    for title in SECTIONS:
        if page.headings.count(title) != 1:
            errors.append('heading count %d - %s' % (page.headings.count(title), title))
        elif not ''.join(page.content[title]).strip():
            errors.append('empty section - ' + title)
    expected_order = (ANAPANASATI_EDITORIAL_ORDER
                      if path == 'study/anapanasati/index.html' else SECTIONS)
    if set(page.headings) == set(SECTIONS) and tuple(page.headings) != expected_order:
        errors.append('section order or repetition')
    if path == 'study/anapanasati/index.html':
        # The pilot must not quietly revert to hiding the narrative.
        narrative = ('reader-overview', 'definitions', 'reader-training', 'preparation',
                     'reader-research', 'breathing-and-jhana', 'liberation',
                     'textual-traditions', 'research-findings', 'reader-related',
                     'original-study')
        for ident in narrative:
            if ident not in page.ids or ident in page.concealed_ids:
                errors.append('missing or concealed narrative chapter - ' + ident)
        for ident in ('definition-catalogue', 'lexical-analysis', 'unique-formulations',
                      'occurrence-register', 'comparative-studies', 'research-coverage'):
            if ident not in page.concealed_ids:
                errors.append('missing or uncollapsed research document - ' + ident)
    errors.extend('duplicate ID - ' + i for i, n in page.ids.items() if n > 1)
    sources = set()
    for section, href in page.links:
        url = urlsplit(href)
        if url.hostname == 'suttacentral.net' and url.path.strip('/'):
            sources.add(href)
        target = local(path, href)
        if not target:
            continue
        dest, anchor = target
        if not dest.endswith('.html'):
            continue
        if not (ROOT / dest).is_file():
            errors.append('missing file - ' + href)
        elif anchor:
            other = page if dest == path else read(dest)
            if anchor in other.ids:
                continue
            if (dest == 'concepts-archive.html' and re.fullmatch('[a-z0-9-]+', anchor)
                    and any('concepts-v2.js' in s for s in other.scripts)
                    and (ROOT / 'assets/concepts-v2.js').is_file()
                    and "key:'" + anchor + "'" in (ROOT / 'assets/concepts-v2.js').read_text()):
                dynamic.append(href)
            elif (anchor == 'phrase-candidates' and 'occurrence-register' in other.ids
                    and any('site-navigation.js' in s or 'concept-phrase-reader.js' in s for s in other.scripts)
                    and (ROOT / 'assets/concept-phrase-reader.js').is_file()):
                dynamic.append(href)
            else:
                errors.append('missing fragment - ' + href)
    if not sources:
        review.append('no direct SuttaCentral link')
    elif not any('#' in s for s in sources):
        review.append('check segment references in linked registers')
    if not PARTIAL.search(' '.join(page.content[SECTIONS[3]] + page.content[SECTIONS[6]])):
        review.append('verify register scope and completion language')
    return dict(errors=sorted(set(errors)), review=review, dynamic=sorted(set(dynamic)),
                direct_links=len(sources), segment_links=sum('#' in s for s in sources),
                headings=page.headings)


def main():
    paths = {t[0] for _, href in read('concepts.html').links
             if (t := local('concepts.html', href)) and re.fullmatch('study/[^/]+/index.html', t[0])}
    pages = {}
    for path in sorted(paths):
        if (ROOT / path).is_file():
            pages[path] = inspect(path, read(path))
        else:
            pages[path] = dict(errors=['missing landing page'], review=[], dynamic=[])
    totals = {k: sum(bool(row[k]) for row in pages.values()) for k in ('errors','review','dynamic')}
    print('Quality pages', len(paths), totals)
    for path, row in pages.items():
        if row['errors'] or row['review']:
            print('Check', path, row['errors'][:3], row['review'])
    report = dict(revision=os.getenv('GITHUB_SHA'), pages=pages, page_counts=totals,
                  scope='Indexed concept landing pages. Static HTML only. No textual validation.')
    Path('concept-quality.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    if not PILOTS <= paths or totals['errors']:
        raise SystemExit('Indexed structure or local links need repair')
    from check_concept_reader_structure import main as reader_structure_main
    if reader_structure_main():
        raise SystemExit('Concept reader chapter order needs repair')


if __name__ == '__main__':
    main()
