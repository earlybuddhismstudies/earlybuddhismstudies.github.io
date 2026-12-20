"""Audit MN candidate document availability. Never export text or infer alignment."""
import hashlib
import json
import re
import subprocess
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path


class Body(HTMLParser):
    def __init__(self, uid, lang):
        super().__init__()
        self.uid, self.lang = uid, lang
        self.active = self.paragraph = False
        self.skip = []
        self.letters = 0
        self.markers = set()
        self.articles = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'article':
            self.articles.append([a.get('id'), a.get('lang')])
            self.active = a.get('id') == self.uid and a.get('lang') == self.lang
        if not self.active:
            return
        if a.get('id'):
            self.markers.add(a['id'])
        if tag in ('header', 'aside', 'nav', 'footer', 'a', 'script', 'style') or (
                tag == 'span' and set(a.get('class', '').split()) & {'note', 'ref', 'supplied', 'add'}):
            self.skip.append(tag)
        if tag == 'p':
            self.paragraph = True

    def handle_endtag(self, tag):
        if self.skip and self.skip[-1] == tag:
            self.skip.pop()
        if tag == 'p':
            self.paragraph = False
        if tag == 'article':
            self.active = self.paragraph = False
            self.skip.clear()

    def handle_data(self, data):
        if self.active and self.paragraph and not self.skip:
            self.letters += count(data, self.lang)


def count(data, lang):
    pattern = r'[\u0f40-\u0f6c]' if lang == 'xct' else r'[a-zA-Zāīūṛṝḷṃṁḥṅñṭḍṇśṣ]'
    return len(re.findall(pattern, data))


def inspect(uid):
    family = re.match('[a-z]+', uid)[0]
    lang = 'san' if family in ('sf', 'sht') else 'xct'
    result = dict(uid=uid, language=lang, status='unresolved', files=[])
    if family == 'sht':
        return result
    paths = [Path(f'sc-data/html_text/{lang}/sutta/{family}/{uid}.html')]
    if family == 'up':
        paths = [Path('sc-data/html_text/xct/sutta/up.html')]
    if family == 'sf':
        paths.append(Path(f'bilara-data/root/san/sutta/sf/{uid}_root-san.json'))
    for path in paths:
        if not path.is_file():
            continue
        data = path.read_bytes()
        meta = dict(path=str(path), sha256=hashlib.sha256(data).hexdigest())
        result['files'].append(meta)
        if path.suffix == '.html':
            body = Body('up' if family == 'up' else uid, lang)
            body.feed(data.decode())
            body.close()
            if family == 'up':
                meta['exact_id'] = uid in body.markers
                result['status'] = 'collection-only'
                continue
            meta['articles'] = body.articles
            if body.articles != [[uid, lang]]:
                result['status'] = 'identity-review'
                continue
            letters = body.letters
        else:
            letters = sum(count(v, lang) for k, v in json.loads(data).items()
                          if k.startswith(uid + ':') and not k.startswith(uid + ':0.'))
        meta['letter_count'] = letters
        if letters >= 8:
            result['status'] = 'body-detected'
    return result


# Anālayo, A Comparative Study of the Majjhima-nikāya, printed pages.
# Candidate joins through a specific MN edge, never through UP numbering alone.
JU = {
    'up1.005': ('mn44', 276, '6b2', '11a5'),
    'up1.032': ('mn115', 645, '28b2', '33b4'),
    'up1.041': ('mn140', 797, '34b6', '43a3'),
    'up2.033': ('mn129', 741, '66b5', '67b6'),
    'up2.050': ('mn83', 466, '76b2', '77b4'),
    'up2.069': ('mn2', 28, '91b5', '94b4'),
    'up3.057': ('mn72', 389, '156b7', '158b4'),
    'up3.059': ('mn148', 838, '159a4', '161a6'),
    'up3.101': ('mn49', 296, '188b6', '189a7'),
    'up4.096': ('mn56', 323, '246a5', None),
    'up4.103': ('mn142', 811, '254a1', '257a6'),
    'up5.003': ('mn136', 775, '262b1', '268a6'),
}


def folios(html):
    article, = re.findall(r"<article id='up' lang='xct'>(.*?)</article>", html, re.S)
    pages = {}
    for match in re.finditer(r"<p><a class='acip-vp' id='acip-vp146\.(\d+[AB])'[^>]*></a>(.*?)</p>", article, re.S):
        key = match[1].lower()
        if key in pages:
            raise ValueError('Duplicate folio ' + key)
        pages[key] = match[2].split('<br>')
    return pages


def locate(pages, start, end):
    def index(ref):
        if not re.fullmatch(r'[1-9]\d*[ab][1-7]', ref):
            raise ValueError(ref)
        return (2 * int(ref[:-2]) + int(ref[-2] == 'b')) * 7 + int(ref[-1]) - 1

    first, last = index(start), index(end or start)
    if first > last:
        raise ValueError('Reversed range')
    keys = list(pages)
    previous = None
    for i in range(first, last + 1):
        side, line = divmod(i, 7)
        key = str(side // 2) + 'ab'[side % 2]
        if previous and key != previous and keys.index(key) != keys.index(previous) + 1:
            raise ValueError('Nonconsecutive folio ' + key)
        rows = pages.get(key, [])
        if len(rows) != 7 or not count(re.sub('<[^>]*>', '', rows[line]), 'xct'):
            raise ValueError(f'Check {key} line {line + 1}, rows={len(rows)}')
        previous = key
    return dict(start=start, end=end, lines_checked=last-first+1,
                anchors=['acip-vp146.' + ref[:-1].upper() for ref in (start, end) if ref],
                status='range-candidate' if end else 'start-only')


def translation_check(uid, mn, cues, english):
    """Check editorial review inputs. Never promote a translation to a Tibetan reading."""
    path = Path(f'sc-data/html_text/en/xct/sutta/up/{uid}.html')
    raw = path.read_bytes()
    body = Body(uid, 'en')
    body.feed(raw.decode())
    body.close()
    if body.articles != [[uid, 'en']] or 'sc1' not in body.markers:
        raise ValueError('Translation identity mismatch ' + uid)
    if english not in raw.decode().split("id='sc1'", 1)[1].split('</p>', 1)[0]:
        raise ValueError('Recheck translation ' + uid)
    root = Path(f'bilara-data/root/pli/ms/sutta/mn/{mn}_root-pli-ms.json')
    segments = json.loads(root.read_bytes())
    for segment, cue in cues.items():
        if cue not in segments[mn + ':' + segment]:
            raise ValueError('Recheck ' + mn + ':' + segment)
    return dict(translation=str(path), translation_sha256=hashlib.sha256(raw).hexdigest(),
                language='en', translation_anchor='sc1', pali_segments=[mn + ':' + s for s in cues])


def review_link(uid, mn, pages):
    if (uid, mn) == ('up3.064', 'mn43'):
        return dict(**locate(pages, '165a4', None), volume='D 4094 ju', analayo_page=271,
                    pali_reference='MN I 293,22')
    if (uid, mn) == ('up8.029', 'mn22'):
        return dict(status='other-volume', volume='D 4094 nyu', analayo_page=152,
                    candidate='74b6', pali_reference='MN I 134,30')
    if (uid, mn) == ('up9.008', 'mn43'):
        return dict(status='ambiguous', volume='D 4094 nyu', candidates=[
            dict(folio='95a3', analayo_page=269), dict(folio='81a3', analayo_page=270)])
    if (uid, mn) == ('up4.081', 'mn15'):
        return dict(status='identity-conflict', analayo_page=124,
                    **translation_check(uid, mn, {'1.6': 'mahāmoggallāno', '2.2': 'dubbaco'},
                                        'actions that have been done and accumulated'))
    if (uid, mn) == ('up6.005', 'mn35#9.1'):
        return dict(status='translation-only', comparison='mn35:9.6-9.7',
                    **translation_check(uid, 'mn35', {'9.1': 'saccako', '9.6': 'aniccaṁ',
                                                      '9.7': 'anattā'}, 'bodily form is impermanent'))
    return {}


def up_locations(edges):
    pages = folios(Path('sc-data/html_text/xct/sutta/up.html').read_text())
    out = {}
    for uid, mn, kind, target in sorted(edges):
        if not uid.startswith('up') or not mn.startswith('mn'):
            continue
        row = dict(relation=kind, status='unmapped')
        if uid in JU and mn == JU[uid][0] and target == uid:
            _, page, start, end = JU[uid]
            row.update(locate(pages, start, end), analayo_page=page, volume='D 4094 ju')
        elif (uid, mn) in {('up6.080', 'mn117'), ('up7.006', 'mn109')}:
            row.update(status='other-volume', volume='D 4094 nyu',
                       analayo_page=657 if mn == 'mn117' else 630)
        elif target == uid:
            row.update(review_link(uid, mn, pages))
        out.setdefault(uid, {})[mn] = row
    if sum('start' in row for group in out.values() for row in group.values()) != len(JU) + 1:
        raise ValueError('Check MN to UP catalogue links')
    if out['up4.081']['mn15']['status'] != 'identity-conflict' or out['up6.005']['mn35#9.1']['status'] != 'translation-only':
        raise ValueError('Review translation classifications')
    print('UP locations', len(out), dict(Counter(row['status'] for group in out.values() for row in group.values())))
    return out


def main():
    source = json.loads(Path('parallel-index.json').read_text())
    edges = set()
    for mn, rows in source['index'].items():
        if not re.fullmatch(r'mn\d+', mn):
            continue
        for a, kind, b in rows:
            other = b if a.split('#')[0] == mn else a
            uid = other.split('#')[0]
            if re.fullmatch(r'sf\d+|d\d+|up\d+\.\d+|sht-sutta\d+', uid):
                edges.add((uid, a, kind, b))
    docs = {uid: inspect(uid) for uid in sorted({e[0] for e in edges})}
    for uid in ('sf172', 'd290', 'd291'):
        if docs[uid]['status'] != 'body-detected':
            raise ValueError(uid)
    if docs['up4.096']['status'] != 'collection-only':
        raise ValueError('Check UP collection')
    for uid in ('sf81', 'sf259', 'sf279'):
        if docs[uid]['status'] != 'identity-review':
            raise ValueError('Recheck changed catalogue identity ' + uid)
    totals = Counter(d['status'] for d in docs.values())
    print('Witness totals', len(docs), len(edges), dict(totals))
    print('Detected', [u for u, d in docs.items() if d['status'] == 'body-detected'])
    print('UP exact ids', sum(f.get('exact_id', False) for d in docs.values() for f in d['files']))
    report = dict(sc_data=source['commit'], bilara_data=subprocess.check_output(
        ['git', '-C', 'bilara-data', 'rev-parse', 'HEAD'], text=True).strip(),
        scope='MN directed catalogue candidates only. SHT unresolved by design. No passage verification.',
        columns=['witness', 'source', 'relation', 'target'], edges=sorted(edges),
        documents=docs, totals=totals, up_locations=up_locations(edges))
    Path('witness-audit.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
