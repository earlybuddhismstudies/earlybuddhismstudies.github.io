import unittest
from check_concept_quotes import compare, quotations


class Quotes(unittest.TestCase):
    def test_format(self):
        self.assertEqual(compare('saññā', 'saññā '), 'exact')
        self.assertEqual(compare('a\u0304  b', 'ā b'), 'spacing-or-unicode')
        self.assertEqual(compare('taṃ', 'taṁ'), 'niggahita')
        self.assertEqual(compare('“Dhammo.”', 'dhammo'), 'case-or-punctuation')

    def test_wording(self):
        self.assertEqual(compare('sanna', 'saññā'), 'wording-review')
        self.assertEqual(compare('a … c', 'a b c'), 'ellipsis-review')
        self.assertEqual(compare('a c', 'a b c'), 'wording-review')
        self.assertEqual(compare('a b', 'a b c'), 'excerpt-review')

    def test_inline(self):
        page = '<p class="pali"><small>mn18:4.1</small> <mark>sañ</mark>ñā</p>'
        self.assertEqual(list(quotations(page)), [(0, 'mn18:4.1', None, 'saññā')])

    def test_labels(self):
        page = '<label>PĀLI · sn1.2:1.1</label><p class="pali">a</p><p class="pali">b</p>'
        self.assertEqual([x[1] for x in quotations(page)], ['sn1.2:1.1', None])

    def test_conflict(self):
        page = '<p class="pali">a</p><p>b</p><small><a href="https://suttacentral.net/dn16#6.10.15">DN16:6.10.16</a></small>'
        self.assertEqual(list(quotations(page))[0][1:3], ('dn16:6.10.15', 'dn16:6.10.16'))

    def test_figure(self):
        page = '<figure><blockquote lang="pi"><p>a</p></blockquote><a href="https://suttacentral.net/mn1/pli/ms#1.1">MN 1</a></figure>'
        self.assertEqual(list(quotations(page))[0][1], 'mn1:1.1')
