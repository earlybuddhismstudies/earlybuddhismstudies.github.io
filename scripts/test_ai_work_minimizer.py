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

    def test_propagation_gate_is_separate_and_revision_bound(self):
        from ai_work_minimizer import propagation_gates
        summary=dict(revision='a',pages={'going-forth/a.html':dict(pending=2,priority={'1':1,'3':1},fingerprint='x')})
        self.assertEqual(propagation_gates(summary,None,'a')['going-forth/a.html']['gate'],'inspect-delta')
        self.assertEqual(propagation_gates(summary,{'going-forth/a.html':'x'},'a')['going-forth/a.html']['gate'],'unchanged-pending')
        with self.assertRaises(ValueError):
            propagation_gates(summary,None,'b')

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


class SignalInput(unittest.TestCase):
    def setUp(self):
        import research_work as w
        self.w=w
        self.now=w.utc_now()
        self.state=w.initial_state()
        pins=dict(bilara='a'*40,sc_data='b'*40)
        deps=dict(schema_version=1,editions=pins)
        dep=w.digest(deps)
        rows=[]
        for i,study in enumerate(['concept/other','concept/sanna','concept/sanna']):
            key=w.digest(i)
            snapshot=w.digest(['research-queue-snapshot-v2',key,dep])
            rows.append(dict(task_key=key,id=snapshot,dependency_hash=dep,dependencies=deps,
                             dependency_scope='linked-sections',study=study,category='register',
                             action='Read',priority=3-i,page='study/x/index.html',packet='tasks/'+snapshot+'.json'))
        self.q=dict(schema_version=2,dependency_schema_version=1,revision='c'*40,**pins,
                    baseline='d'*40,comparison='compared',total=len(rows),queue=rows)
        self.stats=dict(revision=self.q['revision'],tasks=len(rows),comparison='compared',
                        work_digest=w.digest(self.state))

    def make(self):
        from ai_work_minimizer import signal_input
        return signal_input(self.q,self.state,self.stats,self.now)

    def test_equivalent_decision(self):
        from ebs_signal import checked_input,concept_key
        q,mini=checked_input(self.make(),self.q['revision'])
        self.assertEqual(q['queue'],self.q['queue'][1:])
        self.assertEqual(concept_key(q,self.state,mini,self.now),
                         concept_key(self.q,self.state,mini,self.now))

    def test_invalid_unselected_row(self):
        self.q['queue'][0]['dependency_hash']='f'*64
        with self.assertRaises(ValueError):
            self.make()

    def test_partial_or_mixed_input(self):
        from ebs_signal import checked_input
        data=self.make()
        with self.assertRaises(ValueError):
            checked_input(data,'e'*40)
        data['queue']['queue'].pop()
        data['queue']['total']-=1
        with self.assertRaises(ValueError):
            checked_input(data,self.q['revision'])
        data=self.make()
        data['queue']['queue'][0]['study']='concept/other'
        data['projection_digest']=self.w.digest(data['queue'])
        with self.assertRaises(ValueError):
            checked_input(data,self.q['revision'])

    def test_missing_comparison_is_not_empty(self):
        from ebs_signal import checked_input
        self.q['comparison']='baseline'
        data=self.make()
        self.assertIn('blocked',data)
        with self.assertRaises(ValueError):
            checked_input(data,self.q['revision'])


class PacketLookupTest(unittest.TestCase):
    def test_partial_sample(self):
        from ai_work_minimizer import packet_lookup
        packet=dict(passages=[dict(ref=r) for r in ['an1:1','an2:2','an1:1']],additional_addresses=3)
        self.assertEqual(packet_lookup(packet,{'an2:2':'hash'}),dict(
            indexed=['an2:2'],unindexed=['an1:1'],additional_addresses=3))
        self.assertEqual(packet_lookup(packet,{})['unindexed'],['an1:1','an2:2'])

    def test_empty_sample_preserves_omissions(self):
        from ai_work_minimizer import packet_lookup
        self.assertEqual(packet_lookup(dict(passages=[],additional_addresses=4),{}),
                         dict(indexed=[],unindexed=[],additional_addresses=4))

class PairLeadTest(unittest.TestCase):
    def test_base_and_library(self):
        from ai_work_minimizer import pair_refs
        packet=dict(pair=dict(library='a'),passages=[dict(ref='mn1:1',pali='one'),
                    dict(ref='mn11:1',pali='other'),dict(ref='mn1:2',gap='gap')],
                    search=dict(candidates=[dict(ref='mn1:4',pali='four')]))
        self.assertEqual(pair_refs(packet,dict(library='a',base='mn1')),(['mn1:1'],['mn1:4']))
        with self.assertRaises(ValueError):
            pair_refs(packet,dict(library='b',base='mn1'))

    def test_pair_isolation_priority_and_provenance(self):
        from ai_work_minimizer import locate_pairs
        tasks={k:dict(study=k,unit='a' if k!='z' else 'b',packet=k+'.json',
                      lookup=dict(indexed=[],unindexed=[])) for k in 'abcdz'}
        units={'a':dict(tasks=list('abcd')),'b':dict(tasks=['z'])}
        tasks['a']['lookup']['indexed']=['mn1:1']
        tasks['d']['study']='a'
        candidates={k:([],[]) for k in tasks}
        candidates['a']=(['mn1:1','mn1:2','mn1:3','mn1:4'],[])
        candidates['b']=([],['mn1:8'])
        counts=locate_pairs(tasks,units,candidates)
        self.assertEqual(counts,{'manual location':2,'packet search':1,'other study, same pair':1})
        self.assertNotIn('unverified_base_leads',tasks['a'])
        self.assertEqual(tasks['b']['unverified_base_leads']['refs'],['mn1:8'])
        hint=tasks['c']['unverified_base_leads']
        self.assertEqual((hint['total'],len(hint['refs'])),(4,3))
        self.assertEqual(hint['refs'][0],dict(ref='mn1:1',study='a',packet='a.json'))
        self.assertFalse(tasks['z']['unverified_base_leads']['refs'])
        self.assertFalse(tasks['d']['unverified_base_leads']['refs'])
        self.assertEqual(tasks['c']['lookup'],dict(indexed=[],unindexed=[]))

class SourceBatchTest(unittest.TestCase):
    def test_scoped_retrieval(self):
        import tempfile,sqlite3
        from pathlib import Path
        from minimal_reader import source_batch
        with tempfile.TemporaryDirectory() as d:
            core=Path(d)/'core.sqlite'
            rev='a'*40
            stats=dict(revision=rev,bilara='b'*40,sc_data='c'*40)
            db=sqlite3.connect(core)
            db.executescript("""CREATE TABLE metadata(key,value);
                CREATE TABLE segments(id,ref,original,heading,file,scope);
                INSERT INTO segments VALUES(2,'an2.3:1.2','…',0,'group','core'),
                (1,'an2.3:1.1','text ',1,'group','core'),
                (3,'an2.30:1.1','other',0,'group','core');""")
            db.execute("INSERT INTO metadata VALUES('commit',?)",(stats['bilara'],))
            db.commit()
            tasks={k:dict(task_key=k,unit=k,category='parallel',study=k,packet=k) for k in 'xyz'}
            units={k:dict(library=k,tasks=[k],base='an2.3' if k!='z' else 'mn1',
                          witness=k,catalogue=['base',k]) for k in tasks}
            def run(keys):
                return source_batch(core,rev,keys,stats,tasks,units)
            batch=run('xxy')
            self.assertEqual(list(batch['tasks']),['x','y'])
            self.assertEqual(batch['bases'],{'an2.3':[['an2.3:1.1','text ',1,0],['an2.3:1.2','…',0,0]]})
            self.assertEqual(batch['files'],['group'])
            self.assertEqual(run('xz')['missing'],['mn1'])
            with self.assertRaises(ValueError):
                source_batch(core,'d'*40,['x'],stats,tasks,units)
            with self.assertRaises(ValueError):
                source_batch(core,rev,['x'],dict(stats,bilara='e'*40),tasks,units)
            db.execute("INSERT INTO segments SELECT * FROM segments WHERE id=1")
            db.commit()
            db.close()
            with self.assertRaises(ValueError):
                run('x')
            units['x']['tasks']=[]
            with self.assertRaises(ValueError):
                run('x')
