import unittest
from unittest.mock import patch
import task_packets as t


class TaskPackets(unittest.TestCase):
    def setUp(self):
        self.p = t.Packets.__new__(t.Packets)
        self.p.head,self.p.bilara,self.p.sc = 'h','b','s'
        self.p.studies = {}
        self.p.by_uid = t.defaultdict(list)
        self.p.notes = t.defaultdict(list)
        self.p.originals = {'mn19:1.1':'word'*300}
        self.row = dict(id='a'*64,priority=1,category='parallel',study='concept/example',
                        action='test',page='example',library='pairs/mn19/ma102.json',
                        detail=dict(base='mn19',witness='ma102',refs=[],stage='identified',
                                    status='same-block',focus=None,reason=None,lead_priority=None))
        self.info = dict(records=[],leads=[],tasks=[dict(id='a'*64,rank=1,study='concept/example')])
        self.p.pair = lambda a,b:self.info

    def test_no_assumed_passage(self):
        data = self.p.packet(1,self.row)
        self.assertIn('gap',data)
        self.assertEqual(data['passages'],[])

    def test_continuation_metadata_preserves_packet_scope(self):
        self.row.update(task_key='b'*64, dependency_hash='c'*64, dependency_scope='linked-sections')
        data = self.p.packet(1,self.row)
        self.assertEqual(data['task_key'], 'b'*64)
        self.assertEqual(data['dependency_hash'], 'c'*64)
        self.assertEqual(data['work_state'], 'scripts/research-work.json')
        self.assertEqual(data['passages'], [])
        self.assertIn('gap', data)

    def test_partial_continuation_metadata_is_invalid(self):
        self.row['task_key'] = 'b'*64
        with self.assertRaises(ValueError):
            self.p.packet(1,self.row)

    def test_version_two_requires_continuation_identity(self):
        q = dict(schema_version=2,total=1,revision='h',bilara='b',sc_data='s',baseline='x',queue=[self.row])
        def check():
            t.validate(q,dict(head='h',base='x'),dict(revision='h'),dict(revision='h',edition='b'),
                       dict(revision='h',corpus=dict(commit='b')),('h','b','s'),'b')
        with self.assertRaises(ValueError):
            check()
        self.row.update(task_key='b'*64,dependency_hash='c'*64,dependency_scope='study-fallback')
        check()

    def test_wrong_task(self):
        with self.assertRaises(ValueError):
            self.p.packet(2,self.row)

    def test_excerpt_and_absent_ref(self):
        self.row['detail']['refs'] = ['mn19:1.1','mn19:1.2']
        first,second = self.p.packet(1,self.row)['passages']
        self.assertTrue(first['truncated'])
        self.assertIn('gap',second)
        self.assertNotIn('pali',second)

    def test_revision_and_duplicates(self):
        q = dict(total=1,revision='h',bilara='b',sc_data='s',baseline='x',queue=[self.row])
        def check():
            t.validate(q,dict(head='h',base='x'),dict(revision='h'),dict(revision='h',edition='b'),
                       dict(revision='h',corpus=dict(commit='b')),('h','b','s'),'b')
        check()
        q['queue'].append(self.row)
        with self.assertRaises(ValueError):
            check()
        q['queue'].pop()
        q['revision']='old'
        with self.assertRaises(ValueError):
            check()

    def test_quote_offset_and_candidates(self):
        self.p.quotes = {('a',5):dict(status='linked-review',ref=None,candidates=['mn19:1.1'])}
        self.row.update(category='quotation',detail=dict(path='a',status='linked-review',
                         locations=[dict(offset=5,ref=None)]))
        with patch.object(t,'excerpts',return_value={5:'displayed'}):
            data = self.p.packet(1,self.row)
            self.assertEqual(data['flags'][0]['displayed_excerpt'],'displayed')
            self.assertEqual(data['passages'][0]['basis'],'possible match only')
            self.row['detail']['status']='unresolved'
            with self.assertRaises(ValueError):
                self.p.packet(1,self.row)

    def test_edition_warning(self):
        self.row.update(category='edition',detail=dict(anchor='f',ref='mn19:1.1',earlier='old'))
        self.p.recheck = {('concept/example','f','mn19:1.1'):dict(base='mn19',witness='ma102')}
        self.info['records'] = [dict(study='concept/example',page='example',ref='mn19:1.1',
            stage='finding',edition_check=True,originals=dict(bilara='old',pali='url',chinese=['line']))]
        data = self.p.packet(1,self.row)
        self.assertTrue(data['prior_work'][0]['edition_check'])
        self.assertEqual(data['prior_work'][0]['bilara'],'old')
        self.assertEqual(data['bilara'],'b')

    def test_removed_impact(self):
        self.p.base = 'old'
        self.p.changes = {'x':dict(side='removed',refs=['mn19:1.1'])}
        self.row.update(category='impact-direct',detail=dict(ref='mn19:1.1',sources=[dict(fingerprint='x')]))
        data = self.p.packet(1,self.row)
        self.assertEqual(data['base'],'old')
        self.assertEqual(data['changes'][0]['side'],'removed')
