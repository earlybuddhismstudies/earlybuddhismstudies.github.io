import unittest
from definition_evidence import assess, review_rows, citation


class EvidenceTests(unittest.TestCase):
    refs = {'mn118': {'17.2':'segment', '0.1':'heading'}}

    def test_exact(self):
        self.assertEqual(citation('https://suttacentral.net/mn118/pli/ms#17.2',self.refs,{}),
                         ('segment','mn118:17.2'))

    def test_do_not_transfer_anchors(self):
        for url in ['https://example.org/mn118#17.2','https://suttacentral.net/mn118/en/sujato#17.2',
                    'https://suttacentral.net/mn118#0.1','https://suttacentral.net/ma81/lzh/sct#19.9']:
            self.assertIsNone(citation(url,self.refs,{})[1])

    def test_open_coverage_and_bad_ref(self):
        source = {'url':'https://suttacentral.net/mn118#99.9','label':'x'}
        spec = dict(status='partial',coverage=[{'status':'partial'}],
                    families=[dict(id='x',sources=[source],records=['a'])])
        result = assess(spec,self.refs,{})
        self.assertEqual(len(result['open_coverage']),1)
        self.assertIn('check_source',result['families']['x']['issues'])

    def test_missing_position(self):
        with self.assertRaises(ValueError):
            review_rows('pe a',{'a':{'occurrences':[['r',0]]}},'r')

    def test_ambiguity_and_missing(self):
        rows = review_rows('a b',{'a':dict(occurrences=[['r',0]],candidates=[]),
            'b':dict(occurrences=[['r',1]],candidates=[dict(ids=[1],grammar=['x','y'],splits=[])])},'r')
        self.assertEqual([r['flags'] for r in rows],[['no_analysis'],['multiple_grammar']])
