"""Regression checks for the boundaries of automatic template application.

These tests deliberately use small fictional HTML fixtures. They do not assert
that a mechanically connected study is complete or that its sources are valid.
"""
import copy
from html.parser import HTMLParser
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

from template_sync import (
    discover_pages,
    load_rules,
    plan_page,
    preserved_html,
    run_sync,
    template_version,
)


PROJECT = Path(__file__).resolve().parents[1]
VERSION = 'magazine-test-1'
PATH = 'study/nivarana/index.html'


def document(*, variant='register', head='', tail='', research='', newline='\n'):
    """Minimal examples of the existing page families, not new study content."""
    article = (
        '<article><section id="reader-overview"><h2>Overview</h2>'
        '<p id="stable-reference" lang="pi" data-bilara="mn10:2.1">'
        'Fixture &amp; unchanged text.</p>'
        '<a href="https://suttacentral.net/mn10/pli/ms#2.1">Fixture reference</a>'
        '</section>' + research + '</article>'
    )
    if variant in ('prebuilt', 'pilot'):
        classes = 'concept-article-page'
        if variant == 'pilot':
            classes += ' ana-editorial-pilot'
        body = (
            '<main id="top"><div class="article-heading"><h1>Fixture</h1></div>'
            '<div class="article-flow reader-article">'
            '<div class="reader-article-source">' + article + '</div></div></main>'
        )
    elif variant == 'preliminary':
        classes = 'text-studies-page'
        body = (
            '<main id="top" class="text-studies-shell">'
            '<div class="ts-hero"><h1>Fixture</h1><p class="ts-lead">Fixture</p></div>'
            '<div class="ts-section">' + article +
            '<section id="unique-formulations"><h2>Unique Formulations</h2>'
            '<p>Preliminary fixture.</p></section></div></main>'
        )
    elif variant == 'register':
        classes = 'concepts-page'
        body = (
            '<aside class="wiki-sidebar"></aside><main id="top">'
            '<div class="concept-view study-view"><div class="concept-masthead">'
            '<h1>Fixture</h1></div><div class="reader-article-source">' + article +
            '</div></div></main>'
        )
    else:
        classes = 'unrecognized-page'
        body = '<main><h1>Unknown fixture layout</h1></main>'
    return newline.join((
        '<!doctype html>',
        '<html lang="en"><head><meta charset="utf-8">',
        '<title>Fixture</title>' + head,
        '</head><body class="' + classes + '">',
        '<header><a href="/">EBS fixture</a></header>',
        body,
        tail,
        '</body></html>',
        '',
    ))


def strings(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for item in value.values():
            yield from strings(item)
    elif isinstance(value, list):
        for item in value:
            yield from strings(item)


def script_attributes(html):
    class Scripts(HTMLParser):
        def __init__(self):
            super().__init__()
            self.values = []

        def handle_starttag(self, name, attrs):
            if name == 'script' and dict(attrs).get('src'):
                self.values.append(dict(attrs))

    parser = Scripts()
    parser.feed(html)
    return parser.values


class TemplateSync(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rules = load_rules(PROJECT)
        cls.template = cls.rules['templates'][0]

    def plan(self, html, path=PATH):
        return plan_page(html, path=path, template=self.template, version=VERSION)

    def temporary_site(self, pages):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        root = Path(directory.name)
        (root / 'scripts').mkdir()
        rules = copy.deepcopy(self.rules)
        # A tiny isolated fixture need not include the real site's pilot page.
        rules['templates'][0]['exceptions'] = {
            path: rule for path, rule in rules['templates'][0]['exceptions'].items()
            if path in pages
        }
        (root / 'scripts/template-rules.json').write_text(
            json.dumps(rules), encoding='utf-8')
        # Reuse the production asset list, rather than a second test-side list.
        for value in strings(self.rules):
            relative = value.lstrip('/')
            source = PROJECT / relative
            if relative.startswith('assets/') and source.is_file():
                target = root / relative
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, target)
        links = []
        for path, html in pages.items():
            target = root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(html.encode('utf-8'))
            links.append('<a href="/' + path + '">Fixture</a>')
        (root / 'concepts.html').write_text(''.join(links), encoding='utf-8')
        return root

    def test_second_application_has_no_changes(self):
        first = self.plan(document())
        self.assertEqual(first['errors'], [])
        self.assertTrue(first['changes'])
        second = self.plan(first['html'])
        self.assertEqual(second['errors'], [])
        self.assertEqual(second['changes'], [])
        self.assertEqual(second['html'], first['html'])

    def test_all_unmanaged_markup_and_source_bytes_are_preserved(self):
        research = (
            '<details id="original-study"><summary>Existing research</summary>'
            '<p id="quotation">Fixture — ŋāṇa; &quot;unchanged&quot;.</p>'
            '<a href="#quotation">Stable deep link</a></details>'
        )
        tail = (
            '<script>window.fixture = \'<link href="/assets/concept-magazine.css?v=old">\';</script>'
            '<!-- <script defer src="/assets/site-navigation.js?v=example"></script> -->'
            '<script src="/assets/unrelated.js" data-retain="yes"></script>'
        )
        before = document(research=research, tail=tail)
        after = self.plan(before)
        self.assertEqual(after['errors'], [])
        self.assertEqual(preserved_html(before), preserved_html(after['html']))
        self.assertIn(research, after['html'])
        self.assertIn(tail, after['html'])

    def test_crlf_is_not_normalized(self):
        before = document(newline='\r\n')
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertEqual(preserved_html(before), preserved_html(result['html']))
        self.assertEqual(result['html'].count('\r\n'), before.count('\r\n'))

    def test_old_connections_are_updated_without_two_layout_loaders(self):
        before = document(
            head='<link rel="stylesheet" href="/assets/concept-magazine.css?v=old" data-concept-magazine-style>',
            tail='<script type="module" src="/assets/concept-article-layout.js?v=old"></script>'
                 '<script defer src="/assets/site-navigation.js?v=old"></script>',
        )
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertNotIn('src="/assets/concept-article-layout.js', result['html'])
        self.assertEqual(result['html'].count('src="/assets/site-navigation.js'), 1)
        self.assertIn('site-navigation.js?v=' + VERSION, result['html'])
        self.assertIn('concept-magazine.css?v=' + VERSION, result['html'])

    def test_equivalent_duplicate_connections_are_collapsed(self):
        before = document(
            head='<link rel="stylesheet" href="/assets/concept-magazine.css?v=1" data-concept-magazine-style>'
                 '<link rel="stylesheet" href="/assets/concept-magazine.css?v=2" data-concept-magazine-style>',
            tail='<script defer src="/assets/site-navigation.js?v=1"></script>'
                 '<script defer src="/assets/site-navigation.js?v=2"></script>',
        )
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertEqual(result['html'].count('src="/assets/site-navigation.js'), 1)
        self.assertEqual(result['html'].count('href="/assets/concept-magazine.css'), 1)
        self.assertEqual(preserved_html(before), preserved_html(result['html']))

    def test_article_css_remains_in_its_original_position(self):
        before = document(
            variant='prebuilt',
            head='<link rel="stylesheet" href="/assets/concept-article.css?v=old">'
                 '<link rel="stylesheet" href="/assets/custom-article.css">'
                 '<link rel="stylesheet" href="/assets/concept-magazine.css?v=old" data-concept-magazine-style>',
        )
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        positions = [result['html'].index(name) for name in (
            'concept-article.css', 'custom-article.css', 'concept-magazine.css')]
        self.assertEqual(positions, sorted(positions))
        self.assertNotIn('href="/assets/concept-article.css', self.plan(document())['html'])

    def test_existing_shared_styles_are_versioned_in_place(self):
        for variant in ('register', 'preliminary', 'prebuilt'):
            before = document(variant=variant, head=(
                '<link rel="stylesheet" href="/assets/branches-v1.css?v=old">'
                '<link rel="stylesheet" href="/assets/other.css">'
                "<link rel='stylesheet' href='/assets/style.css'>"
                '<link rel="stylesheet" href="/assets/text-studies.css?v=old">'
            ))
            result = self.plan(before)
            self.assertFalse(result['errors'], result['errors'])
            for asset in ('branches-v1.css','style.css','text-studies.css'):
                self.assertIn(asset + '?v=' + VERSION, result['html'])
            positions = [result['html'].index(asset) for asset in
                         ('branches-v1.css','other.css','style.css','text-studies.css')]
            self.assertEqual(positions, sorted(positions))
            self.assertIn('<link rel="stylesheet" href="/assets/other.css">', result['html'])
            self.assertEqual(preserved_html(before), preserved_html(result['html']))
            self.assertEqual(self.plan(result['html'])['changes'], [])

    def test_version_covers_secondary_shared_styles(self):
        root = self.temporary_site({PATH: document()})
        before = template_version(root, self.rules, self.template)
        path = root / 'assets/text-studies.css'
        path.write_bytes(path.read_bytes() + b'\n/* fixture */\n')
        self.assertNotEqual(before, template_version(root, self.rules, self.template))

    def test_prebuilt_page_receives_missing_base_css_before_magazine_css(self):
        before = document(
            variant='prebuilt',
            head='<link rel="stylesheet" href="/assets/concept-magazine.css?v=old" data-concept-magazine-style>',
        )
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertLess(result['html'].index('concept-article.css'),
                        result['html'].index('concept-magazine.css'))
        self.assertEqual(result['html'].count('href="/assets/concept-article.css'), 1)
        self.assertEqual(preserved_html(before), preserved_html(result['html']))
        self.assertEqual(self.plan(result['html'])['changes'], [])

    def test_pilot_receives_missing_base_css_before_its_specific_styles(self):
        pilot_styles = (
            '<link rel="stylesheet" href="/assets/anapanasati-editorial.css?v=fixture">'
            '<link rel="stylesheet" href="/assets/anapanasati-magazine.css?v=fixture">'
        )
        before = document(
            variant='pilot',
            head=pilot_styles +
                 '<link rel="stylesheet" href="/assets/concept-magazine.css?v=old" data-concept-magazine-style>',
        )
        result = self.plan(before, 'study/anapanasati/index.html')
        self.assertEqual(result['errors'], [])
        base = result['html'].index('concept-article.css')
        for sheet in ('anapanasati-editorial.css', 'anapanasati-magazine.css',
                      'concept-magazine.css'):
            self.assertLess(base, result['html'].index(sheet))
        self.assertIn('anapanasati-editorial.css?v=' + VERSION, result['html'])
        self.assertIn('anapanasati-magazine.css?v=' + VERSION, result['html'])
        self.assertEqual(preserved_html(before), preserved_html(result['html']))

    def test_auxiliary_script_order_and_execution_attributes_are_preserved(self):
        tail = (
            '<script defer src="/assets/study-concept-nav.js?v=old"></script>'
            '<script src="/assets/site-breadcrumb.js?v=old"></script>'
            '<script defer src="/assets/site-navigation.js?v=old"></script>'
            '<script src="/assets/unrelated-helper.js" data-retain="yes"></script>'
            '<script defer src="/assets/study-pages-v3.js?v=old"></script>'
            '<script type="module" src="/assets/study-account.js?v=old"></script>'
        )
        before = document(tail=tail)
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        original = script_attributes(before)
        rewritten = script_attributes(result['html'])
        self.assertEqual([urlsplit(a['src']).path for a in original],
                         [urlsplit(a['src']).path for a in rewritten])
        for old, new in zip(original, rewritten):
            source = urlsplit(old['src']).path
            self.assertEqual({k: v for k, v in old.items() if k != 'src'},
                             {k: v for k, v in new.items() if k != 'src'})
            if source == '/assets/unrelated-helper.js':
                self.assertEqual(old, new)
            else:
                self.assertEqual(urlsplit(new['src']).query, 'v=' + VERSION)
        self.assertEqual(preserved_html(before), preserved_html(result['html']))
        self.assertEqual(self.plan(result['html'])['changes'], [])

    def test_ambiguous_script_attributes_are_not_removed(self):
        for attributes in ('async', 'nonce="retained"', 'integrity="sha256-fixture"',
                           'onload="window.fixture=true"'):
            with self.subTest(attributes=attributes):
                before = document(tail='<script defer ' + attributes +
                    ' src="/assets/site-navigation.js?v=old"></script>')
                result = self.plan(before)
                self.assertTrue(result['errors'])
                self.assertEqual(result['html'], before)

    def test_inline_code_in_a_managed_script_is_not_discarded(self):
        for source in ('site-navigation.js', 'concept-article-layout.js'):
            with self.subTest(source=source):
                before = document(tail='<script src="/assets/' + source +
                    '?v=old">window.keepThis = true;</script>')
                result = self.plan(before)
                self.assertTrue(result['errors'])
                self.assertEqual(result['html'], before)
                self.assertIn('window.keepThis = true;', preserved_html(before))

    def test_external_lookalike_resources_are_preserved(self):
        external = '<script src="https://example.invalid/assets/site-navigation.js?v=old"></script>'
        before = document(tail=external)
        self.assertIn(external, preserved_html(before))
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertIn(external, result['html'])

    def test_inert_template_markup_is_not_a_live_loader(self):
        for container in ('template', 'noscript'):
            with self.subTest(container=container):
                inert = ('<' + container + ' id="fixture-example"><script defer '
                         'src="/assets/site-navigation.js?v=example"></script></' + container + '>')
                before = document(tail=inert)
                self.assertIn(inert, preserved_html(before))
                result = self.plan(before)
                self.assertIn(inert, result['html'])
                if not result['errors']:
                    # Inert examples cannot satisfy the real page connection.
                    self.assertEqual(result['html'].count('src="/assets/site-navigation.js'), 2)

    def test_unknown_layout_is_an_exception(self):
        before = document(variant='unknown')
        result = self.plan(before)
        self.assertTrue(result['errors'])
        self.assertEqual(result['html'], before)

    def test_register_without_required_header_is_not_marked_connected(self):
        before = document().replace('<header><a href="/">EBS fixture</a></header>', '')
        result = self.plan(before)
        self.assertTrue(result['errors'])
        self.assertEqual(result['html'], before)

    def test_pilot_is_an_explicit_path_exception(self):
        before = document(variant='pilot')
        accepted = self.plan(before, 'study/anapanasati/index.html')
        self.assertEqual(accepted['errors'], [])
        rejected = self.plan(before, 'study/nivarana/index.html')
        self.assertTrue(rejected['errors'])
        self.assertEqual(rejected['html'], before)

    def test_known_page_families_are_supported(self):
        for variant in ('register', 'preliminary', 'prebuilt'):
            with self.subTest(variant=variant):
                result = self.plan(document(variant=variant))
                self.assertEqual(result['errors'], [])
                self.assertTrue(result['variant'])

    def test_missing_research_is_reported_without_empty_sections(self):
        before = document()
        result = self.plan(before)
        self.assertEqual(result['errors'], [])
        self.assertTrue(result['editorial'])
        self.assertNotIn('id="definitions"', result['html'])
        self.assertNotIn('id="definition-catalogue"', result['html'])
        self.assertEqual(preserved_html(before), preserved_html(result['html']))

    def test_directory_scope_deduplicates_local_landings(self):
        root = self.temporary_site({PATH: document()})
        (root / 'concepts.html').write_text(
            '<a href="/study/nivarana/index.html">One</a>'
            '<a href="study/nivarana/#chapter">Same</a>'
            '<a href="https://example.invalid/study/external/index.html">External</a>'
            '<a href="//example.invalid/study/external/index.html">External</a>'
            '<a href="/study/nivarana/collection.html">Register</a>'
            '<a href="/pali/study/index.html">Language</a>', encoding='utf-8')
        self.assertEqual(discover_pages(root, self.template), [PATH])

    def test_directory_scope_cannot_escape_through_encoded_paths(self):
        root = self.temporary_site({PATH: document()})
        with (root / 'concepts.html').open('a', encoding='utf-8') as stream:
            stream.write(
                '<a href="/study/../outside/index.html">Outside</a>'
                '<a href="/study/%2e%2e/outside/index.html">Encoded outside</a>'
                '<a href="/study/%5c..%5coutside/index.html">Backslash outside</a>')
        self.assertEqual(discover_pages(root, self.template), [PATH])

    def test_version_changes_with_assets_but_not_page_content(self):
        root = self.temporary_site({PATH: document()})
        baseline = template_version(root, self.rules, self.template)
        (root / PATH).write_text(document(research='<p>Another fixture.</p>'), encoding='utf-8')
        self.assertEqual(baseline, template_version(root, self.rules, self.template))
        asset = root / 'assets/concept-magazine.css'
        self.assertTrue(asset.is_file())
        asset.write_bytes(asset.read_bytes() + b'\n/* Template fixture change. */\n')
        self.assertNotEqual(baseline, template_version(root, self.rules, self.template))

    def test_check_is_read_only_and_apply_is_repeatable(self):
        before = document(newline='\r\n')
        root = self.temporary_site({PATH: before})
        first = run_sync(root, apply=False, report_dir=root / 'check-report')
        self.assertEqual((root / PATH).read_bytes(), before.encode('utf-8'))
        self.assertEqual(first['summary']['exceptions'], 0)
        self.assertGreater(first['summary']['changed'], 0)
        applied = run_sync(root, apply=True, report_dir=root / 'apply-report')
        self.assertEqual(applied['summary']['exceptions'], 0)
        written = (root / PATH).read_bytes()
        self.assertEqual(preserved_html(written.decode('utf-8')), preserved_html(before))
        repeated = run_sync(root, apply=True, report_dir=root / 'again-report')
        self.assertEqual(repeated['summary']['changed'], 0)
        self.assertEqual((root / PATH).read_bytes(), written)
        checked = run_sync(root, apply=False, report_dir=root / 'final-report')
        self.assertEqual(checked['summary']['changed'], 0)

    def test_one_exception_prevents_partial_batch_writes(self):
        original = {PATH: document(), 'study/sukha/index.html': document(variant='unknown')}
        root = self.temporary_site(original)
        result = run_sync(root, apply=True, report_dir=root / 'report')
        self.assertGreater(result['summary']['exceptions'], 0)
        for path, html in original.items():
            self.assertEqual((root / path).read_bytes(), html.encode('utf-8'))

    def test_second_write_failure_restores_first_source_and_keeps_plan(self):
        originals = {PATH: document(), 'study/sukha/index.html': document(variant='preliminary')}
        root = self.temporary_site(originals)
        source_paths = {root / path for path in originals}
        real_replace = os.replace
        replacements = []

        def fail_second_source_replace(source, destination, *args, **kwargs):
            if Path(destination) in source_paths:
                replacements.append(Path(destination))
                if len(replacements) == 2:
                    raise OSError('Simulated second source write failure')
            return real_replace(source, destination, *args, **kwargs)

        report_dir = root / 'report'
        with patch('template_sync.os.replace', side_effect=fail_second_source_replace):
            result = run_sync(root, apply=True, report_dir=report_dir)
        self.assertGreaterEqual(len(replacements), 2)
        self.assertGreater(result['summary']['exceptions'], 0)
        self.assertEqual(result['summary']['applied'], 0)
        self.assertEqual(result['changed_paths'], sorted(originals))
        self.assertEqual((report_dir / 'changed-paths.txt').read_text().splitlines(), sorted(originals))
        for path, html in originals.items():
            self.assertEqual((root / path).read_bytes(), html.encode('utf-8'))

    def test_symlinked_source_is_not_followed_for_writes(self):
        before = document()
        root = self.temporary_site({PATH: before})
        target = root / 'unrelated.html'
        target.write_bytes(before.encode('utf-8'))
        source = root / PATH
        source.unlink()
        source.symlink_to(target)
        result = run_sync(root, apply=True, report_dir=root / 'report')
        self.assertGreater(result['summary']['exceptions'], 0)
        self.assertEqual(target.read_bytes(), before.encode('utf-8'))

    def test_cli_exit_codes_distinguish_drift_from_exception(self):
        root = self.temporary_site({PATH: document()})
        command = [sys.executable, str(PROJECT / 'scripts/template_sync.py'),
                   '--root', str(root), '--report-dir', str(root / 'report')]
        for flag, code in (('--check', 1), ('--apply', 0), ('--check', 0)):
            with self.subTest(flag=flag, expected=code):
                result = subprocess.run(command + [flag], text=True, capture_output=True)
                self.assertEqual(result.returncode, code, result.stdout + result.stderr)
        (root / PATH).write_text(document(variant='unknown'), encoding='utf-8')
        result = subprocess.run(command + ['--check'], text=True, capture_output=True)
        self.assertEqual(result.returncode, 2, result.stdout + result.stderr)

    def test_report_contains_only_allowed_changed_paths(self):
        root = self.temporary_site({PATH: document()})
        report_dir = root / 'report'
        result = run_sync(root, apply=True, report_dir=report_dir)
        self.assertEqual(result['changed_paths'], [PATH])
        self.assertEqual((report_dir / 'changed-paths.txt').read_text().splitlines(), [PATH])
        self.assertEqual(json.loads((report_dir / 'report.json').read_text())['changed_paths'], [PATH])
        self.assertTrue((report_dir / 'summary.md').is_file())
        self.assertTrue((report_dir / 'changes.patch').is_file())
        self.assertTrue((report_dir / 'exceptions.json').is_file())
        for path in result['changed_paths']:
            self.assertRegex(path, r'^study/[a-z0-9-]+/index\.html$')



class UposathaDerivedTemplate(unittest.TestCase):
    def test_derived_views_inherit_archive_version_without_rewriting_content(self):
        from split_uposatha_research import build
        archive = (PROJECT / 'study/uposatha/index.html').read_text(encoding='utf-8')
        original = build(archive)
        changed = re.sub(r'(<meta name="ebs-template-version" content=")[^"]+(")',
                         r'\g<1>fixture-version-2\g<2>', archive, count=1)
        updated = build(changed)
        for kind in original:
            with self.subTest(view=kind):
                body = lambda value: value[value.index('<article'):value.rindex('</article>')]
                self.assertEqual(body(original[kind]), body(updated[kind]))
                self.assertIn('content="fixture-version-2"', updated[kind])
                self.assertIn('/assets/site-navigation.js?v=fixture-version-2', updated[kind])
                self.assertIn('/assets/concept-magazine.css?v=fixture-version-2', updated[kind])
                self.assertIn('/assets/concept-dictionary-v2.js?v=20261205-2', updated[kind])
        with self.assertRaisesRegex(ValueError, 'Missing authoritative Uposatha template version'):
            build(archive.replace('name="ebs-template-version"', 'name="other"'))


if __name__ == '__main__':
    unittest.main()
