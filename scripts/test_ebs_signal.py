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

    def test_round_trip_has_no_external_effects(self):
        with patch('ebs_signal.api',side_effect=AssertionError('unexpected network')), patch('builtins.print') as output:
            self.signal.rehearse(self.data,self.pr,self.now)
            self.assertEqual(output.call_count,1)
            self.assertTrue(output.call_args.args[0].startswith('Rehearsal passed'))
        self.assertEqual(self.pr['head']['sha'],self.head)

    def test_round_trip_detects_bad_log(self):
        transmit=self.signal.transmit
        def damaged(data,blob,request,emit):
            transmit(data,blob,request,lambda line,flush: emit(line+'x',flush=True))
        with patch('ebs_signal.transmit',damaged),self.assertRaises(ValueError):
            self.signal.rehearse(self.data,self.pr,self.now)

    def test_dry_run_uses_pinned_blob_and_exercises_suppressed_kinds(self):
        import base64,json
        from datetime import timezone
        local=self.now.astimezone(self.signal.ZoneInfo('Europe/Stockholm'))
        recent=plan({},dict(concept='same'),local)[1]
        previous=dict(version=1,mode='work',recent=recent)
        original=dict(content=base64.b64encode(json.dumps(previous).encode()).decode(),sha='f'*40)
        env=dict(GITHUB_SHA='b'*40,GITHUB_RUN_ID='42',GITHUB_EVENT_NAME='push',SIGNAL_ENABLED='true')
        with patch.dict('os.environ',env),patch('ebs_signal.datetime',wraps=datetime) as clock, \
             patch('ebs_signal.api',side_effect=[self.pr,original]) as api, \
             patch('ebs_signal.community',return_value=None),patch('ebs_signal.concept',return_value='same'), \
             patch('builtins.print') as out:
            clock.now.return_value=self.now.astimezone(timezone.utc)
            self.signal.main()
            self.assertEqual(api.call_count,2)
            self.assertEqual(api.call_args.args,(self.signal.FILE+'?ref='+self.head,))
            out.assert_any_call('dry run',[])
            self.assertTrue(any(c.args[0].startswith('Rehearsal passed') for c in out.call_args_list))

    def test_schedule_dispatch_is_verifiable_and_main_change_stops_it(self):
        import base64,json
        previous=base64.b64encode(b'{"version":1,"mode":"work"}').decode()
        original=dict(content=previous,sha='f'*40)
        env=dict(GITHUB_SHA='b'*40,GITHUB_RUN_ID='42',GITHUB_EVENT_NAME='schedule',SIGNAL_ENABLED='true')
        checks={'workflow_runs':[dict(conclusion='success')]}
        for fresh in (True,False):
            responses=[self.pr,original,checks,dict(sha=('b' if fresh else 'c')*40),
                       self.pr,dict(commit=dict(sha=self.head))]
            with patch.dict('os.environ',env),patch('ebs_signal.datetime',wraps=datetime) as clock, \
                 patch('ebs_signal.api',side_effect=responses) as api, \
                 patch('ebs_signal.concept',return_value='new'),patch('builtins.print') as out:
                clock.now.return_value=self.now
                if not fresh:
                    with self.assertRaisesRegex(ValueError,'Refresh main'):
                        self.signal.main()
                    self.assertEqual(api.call_count,4)
                    continue
                self.signal.main()
                self.assertEqual(api.call_count,6)
                args=api.call_args.args
                self.assertEqual(args[:3],(self.signal.FILE,'--method','PUT'))
                self.assertIn('sha='+original['sha'],args)
                data=json.loads(base64.b64decode(args[-1][8:]))
                log='\n'.join(' '.join(map(str,c.args)) for c in out.call_args_list)
                self.assertEqual(self.verify(data=data,log=log),['concept'])


class NeedTests(unittest.TestCase):
    def test_unchanged_block_does_not_delay_open_work(self):
        _,recent=plan({},dict(concept='a'),datetime(2026,12,25,9))
        old=dict(recent=recent)
        now=datetime(2026,12,26,9)
        self.assertEqual(plan(old,dict(concept='a',community='c'),now,'resolve-blocker')[0],['community'])
        self.assertEqual(plan(old,dict(concept='a'),now,'claim')[0],['concept'])
        self.assertEqual(plan(old,dict(concept='b'),now,'resolve-blocker')[0],['concept'])
        self.assertEqual(plan(old,dict(concept='a'),datetime(2026,12,28,9),'resolve-blocker')[0],['concept'])

    def test_receipt_metrics_are_not_work_completion(self):
        from ebs_signal import receipt_count
        with patch('ebs_signal.subprocess.run') as run:
            run.return_value.returncode=1
            self.assertIsNone(receipt_count())
            run.return_value.returncode=0
            run.return_value.stdout='_automation/receipts/'+'f'*40+'.json\n_automation/receipts/unrelated.json\n'
            self.assertEqual(receipt_count(),1)

    def test_only_blocked_concepts_back_off(self):
        _,recent=plan({},dict(concept='a',community='c'),datetime(2026,12,25,9))
        for op in ('review-queue','locate-task','resolve-blocker','revalidate'):
            sent,_=plan(dict(recent=recent),dict(concept='a',community='c'),datetime(2026,12,27,9),op)
            self.assertEqual(sent,['community','concept'] if op=='revalidate' else ['community'])
