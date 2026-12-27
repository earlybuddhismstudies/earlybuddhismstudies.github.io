import unittest,json
from research_memory import events, keys, check_append, name, prepare

class Memory(unittest.TestCase):
    def setUp(self):
        self.row=dict(id='a',kind='question',status='open',revision='a'*40,
                      pages=['study/sati/index.html#example'],sources=['https://suttacentral.net/mn10'],
                      note='question',limits='scope',blobs={'study/sati/index.html':'b'*40})

    def test_change(self):
        self.assertTrue(events(json.dumps(self.row),{})[0]['recheck'])
        self.assertFalse(events(json.dumps(self.row),self.row['blobs'])[0]['recheck'])

    def test_maintainer_audit_dependency(self):
        path = '_maintainers/jhana/parallel-inventory-20261227/review-batch.json'
        row = dict(self.row, blobs=dict(self.row['blobs'], **{path:'c'*40}))
        self.assertFalse(events(json.dumps(row),row['blobs'])[0]['recheck'])
        self.assertEqual(events(json.dumps(row),self.row['blobs'])[0]['recheck'],[path])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs={path:'c'*40})),{})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs=dict(self.row['blobs'], **{'unrelated.py':'c'*40}))),{})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs=dict(self.row['blobs'], **{path:'invalid'}))),{})

    def test_history(self):
        raw=json.dumps(self.row)+'\n'
        later=raw+json.dumps(dict(self.row,id='b',supersedes='a'))
        check_append(raw,later)
        self.assertTrue(events(later,{})[0]['retired'])
        with self.assertRaises(ValueError): check_append(later,raw)
        with self.assertRaises(ValueError): events(raw+raw,{})
        with self.assertRaises(ValueError): events(json.dumps(dict(self.row,supersedes='b')),{})

    def test_refs(self):
        self.assertEqual(keys('https://suttacentral.net/mn61/pli/ms#11.10'),['mn61','mn61:11.10'])
        self.assertEqual(keys('https://suttacentral.net/mn61/en/sujato#11.10'),['mn61'])
        self.assertEqual(keys('https://example.com/mn61'),[])
        self.assertEqual(name('study/sati/index.html'),'concept/sati')
        self.assertEqual(name('texts/dn1.html'),'textual/dn1')

    def test_prepare(self):
        row = {k:v for k,v in self.row.items() if k not in ('revision','blobs')}
        raw = prepare(row,'a'*40,self.row['blobs'],'')
        self.assertEqual(json.loads(raw),self.row)
        with self.assertRaises(ValueError): prepare(row,'a'*40,self.row['blobs'],raw)
        with self.assertRaises(KeyError): prepare(row,'a'*40,{},'')
