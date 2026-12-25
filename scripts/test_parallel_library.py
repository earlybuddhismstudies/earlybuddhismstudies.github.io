import hashlib
import json
import sqlite3
import unittest

import parallel_library as lib
from research_database import schema


class Library(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.execute("INSERT INTO editions VALUES('head',?, 'sc')",('a'*40,))
        self.queue = dict(revision='head',bilara='a'*40,sc_data='sc',queue=[])
        self.inventory = dict(revision='head',concepts={})
        pali = 'https://suttacentral.net/mn19/pli/ms#1.1'
        chinese = 'https://github.com/cbeta-org/xml-p5/blob/'+'c'*40+'/T/T01/T01n0026.xml#L10-L12'
        comparison = f'<h3 id="pair">Compare</h3><p><a href="{pali}">MN 19</a> and <a href="{chinese}">MĀ 102</a></p>'
        finding = '<p id="result"><a href="#pair">Local finding</a></p>'
        self.html = f'<section id="comparative-studies">{comparison}</section><section id="research-findings">{finding}</section>'
        ev = dict(concept='a',base='mn19',witness='ma102',
                  originals=dict(bilara='b'*40,pali=pali,chinese=[chinese]),
                  comparison=dict(id='pair',sha256=hashlib.sha256(comparison.encode()).hexdigest()),
                  finding=dict(id='result',sha256=hashlib.sha256(finding.encode()).hexdigest()))
        for slug,stage in [('a','finding'),('b','identified'),('c','identified')]:
            study = 'concept/'+slug
            self.db.execute("INSERT INTO studies VALUES(?,?,'{}')",(study,slug))
            row = dict(base='mn19',witness='ma102',stage=stage,relations=[],evidence=ev if slug=='a' else None)
            self.db.execute("INSERT INTO parallels VALUES(?,'mn19','ma102',?,?)",(study,stage,json.dumps(row)))
            if slug!='a':
                self.queue['queue'].append(dict(category='parallel',detail=dict(row,refs=[]),
                    id=slug,study=study,priority=2,library='pairs/mn19/ma102.json'))

    def collect(self):
        return lib.collect(self.db,self.queue,self.inventory,lambda p:self.html)

    def test_scoped_reuse(self):
        groups = self.collect()
        self.assertEqual(len(groups),1)
        group = groups['mn19','ma102']
        record, = group['records']
        self.assertEqual(record['study'],'concept/a')
        self.assertEqual(record['finding']['text'],'Local finding')
        self.assertIn('MĀ 102',record['comparison']['text'])
        self.assertEqual([r['stage'] for r in group['tasks']],['identified']*2)
        self.assertEqual(lib.summary(groups)[0]['same_edition'],0)

    def test_hash_check(self):
        self.html = self.html.replace('Local finding','Updated')
        with self.assertRaises(ValueError):
            self.collect()

    def test_mixed_revisions(self):
        self.inventory['revision'] = 'past'
        with self.assertRaises(ValueError):
            self.collect()

    def test_bad_path(self):
        with self.assertRaises(ValueError):
            lib.pair_path('../mn19','ma102')

    def test_duplicate_task(self):
        self.queue['queue'].append(self.queue['queue'][0])
        with self.assertRaises(ValueError):
            self.collect()

    def test_unverified_lead(self):
        self.inventory['concepts']['b'] = [dict(base='mn19',witness='ma102',signal='prose',passages=[{}])]
        group = self.collect()['mn19','ma102']
        self.assertEqual(group['leads'][0]['study'],'concept/b')
        self.assertEqual(len(group['records']),1)
