#!/usr/bin/env python3
"""Build the linked primary-source index without copying canonical text.

``render_index`` also accepts a planned HTML overlay. Page creation can therefore
validate its exact future index before writing any public files. Importing this
module has no filesystem side effects.
"""
import json
import re
from html import unescape
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
ROOT = Path(__file__).resolve().parents[1]
PAT = re.compile(r"^(?:dn|mn|sn|an|snp|dhp|ud|iti|kp|thag|thig|da|ma|sa|ea|t|up|sa-2\.)\d+(?:[.\-–]\d+[a-z]?)*[a-z]?$", re.I)
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.hrefs = []
    def handle_starttag(self, tag, attrs):
        if tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.append(href)
def build_index(root=ROOT, overrides=None):
    """Return the existing public link index with optional planned HTML files.

    Overlay keys are canonical repository-relative HTML paths. Source folders
    beginning with an underscore are excluded, matching their unpublished role;
    in particular, a page request must never enter public source search.
    """
    root = Path(root).resolve()
    overrides = dict(overrides or {})
    for path, content in overrides.items():
        parts = path.split('/') if isinstance(path, str) else []
        if (not parts or any(part in ('', '.', '..') for part in parts)
                or '\\' in path or not path.endswith('.html')
                or not isinstance(content, str)):
            raise ValueError('Invalid planned HTML path or content: ' + str(path))
        if not (root / path).resolve().is_relative_to(root):
            raise ValueError('Planned HTML resolves outside the repository: ' + path)
    refs = {}
    register = json.loads((root / 'assets/similes/register.json').read_text(encoding='utf-8'))
    archived_similes = {f"similes/{m['id']}.html" for m in register['motifs'] if m.get('selection', {}).get('status') == 'archive'}
    paths = {file.relative_to(root).as_posix() for file in root.rglob('*.html')}
    paths.update(overrides)
    # Match the previous pathlib ordering, including prefix-related folders.
    for path in sorted(paths, key=lambda value: Path(value).parts):
        if any(part.startswith('_') for part in path.split('/')):
            continue
        if path in archived_similes:
            continue
        if path.startswith('concepts/') or 'article-preview' in path or path in ('dhammapada-study.html', 'dhammapada-vocabulary.html'):
            continue
        file = root / path
        if not file.resolve().is_relative_to(root):
            raise ValueError('Source HTML resolves outside the repository: ' + path)
        content = overrides[path] if path in overrides else file.read_text(encoding='utf-8')
        # A long-form view reuses the already indexed canonical research source.
        # Its evidence must first be recorded in that archive; do not rank duplicates.
        if re.search(r'<meta name="ebs-derived-concept-view" content="(?:article|research|sources)">', content):
            continue
        if not re.search(r'<header\b', content, re.I):
            continue
        title = re.search(r'<title>(.*?)</title>', content, re.I | re.S)
        title = re.split(r'\s[—–|]\s', unescape(title.group(1)).strip() if title else path)[0]
        parser = Links()
        parser.feed(content)
        for href in parser.hrefs:
            url = urlsplit(href)
            if url.scheme != 'https':
                continue
            if url.netloc == 'suttacentral.net':
                uid = url.path.lstrip('/').split('/')[0].lower()
            elif url.netloc == 'canon.pragmaticdharma.org' and url.path.startswith('/t/'):
                uid = url.path[3:].split('/')[0].lower()
            elif (path == 'texts/an6.62.html' and url.netloc == 'dhammatalks.net'
                  and url.path in ('/suttacentral/sc2016/sc/lzh/ma112.html', '/suttacentral/sc2016/sc/lzh/t58.html')):
                # Exact reviewed Chinese edition locators in the AN 6.62 study.
                uid = Path(url.path).stem
            else:
                continue
            if not PAT.fullmatch(uid):
                continue
            record = refs.setdefault(uid, {'id': uid, 'url': href.split('#')[0], 'pages': []})
            if not any(p[0] == '/' + path for p in record['pages']):
                # Preserve the existing reviewed companion mappings and ranking.
                if path == f'texts/{uid}.html' or (uid == 'sn36.8' and path == 'texts/sn36.7.html') or (uid == 'ma133' and path == 'texts/mn56.html') or (uid in ('da21', 't21') and path == 'texts/dn1.html') or (uid in ('da27', 't22', 'ea43.7') and path == 'texts/dn2.html') or (uid in ('da20', 't20') and path == 'texts/dn3.html') or (uid == 'da22' and path == 'texts/dn4.html') or (uid in ('ma112', 't58') and path == 'texts/an6.62.html'):
                    record['pages'].insert(0, ['/' + path, title])
                    del record['pages'][4:]
                elif len(record['pages']) < 4:
                    record['pages'].append(['/' + path, title])
            if 'suttacentral.net' not in record['url'] and url.netloc == 'suttacentral.net':
                record['url'] = href.split('#')[0]
    return sorted(refs.values(), key=lambda record: record['id'])


def render_index(root=ROOT, overrides=None):
    return json.dumps(build_index(root, overrides), ensure_ascii=False, separators=(',', ':')) + '\n'


def main():
    rendered = render_index()
    (ROOT / 'assets/search-references.json').write_text(rendered, encoding='utf-8')
    print(f'Indexed {len(json.loads(rendered))} cited source IDs')


if __name__ == '__main__':
    main()
