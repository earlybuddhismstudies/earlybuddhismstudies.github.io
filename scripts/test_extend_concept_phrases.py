import unittest
from extend_concept_phrases import assemble,digest


def seed(seq,starts,slug='x'):
    return dict(id=digest(seq),concepts=[slug],occurrences=starts)


class TestExtension(unittest.TestCase):
    def test_branch(self):
        texts={'a':'xabcdety','b':'xabcdetz','c':'qabcdeuv'}
        hits=[('a',1),('b',1),('c',1)]
        rows=assemble(texts,[seed('abcde',hits)])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['occurrences'],[('a',0),('b',0)])
        self.assertEqual(rows[0]['length'],7)
        self.assertEqual(len(hits),3)

    def test_no_stitch(self):
        texts={'a':'xabcde','b':'abcdey','c':'xabcdey'}
        rows=assemble(texts,[seed('abcde',[('a',1),('b',0),('c',1)])])
        self.assertEqual([r['length'] for r in rows],[6,6])

    def test_overlap(self):
        texts={'a':'abcdef','b':'abcdef'}
        rows=assemble(texts,[seed('abcde',[('a',0),('b',0)]),
                             seed('bcdef',[('a',1),('b',1)],'y')])
        self.assertEqual(len(rows),1)
        self.assertEqual(rows[0]['concepts'],['x','y'])
        self.assertEqual(len(rows[0]['anchors']),2)

    def test_same_segment(self):
        rows=assemble({'a':'abcdexabcdex'},[seed('abcde',[('a',0),('a',6)])])
        self.assertEqual(rows[0]['occurrences'],[('a',0),('a',6)])

    def test_stale(self):
        with self.assertRaises(ValueError):
            assemble({'a':'abcde','b':'abcdx'},[seed('abcde',[('a',0),('b',0)])])


if __name__=='__main__':
    unittest.main()
