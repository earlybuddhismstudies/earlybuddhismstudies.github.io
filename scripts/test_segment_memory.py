import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import segment_memory as m


class SegmentTests(unittest.TestCase):
    def card(self,notes=()):
        return m.segment('sn8.4:3.1','<source>','a',{'one','two'},['previous'],notes,[])

    def test_exact_identity(self):
        r=self.card()
        note=dict(ref=r['ref'],bilara='a',sha256=r['sha256'],provenance='fixture',status='reviewed')
        self.assertFalse(self.card([note])['notes'][0]['recheck'])
        self.assertTrue(self.card([dict(note,bilara='b')])['notes'][0]['recheck'])
        self.assertTrue(self.card([dict(note,sha256='x')])['notes'][0]['recheck'])
        with self.assertRaises(ValueError):
            self.card([dict(note,translation='unattributed')])

    def test_no_script_or_promoted_status(self):
        r=self.card()
        html=m.draft('one',[r],'a')
        self.assertNotIn('<source>',html)
        self.assertIn('two',html)
        self.assertIn('previous',html)
        self.assertIn('Editorial review',html)

    def test_ambiguous(self):
        with self.assertRaises(ValueError):
            m.fetch([('mn1:1','x'),('mn1:1','y')],{'mn1:1'})

    def test_budget(self):
        with TemporaryDirectory() as name:
            out=Path(name)
            report=dict(revision='a',hashes={'a':1,'b':2})
            stats=dict(revision='a',changes={},shared_lookups=1,tasks=2)
            result=m.budget(report,{'a':0,'c':1},{},stats,out)
            self.assertEqual([result[k] for k in ('new_cards','changed_cards','removed_cards')],[1,1,1])
            self.assertLess((out/'budget.json').stat().st_size,m.LIMIT)
            self.assertNotIn('new_cards',m.budget(report,None,{},stats,out))
            for invalid in [dict(report,revision='b'),dict(report,extra='x'*m.LIMIT)]:
                with self.assertRaises(ValueError):
                    m.budget(invalid,None,{},stats,out)
