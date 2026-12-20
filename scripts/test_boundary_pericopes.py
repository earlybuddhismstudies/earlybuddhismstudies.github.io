import unittest

from boundary_pericopes import scan, verify, digest, tokens


def row(ref, raw, file='f', scope='core', heading=0):
    return ref, file, scope, heading, raw


class BoundaryTests(unittest.TestCase):
    def setUp(self):
        self.single = row('mn1:1.1', 'a b c d e')
        self.left = row('mn2:1.1', 'x y a b')
        self.right = row('mn2:1.2', 'c d e z')
        self.lookup = {'c': {'concepts': ['example']}}

    def test_offsets_and_identity(self):
        key = digest(tokens(self.single[-1]))
        group, = scan([self.single, self.left, self.right], self.lookup, {key})['groups']
        self.assertEqual(group['id'], key)
        self.assertTrue(group['previously_indexed'])
        self.assertEqual(group['occurrences'], [(('mn1:1.1', 0, 5),),
                         (('mn2:1.1', 2, 4), ('mn2:1.2', 0, 3))])

    def test_two_different_cuts(self):
        rows = [self.left, self.right, row('mn3:2.1','a b c d'), row('mn3:2.2','e')]
        report = scan(rows, self.lookup, set())
        self.assertEqual(report['totals']['split_hits'], 2)
        self.assertEqual(report['totals']['mixed_groups'], 0)

    def test_no_bridge(self):
        for ref in ['mn3:1.2','mn2:2.2','mn2:1.3','mn2:1.2a','mn2:1.0']:
            self.assertFalse(scan([self.single,self.left,row(ref,'c d e')], self.lookup,set())['groups'])
        for bad in [row('mn2:1.2','c d e',file='g'), row('mn2:1.2','c d e',heading=1),
                    row('mn2:1.2','c d e',scope='other'), row('mn2:1.2','c d e …'),
                    row('mn2:1.2','pe c d e'),row('mn2:1.2','c d e...')]:
            self.assertFalse(scan([self.single,self.left,bad], self.lookup,set())['groups'])
            self.assertFalse(scan([self.single,self.left,bad,self.right], self.lookup,set())['groups'])

    def test_uid_and_anchor(self):
        for uid in ['mn2','mn3-4']:
            self.assertFalse(scan([self.left,self.right,row(uid+':3.1','a b c d e')],self.lookup,set())['groups'])
        self.assertFalse(scan([self.left,self.right,self.single],{},set())['groups'])

    def test_corrupt_span(self):
        with self.assertRaises(ValueError):
            verify(('a',), (('ref',0,2),), {'ref':('a',)}, {})


if __name__ == '__main__':
    unittest.main()
