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
        documents=docs, totals=totals)
    Path('witness-audit.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
