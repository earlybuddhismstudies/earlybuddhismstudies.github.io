import unittest
from witness_audit import Body, inspect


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
