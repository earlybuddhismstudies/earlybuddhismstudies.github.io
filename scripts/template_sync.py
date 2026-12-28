"""Apply approved presentation wiring without rewriting a study.

Only explicitly recognised resource tags and template metadata may change.
Everything else is compared byte for byte before any source file is written.
The report describes template connection, never research completeness.
"""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
import difflib
import hashlib
from html import escape
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import subprocess
import tempfile
from urllib.parse import unquote, urljoin, urlsplit


ROOT = Path(__file__).resolve().parents[1]
RULES_PATH = 'scripts/template-rules.json'
PAGE_PATTERN = r'study/[a-z0-9-]+/index\.html'
META_NAMES = {'ebs-template', 'ebs-template-version'}
NAV = '/assets/site-navigation.js'
LAYOUT = '/assets/concept-article-layout.js'
ARTICLE_CSS = '/assets/concept-article.css'
MAGAZINE_CSS = '/assets/concept-magazine.css'
AUXILIARY_SCRIPTS = {'/assets/site-breadcrumb.js', '/assets/study-concept-nav.js',
                     '/assets/study-pages-v3.js', '/assets/study-account.js'}
# Version existing shared styles in place; never introduce a page-specific style or
# change stylesheet order. This list also covers the approved pilot's own assets.
AUXILIARY_STYLES = {
    '/assets/analytical-models.css',
    '/assets/anapanasati-art-direction.css',
    '/assets/anapanasati-cards.css',
    '/assets/anapanasati-editorial.css',
    '/assets/anapanasati-magazine.css',
    '/assets/anapanasati-reading-tools.css',
    '/assets/anapanasati-visual-pilot.css',
    '/assets/branches-v1.css',
    '/assets/concepts-v2.css',
    '/assets/dictionary.css',
    '/assets/sequence-diagrams.css',
    '/assets/study-layout-v3.css',
    '/assets/study-sections.css',
    '/assets/style.css',
    '/assets/tetrad-tables.css',
    '/assets/text-studies.css',
}
MANAGED = {NAV, LAYOUT, ARTICLE_CSS, MAGAZINE_CSS} | AUXILIARY_SCRIPTS | AUXILIARY_STYLES
VOID_ELEMENTS = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
                 'link', 'meta', 'param', 'source', 'track', 'wbr'}
VERSION = re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]{0,100}')


@dataclass
class Tag:
    name: str
    attrs: list
    start: int
    end: int
    raw: str
    in_head: bool
    inert: bool = False
    parent: str | None = None
    content_start: int | None = None
    content_end: int | None = None

    @property
    def values(self):
        return dict(self.attrs)


class Document(HTMLParser):
    """Keep exact source positions; never serialize research HTML."""
    def __init__(self, value):
        super().__init__(convert_charrefs=False)
        self.value = value
        self.lines = [0]
        for line in value.splitlines(keepends=True):
            self.lines.append(self.lines[-1] + len(line))
        self.tags, self.ends, self.links = [], {}, []
        self.ids, self.classes = Counter(), set()
        self.in_head = False
        self.open_script = None
        self.open_elements = []
        self.feed(value)
        self.close()

    def source_offset(self):
        row, col = self.getpos()
        return self.lines[row - 1] + col

    def handle_starttag(self, name, attrs):
        inert = name in {'template', 'noscript'} or any(t in {'template', 'noscript'} for t in self.open_elements)
        if name == 'head' and not inert:
            self.in_head = True
        start = self.source_offset()
        raw = self.get_starttag_text()
        tag = Tag(name, attrs, start, start + len(raw), raw, self.in_head, inert,
                  self.open_elements[-1] if self.open_elements else None)
        self.tags.append(tag)
        if name not in VOID_ELEMENTS:
            self.open_elements.append(name)
        a = tag.values
        if not inert:
            self.classes.update((a.get('class') or '').split())
        if a.get('id') and not inert:
            self.ids[a['id']] += 1
        if name == 'a' and a.get('href') and not inert:
            self.links.append(a['href'])
        if name == 'script':
            tag.content_start = tag.end
            self.open_script = tag

    def handle_startendtag(self, name, attrs):
        self.handle_starttag(name, attrs)
        if name not in VOID_ELEMENTS and self.open_elements and self.open_elements[-1] == name:
            self.open_elements.pop()
        if name == 'script':
            # A self-closing script is not a valid external HTML script.
            self.open_script = None

    def handle_endtag(self, name):
        start = self.source_offset()
        inert = any(t in {'template', 'noscript'} for t in self.open_elements)
        if not inert:
            self.ends.setdefault(name, []).append(start)
        if name == 'head' and not inert:
            self.in_head = False
        if name == 'script' and self.open_script:
            self.open_script.content_end = start
            end = self.value.find('>', start)
            self.open_script.end = len(self.value) if end < 0 else end + 1
            self.open_script = None
        if name in self.open_elements:
            index = len(self.open_elements) - 1 - self.open_elements[::-1].index(name)
            del self.open_elements[index:]


def resource(tag, path='index.html'):
    if tag.inert:
        return None
    a = tag.values
    if tag.name == 'meta' and a.get('name') in META_NAMES:
        return a['name']
    attr = 'src' if tag.name == 'script' else 'href' if tag.name == 'link' else None
    if not attr or not a.get(attr):
        return None
    url = urlsplit(urljoin('/' + path, a[attr]))
    if url.scheme or url.netloc:
        return None
    name = unquote(url.path)
    if tag.name == 'script' and name in {NAV, LAYOUT} | AUXILIARY_SCRIPTS:
        return name
    if tag.name == 'link' and name in {ARTICLE_CSS, MAGAZINE_CSS} | AUXILIARY_STYLES:
        return name
    return None


def tag_errors(doc, tag, key):
    a = tag.values
    errors = []
    if len(a) != len(tag.attrs):
        errors.append('Duplicate attributes on managed tag: ' + key)
    if tag.name == 'meta':
        allowed = {'name', 'content'}
        if not tag.in_head:
            errors.append('Template metadata outside head')
    elif tag.name == 'link':
        allowed = {'rel', 'href', 'data-concept-magazine-style'}
        if a.get('rel') != 'stylesheet' or not tag.in_head:
            errors.append('Managed stylesheet must be a stylesheet in head: ' + key)
    else:
        allowed = {'src', 'defer', 'type'}
        if key == NAV and a.get('type') not in {None, 'text/javascript'}:
            errors.append('Navigation must use the existing deferred classic script')
        if key == LAYOUT and a.get('type') != 'module':
            errors.append('Unknown legacy layout script type')
        if tag.content_end is None:
            errors.append('Missing explicit closing script tag: ' + key)
        elif doc.value[tag.content_start:tag.content_end].strip():
            errors.append('Inline content on managed external script: ' + key)
    extra = set(a) - allowed
    if extra:
        errors.append('Unrecognised attributes on managed tag ' + key + ': ' + ', '.join(sorted(extra)))
    return errors


def edit_source(value, replacements):
    last = len(value) + 1
    for start, end, replacement in sorted(replacements, reverse=True):
        if end > last:
            raise ValueError('Overlapping template edits')
        value = value[:start] + replacement + value[end:]
        last = start
    return value


def preserved_html(value, path='index.html'):
    doc = Document(value)
    edits = []
    for tag in doc.tags:
        key = resource(tag, path)
        if key and not tag_errors(doc, tag, key):
            edits.append((tag.start, tag.end, ''))
    return edit_source(value, edits)


def load_rules(root):
    rules = json.loads((Path(root) / RULES_PATH).read_bytes().decode('utf-8'))
    if rules.get('schema_version') != 1 or len(rules.get('templates', [])) != 1:
        raise ValueError('Expected schema version 1 and the approved concept template')
    spec = rules['templates'][0]
    if spec.get('id') != 'concept-magazine' or not VERSION.fullmatch(spec.get('version', '')):
        raise ValueError('Invalid template identity or version')
    if spec.get('directory') != 'concepts.html' or spec.get('path_pattern') != PAGE_PATTERN:
        raise ValueError('Template scope must remain the indexed concept landing pages')
    for path in spec.get('assets', []):
        if not re.fullmatch(r'assets/[a-z0-9-]+\.(?:css|m?js)', path):
            raise ValueError('Invalid template asset path: ' + path)
    required = {'assets/site-navigation.js', 'assets/concept-article-layout.js',
                'assets/concept-magazine.js', 'assets/concept-article.css',
                'assets/concept-magazine.css', 'assets/pali-shell.js'} | {p.lstrip('/') for p in AUXILIARY_SCRIPTS | AUXILIARY_STYLES}
    if not required <= set(spec.get('assets', [])):
        raise ValueError('Template fingerprint omits a required asset')
    for path, exception in spec.get('exceptions', {}).items():
        if (not re.fullmatch(PAGE_PATTERN, path) or exception.get('mode') != 'pilot'
                or not exception.get('reason')):
            raise ValueError('Template exception requires an explicit path, pilot mode and reason')
    return rules


def template_version(root, rules, spec):
    digest = hashlib.sha256(json.dumps(rules, ensure_ascii=False, sort_keys=True).encode('utf-8'))
    for name in sorted(spec['assets']):
        path = Path(root) / name
        if path.is_symlink() or not path.is_file():
            raise ValueError('Missing or symlinked template asset: ' + name)
        digest.update(b'\0' + name.encode('utf-8') + b'\0' + path.read_bytes())
    return spec['version'] + '-' + digest.hexdigest()[:16]


def discover_pages(root, spec):
    path = Path(root) / spec['directory']
    if path.is_symlink():
        raise ValueError('Concept directory must not be a symlink')
    doc = Document(path.read_bytes().decode('utf-8'))
    paths = set()
    for href in doc.links:
        url = urlsplit(urljoin('/' + spec['directory'], href))
        if url.scheme or url.netloc:
            continue
        local = unquote(url.path).lstrip('/')
        if local.endswith('/'):
            local += 'index.html'
        if re.fullmatch(spec['path_pattern'], local):
            paths.add(local)
    if not paths:
        raise ValueError('The concept directory has no indexed landing pages')
    return sorted(paths)


def variant_for(doc, path, template):
    live = [t for t in doc.tags if not t.inert]
    body = [t.values for t in live if t.name == 'body']
    classes = set((body[0].get('class') or '').split()) if len(body) == 1 else set()
    if not any(t.name == 'header' and t.parent == 'body' for t in live):
        return 'unknown'
    prebuilt = ('concept-article-page' in classes
                and {'article-heading', 'article-flow'} <= doc.classes
                and any(t.name == 'article' for t in live) and any(t.name == 'main' for t in live))
    exception = template.get('exceptions', {}).get(path)
    if 'ana-editorial-pilot' in classes:
        return 'pilot' if prebuilt and exception and exception.get('mode') == 'pilot' else 'unknown'
    if exception:
        return 'unknown'
    if prebuilt:
        return 'prebuilt'
    direct_main = any(t.name == 'main' and t.parent == 'body' for t in live)
    sidebar = any(t.name == 'aside' and t.parent == 'body' and
                  'wiki-sidebar' in (t.values.get('class') or '').split() for t in live)
    if direct_main and sidebar and {'concept-view', 'study-view', 'concept-masthead', 'reader-article-source'} <= doc.classes:
        return 'register'
    if direct_main and {'text-studies-shell', 'ts-hero', 'ts-section'} <= doc.classes and doc.ids['unique-formulations']:
        return 'preliminary'
    return 'unknown'


def plan_page(html, *, path, template, version):
    doc = Document(html)
    errors, changes, edits, editorial = [], [], [], []
    if not re.fullmatch(PAGE_PATTERN, path) or not VERSION.fullmatch(version):
        errors.append('Invalid page path or template asset version')
    for tag in ('html', 'head', 'body'):
        if sum(t.name == tag and not t.inert for t in doc.tags) != 1 or len(doc.ends.get(tag, [])) != 1:
            errors.append('Expected one complete ' + tag + ' element')
    if any(t.name == 'base' and not t.inert for t in doc.tags):
        errors.append('A base element needs explicit review before template migration')
    variant = variant_for(doc, path, template)
    if variant == 'unknown':
        errors.append('Unrecognised reader structure or unapproved pilot')
    managed = {}
    for tag in doc.tags:
        key = resource(tag, path)
        if key:
            managed.setdefault(key, []).append(tag)
            errors.extend(tag_errors(doc, tag, key))
    for requirement in template.get('editorial_requirements', []):
        if doc.ids[requirement['id']] != 1:
            editorial.append({'id': requirement['id'], 'reason': 'Missing or repeated source-reviewed section',
                              'label': requirement['label'], 'review': requirement['review']})
    result = {'html': html, 'changes': changes, 'errors': errors,
              'variant': variant, 'editorial': editorial}
    if errors:
        return result
    version = escape(version, quote=True)
    expected = {
        'ebs-template': '<meta name="ebs-template" content="concept-magazine">',
        'ebs-template-version': '<meta name="ebs-template-version" content="' + version + '">',
        NAV: '<script defer src="' + NAV + '?v=' + version + '"></script>',
        ARTICLE_CSS: '<link rel="stylesheet" href="' + ARTICLE_CSS + '?v=' + version + '">',
        MAGAZINE_CSS: '<link rel="stylesheet" href="' + MAGAZINE_CSS + '?v=' + version + '" data-concept-magazine-style>',
        LAYOUT: '',
    }
    additions = {'head': [], 'body': []}
    for key, canonical in expected.items():
        tags = managed.get(key, [])
        if not tags:
            if key == ARTICLE_CSS and variant in {'prebuilt', 'pilot'}:
                later_styles = [t.start for t in doc.tags if t.name == 'link' and not t.inert
                                and (resource(t, path) == MAGAZINE_CSS
                                     or (t.values.get('href') or '').startswith('/assets/anapanasati-'))]
                offset = min(later_styles) if later_styles else doc.ends['head'][0]
                edits.append((offset, offset, canonical))
                changes.append('Connect required prebuilt article stylesheet')
            elif key not in {ARTICLE_CSS, LAYOUT}:
                additions['body' if key == NAV else 'head'].append(canonical)
                changes.append('Connect ' + key)
            continue
        for index, tag in enumerate(tags):
            replacement = canonical if index == 0 else ''
            if html[tag.start:tag.end] != replacement:
                edits.append((tag.start, tag.end, replacement))
                changes.append(('Remove redundant ' if not replacement else 'Update ') + key)
    for key in sorted(AUXILIARY_SCRIPTS):
        for index, tag in enumerate(managed.get(key, [])):
            attrs = ''.join(' ' + name + ('="' + escape(value, quote=True) + '"' if value is not None else '')
                            for name, value in tag.attrs if name != 'src')
            replacement = '<script' + attrs + ' src="' + key + '?v=' + version + '"></script>' if index == 0 else ''
            if html[tag.start:tag.end] != replacement:
                edits.append((tag.start, tag.end, replacement))
                changes.append('Update existing template entry point ' + key)
    # Version-only changes for all existing recognised stylesheet links. Keep
    # their exact positions, order, attributes and number (cascade is semantic).
    for key in sorted(AUXILIARY_STYLES):
        for tag in managed.get(key, []):
            replacement = re.sub(r'(?<=["\'])' + re.escape(tag.values['href']) + r'(?=["\'])',
                                 lambda _: key + '?v=' + version, tag.raw, count=1)
            if replacement == tag.raw and tag.values['href'] != key + '?v=' + version:
                result['errors'].append('Cannot safely version stylesheet: ' + key)
                return result
            if replacement != tag.raw:
                edits.append((tag.start, tag.end, replacement))
                changes.append('Version existing stylesheet ' + key)
    for container, values in additions.items():
        if values:
            offset = doc.ends[container][0]
            edits.append((offset, offset, ''.join(values)))
    output = edit_source(html, edits)
    before = preserved_html(html, path)
    if preserved_html(output, path) != before:
        result['errors'].append('Template operation would alter protected source HTML')
        return result
    result['html'] = output
    result['preserved_content_sha256'] = hashlib.sha256(before.encode('utf-8')).hexdigest()
    return result


def atomic_write_sources(root, plans):
    """Prepare every file before replacing sources; restore originals on failure.

    The eventual Git commit is the publication transaction. This additional
    rollback keeps a failed local write from silently leaving a partial batch.
    """
    prepared, replaced = {}, []
    try:
        for path, (original, output) in plans.items():
            source = root / path
            files = []
            prepared[path] = files
            for value in (original, output):
                fd, name = tempfile.mkstemp(prefix='.template-sync-', dir=source.parent)
                temporary = Path(name)
                files.append(temporary)
                with os.fdopen(fd, 'wb') as stream:
                    stream.write(value.encode('utf-8'))
                temporary.chmod(source.stat().st_mode & 0o777)
        for path, (backup, staged) in prepared.items():
            os.replace(staged, root / path)
            replaced.append(path)
    except OSError as error:
        failures = []
        for path in reversed(replaced):
            try:
                os.replace(prepared[path][0], root / path)
            except OSError:
                failures.append(path)
        if failures:
            raise RuntimeError('Source write failed; restoration requires review: ' + ', '.join(failures)) from error
        raise OSError('Source write failed; original files restored: ' + str(error)) from error
    finally:
        for files in prepared.values():
            for temporary in files:
                temporary.unlink(missing_ok=True)


def revision(root):
    try:
        return subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root,
                                       stderr=subprocess.DEVNULL, text=True).strip()
    except (OSError, subprocess.CalledProcessError):
        return os.environ.get('GITHUB_SHA')


def run_sync(root, *, apply=False, report_dir=None):
    root = Path(root).resolve()
    report = {'schema_version': 1, 'revision': revision(root), 'mode': 'apply' if apply else 'check',
              'scope': 'Indexed Concept Study landing pages; presentation connection only. No research or visual certification.',
              'pages': {}, 'changed_paths': [], 'errors': []}
    plans, patches = {}, []
    try:
        rules = load_rules(root)
        spec = rules['templates'][0]
        version = template_version(root, rules, spec)
        report.update(template=spec['id'], template_version=spec['version'], asset_version=version,
                      approved_exceptions=spec.get('exceptions', {}))
        paths = discover_pages(root, spec)
        for exception in spec.get('exceptions', {}):
            if exception not in paths:
                report['errors'].append('Configured pilot is not indexed: ' + exception)
        for path in paths:
            source = root / path
            if not source.resolve().is_relative_to(root) or any(p.is_symlink() for p in (source, *source.parents)):
                row = {'errors': ['Source path must not use a symlink'], 'changes': [], 'variant': 'unknown', 'editorial': []}
            elif not source.is_file():
                row = {'errors': ['Indexed source page is missing'], 'changes': [], 'variant': 'unknown', 'editorial': []}
            else:
                original = source.read_bytes().decode('utf-8')
                row = plan_page(original, path=path, template=spec, version=version)
                output = row.pop('html')
                if not row['errors'] and output != original:
                    plans[path] = (original, output)
            row['status'] = 'exception' if row['errors'] else 'needs-sync' if path in plans else 'compliant'
            report['pages'][path] = row
        exception_count = sum(bool(r['errors']) for r in report['pages'].values())
        report['changed_paths'] = sorted(plans)
        if apply and not exception_count and not report['errors']:
            # Confirm every source is still the exact version we inspected before writing any file.
            if any((root / p).read_bytes().decode('utf-8') != old for p, (old, _) in plans.items()):
                report['errors'].append('Source changed during template planning; no files written')
            else:
                atomic_write_sources(root, plans)
                for path in plans:
                    report['pages'][path]['status'] = 'updated'
        for path, (old, new) in sorted(plans.items()):
            patches.extend(difflib.unified_diff(old.splitlines(keepends=True), new.splitlines(keepends=True),
                                               fromfile='a/' + path, tofile='b/' + path))
    except (OSError, UnicodeError, ValueError, KeyError, TypeError, RuntimeError) as error:
        report['errors'].append(str(error))
        for path, (original, _) in plans.items():
            if (root / path).read_bytes() != original.encode('utf-8'):
                report['pages'][path]['status'] = 'partially-updated'
    rows = report['pages'].values()
    report['summary'] = {
        'pages': len(report['pages']),
        'changed': len(report['changed_paths']),
        'applied': sum(r['status'] in {'updated', 'partially-updated'} for r in rows),
        'compliant': sum(r['status'] in {'compliant', 'updated'} for r in rows),
        'exceptions': sum(bool(r['errors']) for r in rows) + len(report['errors']),
        'editorial_backlog': sum(bool(r['editorial']) for r in rows),
    }
    report['exceptions'] = [{'path': p, 'errors': r['errors']} for p, r in report['pages'].items() if r['errors']]
    report['editorial_backlog'] = [{'path': p, 'tasks': r['editorial']} for p, r in report['pages'].items() if r['editorial']]
    if report_dir is not None:
        destination = Path(report_dir)
        destination.mkdir(parents=True, exist_ok=True)
        def save_json(name, data):
            (destination / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        save_json('report.json', report)
        save_json('exceptions.json', {'errors': report['errors'], 'pages': report['exceptions'],
                                      'editorial_backlog': report['editorial_backlog']})
        (destination / 'changed-paths.txt').write_text(''.join(p + '\n' for p in report['changed_paths']), encoding='utf-8')
        (destination / 'changes.patch').write_bytes(''.join(patches).encode('utf-8'))
        s = report['summary']
        summary = ['# Concept template application', '',
                   '**Presentation connection only; research and visual review remain separate.**', '',
                   f"Revision: `{report['revision']}`", f"Asset version: `{report.get('asset_version', 'unavailable')}`", '',
                   f"Indexed pages: {s['pages']} · changed: {s['changed']} · applied: {s['applied']} · connected after this run: {s['compliant']}",
                   f"Technical exceptions: {s['exceptions']} · pages with editorial section backlog: {s['editorial_backlog']}", '',
                   'Read exceptions.json for technical exceptions and missing editorial sections; open only the relevant page.',
                   'Existing sections are not evidence of reviewed definitions. Run the existing definition and research audits.', '',
                   '## Technical exceptions', '']
        summary += ['- ' + e for e in report['errors']]
        summary += ['- `' + e['path'] + '`: ' + '; '.join(e['errors']) for e in report['exceptions']]
        if not report['errors'] and not report['exceptions']:
            summary.append('None.')
        summary += ['', '## Approved presentation variants', '']
        for path, item in report.get('approved_exceptions', {}).items():
            summary.append('- `' + path + '`: ' + item['reason'])
        (destination / 'summary.md').write_text('\n'.join(summary) + '\n', encoding='utf-8')
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--apply', action='store_true', help='Apply only recognised presentation wiring changes')
    mode.add_argument('--check', action='store_true', help='Report drift without changing source files (default)')
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--report-dir', type=Path, default=Path('template-sync'))
    args = parser.parse_args()
    report = run_sync(args.root, apply=args.apply, report_dir=args.report_dir)
    print(json.dumps({'revision': report['revision'], 'asset_version': report.get('asset_version'),
                      'summary': report['summary'], 'errors': report['errors']}, ensure_ascii=False))
    if report['summary']['exceptions']:
        raise SystemExit(2)
    if not args.apply and report['summary']['changed']:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
