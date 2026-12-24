import unittest
from research_overview import build, render, tasks


class OverviewTests(unittest.TestCase):
    def setUp(self):
        self.reg = dict(revision='a',corpus={},concepts={'x':dict(no_direct_citation=['mn1'],candidate_uids=1,
                        register_matches=[],cited_elsewhere=[])})
        self.reviews = dict(revision='a',source={},concepts={'x':[]})
        self.queue = dict(revision='a',corpus={},relationships={},concepts={'x':[]})
        self.defs = dict(concepts={'x':{'status':'legacy-backlog'}})

    def report(self):
        return build(self.reg,self.reviews,self.queue,self.defs,{},{})

    def test_missing_profile_unknown_coverage(self):
        report = self.report()
        self.assertIsNone(report['concepts']['x']['open_coverage'])
        self.assertIn('Build the structured',render(report))

    def test_mixed_revisions(self):
        self.reg['revision']='b'
        with self.assertRaises(ValueError):
            self.report()

    def test_dropped_study(self):
        self.queue['concepts'].clear()
        with self.assertRaises(ValueError):
            self.report()

    def test_lost_pair(self):
        self.reviews['concepts']['x']=[dict(base='mn1',witness='ma1',stage='identified',citation='not-detected')]
        with self.assertRaises(ValueError):
            self.report()

    def test_stage_precedes_queue(self):
        pair = ('mn1','ma1')
        queue = [dict(base='mn1',witness='ma1',priority=1,hits=['mn1:1.1'],overlap=[],linked=[],reason='test')]
        first = lambda stage: tasks('legacy-backlog',{pair:stage},queue,[],[],False)[0]
        self.assertIn('mn1:1.1',first('identified'))
        self.assertIn('Compare both',first('originals'))
        self.assertIn('Assess',first('comparison'))
        self.assertIn('Build',first('finding'))
