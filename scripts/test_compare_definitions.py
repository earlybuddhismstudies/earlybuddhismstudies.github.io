import unittest
from compare_definitions import matches,classes,delta,digest,eligible

class TestComparison(unittest.TestCase):
    def test_both_anchors(self):
        def match(p,t,scope='single'):
            return matches('dhp1:1.1',p,t,{'anchors':['jb201']},scope)
        self.assertTrue(match('dhp1#1.1','gdhp201-223#jb201'))
        self.assertFalse(match('dhp1#1.2','gdhp201-223#jb201'))
        self.assertFalse(match('dhp1','gdhp201-223#jb202'))
        self.assertFalse(match('dhp1','ma1','shared'))
        self.assertFalse(match('dhp2','ma1'))

    def test_routes(self):
        self.assertFalse(eligible(dict(category='linked-only',route='explicit')))
        self.assertFalse(eligible(dict(category='primary',route='context')))
        self.assertEqual(classes(['question','designation','purpose']),['explicit','functional'])
        self.assertEqual(classes([]),[])

    def test_hashes(self):
        self.assertEqual(digest(dict(a=1,b=2)),digest(dict(b=2,a=1)))
        self.assertEqual(delta({'a':1},None),{'baseline':['a']})
        self.assertEqual(delta(dict(a=1,b=2,c=3),dict(a=1,b=4,d=5)),
                         dict(added=['c'],changed=['b'],removed=['d']))
