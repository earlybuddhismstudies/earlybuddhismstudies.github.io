"""Bounded creation, provenance and preservation tests; fixtures are not studies."""
from __future__ import annotations

import copy
import json
from pathlib import Path
import shutil
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

import page_factory as factory
from check_concept_definitions import TRADITIONS
from check_sutta_structure import Study


SOURCE_ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://suttacentral.net/mn1/pli/ms#1.1'
BODY = '<p>A synthetic renderer fixture, not a finding about a text. <a href="' + SOURCE + '">Example source address</a>.</p>'


class PageFactoryTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        self.root, self.out = self.base / 'repo', self.base / 'report'
        self.root.mkdir()
        self.write('index.html', '<!doctype html><html><head><title>Fixture index</title></head><body><header>Fixture</header></body></html>')
        self.write('concepts.html', '<header>Preserve before</header><strong>0 concept studies</strong><div class="study-index-grid"></div><footer>Preserve after</footer>')
        self.write('texts/sutta-studies.html', '<header>Preserve before</header><div id="individual-study-list"><div class="ts-grid"></div></div><footer>Preserve after</footer>')
        self.write('thematic-studies.html', '<header>Preserve before</header><div class="theme-directory"></div><footer>Preserve after</footer>')
        self.write('assets/white-lotus.js', '/* preserve before */\nconst suttaArt = new Map([]);\nconst conceptArt = new Map([]);\nconst themeArt = new Map([]);\n/* preserve after */\n')
        self.write('scripts/agama-terms.json', '{\n  "existing": ["既存"]\n}\n')
        self.write('scripts/indic-terms.tsv', 'existing\told-san\told-pgd\told-xct\n')
        self.write('assets/similes/register.json', '{"motifs": []}')
        self.write('assets/search-references.json', '[]\n')
        self.write(factory.RECEIPTS, '{"schema_version":1,"pages":{}}\n')
        self.write('scripts/build-search-references.py', (SOURCE_ROOT / 'scripts/build-search-references.py').read_text())
        rules = json.loads((SOURCE_ROOT / 'scripts/template-rules.json').read_text())
        self.write('scripts/template-rules.json', json.dumps(rules))
        assets = set(rules['templates'][0]['assets']) | {
            'assets/branches-v1.css', 'assets/style.css', 'assets/text-studies.css',
            'assets/analytical-models.css', 'assets/sutta-study.css', 'assets/study-sections.css',
            'assets/dictionary.css', 'assets/thematic-reader.css', 'assets/thematic-reader.js'}
        for asset in assets:
            if not (self.root / asset).exists():
                self.write(asset, '/* renderer fixture */')

    def write(self, relative, text):
        path = self.root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
        return path

    def save(self, request, filename):
        self.write(filename, json.dumps(request, ensure_ascii=False, indent=2) + '\n')

    def request(self, family='textual', ident=None, ready=True):
        ident = ident or {'textual': 'mn999', 'concept': 'fixture-concept', 'thematic': 'fixture-theme'}[family]
        stem = family + '-' + ident
        filename = f'_page_requests/{stem}.json'
        sections = factory.TEXTUAL_SECTIONS if family == 'textual' else factory.CONCEPT_SECTIONS if family == 'concept' else [('extended-summary', 'Summary'), ('coverage', 'Research coverage'), ('connections', 'Connections')]
        request = {'schema_version': 1, 'family': family, 'id': ident,
                   'title': 'Synthetic renderer fixture', 'subtitle': 'No real research is represented',
                   'summary': 'A test of technical page creation from supplied content.',
                   'publication': 'ready' if ready else 'draft',
                   'illustration': {'alt': 'A small synthetic mark used only by the automated test'},
                   'research': {'status': 'partial', 'scope': 'Synthetic technical fixtures only.',
                                'limitations': 'No manuscripts or real claims were reviewed.', 'primary_sources': [SOURCE]},
                   'directory': {'label': 'Renderer fixture', 'theme': 'cultivation', 'aliases': ['fixture'], 'themes': ['Ethics & conduct']},
                   'sections': []}
        for anchor, heading in sections:
            source = f'_page_requests/{stem}/{anchor}.fragment'
            self.write(source, BODY + ('<p>Second paragraph with a qualification for the reader.</p>' if anchor == 'extended-summary' else ''))
            request['sections'].append({'id': anchor, 'title': heading, 'source': source})
        art = self.root / factory.artwork_path(request)
        art.parent.mkdir(parents=True, exist_ok=True)
        im = Image.new('RGB', (540, 360), 'white')
        colour = tuple(bytes.fromhex(factory.sha256(stem))[:3])
        for x in range(260, 269):
            for y in range(170, 179):
                im.putpixel((x, y), colour)
        im.save(art, 'WEBP', lossless=True)
        if family == 'textual':
            from check_sutta_structure import TEXTUAL_ART_REFERENCE, TEXTUAL_ART_STANDARD, TEXTUAL_ART_CHECKS
            request['illustration']['style_review'] = {
                'standard': TEXTUAL_ART_STANDARD, 'reference': TEXTUAL_ART_REFERENCE,
                'method': 'imagegen-reference', 'sha256': factory.sha256(art.read_bytes()),
                'checks': sorted(TEXTUAL_ART_CHECKS)}
        if family == 'concept':
            coverage = [{'tradition': tradition, 'edition': 'Synthetic fixture only', 'status': 'not-surveyed',
                         'evidence': '#coverage-' + str(i), 'gaps': 'No real review was performed.'}
                        for i, tradition in enumerate(sorted(TRADITIONS))]
            profile = {'concept': ident, 'reviewed': '2026-12-25', 'status': 'partial', 'scope': 'Synthetic fixture only',
                       'families': [{'id': 'def-fixture', 'kind': 'explicit', 'title': 'Fixture family',
                                     'summary': 'A testing record, not a canonical definition.', 'limits': 'Synthetic input.',
                                     'records': ['RECORD-001'], 'sources': [{'label': 'Example address', 'url': SOURCE}]}],
                       'coverage': coverage}
            profile_source = f'_page_requests/{stem}/definitions.json'
            self.write(profile_source, json.dumps(profile, ensure_ascii=False))
            request['concept_inputs'] = {'definitions': profile_source, 'agama_terms': ['測試'],
                                         'indic_terms': {'san': ['fixture-san'], 'pgd': ['fixture-pgd'], 'xct': ['fixture-xct']}}
            bodies = {
                'definitions': BODY + '<p><a href="#definition-catalogue">Full Definition Catalogue</a> · <a href="#def-fixture">Fixture family</a></p>',
                'definition-catalogue': '<article id="def-fixture" data-definition-kind="explicit"><h3>Fixture family</h3>' + BODY + '<p><a href="#RECORD-001">Fixture record</a></p></article>',
                'unique-formulations': '<article id="RECORD-001"><h3>Fixture record</h3>' + BODY + '</article>',
                'definition-coverage': ''.join(f'<p id="coverage-{i}">Synthetic test coverage; no real source review.</p>' for i in range(5)),
            }
            for anchor, body in bodies.items():
                self.write(f'_page_requests/{stem}/{anchor}.fragment', body)
        self.save(request, filename)
        if ready:
            self.approve(request, filename)
        return request, filename

    def approve(self, request, filename):
        self.save(request, filename)
        digest = factory.request_inputs(self.root, filename)[3]
        request['approval'] = {'input_sha256': digest, 'reviewed': '2026-12-25',
                               'reference': 'https://github.com/example/testing/commit/fixture',
                               'checks': sorted(factory.APPROVAL_CHECKS)}
        self.save(request, filename)

    def execute(self, mode='plan', expected=None):
        return factory.run(self.root, mode, self.out, expected)

    def assert_blocked(self, text):
        report = self.execute('apply')
        self.assertTrue(report['errors'], report)
        self.assertIn(text, ' '.join(report['errors']))
        self.assertFalse(report['applied'])
        self.assertEqual(report['changes'], [])
        return report

    def test_empty_queue_is_successful_noop(self):
        report = self.execute('apply')
        self.assertEqual(report['changes'], [])
        self.assertEqual(report['errors'], [])
        self.assertTrue(report['applied'])

    def test_draft_preview_does_not_create_or_register_a_page(self):
        request, filename = self.request(ready=False)
        target = factory.output_path(request)
        before = (self.root / 'texts/sutta-studies.html').read_bytes()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['summary']['draft'], 1)
        self.assertFalse((self.root / target).exists())
        self.assertEqual(before, (self.root / 'texts/sutta-studies.html').read_bytes())
        self.assertIn('Unpublished template preview', (self.out / 'previews' / target).read_text())
        self.assertEqual(report['changes'], [])
        self.assertIn('"mn999"', (self.out / 'previews/assets/white-lotus.js').read_text())
        self.assertNotIn('"mn999"', (self.root / 'assets/white-lotus.js').read_text())
        self.assertNotIn('<figure><img', (self.out / 'previews' / target).read_text())

    def test_textual_creation_passes_existing_structure_check(self):
        request, _ = self.request()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        target = self.root / factory.output_path(request)
        self.assertEqual(list(Study(target).errors()), [])
        self.assertEqual(report['summary']['created'], 1)
        self.assertIn('data-discourse="mn999"', (self.root / 'texts/sutta-studies.html').read_text())
        self.assertIn('data-sutta-title="Synthetic renderer fixture"', (self.root / 'texts/sutta-studies.html').read_text())
        self.assertIn('"mn999"', (self.root / 'assets/white-lotus.js').read_text())
        self.assertIn('texts/mn999.html', (self.root / 'assets/search-references.json').read_text())

    def test_all_three_families_create_together(self):
        for family in ('textual', 'concept', 'thematic'):
            self.request(family)
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['summary']['created'], 3)
        self.assertEqual(len(report['created_paths']), 3)
        self.assertIn('<strong>1 concept studies</strong>', (self.root / 'concepts.html').read_text())
        self.assertIn('/fixture-theme.html', (self.root / 'assets/white-lotus.js').read_text())
        self.assertEqual(self.execute('verify')['errors'], [])

    def test_concept_template_and_research_inputs_are_connected(self):
        request, _ = self.request('concept')
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        html = (self.root / factory.output_path(request)).read_text()
        self.assertIn('name="ebs-template" content="concept-magazine"', html)
        self.assertIn('concept-magazine.css?v=', html)
        self.assertTrue((self.root / 'scripts/concept-definitions/fixture-concept.json').is_file())
        terms = json.loads((self.root / 'scripts/agama-terms.json').read_text())
        self.assertEqual(terms['existing'], ['既存'])
        self.assertEqual(terms['fixture-concept'], ['測試'])
        self.assertEqual((self.root / 'scripts/indic-terms.tsv').read_text().splitlines()[0], 'existing\told-san\told-pgd\told-xct')

    def test_concept_shell_matches_shared_magazine_and_illustration_contract(self):
        request, filename = self.request('concept')
        bodies = factory.request_inputs(self.root, filename)[1]
        for draft in (False, True):
            with self.subTest(draft=draft):
                html = factory.render_request(self.root, request, bodies, draft=draft)
                doc = factory.Document(html)

                def styled(name):
                    return next(node for node in doc.nodes
                                if name in node['attrs'].get('class', '').split())

                def parent(node):
                    return doc.nodes[node['ancestors'][-1]]

                main = next(node for node in doc.nodes if node['tag'] == 'main')
                flow = styled('article-flow')
                self.assertIs(parent(main), styled('wrap'))
                self.assertIs(parent(styled('sidebar')), styled('wrap'))
                self.assertIs(parent(styled('article-heading')), main)
                self.assertIs(parent(styled('evidence-rail')), main)
                self.assertIs(parent(flow), main)
                # This is the selector used by concept-magazine.readerLayout;
                # sections directly inside the flow never complete enhancement.
                article = next(node for node in doc.nodes
                               if node['tag'] == 'article' and parent(node) is flow)
                sections = [node for node in doc.nodes if node['tag'] == 'section'
                            and parent(node) is article]
                self.assertEqual([node['attrs']['id'] for node in sections],
                                 [anchor for anchor, _ in factory.CONCEPT_SECTIONS])
                navs = [node for node in doc.nodes if node['tag'] == 'nav'
                        and 'data-page-factory-contents' in node['attrs']]
                self.assertEqual(len(navs), 2)
                self.assertEqual({parent(nav)['attrs']['class'] for nav in navs},
                                 {'sidebar', 'mobile-toc'})
                for nav in navs:
                    self.assertEqual(nav['attrs']['aria-label'], 'Article contents')
                    toc = next(node for node in doc.nodes if node['tag'] == 'ol'
                               and parent(node) is nav)
                    self.assertEqual(toc['attrs']['class'], 'toc')
                self.assertEqual(len(doc.ids), len(set(doc.ids)))
                for body in bodies.values():
                    self.assertIn(body, html)

    def test_multiple_concept_themes_match_the_existing_filter_contract(self):
        request, filename = self.request('concept')
        request['directory']['themes'] = ['Ethics & conduct', 'Mind & meditation']
        request['directory']['compact_meaning'] = 'Short English gloss'
        self.approve(request, filename)
        self.assertEqual(self.execute('apply')['errors'], [])
        doc = factory.Document((self.root / 'concepts.html').read_text())
        card = next(node for node in doc.nodes if 'study-card' in node['attrs'].get('class', '').split())
        self.assertEqual(card['attrs']['data-themes'].split('|'), ['Ethics & conduct', 'Mind & meditation'])
        self.assertEqual(card['attrs']['data-compact-meaning'], 'Short English gloss')

    def test_unknown_directory_filters_are_rejected(self):
        request, filename = self.request('concept')
        request['directory']['themes'] = ['Legacy unrecognized filter']
        self.approve(request, filename)
        self.assert_blocked('existing filter labels')

    def test_idempotence_and_human_edits_are_preserved(self):
        request, _ = self.request()
        self.assertEqual(self.execute('apply')['errors'], [])
        target = self.root / factory.output_path(request)
        maintained = target.read_text().replace('Synthetic renderer fixture', 'A later editorial title')
        target.write_text(maintained)
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['changes'], [])
        self.assertTrue(report['requests'][0]['subsequently_edited'])
        self.assertEqual(target.read_text(), maintained)

    def test_created_input_changes_require_editorial_workflow(self):
        request, filename = self.request()
        self.execute('apply')
        request['summary'] = 'A changed source input must not overwrite an existing study.'
        self.approve(request, filename)
        self.assert_blocked('created request changed')

    def test_created_textual_art_maintenance_preserves_original_approval(self):
        request, filename = self.request()
        self.assertEqual(self.execute('apply')['errors'], [])
        art = self.root / factory.artwork_path(request)
        old_art = factory.sha256(art.read_bytes())
        im = Image.open(art).convert('RGB')
        im.putpixel((230, 160), (150, 145, 130))
        im.save(art, 'WEBP', lossless=True)
        receipts = factory.load_receipts(self.root)
        row = receipts['pages'][factory.output_path(request)]
        review = dict(request['illustration']['style_review'], sha256=factory.sha256(art.read_bytes()))
        row['artwork_maintenance'] = {'original_art_sha256': old_art,
            'input_digest': factory.request_inputs(self.root, filename)[3], 'style_review': review}
        self.write(factory.RECEIPTS, json.dumps(receipts))
        self.assertEqual(self.execute('apply')['errors'], [])
        request['summary'] = 'Unreviewed source change'
        self.save(request, filename)
        self.assert_blocked('created request changed')

    def test_missing_created_page_is_not_silently_recreated(self):
        request, _ = self.request()
        self.execute('apply')
        (self.root / factory.output_path(request)).unlink()
        self.assert_blocked('previously created page is missing')

    def test_unrelated_existing_target_is_preserved(self):
        request, _ = self.request()
        original = 'Existing independently maintained page'
        self.write(factory.output_path(request), original)
        self.assert_blocked('outside factory ownership')
        self.assertEqual((self.root / factory.output_path(request)).read_text(), original)

    def test_batch_is_all_or_nothing(self):
        valid, _ = self.request('textual')
        bad, name = self.request('thematic')
        bad['approval']['input_sha256'] = '0' * 64
        self.save(bad, name)
        self.assert_blocked('stale approval')
        self.assertFalse((self.root / factory.output_path(valid)).exists())

    def test_stale_content_approval_is_rejected(self):
        request, _ = self.request()
        self.write(request['sections'][0]['source'], BODY + '<p>A changed editorial claim.</p>')
        self.assert_blocked('stale approval')

    def test_textual_art_style_gate(self):
        from check_sutta_structure import textual_palette_errors
        request, filename = self.request()
        art = self.root / factory.artwork_path(request)
        self.assertEqual(list(textual_palette_errors(art)), [])
        del request['illustration']['style_review']
        self.approve(request, filename)
        self.assert_blocked('Missing textual illustration visual review')

    def test_textual_coloured_wash_rejected(self):
        from check_sutta_structure import textual_palette_errors
        request, filename = self.request()
        art = self.root / factory.artwork_path(request)
        im = Image.new('RGB', (540, 360), 'white')
        im.paste((225, 160, 75), (20, 20, 520, 340))
        im.save(art, 'WEBP', lossless=True)
        self.assertTrue(any('strong colour' in e for e in textual_palette_errors(art)))
        self.approve(request, filename)
        self.assert_blocked('strong colour')

    def test_stale_art_approval_is_rejected(self):
        request, _ = self.request()
        path = self.root / factory.artwork_path(request)
        image = Image.open(path).convert('RGB')
        image.putpixel((250, 160), (10, 20, 30))
        image.save(path, 'WEBP', lossless=True)
        self.assert_blocked('stale approval')

    def test_stale_metadata_approval_is_rejected(self):
        request, filename = self.request()
        request['directory']['theme'] = 'view'
        self.save(request, filename)
        self.assert_blocked('stale approval')

    def test_missing_editorial_check_is_rejected(self):
        request, filename = self.request()
        request['approval']['checks'].remove('full-context')
        self.save(request, filename)
        self.assert_blocked('required editorial')

    def test_no_automatic_complete_status(self):
        request, filename = self.request()
        request['research']['status'] = 'complete'
        self.approve(request, filename)
        self.assert_blocked('completeness is a separate')

    def test_authoring_example_is_not_a_publishable_request(self):
        request, filename = self.request()
        request['example_only'] = True
        self.approve(request, filename)
        self.assert_blocked('authoring example is not a publishable')

    def test_missing_required_section_is_rejected(self):
        request, filename = self.request()
        request['sections'].pop()
        self.approve(request, filename)
        self.assert_blocked('Missing substantive section')

    def test_empty_section_is_rejected(self):
        request, filename = self.request()
        self.write(request['sections'][0]['source'], '<p>TODO</p>')
        self.approve(request, filename)
        self.assert_blocked('Missing substantive section')

    def test_missing_or_unreferenced_primary_sources_are_rejected(self):
        request, filename = self.request()
        request['research']['primary_sources'] = ['https://suttacentral.net/mn2']
        self.approve(request, filename)
        self.assert_blocked('must be cited')

    def test_fragment_script_and_event_handler_rejected_even_for_draft(self):
        for fragment in ('<script>alert(1)</script>', '<p onclick="alert(1)">Test</p>', '<a href="javascript:alert(1)">Test</a>'):
            with self.subTest(fragment=fragment):
                request, filename = self.request(ready=False)
                self.write(request['sections'][0]['source'], fragment)
                self.assertTrue(self.execute()['errors'])

    def test_fragment_translation_provenance(self):
        pin = 'a' * 40
        passage = (f'<figure class="ebs-source-passage" data-translation="ebs" '
                   f'data-first="dn5:11.8" data-last="dn5:11.10" data-source-revision="{pin}">'
                   '<blockquote lang="pi">Synthetic primary source.</blockquote>'
                   '<blockquote lang="en">Synthetic EBS rendering.</blockquote>'
                   '<figcaption><a href="https://example.org/source">Fixture range</a> · EBS translation.</figcaption></figure>')
        chinese = passage.replace('dn5:11.8', 'da23:t0099c27').replace('dn5:11.10', 'da23:t0100a05')
        comparison = ('<blockquote data-translation-role="comparison">Synthetic comparison.'
                      '<cite><a href="https://example.org/comparison">Comparison — Fixture Translator</a></cite></blockquote>')
        self.assertEqual(factory.Fragment(passage + chinese + comparison).errors, [])
        request, filename = self.request(ready=False)
        self.write(request['sections'][1]['source'], passage + chinese + comparison)
        inputs = factory.request_inputs(self.root, filename)
        rendered = factory.render_request(self.root, inputs[0], inputs[1], draft=True)
        for expected in (passage, chinese, comparison):
            self.assertIn(expected, rendered)

    def test_fragment_translation_metadata_does_not_weaken_safety(self):
        for attrs in (
            'data-unknown="value"',
            'data-translation="other"',
            'data-translation',
            'data-translation-role="default"',
            'data-first=""',
            'data-last="&lt;script&gt;"',
            'data-source-revision="main"',
            'data-source-revision',
            'data-translation="ebs" data-translation-role="comparison"',
            'data-translation="ebs" onclick="alert(1)"',
            'data-translation="ebs" data-translation="ebs"',
        ):
            with self.subTest(attrs=attrs):
                self.assertTrue(factory.Fragment(f'<figure {attrs}><p>Fixture.</p></figure>').errors)
        self.assertTrue(factory.Fragment('<a data-translation="ebs" href="javascript:alert(1)">Fixture</a>').errors)

    def test_fragment_keyboard_focus_for_labelled_scroll_region(self):
        valid = '<div role="region" aria-label="Comparison" tabindex="0"><p>Text</p></div>'
        self.assertEqual(factory.Fragment(valid).errors, [])
        for invalid in (
            '<div role="region" aria-label="Comparison" tabindex="1"><p>Text</p></div>',
            '<div role="region" tabindex="0"><p>Text</p></div>',
            '<p tabindex="0">Text</p>',
        ):
            with self.subTest(invalid=invalid):
                self.assertIn('Fragment tabindex requires a labelled region with value 0', factory.Fragment(invalid).errors)

    def test_fragment_balance_and_table_headers_checked(self):
        request, _ = self.request(ready=False)
        self.write(request['sections'][0]['source'], '<table><tr><th>Title</th></tr></table>')
        self.assert_blocked('explicit scope')
        self.write(request['sections'][0]['source'], '<p><strong>Text</p>')
        self.assert_blocked('Unbalanced')

    def test_incomplete_fragment_tails_cannot_consume_generated_shell(self):
        request, filename = self.request(ready=False)
        for tail in ('<!--', '<!-- unfinished', '<a', '<a title="unfinished', '<!', '<'):
            with self.subTest(tail=tail):
                self.write(request['sections'][-1]['source'], BODY + tail)
                self.assert_blocked('Unterminated fragment markup')

    def test_self_closing_nonvoid_elements_are_rejected(self):
        request, filename = self.request(ready=False)
        for token in ('<p/>', '<a href="https://suttacentral.net/mn1"/>'):
            self.write(request['sections'][-1]['source'], BODY + token)
            self.assert_blocked('explicit closing tags')

    def test_traversal_and_cross_request_fragments_rejected(self):
        request, filename = self.request(ready=False)
        for source in ('../../outside.fragment', '_page_requests/textual-mn999/../outside.fragment', '_page_requests/other/source.fragment'):
            with self.subTest(source=source):
                request['sections'][0]['source'] = source
                self.save(request, filename)
                self.assertTrue(self.execute()['errors'])

    def test_symlink_input_and_target_parent_rejected(self):
        request, _ = self.request()
        path = self.root / request['sections'][0]['source']
        path.unlink()
        outside = self.base / 'outside.fragment'
        outside.write_text(BODY)
        path.symlink_to(outside)
        self.assert_blocked('Symlinked')

    def test_duplicate_ids_and_dangling_anchors_rejected(self):
        request, filename = self.request()
        self.write(request['sections'][0]['source'], BODY + '<p id="study-context">Duplicate</p>')
        self.approve(request, filename)
        self.assert_blocked('Duplicate page ID')
        self.write(request['sections'][0]['source'], BODY + '<p><a href="#missing-anchor">Missing</a></p>')
        self.approve(request, filename)
        self.assert_blocked('Missing local link anchor')

    def test_missing_local_link_is_rejected(self):
        request, filename = self.request()
        self.write(request['sections'][0]['source'], BODY + '<p><a href="/does-not-exist.html">Missing</a></p>')
        self.approve(request, filename)
        self.assert_blocked('Missing local link target')

    def test_links_to_unpublished_source_paths_are_rejected(self):
        request, filename = self.request()
        self.write(request['sections'][0]['source'], BODY + '<p><a href="/' + request['sections'][1]['source'] + '">Source fragment</a></p>')
        self.approve(request, filename)
        self.assert_blocked('unpublished source path')

    def test_crosslinks_between_new_pages_are_validated_as_a_batch(self):
        first, filename = self.request('textual')
        second, _ = self.request('thematic')
        self.write(first['sections'][0]['source'], BODY + '<p><a href="/fixture-theme.html#coverage">Another new page</a></p>')
        self.approve(first, filename)
        self.assertEqual(self.execute('apply')['errors'], [])

    def test_unique_artwork_is_required(self):
        request, filename = self.request()
        self.write('assets/lotus/concepts/duplicate.webp', '')
        (self.root / 'assets/lotus/concepts/duplicate.webp').write_bytes((self.root / factory.artwork_path(request)).read_bytes())
        self.assert_blocked('duplicates an existing image')

    def test_invalid_image_dimensions_are_rejected(self):
        request, filename = self.request()
        Image.new('RGB', (100, 100), 'white').save(self.root / factory.artwork_path(request), 'WEBP')
        self.approve(request, filename)
        self.assert_blocked('540 × 360')

    def test_missing_image_is_a_draft_blocker_not_public_placeholder(self):
        request, filename = self.request(ready=False)
        (self.root / factory.artwork_path(request)).unlink()
        report = self.execute()
        self.assertEqual(report['errors'], [])
        self.assertIn('Missing unique illustration', ' '.join(report['requests'][0]['blockers']))
        request['publication'] = 'ready'
        self.approve(request, filename)
        self.assert_blocked('Missing unique illustration')

    def test_concept_catalogue_and_language_profiles_cannot_be_omitted(self):
        request, filename = self.request('concept')
        request['concept_inputs']['indic_terms'].pop('xct')
        self.approve(request, filename)
        self.assert_blocked('Tibetan search profiles')

    def test_inventory_terms_reject_all_line_breaking_controls(self):
        request, filename = self.request('concept')
        for control in ('\r', '\n', '\v', '\x85', '\u2028', '\u2029'):
            with self.subTest(control=repr(control)):
                request['concept_inputs']['indic_terms']['san'] = ['fixture' + control + 'broken']
                self.approve(request, filename)
                self.assert_blocked('explicit nonempty search terms')

    def test_concept_empty_family_catalogue_is_rejected(self):
        request, filename = self.request('concept')
        profile_path = request['concept_inputs']['definitions']
        profile = json.loads((self.root / profile_path).read_text())
        profile['families'] = []
        self.write(profile_path, json.dumps(profile))
        self.approve(request, filename)
        self.assert_blocked('Empty catalogue')

    def test_existing_concept_profiles_not_overwritten(self):
        request, _ = self.request('concept')
        self.write('scripts/concept-definitions/fixture-concept.json', '{"existing":true}')
        self.assert_blocked('definition profile already exists')

    def test_thematic_directory_reserves_speech_position(self):
        request, _ = self.request('thematic', ident='speech-in-early-buddhism')
        directory = '<div class="theme-directory"><a class="theme-entry" href="/ethical-purification-in-early-buddhism.html">Ethics</a><a class="theme-entry" href="/ethical-purification-to-jhana.html">Jhāna</a><a class="theme-entry" href="/faq.html">FAQ</a></div>'
        result = factory.insert_directory(directory, request)
        self.assertLess(result.index('/ethical-purification-in-early-buddhism.html'), result.index('/speech-in-early-buddhism.html'))
        self.assertLess(result.index('/speech-in-early-buddhism.html'), result.index('/ethical-purification-to-jhana.html'))

    def test_thematic_summary_required_and_rendered(self):
        request, filename = self.request('thematic')
        report, updates, _ = factory.plan(self.root)
        self.assertEqual(report['errors'], [])
        self.assertIn('ts-section study-part ts-summary', updates['fixture-theme.html'])
        self.assertIn('ebs-thematic-reader', updates['fixture-theme.html'])
        self.assertIn('/assets/thematic-reader.css', updates['fixture-theme.html'])
        self.assertIn('/assets/thematic-reader.js', updates['fixture-theme.html'])
        self.assertIn('<h2 id="extended-summary">Summary</h2>', updates['fixture-theme.html'])
        request['sections'][0]['id'] = 'overview'
        self.approve(request, filename)
        self.assert_blocked('must start with an extended-summary')

    def test_thematic_summary_needs_paragraphs_and_evidence(self):
        request, filename = self.request('thematic')
        self.write(request['sections'][0]['source'], '<p>Too short and no evidence link.</p>')
        self.approve(request, filename)
        self.assert_blocked('opening summary needs at least two paragraphs')

    def test_thematic_connections_remain_last(self):
        request, filename = self.request('thematic')
        request['sections'] = list(reversed(request['sections']))
        self.approve(request, filename)
        self.assert_blocked('closes with connections')

    def test_existing_directory_and_registry_bytes_are_preserved(self):
        self.request()
        before = (self.root / 'texts/sutta-studies.html').read_text()
        art_before = (self.root / 'assets/white-lotus.js').read_text()
        report, updates, _ = factory.plan(self.root)
        self.assertEqual(report['errors'], [])
        inserted = updates['texts/sutta-studies.html']
        self.assertIn(before.split('<div class="ts-grid">')[0], inserted)
        self.assertTrue(inserted.endswith(before.split('<div class="ts-grid">')[1]))
        self.assertEqual(updates['assets/white-lotus.js'].replace('\n ["mn999","A small synthetic mark used only by the automated test"],', ''), art_before)

    def test_exact_pre_registered_art_is_reused_without_registry_edit(self):
        request, _ = self.request('concept')
        path = self.root / 'assets/white-lotus.js'
        source = factory.insert_art_registry(path.read_text(), request)
        path.write_text(source)
        self.assertEqual(factory.insert_art_registry(source, request), source)
        report, updates, _ = factory.plan(self.root)
        self.assertEqual(report['errors'], [])
        self.assertNotIn('assets/white-lotus.js', updates)
        conflicting = copy.deepcopy(request)
        conflicting['illustration']['alt'] = 'Different illustration description'
        with self.assertRaisesRegex(ValueError, 'conflicting or duplicate'):
            factory.insert_art_registry(source, conflicting)
        canonical = json.dumps([request['id'], request['illustration']['alt']], ensure_ascii=False, separators=(',', ':'))
        duplicate = source.replace(canonical + ',', canonical + ',' + canonical + ',')
        with self.assertRaisesRegex(ValueError, 'conflicting or duplicate'):
            factory.insert_art_registry(duplicate, request)

    def test_ambiguous_directory_fails_without_writes(self):
        request, _ = self.request()
        path = self.root / 'texts/sutta-studies.html'
        path.write_text(path.read_text().replace('</div></div>', '</div><div class="ts-grid"></div></div>'))
        self.assert_blocked('Ambiguous directory')

    def test_existing_directory_entry_is_not_duplicated(self):
        request, _ = self.request()
        path = self.root / 'texts/sutta-studies.html'
        path.write_text(path.read_text().replace('</div></div>', '<a href="/texts/mn999.html">Existing planned link</a></div></div>'))
        self.assert_blocked('Directory already refers')

    def test_digests_are_stable_and_metadata_only_approval_does_not_approve_itself(self):
        request, filename = self.request(ready=False)
        first = self.execute('digest')
        second = self.execute('digest')
        self.assertEqual(first['requests'][0]['input_digest'], second['requests'][0]['input_digest'])
        self.assertFalse((self.root / factory.output_path(request)).exists())
        self.assertNotIn('approval', json.loads((self.root / filename).read_text()))

    def test_changed_directory_rejects_expected_plan(self):
        request, _ = self.request()
        initial = self.execute()
        path = self.root / 'texts/sutta-studies.html'
        path.write_text(path.read_text() + '\n<!-- concurrent editorial change -->\n')
        report = self.execute('apply', initial['plan_digest'])
        self.assertIn('expected audited digest', ' '.join(report['errors']))
        self.assertFalse((self.root / factory.output_path(request)).exists())

    def test_input_change_after_planning_is_rejected(self):
        request, _ = self.request()
        report, updates, _ = factory.plan(self.root)
        self.write(request['sections'][0]['source'], BODY + '<p>Changed after planning.</p>')
        with self.assertRaisesRegex(ValueError, 'inputs changed'):
            factory.apply_changes(self.root, report, updates)
        self.assertFalse((self.root / factory.output_path(request)).exists())

    def test_withdrawn_ready_state_or_approval_is_rechecked_before_apply(self):
        request, filename = self.request()
        for withdrawal in ('publication', 'approval'):
            with self.subTest(withdrawal=withdrawal):
                request['publication'] = 'ready'
                self.approve(request, filename)
                report, updates, _ = factory.plan(self.root)
                request[withdrawal] = 'draft' if withdrawal == 'publication' else {}
                self.save(request, filename)
                with self.assertRaisesRegex(ValueError, 'approval changed'):
                    factory.apply_changes(self.root, report, updates)
                self.assertFalse((self.root / factory.output_path(request)).exists())

    def test_output_change_after_planning_is_rejected(self):
        self.request()
        report, updates, _ = factory.plan(self.root)
        self.write('texts/sutta-studies.html', 'A concurrent directory edit')
        with self.assertRaisesRegex(ValueError, 'Output changed'):
            factory.apply_changes(self.root, report, updates)

    def test_failed_write_rolls_back_created_and_modified_files(self):
        request, _ = self.request()
        original = (self.root / 'texts/sutta-studies.html').read_bytes()
        report, updates, _ = factory.plan(self.root)
        real_replace = factory.os.replace
        count = 0
        def fail_second(source, target):
            nonlocal count
            count += 1
            if count == 2:
                raise OSError('Synthetic disk failure')
            return real_replace(source, target)
        with patch.object(factory.os, 'replace', side_effect=fail_second):
            with self.assertRaisesRegex(OSError, 'restored'):
                factory.apply_changes(self.root, report, updates)
        self.assertFalse((self.root / factory.output_path(request)).exists())
        self.assertEqual(original, (self.root / 'texts/sutta-studies.html').read_bytes())

    def test_reports_cannot_be_written_into_site(self):
        with self.assertRaisesRegex(ValueError, 'outside'):
            factory.run(self.root, 'demo', self.root / 'draft-previews')

    def test_preview_symlink_cannot_escape_report_directory(self):
        self.request(ready=False)
        self.out.mkdir()
        (self.out / 'previews').symlink_to(self.root, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, 'Symlinked'):
            self.execute()

    def test_verify_requires_completed_ready_creation(self):
        self.request()
        self.assertIn('changes remain', ' '.join(self.execute('verify')['errors']))
        self.execute('apply')
        self.assertEqual(self.execute('verify')['errors'], [])

    def test_demo_renders_three_unpublished_templates_only(self):
        source_art = self.root / 'assets/lotus/concepts/anapanasati.webp'
        source_art.parent.mkdir(parents=True)
        Image.new('RGB', (540, 360), 'white').save(source_art, format='WEBP')
        original_registry = (self.root / 'assets/white-lotus.js').read_bytes()
        report = factory.demo(self.root, self.out)
        self.assertEqual(report['summary']['draft'], 3)
        self.assertEqual(len(list((self.out / 'previews').rglob('*.html'))), 3)
        self.assertEqual(report['changes'], [])
        self.assertFalse((self.root / '_page_requests').exists())
        preview = self.out / 'previews'
        self.assertIn('["page-factory-demo",', (preview / 'assets/white-lotus.js').read_text())
        self.assertEqual((preview / 'assets/lotus/concepts/page-factory-demo.webp').read_bytes(), source_art.read_bytes())
        self.assertEqual((self.root / 'assets/white-lotus.js').read_bytes(), original_registry)
        self.assertFalse((self.root / 'assets/lotus/concepts/page-factory-demo.webp').exists())
        for path in (self.out / 'previews').rglob('*.html'):
            html = path.read_text()
            self.assertIn('noindex,nofollow', html)
            self.assertIn('data-page-factory-contents', html)
            self.assertIn('Unpublished template preview', html)


if __name__ == '__main__':
    unittest.main()
