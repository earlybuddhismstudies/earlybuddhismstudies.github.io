"""Separate bibliographic evidence from text identity and passage alignment."""
from collections import defaultdict
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path
import re
import unicodedata

from nikaya_witnesses import Markers


def title(value):
    value = unicodedata.normalize('NFC', ' '.join(value.split()))
    return re.sub(r' \(\d+(?:st|nd|rd|th)\)$', '', value).removesuffix('sūtra')


def name_uid(key):
    return key.split('.', 1)[1]


def names(kind):
    path = Path(f'bilara-data/root/misc/site/name/sutta/{kind}-name_root-misc-site.json')
    result = {}
    for key, value in json.loads(path.read_text()).items():
        uid = name_uid(key)
        if uid in result:
            raise ValueError('Duplicate name key '+uid)
        result[uid] = value
    return result


class Heading(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.active = False

    def handle_starttag(self, tag, attrs):
        if tag == 'h1':
            self.active = True
            self.parts.append([])

    def handle_endtag(self, tag):
        if tag == 'h1':
            self.active = False

    def handle_data(self, data):
        if self.active:
            self.parts[-1].append(data)


def examine(uid, internal, html, catalogue):
    heading = Heading()
    heading.feed(html)
    heading.close()
    raw = ''.join(heading.parts[0]).strip() if len(heading.parts) == 1 else ''
    key = title(raw)
    matches = sorted(k for k, v in catalogue.items() if key and title(v) == key)
    body = Markers(internal, 'san')
    body.feed(html)
    body.close()
    if body.articles != [[internal, 'san']]:
        raise ValueError('Unexpected article '+uid)
    refs = body.references()
    return dict(internal_id=internal, heading=raw, filename_title=catalogue.get(uid),
                internal_title=catalogue.get(internal), title_candidates=matches,
                filename_match=uid in matches, internal_match=internal in matches,
                reference_count=len(refs), first_reference=refs[0] if refs else None,
                last_reference=refs[-1] if refs else None, status='identity-review')


def volumes(tree):
    result = {}
    for group in tree['sht']:
        for volume, members in group.items():
            for uid in members:
                if uid in result:
                    raise ValueError('Ambiguous volume '+uid)
                result[uid] = volume
    return result


def inventory():
    paths = defaultdict(list)
    for repo in ('sc-data', 'bilara-data'):
        for path in Path(repo+'.paths').read_text().splitlines():
            match = re.fullmatch(r'(sf\d+|sht-sutta\d+)(?:_root-san[^/]*)?\.(?:json|html|xml)',
                                 path.rsplit('/', 1)[-1])
            if match:
                paths[match[1]].append(repo+'/'+path)
    return paths


def split_files(files):
    html, = [f for f in files if f['path'].endswith('.html')]
    return html, [f for f in files if f != html]


def main():
    audit = json.loads(Path('nikaya-witnesses.json').read_text())
    sf, sht = names('sf'), names('sht')
    tree = volumes(json.loads(Path('sc-data/structure/tree/sutta/sht-tree.json').read_text()))
    paths = inventory()
    conflicts, missing = {}, {}
    for uid, doc in audit['documents'].items():
        if doc['language'] != 'san':
            continue
        if doc['status'] == 'identity-review':
            meta, companions = split_files(doc['files'])
            raw = Path(meta['path']).read_bytes()
            if hashlib.sha256(raw).hexdigest() != meta['sha256']:
                raise ValueError('Changed source '+uid)
            row = examine(uid, meta['articles'][0][0], raw.decode(), sf)
            row.update(path=meta['path'], sha256=meta['sha256'], separate_files=companions)
            conflicts[uid] = row
        elif doc['status'] == 'unresolved':
            vol = tree.get(uid)
            missing[uid] = dict(catalogue_title=(sf if uid.startswith('sf') else sht).get(uid),
                                volume=vol, edition=sht.get(vol), path_candidates=paths.get(uid, []))
    for uid, row in missing.items():
        row['other_files_with_this_article_id'] = sorted(
            key for key, item in conflicts.items() if item['internal_id'] == uid)
    totals = dict(conflicts=len(conflicts), filename_matches=sum(x['filename_match'] for x in conflicts.values()),
        internal_matches=sum(x['internal_match'] for x in conflicts.values()),
        unique_matches=sum(x['filename_match'] and len(x['title_candidates']) == 1 for x in conflicts.values()),
        with_references=sum(bool(x['reference_count']) for x in conflicts.values()),
        unresolved=len(missing), located_volumes=sum(bool(x['edition']) for x in missing.values()),
        named=sum(bool(x['catalogue_title']) for x in missing.values()),
        path_hits=sum(bool(x['path_candidates']) for x in missing.values()),
        id_collisions=sum(bool(x['other_files_with_this_article_id']) for x in missing.values()))
    report = dict(sc_data=audit['sc_data'], bilara_data=audit['bilara_data'], totals=totals,
                  scope='Catalogue review only. No reassignment or verified readings.',
                  conflicts=conflicts, unresolved=missing,
                  edges=[r for r in audit['edges'] if r[2] in conflicts or r[2] in missing])
    print('Sanskrit review', totals)
    Path('sanskrit-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')


if __name__ == '__main__':
    main()
