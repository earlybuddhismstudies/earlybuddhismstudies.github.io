import unittest
from witness_audit import Body, inspect, locate, folios, review_link


class Audit(unittest.TestCase):
    def test_metadata(self):
        b = Body('sf1', 'san')
        b.feed('<article id="sf1" lang="san"><header><p>Title</p></header><p><a>Ref</a><span class="supplied">added</span></p></article>')
        self.assertEqual(b.letters, 0)

    def test_identity(self):
        b = Body('sf1', 'san')
        for uid, lang in [('sf11', 'san'), ('sf1', 'en')]:
            b.feed(f'<article id="{uid}" lang="{lang}"><p>example text</p></article>')
        self.assertEqual(b.letters, 0)

        self.assertEqual(b.articles, [['sf11', 'san'], ['sf1', 'en']])

    def test_tibetan(self):
        b = Body('d290', 'xct')
        b.feed('<article id="d290" lang="xct"><p>label ཀཁ</p></article>')
        self.assertEqual(b.letters, 2)

    def test_sht(self):
        self.assertEqual(inspect('sht-sutta84')['status'], 'unresolved')

    def test_cross_folio(self):
        pages = {'1b': ['ཀ'] * 7, '2a': ['ཁ'] * 7}
        self.assertEqual(locate(pages, '1b7', '2a1')['lines_checked'], 2)
        self.assertIsNone(locate(pages, '1b7', None)['end'])
        with self.assertRaises(ValueError):
            locate(pages, '2a1', '1b7')

    def test_incomplete(self):
        for rows in (['ཀ'] * 6, [''] * 7):
            with self.assertRaises(ValueError):
                locate({'1b': rows}, '1b1', None)

    def test_duplicate(self):
        part = "<p><a class='acip-vp' id='acip-vp146.1B'></a>ཀ</p>"
        with self.assertRaises(ValueError):
            folios("<article id='up' lang='xct'>" + part * 2 + "</article>")

    def test_same_mn_distinct_sources(self):
        pages = {'165a': ['ཀ'] * 7}
        self.assertEqual(review_link('up3.064', 'mn43', pages)['start'], '165a4')
        other = review_link('up9.008', 'mn43', pages)
        self.assertEqual(other['status'], 'ambiguous')
        self.assertNotIn('start', other)

    def test_no_anchor_inheritance(self):
        self.assertEqual(review_link('up6.005', 'mn35#9.6', {}), {})
        self.assertEqual(review_link('up3.059', 'mn18#16.1-#18.1', {}), {})
