import sqlite3
import unittest

from research_database import schema
import research_queue as q


class Queue(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.executescript("""
        INSERT INTO editions VALUES('h','b','s');
        INSERT INTO studies VALUES('textual/dn2','dn2.html',
          '{"addresses_to_check":[],"unindexed_bases":[],"exact_anchors":["dn2:1.1"],"actions":[]}');
        INSERT INTO parallels VALUES('textual/dn2','dn2','da1','catalogue',
          '{"focus":"base","status":"same-block"}');
        INSERT INTO parallels VALUES('textual/dn2','dn2','da2','finding','{}');
        """)
        self.impact = dict(head='h',base='start',status='compared',changes=[],queue=[])
        self.quality = dict(revision='h',pages={})
        self.quotes = dict(revision='h',corpus=dict(commit='b'),rows=[],conflicts=0)
        self.brief = dict(revision='h',edition='b',pending=[],review={},errors=[])
        self.ledger = dict(baseline='start',reviewed={})

    def build(self):
        return q.build(self.db,self.impact,self.quality,self.quotes,self.brief,self.ledger)

    def test_skip_findings_and_keep_catalogue_as_lead(self):
        row, = self.build()['queue']
        self.assertEqual((row['priority'],row['detail']['witness']),(2,'da1'))
        self.assertEqual(self.build(),self.build())

    def test_stale(self):
        self.brief['revision'] = 'old'
        with self.assertRaises(ValueError):
            self.build()

    def test_missing_baseline_blocks_first(self):
        self.impact['status'] = 'baseline-required'
        self.assertEqual(self.build()['queue'][0]['priority'],0)

    def test_reopen_after_evidence_change(self):
        key = self.build()['queue'][0]['id']
        self.ledger['reviewed'][key] = dict(reason='Checked witness',source='dn2.html#comparison')
        self.assertFalse(self.build()['queue'])
        self.db.execute("INSERT INTO notes(study,body) VALUES('textual/dn2','new')")
        self.assertEqual(self.build()['unmatched_decisions'],[key])
        self.assertEqual(self.build()['total'],1)

    def test_rotation(self):
        rows = [dict(priority=p,study=s,id=i,category='c',action='a')
                for i,(p,s) in enumerate([(2,'a'),(2,'a'),(2,'b'),(1,'b')])]
        self.assertEqual([r['id'] for r in q.order(rows)],[3,0,2,1])

    def test_impact_id_independent_of_change_number(self):
        def task(n):
            self.impact['changes'] = [dict(id=n,study='concept/a',side='removed',
                fingerprint='abc',refs=['dn2:1.1'],unmatched=[],edition_warning=False)]
            self.impact['queue'] = [dict(reason='direct',target='textual/dn2',ref='dn2:1.1',changes=[n])]
            row = self.build()['queue'][0]
            self.assertEqual(row['priority'],1)
            return row['id']
        self.assertEqual(task(1),task(50))

    def test_no_silent_closure(self):
        self.ledger['reviewed']['a'*64] = dict(reason='',source='x')
        with self.assertRaises(ValueError):
            self.build()
