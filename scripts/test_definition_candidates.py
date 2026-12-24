import importlib.util
from pathlib import Path
import sqlite3
import unittest

spec = importlib.util.spec_from_file_location('definition_candidates', Path(__file__).with_name('definition-candidates.py'))
engine = importlib.util.module_from_spec(spec)
spec.loader.exec_module(engine)


class CandidateQueue(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.db.executescript('CREATE TABLE metadata(key,value); CREATE TABLE segments(id INTEGER PRIMARY KEY, ref,file,scope,heading,original,normalized);')
        self.db.execute('INSERT INTO metadata VALUES (?,?)', ('commit','fixture'))
        self.db.executemany('INSERT INTO segments(ref,file,scope,heading,original,normalized) VALUES (?,?,?,?,?,?)', [
            ('mn1:1.1','same','core',0,'katamā','katamā'),
            ('mn1:1.2','same','core',0,'ānāpānassati','ānāpānassati'),
            ('mn2:1.1','same','core',0,'other','other'),
            ('mn2:1.2','same','core',0,'ānāpānassati','ānāpānassati'),
            ('ps1:0.1','supplement','scope-review',1,'ānāpānassati','ānāpānassati')])
        self.profile = {'id':'ana','patterns':{'term':r'ānāpān\w+'},'required_segments':['mn1:1.2']}

    def tearDown(self):
        self.db.close()

    def test_keep_all_candidates_and_context_boundaries(self):
        result = engine.discover(self.db,self.profile)
        self.assertEqual(result['edition'],'fixture')
        self.assertEqual(result['candidate_counts'],{'core':2,'scope-review':1})
        a,b,c = result['candidates']
        self.assertTrue(a['has_cue'])
        self.assertFalse(b['has_cue'])
        self.assertEqual([x['segment'] for x in a['context']],['mn1:1.1','mn1:1.2'])
        self.assertEqual([x['segment'] for x in b['context']],['mn2:1.1','mn2:1.2'])
        self.assertTrue(c['heading'])
        self.assertTrue(all(x['review']=='pending' for x in result['candidates']))

    def test_missing_expected(self):
        with self.assertRaises(ValueError):
            engine.discover(self.db,dict(self.profile,required_segments=['absent']))

    def test_radius_is_bounded(self):
        with self.assertRaises(ValueError):
            engine.discover(self.db,self.profile,radius=8)


if __name__ == '__main__':
    unittest.main()
