"""Trace four Nikāyas to SF, SHT-sutta, D and UP. Export references only."""
from collections import Counter
import json
from pathlib import Path
import re

from witness_audit import Body, count, inspect


def relations(index):
    rows = set()
    for uid, edges in index.items():
        if not re.fullmatch(r'(?:(?:mn|dn)\d+|(?:sn|an)\d+\.\d+)(?:-\d+)?', uid):
            continue
        for a, kind, b in edges:
            first, last = a.partition('#')[0], b.partition('#')[0]
            if uid not in (first, last):
                raise ValueError('Unrelated index entry ' + uid)
            other = last if uid == first else first
            if re.fullmatch(r'sf\d+|sht-sutta\d+|d\d+|up\d+\.\d+', other):
                rows.add((uid[:2], uid, other, a, kind, b))
    return sorted(rows)


class Markers(Body):
    """Retain unique edition references followed by eligible letters in the paragraph."""
    def __init__(self, uid, lang):
        super().__init__(uid, lang)
        self.pending = []
        self.seen = Counter()
        self.valid = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        ident = a.get('id')
        if ident:
            self.seen[ident] += 1
        if tag in ('p', 'article'):
            self.pending.clear()
        if (self.active and self.paragraph and not self.skip and tag == 'a' and
                ident and 'ref' in a.get('class', '').split() and a.get('href') == '#'+ident):
            self.pending.append(ident)
        super().handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in ('p', 'article'):
            self.pending.clear()
        super().handle_endtag(tag)

    def handle_data(self, data):
        before = self.letters
        super().handle_data(data)
        if self.letters > before:
            self.valid.extend(self.pending)
            self.pending.clear()

    def references(self):
        if self.articles != [[self.uid, self.lang]] or self.letters < 8:
            return []
        return [key for key in self.valid if self.seen[key] == 1]


def locations(doc):
    for meta in doc['files']:
        path = Path(meta['path'])
        if path.suffix == '.html':
            parser = Markers(doc['uid'], doc['language'])
            parser.feed(path.read_text())
            parser.close()
            meta['references'] = parser.references()
            if parser.articles != [[doc['uid'], doc['language']]]:
                doc['status'] = 'identity-review'
        else:
            body = json.loads(path.read_text())
            meta['references'] = [key for key, value in body.items()
                                  if key.startswith(doc['uid']+':') and ':0.' not in key
                                  and count(value, doc['language'])]
    if doc['status'] != 'body-detected':
        for meta in doc['files']:
            meta.pop('references', None)


def main():
    source = json.loads(Path('parallel-index.json').read_text())
    mn = json.loads(Path('witness-audit.json').read_text())
    rows = relations(source['index'])
    if source['commit'] != mn['sc_data'] or sorted([*r[2:]] for r in rows if r[0]=='mn') != sorted(mn['edges']):
        raise ValueError('MN baseline mismatch')
    docs = {}
    for uid in sorted({r[2] for r in rows}):
        doc = mn['documents'].get(uid)
        if doc is None:
            doc = (dict(uid=uid, language='xct', status='collection-only', files=[])
                   if uid.startswith('up') else inspect(uid))
        if doc['status'] == 'body-detected':
            locations(doc)
        docs[uid] = doc
    totals = {}
    for section in ['dn', 'mn', 'sn', 'an', 'all']:
        subset = [r for r in rows if section in ('all', r[0])]
        ids = {r[2] for r in subset}
        detected = [docs[u] for u in sorted(ids) if docs[u]['status']=='body-detected']
        refs = [key for d in detected for f in d['files'] for key in f.get('references', [])]
        totals[section] = dict(relations=len(subset), pali_ids=len({r[1] for r in subset}),
            witnesses=len(ids), statuses=Counter(docs[u]['status'] for u in sorted(ids)),
            languages=Counter(d['language'] for d in detected), references=len(refs),
            located_documents=sum(any(f.get('references') for f in d['files']) for d in detected))
        print('Coverage', section, json.dumps(totals[section]))
    report = dict(sc_data=mn['sc_data'], bilara_data=mn['bilara_data'],
        scope='Directed catalogue candidates only. Grouped Pali IDs retained. Document markers are navigation aids, no passage alignment. UP collection only, see separate MN folio audit. SHT unresolved.',
        columns=['nikaya','pali_uid','witness','source','relation','target'],
        edges=rows, documents=docs, totals=totals,
        up_collection='sc-data/html_text/xct/sutta/up.html')
    Path('nikaya-witnesses.json').write_text(json.dumps(report, indent=2)+'\n')


if __name__ == '__main__':
    main()
