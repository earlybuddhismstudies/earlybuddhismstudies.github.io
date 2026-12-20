import unittest
import sqlite3
from check_all_registers import assess, scan, Register


class Coverage(unittest.TestCase):
    def test_partition(self):
        hits = {f'mn{i}:1.1': {'word'} for i in range(1,4)}
        links = [{'https://suttacentral.net/mn2/pli/ms#1.1': ['segment',1],
                  'https://suttacentral.net/mn3/en/test': ['other-edition',1]}]
        r = assess(hits, {'mn1:1.1','mn5:1.2'}, ['mn1'], links, [])
        self.assertEqual(r['register_matches'], ['mn1'])
        self.assertEqual(r['cited_elsewhere'], ['mn2'])
        self.assertEqual(r['no_direct_citation'], ['mn3'])
        self.assertEqual(r['secondary_only'], ['mn5:1.2'])

    def test_duplicates(self):
        r = assess({}, set(), ['mn1','mn1'], [], [('a','A-01'),('b','A-01')])
        self.assertEqual(r['repeated_record_ids'], {'A-01':['a','b']})
        self.assertEqual(r['repeated_register_targets'], {'mn1':2})

    def test_boundaries(self):
        raw = '<article id="SAN-R001"><section id="occurrence-register"><section></section><a href="https://suttacentral.net/mn1">A</a></section><a href="https://suttacentral.net/mn2">B</a></article>'
        p = Register(raw)
        self.assertEqual(p.rows, ['mn1'])
        self.assertEqual(p.records, ['SAN-R001'])

    def test_repeated_word_and_heading(self):
        db = sqlite3.connect(':memory:')
        db.executescript('create table tokens(token); create table segments(id integer primary key, ref, original, scope, heading);')
        db.executemany("insert into segments(ref, original, scope, heading) values (?, ?, 'core', 0)",
                       [('mn1:1.1','Sati sati'), ('mn1:1.0','sati'), ('mn2:2.1','sati')])
        hits,_ = scan(db, {'sati': {'sati'}}, {'sati': ('sati',)})
        self.assertEqual(hits['sati'], {'mn1:1.1':{'sati'}, 'mn2:2.1':{'sati'}})
        db.close()
