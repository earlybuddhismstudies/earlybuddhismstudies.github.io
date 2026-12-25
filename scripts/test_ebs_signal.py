import unittest
from datetime import datetime
from unittest.mock import patch
from ebs_signal import plan,community_key,concept_key


class TestSignal(unittest.TestCase):
    def test_idle(self):
        self.assertEqual(community_key(dict(decision='nothing_new',scan={'complete':True},issues=[])),None)
        with self.assertRaises(ValueError):
            community_key(dict(decision='blocked',scan={'complete':False}))
        self.assertEqual(plan({},dict(community=None),datetime(2026,12,25,7))[0],[])

    def test_same_checkpoint(self):
        old={'recent':{}}
        candidates=dict(community='a',concept='b')
        send,old['recent']=plan(old,candidates,datetime(2026,12,25,19))
        self.assertEqual(send,['community','concept'])
        self.assertFalse(plan(old,dict(community='changed'),datetime(2026,12,25,19))[0])
        self.assertFalse(plan(old,candidates,datetime(2026,12,25,20))[0])
        self.assertEqual(plan(old,dict(concept='next'),datetime(2026,12,25,20))[0],['concept'])
        self.assertEqual(plan(old,candidates,datetime(2026,12,26,19))[0],send)

    @patch('ebs_signal.work.report')
    def test_owner(self,report):
        q=dict(revision='a')
        m=dict(revision='a',comparison='compared')
        report.return_value=dict(next=dict(operation='wait'))
        self.assertIsNone(concept_key(q,{},m,None))
        report.return_value=dict(next=None)
        with self.assertRaises(ValueError):
            concept_key(q,{},m,None)
        with self.assertRaises(ValueError):
            concept_key(q,{},dict(m,revision='b'),None)

    @patch('ebs_signal.work.report')
    def test_empty_queue(self,report):
        report.return_value=dict(next=None,outcome='no_matching_queue_items')
        self.assertIsNone(concept_key(dict(revision='a'),{},dict(revision='a',comparison='compared'),None))

    def test_pending(self):
        r=dict(scan={'complete':True},decision='review',issues=[
            dict(status='pending',number=6,fingerprint='abc'),
            dict(status='unchanged',number=2,fingerprint='old')])
        one=community_key(r)
        r['issues'][1]['fingerprint']='other'
        self.assertEqual(one,community_key(r))
        r['issues'][0]['fingerprint']='new'
        self.assertNotEqual(one,community_key(r))
