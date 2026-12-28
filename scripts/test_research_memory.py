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

    def test_exact_legacy_fragment_fingerprint(self):
        path = '_page_requests/ethical-purification-in-early-buddhism/fruits.fragment'
        historical = dict(self.row, id='ethical-purification-joy-without-comparison-20261228',
                          blobs=dict(self.row['blobs'], **{path:'8768201b98cecd8b72e9b17db793d6c7708dfb0c'}))
        self.assertFalse(events(json.dumps(historical), historical['blobs'])[0]['recheck'])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, id='unrelated-event')), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{path:'c'*40}))), {})

    def test_exact_uddana_checkpoint_dependencies(self):
        pinned = {
            "_collections/manifest.json": "2f0ee1972b895f5402862003dfac1daa80fced0b",
            "_collections/README.md": "3cf09ef95da3479564905bd121c814e78ec166b9",
            "scripts/check-uddana.py": "3b84690e0bba2c4792e9819b13ae0a3eadecbcad",
            "texts/library.html": "0dd88ca05026d6e8b42babbfb048caae8275cf4f"
        }
        historical = dict(self.row, id='uddana-recitation-summary-structure-20261228',
                          blobs=dict(self.row['blobs'], **pinned))
        self.assertFalse(events(json.dumps(historical), historical['blobs'])[0]['recheck'])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, id='unrelated-event')), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{'scripts/check-uddana.py':'c'*40}))), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{'unrelated.py':'c'*40}))), {})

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
