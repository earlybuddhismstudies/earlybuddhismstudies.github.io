"""Compare explicitly marked single-segment quotations. Export locations, never source text."""
from collections import Counter
import html
import json
from pathlib import Path
import re
import sqlite3
import sys
import unicodedata
from urllib.parse import unquote, urlsplit

from check_concept_quality import ROOT

REF = re.compile(r'\b((?:dn|mn|sn|an|dhp|snp|kp|iti|ud|thag|thig)\s*\d[\d.-]*:\d[\d.]*[a-z]?)\b', re.I)
PARA = re.compile(r'<p\b[^>]*\bclass=["\']pali["\'][^>]*>(.*?)</p>', re.S | re.I)
LINK = re.compile(r'<a\b[^>]*\bhref=["\']([^"\']+)["\'][^>]*>(.*?)</a>', re.S | re.I)
FIG = re.compile(r'<figure\b[^>]*>(.*?)</figure>', re.S | re.I)


def plain(s):
    return html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'<br\s*/?>', ' ', s, flags=re.I))).strip()


def norm(s):
    return ' '.join(unicodedata.normalize('NFC', s).split())


def compare(text, source):
    if not source or not norm(source):
        return 'missing-source'
    if text.strip() == source.strip():
        return 'exact'
    a, b = norm(text), norm(source)
    if a == b:
        return 'spacing-or-unicode'
    if a.replace('ṃ', 'ṁ') == b.replace('ṃ', 'ṁ'):
        return 'niggahita'
    if re.findall(r'…|\.{3}', a) != re.findall(r'…|\.{3}', b):
        return 'ellipsis-review'
    if re.findall(r'\w+', a.casefold()) == re.findall(r'\w+', b.casefold()):
        return 'case-or-punctuation'
    if a and a in b:
        return 'excerpt-review'
    return 'wording-review'


def label(s):
    matches = REF.findall(plain(s))
    if len(matches) == 1:
        return re.sub(r'\s+', '', matches[0].lower())


def linked(s):
    links = LINK.findall(s)
    if len(links) != 1:
        return None, None
    href, shown = links[0]
    u = urlsplit(html.unescape(href))
    uid, _, edition = u.path.strip('/').partition('/')
    ref = uid + ':' + unquote(u.fragment)
    if u.hostname == 'suttacentral.net' and edition in ('', 'pli/ms') and REF.fullmatch(ref):
        return ref, label(shown)
    return None, None


def quotations(page):
    for m in PARA.finditer(page):
        body = m[1]
        before = page[max(0, m.start()-600):m.start()]
        after = page[m.end():m.end()+3000]
        inline = re.match(r'\s*<small>([^<]+)</small>', body)
        preceding = re.search(r'<(label|summary)>([^<]*(?:<a\b[^>]*>[^<]*</a>[^<]*)?)</\1>\s*$', before)
        following = re.match(r'\s*(?:<label>[^<]*</label>\s*)?<p>[^<]*</p>\s*(?:<small>|<p>)?\s*(<a\b[^>]*>[^<]*</a>)', after)
        ref = shown = None
        if inline:
            ref = label(inline[1])
            body = body[inline.end():]
        elif preceding and preceding[1] == 'summary':
            ref, shown = linked(preceding[2])
        else:
            if preceding and 'pāli' in plain(preceding[2]).lower():
                ref = label(preceding[2])
            if following:
                dest, visible = linked(following[1])
                if dest and (ref or '<small>' in following[0]):
                    shown = ref if ref and ref != dest else visible
                    ref = dest
        yield m.start(), ref, shown, plain(body)
    for m in FIG.finditer(page):
        blocks = re.findall(r'<blockquote\b[^>]*lang=["\']pi["\'][^>]*>(.*?)</blockquote>', m[1], re.S)
        if len(blocks) == 1 and not PARA.search(blocks[0]):
            ref, shown = linked(m[1])
            yield m.start(), ref, shown, plain(blocks[0])


def audit(db, inventory):
    meta = dict(db.execute('SELECT * FROM metadata'))
    if meta['commit'] != inventory['corpus']['commit']:
        raise ValueError('Corpus revision mismatch')
    totals = Counter()
    rows = []
    for path in sorted(inventory['pages']):
        page = (ROOT / path).read_text(encoding='utf-8')
        for offset, ref, shown, text in quotations(page):
            source = db.execute("SELECT original FROM segments WHERE ref=? AND scope='core'", (ref,)).fetchone() if ref else None
            status = compare(text, source[0] if source else None) if ref else 'unpaired'
            row = dict(path=path, offset=offset, ref=ref, status=status)
            if shown and shown != ref:
                row['label_conflict'] = shown
            totals[status] += 1
            rows.append(row)
    conflicts = sum('label_conflict' in row for row in rows)
    print('Quote audit', len(rows), dict(totals), 'conflicting labels', conflicts)
    report = dict(revision=inventory['revision'], corpus=meta, totals=totals, conflicts=conflicts,
                  scope='Marked Pali paragraphs and single Pali blockquote figures. Review flags are not emendations.',
                  rows=rows)
    Path('concept-quotes.json').write_text(json.dumps(report, indent=1) + '\n')
    if not totals['exact']:
        raise ValueError('No paired quotations')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        audit(db, json.loads(Path('concept-sources.json').read_text()))
