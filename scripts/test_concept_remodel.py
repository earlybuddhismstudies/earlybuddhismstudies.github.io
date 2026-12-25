"""Preservation and review-boundary tests using explicitly synthetic source HTML."""
from __future__ import annotations

from collections import Counter
import copy
from html.parser import HTMLParser
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import concept_remodel as remodel
from check_concept_quality import Page, SECTIONS
import page_factory


PAGE = 'study/fixture/index.html'
RECIPE = '_concept_remodels/remodel-fixture.json'
SOURCE = 'https://suttacentral.net/mn1/pli/ms#1.1'
RECEIPTS = 'scripts/concept-remodel/applied.json'
CHECKS = {'arrangement', 'preservation', 'citations', 'anchors', 'desktop-mobile'}
COVERAGE = '<section id="research-coverage"><h2>Research Coverage</h2><p id="coverage-status">Partial synthetic fixture; no source or parallel was reviewed. Outstanding work remains.</p></section>'
QUOTE = '<blockquote id="quote-a" cite="' + SOURCE + '"><p>Synthetic quotation fixture; this is not canonical wording.</p><cite>Fixture attribution, with <a href="' + SOURCE + '">an example source address</a>.</cite></blockquote>'


def fixture_html():
    return '''<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Synthetic Concept fixture</title>
<link rel="stylesheet" href="/assets/concept-magazine.css?v=fixture-a" data-concept-magazine-style>
<meta name="ebs-template" content="concept-magazine">
<meta name="ebs-template-version" content="fixture-a">
</head><body class="text-studies-page"><header>Synthetic fixture only</header>
<main class="text-studies-shell"><a href="/concepts.html">Concept Studies</a>
<section class="ts-hero"><h1>Fixture</h1><p class="ts-lead">No research finding is represented.</p></section>
<section class="ts-section" id="study-body">
<section id="concept-overview"><h2>Overview</h2><p id="intro-claim">A synthetic introductory claim with an unresolved qualification.</p>
<figure id="intro-figure"><img src="/assets/lotus/concepts/fixture.webp" alt="Synthetic test mark"><figcaption>Fixture illustration only.</figcaption></figure></section>
<section id="lexical-analysis"><h2>Lexical Analysis</h2><p>Unchanged lexical fixture.</p></section>
<section id="unique-formulations"><h2>Unique Formulations</h2><p>Unchanged formulation fixture; no definition catalogue exists.</p></section>
<section id="occurrence-register"><h2>Complete Occurrence Register</h2><p><a href="register.html#fixture-record">A synthetic register link</a>, not a claim of completed coverage.</p></section>
<section id="comparative-studies"><h2>Comparative Studies</h2><p id="comparative-prologue">Independent review has not been performed in this technical fixture.</p>
<h3 id="question-a">First fixture question</h3><p id="claim-a">Synthetic assertion A remains provisional. <a href="''' + SOURCE + '''">Example address A</a>.</p>
''' + QUOTE + '''
<h3 id="question-b">Second fixture question</h3><p id="claim-b">Synthetic assertion B retains its counterexample and limits. <a href="''' + SOURCE + '''">Example address B</a>.</p>
<p id="archive-boundary">Archived context stays with the research record.</p>
<details id="archive-records"><summary>Archived fixture record</summary><p id="historical-record">Historical wording, not a current conclusion.</p></details></section>
<section id="research-findings"><h2>Research Findings</h2><p id="findings-prologue">No substantive source interpretation is part of this fixture.</p>
<h3 id="result-question">Third fixture question</h3><p id="claim-c">Synthetic assertion C remains uncertain.</p></section>
''' + COVERAGE + '''
<section id="related-concepts"><h2>Related Concepts</h2><p><a href="#question-a">Stable local anchor</a> and further synthetic study.</p></section>
</section></main><script src="/assets/site-navigation.js?v=fixture-a" defer></script></body></html>'''


class Inventory(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.ids, self.references, self.texts = Counter(), Counter(), Counter()
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key == 'id':
                self.ids[value] += 1
            elif key in {'href', 'src', 'cite'}:
                self.references[(key, value)] += 1

    def handle_data(self, text):
        if text.strip():
            self.texts[text] += 1


class RemodelFixture(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        self.root, self.out = self.base / 'repo', self.base / 'report'
        self.root.mkdir()
        self.write(PAGE, fixture_html())
        self.write('concepts.html', '<!doctype html><html><body><a href="/' + PAGE + '">Synthetic fixture</a></body></html>')
        self.write(RECEIPTS, '{"schema_version":1,"requests":{}}\n')
        self.write('assets/search-references.json', '[]\n')
        self.write('scripts/template-rules.json', (Path(__file__).parent / 'template-rules.json').read_text())
        self.write('study/fixture/register.html', '<!doctype html><html><body><p id="fixture-record">Synthetic record</p></body></html>')
        self.write('assets/lotus/concepts/fixture.webp', 'A synthetic test placeholder, not published image content.')
        # Index derivation itself has a separate owner. This fixture keeps the
        # real integration call and proves it runs only for approved changes.
        self.index_builder = patch.object(page_factory, 'source_index', side_effect=self.synthetic_index).start()
        self.addCleanup(patch.stopall)

    def synthetic_index(self, root, updates):
        records = [{'path': path, 'sha256': page_factory.sha256(value)}
                   for path, value in sorted(updates.items()) if path.endswith('/index.html')]
        return json.dumps(records, sort_keys=True) + '\n'

    def write(self, relative, content):
        target = self.root / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(content, encoding='utf-8')
        return target

    def save(self, request):
        return self.write(RECIPE, json.dumps(request, ensure_ascii=False, indent=2) + '\n')

    def request(self, ready=True):
        request = {
            'schema_version': 1, 'id': 'remodel-fixture', 'page': PAGE,
            'source_sha256': remodel.source_digest((self.root / PAGE).read_text(), PAGE),
            'publication': 'draft', 'mode': 'reorganize',
            'front': [{'id': 'concept-overview'}],
            'chapters': [
                {'id': 'reader-second', 'blocks': [{'heading_id': 'question-b', 'until_id': 'archive-boundary'}]},
                {'id': 'reader-first', 'blocks': [{'heading_id': 'question-a'}]},
                {'id': 'reader-third', 'blocks': [{'heading_id': 'result-question'}]},
            ],
            'back': [{'id': 'related-concepts'}],
        }
        self.save(request)
        if ready:
            self.approve(request)
        return request

    def approve(self, request, checks=None):
        request['publication'] = 'draft'
        self.save(request)
        digest = remodel.request_inputs(self.root, RECIPE)[2]
        request['approval'] = {
            'input_sha256': digest, 'reviewed': '2026-12-25',
            'reference': 'https://github.com/example/synthetic-fixture/commit/review',
            'checks': sorted(checks if checks is not None else CHECKS),
        }
        request['publication'] = 'ready'
        self.save(request)

    def execute(self, mode='plan', expected=None):
        return remodel.run(self.root, mode, self.out, expected)

    def snapshot(self):
        return {path.relative_to(self.root).as_posix(): path.read_bytes()
                for path in self.root.rglob('*') if path.is_file() and '.git' not in path.relative_to(self.root).parts}

    def assert_blocked(self, text=None):
        before = self.snapshot()
        report = self.execute('apply')
        self.assertTrue(report['errors'], report)
        if text:
            self.assertIn(text.lower(), ' '.join(report['errors']).lower())
        self.assertFalse(report['applied'])
        self.assertEqual(report['changes'], [])
        self.assertEqual(self.snapshot(), before)
        return report


class ConceptRemodelTests(RemodelFixture):
    def test_empty_queue_is_successful_noop_without_catalogue_or_index_work(self):
        before = self.snapshot()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['changes'], [])
        self.assertEqual(report['summary']['total'], 0)
        self.assertEqual(self.snapshot(), before)
        self.index_builder.assert_not_called()

    def test_draft_renders_preview_without_any_repository_write(self):
        self.request(ready=False)
        before = self.snapshot()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['requests'][0]['status'], 'draft')
        self.assertEqual(report['changes'], [])
        self.assertEqual(self.snapshot(), before)
        preview = (self.out / 'previews' / PAGE).read_text()
        self.assertIn('reader-second', preview)
        self.assertIn(QUOTE, preview)
        self.index_builder.assert_not_called()

    def test_reorder_preserves_claims_quotes_ids_links_coverage_and_core_order(self):
        original = (self.root / PAGE).read_text()
        old = Inventory(original)
        self.request()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [], report)
        after = (self.root / PAGE).read_text()
        new = Inventory(after)
        for ident, count in old.ids.items():
            self.assertEqual(new.ids[ident], count, ident)
        self.assertTrue(all(count == 1 for count in new.ids.values()))
        for reference, count in old.references.items():
            self.assertGreaterEqual(new.references[reference], count, reference)
        for text, count in old.texts.items():
            self.assertGreaterEqual(new.texts[text], count, text)
        self.assertEqual(after.count(QUOTE), 1)
        self.assertIn(COVERAGE, after)
        self.assertLess(after.index('id="question-b"'), after.index('id="question-a"'))
        self.assertEqual(Page(after).headings, list(SECTIONS))
        self.assertIn('coverage-status', Page(after).concealed_ids)
        self.assertNotIn('question-b', Page(after).concealed_ids)
        self.assertEqual(report['changed_pages'], [PAGE])
        self.assertEqual(set(report['changed_paths']), {PAGE, RECEIPTS, 'assets/search-references.json'})
        self.assertGreaterEqual(self.index_builder.call_count, 1)
        self.assertFalse((self.root / 'scripts/concept-definitions').exists())
        self.assertNotIn('id="definition-catalogue"', after)

    def test_archived_paragraph_boundary_stays_in_reference_disclosure(self):
        self.request()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        page = Page((self.root / PAGE).read_text())
        self.assertIn('archive-boundary', page.concealed_ids)
        self.assertIn('historical-record', page.concealed_ids)
        self.assertNotIn('claim-b', page.concealed_ids)

    def test_explicit_summary_boundary_keeps_the_archive_disclosure_intact(self):
        request = self.request(ready=False)
        request['chapters'][0]['blocks'][0] = {'heading_id': 'question-b', 'until_summary_text': 'Archived fixture record'}
        self.approve(request)
        self.assertEqual(self.execute('apply')['errors'], [])
        page = Page((self.root / PAGE).read_text())
        self.assertNotIn('archive-boundary', page.concealed_ids)
        self.assertIn('historical-record', page.concealed_ids)

    def test_crossing_disclosure_without_boundary_is_blocked(self):
        request = self.request(ready=False)
        request['chapters'][0]['blocks'][0] = {'heading_id': 'question-b'}
        self.approve(request)
        self.assert_blocked()

    def test_ambiguous_heading_text_is_blocked(self):
        original = (self.root / PAGE).read_text().replace('Second fixture question', 'First fixture question')
        self.write(PAGE, original)
        request = self.request(ready=False)
        request['chapters'][1]['blocks'][0] = {'heading_text': 'First fixture question', 'within': 'comparative-studies'}
        self.approve(request)
        self.assert_blocked()

    def test_exact_heading_text_with_container_is_supported(self):
        request = self.request(ready=False)
        request['chapters'][1]['blocks'][0] = {'heading_text': 'First fixture question', 'within': 'comparative-studies'}
        self.approve(request)
        self.assertEqual(self.execute('apply')['errors'], [])
        self.assertEqual((self.root / PAGE).read_text().count(QUOTE), 1)

    def test_cross_container_boundary_is_blocked(self):
        request = self.request(ready=False)
        request['chapters'][0]['blocks'][0]['until_id'] = 'result-question'
        self.approve(request)
        self.assert_blocked()

    def test_overlapping_heading_and_whole_container_are_blocked(self):
        request = self.request(ready=False)
        request['front'].append({'id': 'comparative-studies'})
        self.approve(request)
        self.assert_blocked()

    def test_same_heading_selected_twice_is_blocked(self):
        request = self.request(ready=False)
        request['chapters'][2]['blocks'] = [{'heading_id': 'question-a'}]
        self.approve(request)
        self.assert_blocked()

    def test_stale_source_blocks_all_output(self):
        self.request()
        self.write(PAGE, (self.root / PAGE).read_text().replace('Synthetic assertion A', 'A later editorial assertion'))
        self.assert_blocked('source')

    def test_source_pin_ignores_only_managed_template_resources(self):
        request = self.request()
        original = (self.root / PAGE).read_text()
        changed = original.replace('fixture-a', 'fixture-b')
        self.assertEqual(remodel.source_digest(original, PAGE), remodel.source_digest(changed, PAGE))
        self.assertNotEqual(remodel.source_digest(original, PAGE), remodel.source_digest(original.replace('Synthetic assertion A', 'Changed assertion'), PAGE))
        self.write(PAGE, changed)
        self.assertEqual(self.execute('apply')['errors'], [])
        self.assertIn('fixture-b', (self.root / PAGE).read_text())
        self.assertEqual(request['source_sha256'], remodel.source_digest(original, PAGE))

    def test_changed_request_invalidates_review_digest(self):
        request = self.request()
        request['chapters'][1], request['chapters'][2] = request['chapters'][2], request['chapters'][1]
        self.save(request)
        self.assert_blocked()

    def test_missing_arrangement_review_is_blocked(self):
        request = self.request()
        request['approval']['checks'].remove('arrangement')
        self.save(request)
        self.assert_blocked()

    def test_expected_plan_hash_stops_application(self):
        self.request()
        before = self.snapshot()
        report = self.execute('apply', '0' * 64)
        self.assertTrue(report['errors'])
        self.assertFalse(report['applied'])
        self.assertEqual(self.snapshot(), before)

    def test_idempotence_and_later_edits_are_preserved(self):
        self.request()
        first = self.execute('apply')
        self.assertEqual(first['errors'], [])
        first_index_calls = self.index_builder.call_count
        before = self.snapshot()
        second = self.execute('apply')
        self.assertEqual(second['errors'], [])
        self.assertEqual(second['changes'], [])
        self.assertEqual(second['requests'][0]['status'], 'preserved')
        self.assertEqual(self.snapshot(), before)
        maintained = (self.root / PAGE).read_text().replace('Synthetic assertion A', 'A later editorial assertion')
        self.write(PAGE, maintained)
        third = self.execute('apply')
        self.assertEqual(third['errors'], [])
        self.assertEqual(third['changes'], [])
        self.assertEqual((self.root / PAGE).read_text(), maintained)
        self.assertTrue(third['requests'][0]['subsequently_edited'])
        self.assertEqual(self.execute('verify')['errors'], [])
        self.assertEqual(self.index_builder.call_count, first_index_calls)

    def test_applied_request_change_requires_new_editorial_workflow(self):
        request = self.request()
        self.assertEqual(self.execute('apply')['errors'], [])
        request['chapters'][1], request['chapters'][2] = request['chapters'][2], request['chapters'][1]
        self.save(request)
        self.assert_blocked()

    def test_source_change_after_planning_prevents_all_writes(self):
        self.request()
        report, updates, _ = remodel.plan(self.root)
        self.assertEqual(report['errors'], [])
        self.write(PAGE, (self.root / PAGE).read_text().replace('Synthetic assertion A', 'A concurrent editorial assertion'))
        before = self.snapshot()
        with self.assertRaises(ValueError):
            remodel.apply_changes(self.root, report, updates)
        self.assertEqual(self.snapshot(), before)

    def test_review_change_after_planning_prevents_all_writes(self):
        request = self.request()
        report, updates, _ = remodel.plan(self.root)
        request['approval']['reference'] = 'https://github.com/example/changed-review'
        self.save(request)
        before = self.snapshot()
        with self.assertRaises(ValueError):
            remodel.apply_changes(self.root, report, updates)
        self.assertEqual(self.snapshot(), before)

    def test_out_of_scope_unindexed_missing_and_pilot_pages_are_blocked(self):
        for page in ('research.html', 'study/unindexed/index.html', 'study/missing/index.html', 'study/anapanasati/index.html', '../outside.html'):
            with self.subTest(page=page):
                request = self.request(ready=False)
                request['page'] = page
                if page in {'study/unindexed/index.html', 'study/anapanasati/index.html'}:
                    self.write(page, fixture_html())
                request['publication'] = 'ready'
                self.save(request)
                self.assert_blocked()

    def test_report_and_preview_destination_must_be_outside_repository(self):
        self.request(ready=False)
        with self.assertRaises(ValueError):
            remodel.run(self.root, 'plan', self.root / 'reports')

    def compose_request(self, ready=True):
        request = self.request(ready=False)
        request['mode'] = 'compose'
        fragment = '_concept_remodels/remodel-fixture/addition.fragment'
        self.write(fragment, '<h3>Additional synthetic section</h3><p id="added-claim">A supplied editorial fixture, not a canonical claim. <a href="' + SOURCE + '">Fixture source address</a>.</p>')
        request['chapters'].append({'id': 'reader-addition', 'blocks': [{'fragment': fragment}]})
        self.save(request)
        if ready:
            self.approve(request, CHECKS | {'sources', 'full-context', 'parallel-status'})
            request['approval']['primary_sources'] = [SOURCE]
            self.save(request)
        return request, fragment

    def test_compose_adds_only_supplied_content_and_preserves_original_material(self):
        original = Inventory((self.root / PAGE).read_text())
        request, fragment = self.compose_request()
        body = (self.root / fragment).read_text()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [], report)
        output = (self.root / PAGE).read_text()
        result = Inventory(output)
        for ident, count in original.ids.items():
            self.assertEqual(result.ids[ident], count, ident)
        self.assertEqual(result.ids['added-claim'], 1)
        self.assertIn(body.replace('<h3>', '<h2>').replace('</h3>', '</h2>'), output)
        self.assertEqual(output.count(QUOTE), 1)
        self.assertIn(COVERAGE, output)
        self.assertEqual(Page(output).headings, list(SECTIONS))
        self.assertEqual(report['requests'][0]['preservation']['added_fragments'], 1)

    def test_compose_requires_context_parallel_and_source_review(self):
        request, _ = self.compose_request()
        for missing in ('sources', 'full-context', 'parallel-status'):
            with self.subTest(check=missing):
                changed = copy.deepcopy(request)
                changed['approval']['checks'].remove(missing)
                self.save(changed)
                self.assert_blocked('review checks')
        changed = copy.deepcopy(request)
        changed['approval'].pop('primary_sources')
        self.save(changed)
        self.assert_blocked('primary_sources')

    def test_compose_fragment_edit_invalidates_review(self):
        _, fragment = self.compose_request()
        self.write(fragment, (self.root / fragment).read_text().replace('supplied editorial fixture', 'changed supplied editorial fixture'))
        self.assert_blocked('input_sha256')

    def test_compose_active_content_is_blocked_before_rendering(self):
        for addition in ('<script>alert(1)</script>', '<p onclick="alert(1)">Unsafe fixture</p>', '<a href="javascript:alert(1)">Unsafe link</a>'):
            with self.subTest(content=addition):
                _, fragment = self.compose_request(ready=False)
                self.write(fragment, (self.root / fragment).read_text() + addition)
                self.assert_blocked()

    def test_compose_ids_cannot_collide_with_source_or_chapter(self):
        for collision in ('claim-a', 'reader-addition'):
            with self.subTest(ident=collision):
                request, fragment = self.compose_request(ready=False)
                self.write(fragment, (self.root / fragment).read_text().replace('added-claim', collision))
                self.approve(request, CHECKS | {'sources', 'full-context', 'parallel-status'})
                request['approval']['primary_sources'] = [SOURCE]
                self.save(request)
                self.assert_blocked()

    def test_compose_primary_sources_must_be_public_and_cited(self):
        request, _ = self.compose_request()
        for source in ('https://localhost/review', 'https://127.0.0.1/review', 'https://suttacentral.net/mn2/pli/ms'):
            with self.subTest(source=source):
                changed = copy.deepcopy(request)
                changed['approval']['primary_sources'] = [source]
                self.save(changed)
                self.assert_blocked()

    def test_compose_fragment_must_be_request_local(self):
        request, fragment = self.compose_request(ready=False)
        elsewhere = '_concept_remodels/another-request/addition.fragment'
        self.write(elsewhere, (self.root / fragment).read_text())
        request['chapters'][-1]['blocks'][0]['fragment'] = elsewhere
        self.save(request)
        self.assert_blocked('request-local')


if __name__ == '__main__':
    unittest.main()
