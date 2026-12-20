import unittest
from cbeta_pilot import ET,reading
from pericope_pilot import compare,audit


class TestPilot(unittest.TestCase):
    def pair(self,a,b):
        return compare({'A':[('p1',a)],'B':[('p2',b)]})

    def test_exact(self):
        groups,variants=self.pair('甲乙丙丁戊己，庚辛壬癸子丑','甲乙丙丁戊己庚辛壬癸子丑')
        self.assertEqual(list(groups.values()),[[('A','p1',0,13),('B','p2',0,12)]])
        self.assertFalse(variants)

    def test_substitution(self):
        groups,variants=self.pair('abcdefXghijkl','abcdefYghijkl')
        self.assertFalse(groups)
        self.assertEqual(variants,[(('A','p1',0,13),('B','p2',0,13),6)])

    def test_boundaries(self):
        self.assertEqual(self.pair('abcdef\ufffcghijkl','abcdefghijkl'),({},[]))
        self.assertEqual(compare({'A':[('a','abcdef'),('b','ghijkl')],
                                  'B':[('c','abcdefghijkl')]}),({},[]))

    def test_distinct_witnesses(self):
        self.assertEqual(compare({'A':[('a','abcdefghijkl'),('b','abcdefghijkl')]}),({},[]))

    def test_tei(self):
        node=ET.fromstring('<p>abc<note>hidden</note>def<lb/>ghi<g ref="#x"/>jkl</p>')
        self.assertEqual(reading(node),'abcdefghi\ufffcjkl')

    def test_layout(self):
        docs = {'a':[('p','abcdef，ghijkl')],'b':[('q','abc，defghijkl')]}
        exact,_ = compare(docs)
        check, = audit(docs,exact).values()
        self.assertTrue(check['punctuation_differs'])
        self.assertEqual(check['punctuation_offsets'],[[6],[3]])
        docs['b'] = [('q','abcdef，ghijkl')]
        self.assertFalse(next(iter(audit(docs,exact).values()))['punctuation_differs'])
        docs['b'] = [('q','abcdef，ghijkZ')]
        with self.assertRaises(ValueError):
            audit(docs,exact)

    def test_short(self):
        self.assertEqual(self.pair('abcdefghijk','abcdefghijk'),({},[]))


if __name__ == '__main__':
    unittest.main()
