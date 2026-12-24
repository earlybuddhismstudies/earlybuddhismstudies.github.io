import sqlite3
import unittest
from vocabulary_morphology import index, lookup, register, unpack


class MorphologyTests(unittest.TestCase):
    def test_positions(self):
        self.assertEqual(index([('x','Pe … Taṃ taṁ')]), {'taṁ':[('x',1),('x',2)]})

    def test_unmatched(self):
        report = register({'x':[('a',1),('b',2)]}, {}, {})
        self.assertEqual(report['counts']['no_analysis'], {'forms':1,'occurrences':2})

    def test_bad_field(self):
        with self.assertRaises(ValueError):
            unpack('{"unexpected":1}')

    def test_keep_alternatives(self):
        db = sqlite3.connect(':memory:')
        db.executescript("""CREATE TABLE lookup(lookup_key,headwords,grammar,deconstructor);
        CREATE TABLE dpd_headwords(id,lemma_1,pos,compound_type,compound_construction,meaning_1,meaning_2);
        INSERT INTO lookup VALUES ('taṃ','[1,2]','[["a","b"]]','[]'),('taṁ','[2]',NULL,'["x + y"]');
        INSERT INTO dpd_headwords VALUES (1,'a','','','','',''),(2,'b','','','x + y','','');""")
        hits = index([('x','taṁ')])
        report = register(hits, *lookup(db,hits))
        self.assertEqual(len(report['forms']['taṁ']['candidates']), 2)
        for label in ('grammar','splits','compound_construction','multiple_headwords'):
            self.assertEqual(report['counts'][label]['occurrences'], 1)
