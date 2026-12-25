import unittest
from ai_work_minimizer import route,delta,gate,prior_record,validate_packet


class MinimizerTest(unittest.TestCase):
    def test_safety(self):
        for op in ('revalidate','review-queue','wait','resolve-blocker'):
            self.assertEqual(route({'operation':op},['prior']),op)
        self.assertEqual(route(dict(operation='claim',recorded_status='paused'),['prior']),'continue')
        self.assertEqual(route(dict(operation='claim',recorded_status=None),['prior']),'assess-prior')

    def test_cache(self):
        self.assertEqual(delta(None,'a','1'),'baseline')
        self.assertEqual(delta({},'a','1'),'added')
        self.assertEqual(delta({'a':'1'},'a','1'),'unchanged')
        self.assertEqual(delta({'a':'1'},'a','2'),'changed')

    def test_no_false_completion(self):
        m={'counts':{'open':0,'recheck':0}}
        self.assertEqual(gate([],{},m,True),'automated-only')
        self.assertEqual(gate([],{},m,False),'check-baseline')
        self.assertEqual(gate(['a'],{'a':dict(route='review',change='unchanged')},m,True),'no-new-trigger')
        m['counts']['open']=1
        self.assertEqual(gate([],{},m,True),'inspect-flags')

    def test_source(self):
        r=dict(study='concept/x',page='a',stage='finding',edition_check=False,originals={'bilara':'b'},
               finding={'anchor':'id'})
        k='pair/x/mn1/ma1'
        c={k:dict(flags=[],text='text',kind='parallel',sources=r['originals'],paths=['a#id'])}
        self.assertEqual(prior_record(r,'mn1','ma1',c,'b'),k)
        self.assertIsNone(prior_record(r,'mn1','ma1',c,'wrong'))
        c[k]['flags']=['changed']
        self.assertIsNone(prior_record(r,'mn1','ma1',c,'b'))

    def test_mixed_revision(self):
        with self.assertRaises(ValueError):
            validate_packet({'revision':'a'},{},{'revision':'b'})
