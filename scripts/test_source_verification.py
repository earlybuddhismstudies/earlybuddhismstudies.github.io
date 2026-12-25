import sqlite3
import unittest

from source_verification import compare_editions, declared, difference, editorial


class Verification(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        self.db.execute('CREATE TABLE segments(id INTEGER PRIMARY KEY, ref TEXT, original TEXT, scope TEXT, heading INTEGER)')
        self.db.executemany("INSERT INTO segments(ref,original,scope,heading) VALUES(?,?,'core',0)",
                            [('mn1:1.9','A'),('mn1:1.10','B'),('mn1:1.11','C'),('mn2:2.1','D')])

    def test_ranges(self):
        result = declared(self.db,'mn1:1.9–1.10 mn2:2.1','A B D')
        self.assertEqual(result['status'],'declared-match')
        self.assertEqual(len(result['refs']),3)
        self.assertEqual(declared(self.db,'mn1:1.9–1.11','A C')['status'],'declared-review')

    def test_invalid_ranges(self):
        for addr in ('mn1:1.10–1.9','mn1:1.10–2.1','mn1:1.9 mn1:1.9','mn1:1.9–1.88',''):
            with self.assertRaises(ValueError):
                declared(self.db,addr,'A')

    def test_differences(self):
        self.assertEqual(difference('ṭhaṁ','ṭhaṃ'),'niggahita')
        self.assertEqual(difference('Dhamma.','dhamma'),'case-or-punctuation')
        self.assertEqual(difference('a … b','a b'),'wording-review')
        self.assertEqual(difference('paññā','panna'),'wording-review')

    def test_segmentation(self):
        row = compare_editions({'x':'a b'},{'x':'a','y':'b'})
        self.assertFalse(row['identical'])
        self.assertTrue(row['same_joined_wording'])
        self.assertEqual(row['added'],['y'])

    def test_reorder(self):
        self.assertTrue(compare_editions({'x':'a','y':'b'},{'y':'b','x':'a'})['reordered'])
        self.assertFalse(compare_editions({},{})['identical'])

    def test_terms_need_explicit_label_and_source(self):
        start = '<article id="e"><small>MN 1</small><label>PĀLI · Selected terms</label>'
        end = '<p>A · B</p><a href="https://suttacentral.net/mn1">source</a></article>'
        check = lambda a,b,t: editorial(self.db,a+b,len(a),t)
        self.assertEqual(check(start,end,'A · B')['status'],'editorial-terms')
        self.assertEqual(check(start,end,'A · E')['status'],'term-review')
        self.assertIsNone(check(start,end.replace('mn1','mn11'),'A · B'))
        self.assertIsNone(check(start.replace('Selected terms','Source'),end,'A · B'))

    def test_missing_form_is_not_verified(self):
        self.db.execute("INSERT INTO segments(ref,original,scope,heading) VALUES('sn22.53:2.2','saññāya','core',0)")
        pre = '<article id="e"><h2>SN 22.53</h2><label>PĀLI · Keywords (editorial)</label>'
        row = editorial(self.db,pre+'<a href="https://suttacentral.net/sn22.53">source</a>',len(pre),'saññā; viññāṇa; nandi')
        self.assertEqual(row['status'],'term-review')
