import unittest
from prioritize_parallel_gaps import classify, build


class Priorities(unittest.TestCase):
    def row(self, anchor='', witness='sa568', hit='mn44:15.1', linked=False):
        pair = dict(base='mn44', witness='sa568', relations=[[witness,'full','mn44'+anchor]],
                    scopes=['section' if anchor or '#' in witness else 'unanchored'])
        refs = {hit} if hit else set()
        return classify(pair, refs, refs if linked else set())

    def test_numeric(self):
        for ref in ('mn44:9.1','mn44:10.1','mn44:21.2'):
            self.assertEqual(self.row('#9.1-#21.2',hit=ref)['overlap'], [ref])

    def test_outside(self):
        self.assertEqual(self.row('#15.2-#20.1',linked=True)['reason'], 'outside-section')

    def test_ambiguous(self):
        for anchor in ('#15', '#abc', '#21.2-#9.1'):
            self.assertEqual(self.row(anchor)['reason'], 'check-anchor')
        self.assertEqual(self.row(witness='sa568#2.1')['priority'], 3)

    def test_discourse(self):
        self.assertEqual(self.row(linked=True)['priority'], 1)
        self.assertEqual(self.row()['priority'], 2)
        self.assertEqual(self.row(hit=None)['priority'], 3)

    def test_different_runs(self):
        with self.assertRaises(ValueError):
            build({'revision':'a'}, {'revision':'b'})
        with self.assertRaises(ValueError):
            build({'revision':'a','concepts':{'a':{}}}, {'revision':'a','concepts':{'b':{}}})
