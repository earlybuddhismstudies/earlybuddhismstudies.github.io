import json
import sqlite3
import unittest

from research_database import schema
from research_dependencies import CBETA_INPUTS, DEFINITION_INPUTS, Dependencies, Editorial, task_identity
from research_impact import digest
from study_briefs import Article


HTML = '''<!doctype html><html><head><title>Metadata title</title>
<meta name="description" content="A description"><style>p { color: red }</style></head>
<body><nav><a href="#unresolved-navigation">Navigation</a></nav><main>
<h1>Independent discussions</h1><p>Shared qualification of this study.</p>
<section><h2 id="first">DN 2 and DĀ 1</h2>
<p>The speaker and the response must be read together.
<a href="https://suttacentral.net/dn2/pli/ms#1.1">DN 2 source</a>
<a href="https://suttacentral.net/da1">DĀ 1 source</a>.</p>
<p>The unlinked surrounding reply qualifies that statement.</p>
<figure><blockquote>Whole quoted context, including its final qualification.</blockquote>
<figcaption>Attribution and the speaker's correction.</figcaption></figure>
<table><tr><th>Context matters</th><td>A complete table cell.</td></tr></table></section>
<section><h2 id="second">A separate MN 9 discussion</h2>
<p>Independent discussion of <a href="https://suttacentral.net/mn9/pli/ms#1.1">MN 9</a>.</p>
</section></main><script>window.presentation = 1;</script></body></html>'''
CONFIG = {path: 'EXTRACTION_RULE = 1\n' for path in CBETA_INPUTS}
CONFIG['scripts/agama_reader.py'] = "PIN = 'pinned-cbeta'\nFILES = {'da': 'T01n0001'}\n"


class DependencyTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.execute("INSERT INTO editions VALUES('head','bilara','sc')")
        self.review = dict(primary='dn2', scope='Both complete witnesses')
        self.db.execute('INSERT INTO studies VALUES(?,?,?)',
                        ('textual/dn2', 'example.html', json.dumps(self.review)))
        self.html = HTML
        self.detail = dict(base='dn2', witness='da1', stage='catalogue', refs=[])
        self.sync_notes()

    def sync_notes(self):
        self.db.execute('DELETE FROM notes')
        for row in Article(self.html).rows:
            self.db.execute('INSERT INTO notes(study,page,anchor,section,position,body,links) VALUES(?,?,?,?,?,?,?)',
                ('textual/dn2', 'example.html', row['id'], row['section'],
                 json.dumps(row['position']), row['text'], json.dumps(row['links'])))

    def build(self, category='parallel', detail=None, reader=None):
        if reader is None:
            reader = lambda path: {'example.html': self.html, **CONFIG}[path]
        return Dependencies(self.db, reader).build(2, 'textual/dn2', category,
            'Check witnesses', self.detail if detail is None else detail)

    def edit(self, before, after):
        self.assertIn(before, self.html)
        self.html = self.html.replace(before, after)
        self.sync_notes()

    def test_hash_contract_and_determinism(self):
        result = self.build()
        self.assertEqual(result['dependency_hash'], digest(result['dependencies']))
        self.assertEqual(result, self.build())
        self.assertEqual(result['dependency_scope'], 'linked-sections')
        self.assertEqual([r['section'] for r in result['dependency_exclusions']],
                         ['A separate MN 9 discussion'])

    def test_unrelated_separately_linked_discussion_does_not_invalidate(self):
        before = self.build()
        self.edit('Independent discussion of', 'A revised, longer independent discussion of')
        self.assertEqual(before['dependency_hash'], self.build()['dependency_hash'])

    def test_relevant_and_unlinked_context_invalidate(self):
        for old, new in [('speaker and the response', 'speaker, objection and response'),
                         ('Shared qualification', 'Changed shared qualification'),
                         ('unlinked surrounding reply', 'new unlinked surrounding reply'),
                         ('final qualification', 'rejected final claim'),
                         ("speaker's correction", "speaker's unanswered objection"),
                         ('A complete table cell', 'A materially revised table cell')]:
            with self.subTest(old=old):
                before = self.build()['dependency_hash']
                self.edit(old, new)
                self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_no_truncated_context_hash(self):
        long_text = 'Full context. ' * 300 + 'The final speaker rejects this view.'
        self.edit('Whole quoted context, including its final qualification.', long_text)
        before = self.build()['dependency_hash']
        self.edit('The final speaker rejects this view.', 'The final speaker affirms this view.')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_unlinked_new_section_is_common_context(self):
        before = self.build()['dependency_hash']
        self.edit('</main>', '<h2>A new qualification</h2><p>No source link establishes its scope.</p></main>')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_unknown_link_keeps_section_in_context(self):
        self.edit('MN 9</a>.', 'MN 9</a> and <a href="/unresolved-discussion.html">an unresolved comparison</a>.')
        before = self.build()['dependency_hash']
        self.assertFalse(self.build()['dependency_exclusions'])
        self.edit('Independent discussion of', 'Changed discussion of')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_local_context_link_is_followed(self):
        self.edit('that statement.</p>', 'that statement. <a href="#second">Compare the objection.</a></p>')
        before = self.build()['dependency_hash']
        self.assertFalse(self.build()['dependency_exclusions'])
        self.edit('Independent discussion of', 'Changed objection in the discussion of')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_incoming_counterargument_link_keeps_the_entire_section(self):
        self.edit('Independent discussion of', '<a href="#first">The preceding claim</a> is rejected by the counterexample in')
        before = self.build()['dependency_hash']
        self.assertFalse(self.build()['dependency_exclusions'])
        self.edit('is rejected by the counterexample in', 'is affirmed by the supporting example in')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_source_declarations_route_context_even_without_source_links(self):
        for declaration in ('data-bilara="dn2:99.1"',
                            'data-bilara="mn9:1.1 dn2:99.1–99.3"',
                            'cite="https://suttacentral.net/dn2/pli/ms#99.1"',
                            'data-source="unresolved-witness"'):
            with self.subTest(declaration=declaration):
                self.html = HTML.replace('Independent discussion of',
                    '<span ' + declaration + '>The speaker rejects this claim.</span> Independent discussion of')
                self.sync_notes()
                before = self.build()['dependency_hash']
                self.assertFalse(self.build()['dependency_exclusions'])
                self.edit('The speaker rejects this claim.', 'The speaker affirms this claim.')
                self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_missing_local_link_falls_back_to_whole_study(self):
        self.edit('that statement.</p>', 'that statement. <a href="#missing">An objection.</a></p>')
        self.assertEqual(self.build()['dependency_scope'], 'study-fallback')

    def test_section_container_anchor_resolves_to_its_own_content(self):
        self.edit('<section><h2 id="first">', '<section id="first-section"><h2 id="first">')
        self.edit('Shared qualification of this study.', 'Shared qualification of <a href="#first-section">this discussion</a>.')
        self.assertEqual(self.build()['dependency_scope'], 'linked-sections')
        self.assertEqual(len(self.build()['dependency_exclusions']), 1)

    def test_source_overlap_includes_whole_additional_section(self):
        self.edit('that statement.</p>', 'that statement, compared with <a href="https://suttacentral.net/mn9">MN 9</a>.</p>')
        before = self.build()['dependency_hash']
        self.assertFalse(self.build()['dependency_exclusions'])
        self.edit('Independent discussion of', 'New discussion of')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_metadata_style_positions_and_revision_do_not_invalidate_known_context(self):
        before = self.build()['dependency_hash']
        self.edit('Metadata title', 'Another metadata title')
        self.edit('A description', 'Another metadata description')
        self.edit('color: red', 'color: blue')
        self.edit('<p>The speaker', '<p class="reader" style="padding: 5px">The <em>speaker</em>')
        self.edit('window.presentation = 1', 'window.presentation = 2')
        self.html = '\n\n' + self.html
        self.sync_notes()
        self.db.execute("UPDATE editions SET ebs='another-head'")
        self.assertEqual(before, self.build()['dependency_hash'])

    def test_source_pins_are_always_checked(self):
        for field in ('bilara', 'sc_data'):
            with self.subTest(field=field):
                before = self.build()['dependency_hash']
                self.db.execute('UPDATE editions SET ' + field + '=?', ('changed-' + field,))
                self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_unknown_scope_hashes_whole_study(self):
        before = self.build('definitions', 'unknown')
        self.assertEqual(before['dependency_scope'], 'study-fallback')
        self.edit('Independent discussion of', 'A new separate discussion of')
        self.assertNotEqual(before['dependency_hash'], self.build('definitions', 'unknown')['dependency_hash'])

    def test_missing_source_has_revision_guard(self):
        missing = lambda path: None
        before = self.build(reader=missing)
        self.assertEqual(before['dependency_scope'], 'study-fallback')
        self.assertEqual(before['dependencies']['revision_guard'], 'head')
        self.db.execute("UPDATE editions SET ebs='another-head'")
        self.assertNotEqual(before['dependency_hash'], self.build(reader=missing)['dependency_hash'])

    def test_empty_source_is_unavailable_not_verified_context(self):
        result = self.build(reader=lambda path: '')
        self.assertEqual(result['dependencies']['revision_guard'], 'head')

    def test_citation_footer_is_editorial_context(self):
        self.edit('</blockquote>', '<footer><a href="https://suttacentral.net/dn2/pli/ms#9.1">Source attribution</a></footer></blockquote>')
        before = self.build()['dependency_hash']
        self.edit('dn2/pli/ms#9.1', 'dn2/pli/ms#9.2')
        self.assertNotEqual(before, self.build()['dependency_hash'])
        before = self.build()['dependency_hash']
        self.edit('Source attribution', 'Corrected speaker attribution')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_swapping_attributions_changes_the_hash_even_with_identical_text_and_urls(self):
        self.edit('that statement.</p>', 'that statement. <a href="https://suttacentral.net/dn2/pli/ms#8.1">Source</a> '
                  'A contrasting statement. <a href="https://suttacentral.net/dn2/pli/ms#8.2">Source</a></p>')
        before = self.build()['dependency_hash']
        self.html = self.html.replace('#8.1', '#TEMP').replace('#8.2', '#8.1').replace('#TEMP', '#8.2')
        self.sync_notes()
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_editorial_qualification_outside_main_is_preserved(self):
        self.edit('</main>', '</main><h2>Qualification</h2><p>The reported view is rejected.</p>')
        before = self.build()['dependency_hash']
        self.edit('The reported view is rejected.', 'The reported view is affirmed.')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_figure_labels_and_local_resource_content_are_dependencies(self):
        self.edit('<figure>', '<figure aria-label="A conditional relationship"><img src="/assets/context.svg?v=1" alt="The speaker questions this claim">')
        files = {'assets/context.svg': '<svg><path d="M 0 0 L 10 10"/></svg>'}
        reader = lambda path: self.html if path == 'example.html' else files[path]
        before = self.build(reader=reader)['dependency_hash']
        self.edit('context.svg?v=1', 'context.svg?v=2')
        self.assertEqual(before, self.build(reader=reader)['dependency_hash'])
        self.edit('The speaker questions this claim', 'The speaker affirms this claim')
        self.assertNotEqual(before, self.build(reader=reader)['dependency_hash'])
        before = self.build(reader=reader)['dependency_hash']
        self.edit('A conditional relationship', 'An identity claim')
        self.assertNotEqual(before, self.build(reader=reader)['dependency_hash'])
        before = self.build(reader=reader)['dependency_hash']
        files['assets/context.svg'] = '<svg><path d="M 10 10 L 0 0"/></svg>'
        self.assertNotEqual(before, self.build(reader=reader)['dependency_hash'])

    def test_unavailable_editorial_image_uses_revision_guard(self):
        self.edit('<figure>', '<figure><img src="https://example.org/unpinned-diagram.png" alt="An argument diagram">')
        result = self.build()
        self.assertEqual(result['dependency_scope'], 'study-fallback')
        self.assertEqual(result['dependencies']['revision_guard'], 'head')

    def test_resource_reader_supports_pinned_historical_comparisons(self):
        self.edit('<figure>', '<figure><img src="/assets/context.svg" alt="A diagram">')
        reader = lambda path: {'example.html': self.html, **CONFIG}[path]
        resource_reader = lambda path: 'a' * 40
        first = Dependencies(self.db, reader, resource_reader=resource_reader).build(
            2, 'textual/dn2', 'parallel', 'Check witnesses', self.detail)
        resource_reader = lambda path: 'b' * 40
        second = Dependencies(self.db, reader, resource_reader=resource_reader).build(
            2, 'textual/dn2', 'parallel', 'Check witnesses', self.detail)
        self.assertNotEqual(first['dependency_hash'], second['dependency_hash'])
        self.assertNotIn('revision_guard', first['dependencies'])

    def test_inline_figure_geometry_is_hashed(self):
        self.edit('<figure>', '<figure><svg aria-label="An argument diagram"><path d="M 0 0 L 10 10"/></svg>')
        before = self.build()['dependency_hash']
        self.edit('M 0 0 L 10 10', 'M 10 10 L 0 0')
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_excerpt_only_notes_never_establish_full_context(self):
        self.db.execute("UPDATE notes SET body='Short convenient excerpt' WHERE id=1")
        result = self.build()
        self.assertEqual(result['dependency_scope'], 'study-fallback')
        self.assertTrue(result['dependencies']['editorial'][0]['orphaned_notes_hash'])

    def test_duplicate_section_labels_disable_narrowing(self):
        self.edit('A separate MN 9 discussion</h2>', 'DN 2 and DĀ 1</h2>')
        self.assertEqual(self.build()['dependency_scope'], 'study-fallback')

    def test_scope_and_relations_are_dependencies(self):
        before = self.build()['dependency_hash']
        self.review['scope'] = 'A narrower range without the conclusion'
        self.db.execute('UPDATE studies SET review=?', (json.dumps(self.review),))
        self.assertNotEqual(before, self.build()['dependency_hash'])
        self.db.execute('INSERT INTO parallels VALUES(?,?,?,?,?)', ('textual/dn2', 'dn2', 'da1', 'catalogue',
                        json.dumps(dict(relations=[['dn2', 'full', 'da1']], shared_blocks=[['example.html', 1, 0]]))))
        before = self.build()['dependency_hash']
        self.db.execute('UPDATE parallels SET record=?', (json.dumps(dict(
            relations=[['dn2', 'full', 'da1']], shared_blocks=[['example.html', 900, 0]])),))
        self.assertEqual(before, self.build()['dependency_hash'])
        self.db.execute('UPDATE parallels SET record=?', (json.dumps(dict(relations=[['dn2#2', 'partial', 'da1#3']])),))
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_all_indexed_segments_of_relevant_discourse_are_dependencies(self):
        for ref in ('dn2:1.1', 'dn2:99.1'):
            self.db.execute('INSERT INTO passages VALUES(?,?,?)', (ref, 'Complete segment', 'https://suttacentral.net/dn2/pli/ms#' + ref.split(':')[1]))
            self.db.execute('INSERT INTO uses VALUES(?,?,?,?,?)', ('textual/dn2', ref, 'base', 1, '[]'))
        before = self.build()['dependency_hash']
        self.db.execute("UPDATE passages SET original='Final speaker qualification' WHERE ref='dn2:99.1'")
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_stable_identity_is_separate_from_evidence(self):
        before = task_identity('textual/dn2', 'parallel', 'Check witnesses', self.detail)
        self.detail['refs'] = ['dn2:2.1']
        self.detail['evidence'] = 'new evidence'
        self.assertEqual(before, task_identity('textual/dn2', 'parallel', 'Check witnesses', self.detail))
        self.detail['stage'] = 'comparison'
        self.assertNotEqual(before, task_identity('textual/dn2', 'parallel', 'Check witnesses', self.detail))

    def test_evidence_profiles_keep_scope_and_ignore_raw_presentation_checksum(self):
        reader = lambda path: {'example.html': self.html}[path]
        profile = dict(card_sha256='markup-a', evidence=[dict(ref='dn2:1.1')], open_question='The speaker in context')
        def result():
            return Dependencies(self.db, reader, {'textual/dn2': profile}).build(
                2, 'textual/dn2', 'parallel', 'Check witnesses', self.detail)
        before = result()['dependency_hash']
        profile['card_sha256'] = 'markup-b'
        self.assertEqual(before, result()['dependency_hash'])
        profile['evidence'][0]['ref'] = 'dn2:9.1'
        self.assertNotEqual(before, result()['dependency_hash'])


class ConfiguredInputTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.execute("INSERT INTO editions VALUES('head','bilara','sc')")
        self.db.execute('INSERT INTO studies VALUES(?,?,?)', ('concept/example', 'example.html',
            json.dumps(dict(definitions='legacy-backlog'))))
        self.files = {path: 'EXTRACTION_RULE = 1\n' for path in DEFINITION_INPUTS}
        self.files.update(CONFIG)
        self.files.update({'example.html': HTML, 'scripts/agama-terms.json': '{"example":["念"]}',
            'scripts/corpus-profiles/example.json': '{"id":"example","patterns":{"term":"a"}}'})

    def build(self):
        return Dependencies(self.db, self.files.__getitem__).build(2, 'concept/example', 'definitions',
            'Check definition coverage', dict(tradition='Chinese Āgamas'))

    def test_pins_terms_extractors_and_search_scope_invalidate(self):
        for path, replacement in (
            ('scripts/agama_reader.py', "PIN = 'another-pin'\nFILES = {'da': 'T01n0001'}\n"),
            ('scripts/agama-terms.json', '{"example":["念","憶"]}'),
            ('scripts/index-cbeta-parallels.py', 'EXTRACTION_RULE = 2\n'),
            ('scripts/definition-candidates.py', 'DEFAULT_CUES = {"question": "different"}\n'),
            ('scripts/corpus-profiles/example.json', '{"id":"example","patterns":{"term":"b"}}')):
            with self.subTest(path=path):
                before = self.build()['dependency_hash']
                self.files[path] = replacement
                self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_code_documentation_and_json_formatting_do_not_invalidate(self):
        before = self.build()['dependency_hash']
        self.files['scripts/index-cbeta-parallels.py'] = '"""Updated documentation."""\n# A comment\nEXTRACTION_RULE    =    1\n'
        self.files['scripts/agama-terms.json'] = json.dumps(json.loads(self.files['scripts/agama-terms.json']), indent=4)
        self.assertEqual(before, self.build()['dependency_hash'])
        self.assertNotIn('revision_guard', self.build()['dependencies'])

    def test_missing_declared_input_uses_revision_guard(self):
        del self.files['scripts/agama_reader.py']
        before = self.build()
        self.assertEqual(before['dependencies']['revision_guard'], 'head')
        self.db.execute("UPDATE editions SET ebs='another-head'")
        self.assertNotEqual(before['dependency_hash'], self.build()['dependency_hash'])

    def test_new_optional_witness_engine_changes_dependencies(self):
        before = self.build()['dependency_hash']
        self.files['scripts/indic_definitions.py'] = 'SEARCH_RULE = 1\n'
        self.files['scripts/indic-terms.tsv'] = 'concept\tsan\nexample\tsati\n'
        self.assertNotEqual(before, self.build()['dependency_hash'])

    def test_comparison_engine_eligibility_changes_dependencies(self):
        before = self.build()['dependency_hash']
        self.files['scripts/compare_definitions.py'] = 'def eligible(row):\n    return row["route"] == "explicit"\n'
        configured = self.build()['dependency_hash']
        self.assertNotEqual(before, configured)
        self.files['scripts/compare_definitions.py'] = 'def eligible(row):\n    return row["route"] in ("explicit", "functional")\n'
        self.assertNotEqual(configured, self.build()['dependency_hash'])


if __name__ == '__main__':
    unittest.main()
