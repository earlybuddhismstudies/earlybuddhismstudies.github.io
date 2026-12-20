"""Compare explicitly marked quotations and explicit ranges. Export locations, never source text."""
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

REF = re.compile(r'\b((?:dn|mn|sn|an|dhp|snp|kp|iti|ud|thag|thig)\s*\d[\d.-]*:\d[\d.-]*[a-z]?)\b', re.I)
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
        ref = re.sub(r'\s+', '', matches[0].lower())
        tail = plain(s).split(matches[0], 1)[1]
        span = re.match(r'–(\d+(?:\.\d+)*)(?:–\1)?(?![\d.–])', tail)
        return ref + '–' + span[1] if span else ref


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


def source_text(db, ref):
    start, _, end = ref.partition('–')
    uid, anchor = start.split(':')
    if not end:
        row = db.execute("SELECT original FROM segments WHERE ref=? AND scope='core'", (ref,)).fetchone()
        return row[0] if row else None
    if uid.startswith('snp') and anchor.isdigit() and end.isdigit():
        # A verse label can stand for several lines. Require every verse.
        if not 0 <= int(end) - int(anchor) < 100:
            return None
        lines = []
        for verse in range(int(anchor), int(end) + 1):
            prefix = f'{uid}:{verse}.'
            parts = db.execute("SELECT ref,original FROM segments WHERE scope='core' AND ref>=? AND ref<? ORDER BY id",
                               (prefix, prefix[:-1] + '/')).fetchall()
            if not parts or parts[0][0] != prefix + '1':
                return None
            lines.extend(v.strip() for _, v in parts)
        return ' '.join(lines)
    if '.' in anchor and '.' not in end:
        end = anchor.rsplit('.', 1)[0] + '.' + end
    stop = uid + ':' + end
    rows = db.execute("""SELECT ref,original FROM segments WHERE scope='core'
        AND id BETWEEN (SELECT id FROM segments WHERE ref=?) AND (SELECT id FROM segments WHERE ref=?)
        ORDER BY id LIMIT 301""", (start, stop)).fetchall()
    if not rows or rows[-1][0] != stop or any(not r.startswith(uid + ':') for r, _ in rows):
        return None
    return ' '.join(s.strip() for _, s in rows)


def quotations(page):
    for m in PARA.finditer(page):
        body = m[1]
        before = page[max(0, m.start()-600):m.start()]
        after = page[m.end():m.end()+3000]
        inline = re.match(r'\s*<small>([^<]+)</small>', body)
        preceding = re.search(r'<(label|summary)>([^<]*(?:<a\b[^>]*>[^<]*</a>[^<]*)?)</\1>\s*$', before)
        following = re.match(r'\s*(?:<label>[^<]*</label>\s*)?<p>[^<]*</p>\s*(?:<small>|<p>)?\s*(<a\b[^>]*>[^<]*</a>)\s*</(?:small|p)>', after)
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
                    if ref and ref.split('–')[0] != dest:
                        shown = dest
                    else:
                        shown = visible
                        ref = ref or dest
        yield m.start(), ref, shown, plain(body)
    for m in FIG.finditer(page):
        blocks = re.findall(r'<blockquote\b[^>]*lang=["\']pi["\'][^>]*>(.*?)</blockquote>', m[1], re.S)
        if len(blocks) == 1 and not PARA.search(blocks[0]):
            ref, shown = linked(m[1])
            if ref and shown and shown.startswith(ref + '–'):
                ref = shown
            yield m.start(), ref, shown, plain(blocks[0])


def triage(db, page, offset, text):
    """Classify previously unpaired blocks without guessing a source from wording alone."""
    prefix = page[max(0, offset - 400):offset]
    before = re.search(r'<label>([^<]*)</label>\s*
    meta = dict(db.execute('SELECT * FROM metadata'))
    if meta['commit'] != inventory['corpus']['commit']:
        raise ValueError('Corpus revision mismatch')
    totals = Counter()
    rows = []
    for path in sorted(inventory['pages']):
        page = (ROOT / path).read_text(encoding='utf-8')
        for offset, ref, shown, text in quotations(page):
            source = source_text(db, ref) if ref else None
            status = compare(text, source) if ref else 'unpaired'
            if status == 'missing-source' and '–' in ref:
                status = 'range-review'
            row = dict(path=path, offset=offset, ref=ref, status=status)
            if status == 'unpaired':
                row.update(triage(db, page, offset, text))
                status = row['status']
            if shown and shown != ref and shown.split('–')[0] != ref.split('–')[0] and not ref.startswith(shown + '.'):
                row['label_conflict'] = shown
            totals[status] += 1
            rows.append(row)
    conflicts = sum('label_conflict' in row for row in rows)
    print('Quote audit', len(rows), dict(totals), 'conflicting labels', conflicts)
    outside = Counter(re.match(r'[a-z-]+', row['ref'])[0] for row in rows if row['status']=='outside-core')
    report = dict(outside_collections=outside, revision=inventory['revision'], corpus=meta, totals=totals, conflicts=conflicts,
                  scope='Marked Pali paragraphs and single Pali blockquote figures. Review flags are not emendations.',
                  rows=rows)
    Path('concept-quotes.json').write_text(json.dumps(report, indent=1) + '\n')
    if conflicts or totals['missing-source']:
        raise ValueError('Check conflicting citation labels or missing source segments')
    if not totals['exact']:
        raise ValueError('No paired quotations')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        audit(db, json.loads(Path('concept-sources.json').read_text()))
, prefix)
    label_text = before[1] if before else ''
    block = page[offset:offset+16000]
    inline = re.match(r'<p\b[^>]*>\s*<small>([^<]+)</small>', block)
    if inline:
        label_text = inline[1]
    explicit = re.search(r'\b([a-z][a-z-]*\d[\w.-]*:[\d.-]+[a-z]?)\b', label_text, re.I)
    if explicit:
        ref = explicit[1].lower()
        if ref.startswith('pli-tv-'):
            return dict(status='vinaya-outside-index', ref=ref)
        scope = db.execute('SELECT scope FROM segments WHERE ref=?', (ref,)).fetchone()
        if scope and scope[0] == 'scope-review':
            return dict(status='outside-core', ref=ref)
    dhp = re.fullmatch(r'PĀLI · Bilara root text · Dhp (\d+)', label_text, re.I)
    if dhp:
        uid = 'dhp' + dhp[1]
        rows = db.execute("SELECT ref,original FROM segments WHERE ref>=? AND ref<? AND scope='core' ORDER BY id",
                          (uid + ':', uid + ';')).fetchall()
        verse = [(k, v) for k, v in rows if re.fullmatch(r'[1-9]\d*', k.split(':')[1])]
        if verse and norm(' '.join(t for _, t in verse)) == norm(text):
            return dict(status='verse-match', refs=[k for k, _ in verse])
    if block.startswith('<figure'):
        area = block.split('</figure>', 1)[0]
    else:
        area = re.split(r'</article>|</details>|<figure\b|<p\b[^>]*class=["\']pali["\']|<h[1-6]\b',
                        block[1:], maxsplit=1)[0]
    candidates = set()
    for link in LINK.finditer(area):
        ref, shown = linked(link[0])
        if not ref:
            continue
        if shown and shown.startswith(ref + '–'):
            ref = shown
        candidates.add(ref)
    matches = []
    for ref in sorted(candidates):
        source = source_text(db, ref)
        if source and norm(text) and norm(source) == norm(text):
            matches.append(ref)
    if matches:
        return dict(status='linked-match' if len(matches) == 1 else 'multiple-matches', refs=matches)
    if 'selected phrase' in label_text.lower():
        return dict(status='phrase-review', candidates=sorted(candidates))
    if candidates:
        return dict(status='linked-review', candidates=sorted(candidates))
    return dict(status='unresolved')


def audit(db, inventory):
    meta = dict(db.execute('SELECT * FROM metadata'))
    if meta['commit'] != inventory['corpus']['commit']:
        raise ValueError('Corpus revision mismatch')
    totals = Counter()
    rows = []
    for path in sorted(inventory['pages']):
        page = (ROOT / path).read_text(encoding='utf-8')
        for offset, ref, shown, text in quotations(page):
            source = source_text(db, ref) if ref else None
            status = compare(text, source) if ref else 'unpaired'
            if status == 'missing-source' and '–' in ref:
                status = 'range-review'
            row = dict(path=path, offset=offset, ref=ref, status=status)
            if shown and shown != ref and shown.split('–')[0] != ref.split('–')[0] and not ref.startswith(shown + '.'):
                row['label_conflict'] = shown
            totals[status] += 1
            rows.append(row)
    conflicts = sum('label_conflict' in row for row in rows)
    print('Quote audit', len(rows), dict(totals), 'conflicting labels', conflicts)
    report = dict(revision=inventory['revision'], corpus=meta, totals=totals, conflicts=conflicts,
                  scope='Marked Pali paragraphs and single Pali blockquote figures. Review flags are not emendations.',
                  rows=rows)
    Path('concept-quotes.json').write_text(json.dumps(report, indent=1) + '\n')
    if conflicts or totals['missing-source']:
        raise ValueError('Check conflicting citation labels or missing source segments')
    if not totals['exact']:
        raise ValueError('No paired quotations')


if __name__ == '__main__':
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        audit(db, json.loads(Path('concept-sources.json').read_text()))
