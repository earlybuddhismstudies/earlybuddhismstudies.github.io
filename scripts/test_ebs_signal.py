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


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        import ebs_signal as signal
        self.signal=signal
        self.now=datetime.fromisoformat('2026-12-26T08:40:15+00:00')
        self.head='a'*40
        repo=dict(full_name=signal.REPO)
        self.pr=dict(number=6,state='open',draft=True,base=dict(repo=repo,ref='main'),
                     head=dict(repo=repo,ref=signal.BRANCH,sha=self.head))
        self.run=dict(id=42,repository=repo,head_repository=repo,event='schedule',head_branch='main',
                      path='.github/workflows/ebs-work-signal.yml',status='completed',run_attempt=1,
                      conclusion='success',head_sha='b'*40,run_started_at='2026-12-26T08:40:00Z',
                      updated_at='2026-12-26T08:40:40Z')
        self.data=signal.package('b'*40,'42',self.now,['community'],{},
                                 dict(community={'pending':[8]},concept={'audit':123}))
        self.log='2026-12-26T08:40:16.1234567Z Packet '+signal.work.digest(self.data)+'\nSent '+self.head

    def verify(self,**options):
        args=dict(pr=self.pr,head=self.head,data=self.data,run=self.run,log=self.log,now=self.now)
        return self.signal.verify_delivery(**(args|options))

    def test_exact_delivery_and_partial_success(self):
        self.assertEqual(self.verify(),['community'])
        self.assertNotIn('concept',self.data['packets'])
        self.assertEqual(self.verify(run=dict(self.run,conclusion='failure')),['community'])

    def test_stale_replayed_or_moved(self):
        from datetime import timedelta
        self.assertFalse(self.verify(claimed=True))
        self.assertFalse(self.verify(head='c'*40))
        self.assertFalse(self.verify(pr=dict(self.pr,draft=False)))
        self.assertEqual(self.verify(now=self.now+timedelta(seconds=5400)),['community'])
        self.assertFalse(self.verify(now=self.now+timedelta(seconds=5401)))
        self.assertFalse(self.verify(now=self.now-timedelta(seconds=1)))
        self.assertFalse(self.verify(data=dict(self.data,mode='probe')))
        self.assertFalse(self.verify(data=dict(self.data,version=True)))

    def test_forgery(self):
        for log in ('',self.log+'0',self.log+'\nSent '+self.head,self.log.replace('Sent','Other')):
            with self.assertRaises(ValueError):
                self.verify(log=log)
        for changes in (dict(event='push'),dict(head_branch='side'),dict(head_sha='d'*40),
                        dict(id=41),dict(run_attempt=2),dict(status='queued'),dict(path='other')):
            with self.assertRaises(ValueError):
                self.verify(run=dict(self.run,**changes))
        with self.assertRaises(ValueError):
            self.verify(data=dict(self.data,packets={'community':{'pending':[9]}}))

    @patch('ebs_signal.work.report')
    def test_routing_hints_only(self,report):
        report.return_value=dict(next=dict(operation='claim',task_key='t',snapshot_id='s',
                                           dependency_hash='d',next_step='private fixture'))
        packet={}
        concept_key(dict(revision='a',bilara='b',sc_data='c'),dict(tasks={}),
                    dict(revision='a',comparison='compared'),self.now,packet)
        self.assertEqual(packet,dict(operation='claim',task_key='t',snapshot_id='s',
                                     dependency_hash='d',bilara='b',sc_data='c'))

    @patch('ebs_signal.intake.validate_report')
    @patch('ebs_signal.intake.build_report')
    @patch.dict('os.environ',{'GH_TOKEN':'test'})
    def test_only_bounded_issue_numbers(self,build,validate):
        validate.return_value=dict(scan={'complete':True},decision='review',
            issues=[dict(number=n,status='pending',fingerprint='fixture') for n in range(1,53)])
        packet={}
        self.signal.community('a'*40,self.now,packet)
        self.assertEqual(packet,dict(count=52,pending=list(range(1,51)),truncated=True))
