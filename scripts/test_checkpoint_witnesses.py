import unittest
from checkpoint_witnesses import build


class TestWitnesses(unittest.TestCase):
    def setUp(self):
        self.ctx=dict(current_revision='r',queue_revision='r',context_prepared=True,
            selected=dict(study='concept/sanna',category='register'),work_outcome='revalidation_required',
            selection=dict(basis='checkpoint-bound-uids',selected_uids=['sn8.4'],unavailable=[],omitted_uids=[]),
            bilara='b',sc_data='s')
        self.pairs=dict(revision='r',concept='sanna',bilara='b',sc_data='s',cbeta='c',pairs=[])
        self.index=dict(commit='s',index={'sn8.4':[['sn8.4','full','sa-2.230'],
            ['sa-2.230','full','sn8.4'],['sn8.4#1.1','full','sf1#1'],
            ['sn8.4','mentions','ma1']]})
        self.sources=dict(commit='c',lookup={'sa-2.230':'T:1'},files={'T':dict(path='T.xml',sha256='x')},
            divisions={'T:1':dict(source_id='T:1',members=['sa-2.230','sa-2.231'],scope='combined',
                                  paragraph_ids=['p1','p2'],start='a',end='b')})

    def result(self):
        return build(self.ctx,self.index,self.pairs,self.sources,'r',lambda code,p:int(p[1:]))

    def test_supplement_and_anchors(self):
        a,b=self.result()['pairs']
        self.assertEqual(len(a['relations']),2)
        self.assertFalse(a['in_shortlist'])
        self.assertEqual(a['location']['scope'],'combined')
        self.assertEqual(a['location']['blocks'],[('p1',1),('p2',2)])
        self.assertTrue(b['anchored'])
        self.assertIsNone(b['location'])

    def test_refuse_mixed_editions_and_broken_membership(self):
        for key in ('revision','bilara','sc_data','cbeta'):
            prev=self.pairs[key]
            self.pairs[key]='different'
            with self.assertRaises(ValueError):
                self.result()
            self.pairs[key]=prev
        self.sources['divisions']['T:1']['members']=[]
        with self.assertRaises(ValueError):
            self.result()

    def test_no_fallback_to_sample(self):
        self.ctx['selection']['basis']='packet-precise-ref-sample'
        self.assertFalse(self.result()['prepared'])
        self.ctx.pop('selection')
        self.ctx['context_prepared']=False
        self.assertFalse(self.result()['pairs'])

    def test_batch_deduplicates_shared_division_without_losing_pairs(self):
        from checkpoint_witnesses import reading_plan
        result=self.result()
        result['pairs'].append(dict(result['pairs'][0],witness='sa-2.231'))
        plan=reading_plan(result)
        self.assertEqual(plan,dict(divisions=1,files=1,batches=[['sa-2.230']]))
        self.assertEqual(len(result['pairs']),3)
        result['pairs'][-1]['location']=dict(result['pairs'][0]['location'],end='z')
        with self.assertRaises(ValueError):
            reading_plan(result)

    def test_batch_boundaries_and_empty_selection(self):
        from checkpoint_witnesses import reading_plan
        self.assertEqual(reading_plan({'pairs':[]})['batches'],[])
        rows=[dict(witness='sa'+str(i),location=dict(source='T:'+str(i),members=['sa'+str(i)]))
              for i in range(33)]
        plan=reading_plan(dict(pairs=rows))
        self.assertEqual([len(batch) for batch in plan['batches']],[16,16,1])
        self.assertEqual(plan['files'],1)
        rows[0]['witness']='--batch'
        with self.assertRaises(ValueError):
            reading_plan(dict(pairs=rows))

    def test_reuse_inventory_without_xml(self):
        import json,tempfile
        from pathlib import Path
        from checkpoint_witnesses import from_inventory
        with tempfile.TemporaryDirectory() as name:
            folder=Path(name)
            (folder/'manifest.json').write_text(json.dumps(self.ctx))
            (folder/'index.json').write_text(json.dumps(self.index))
            from_inventory(folder,folder/'index.json',self.pairs,self.sources,
                           {'T':{'p1':11,'p2':12}},'r',folder/'report')
            report=json.loads((folder/'report/witnesses.json').read_text())
            self.assertEqual(report['reading_plan']['batches'],[['sa-2.230']])
            self.assertEqual(report['pairs'][0]['location']['blocks'],[['p1',11],['p2',12]])
