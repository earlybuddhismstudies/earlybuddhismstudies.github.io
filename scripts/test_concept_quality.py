import unittest
from check_concept_quality import Page, SECTIONS, inspect, local


class Quality(unittest.TestCase):
    def check(self, titles=SECTIONS, extra='', body='example'):
        html = ''.join(f'<section><h2>{s.title()}</h2><p>{body}</p></section>' for s in titles)
        return inspect('example.html', Page(html + extra))

    def test_incomplete_is_separate(self):
        row = self.check(body='Candidate only')
        self.assertEqual(row['errors'], [])
        self.assertEqual(row['review'], ['no direct SuttaCentral link'])
        self.assertEqual(len(self.check()['review']), 2)

    def test_order(self):
        self.assertTrue(self.check(SECTIONS[::-1])['errors'])

    def test_missing_and_empty(self):
        self.assertTrue(self.check(SECTIONS[1:])['errors'])
        self.assertEqual(len(self.check(body='')['errors']), 8)

    def test_duplicates(self):
        self.assertTrue(self.check(SECTIONS + SECTIONS[:1])['errors'])
        self.assertTrue(self.check(extra='<p id="a"></p><p id="a"></p>')['errors'])

    def test_relative(self):
        self.assertEqual(local('study/a/index.html', '../b/#x'), ('study/b/index.html', 'x'))
        self.assertIsNone(local('a.html', 'https://other.example/'))

    def test_source_links(self):
        row = self.check(extra='<a href="https://suttacentral.net/mn43/pli/ms#9.1">MN 43</a>')
        self.assertEqual(row['segment_links'], 1)

    def test_supplementary_overview(self):
        row = self.check(extra='<section id="legacy-overview"><h2>Overview</h2>More</section>')
        self.assertEqual(row['errors'], [])

    def test_nested_heading(self):
        page = Page('<section id="research-findings"><h2>Research findings</h2><h2>Related concepts</h2></section>')
        self.assertEqual(page.headings, ['research findings'])

    def test_nested_disclosure_visibility(self):
        page = Page('<details><summary>Sources</summary><details open>'
                    '<p id="hidden">Source</p></details></details>'
                    '<details open><p id="shown">Visible</p></details>'
                    '<p id="main">Main text</p>')
        self.assertEqual(page.concealed_ids, {'hidden'})

    def test_static_link(self):
        page = Page('<a href="#missing">Missing</a><p id="here"><a href="#here">OK</a></p>')
        errors = inspect('concepts.html', page)['errors']
        self.assertIn('missing fragment - #missing', errors)
        self.assertNotIn('missing fragment - #here', errors)
