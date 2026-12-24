import sqlite3
import unittest
from unittest.mock import patch
import research_impact as impact
from research_database import schema

URL = 'https://suttacentral.net/dn2/pli/ms#74.4'


class Impact(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.executescript("""
        INSERT INTO editions VALUES('head','edition','sc');
        INSERT INTO passages VALUES('dn2:74.4','text','url');
        INSERT INTO studies VALUES('concept/a','a','{}'),('concept/b','b','{}'),
          ('textual/dn2','c','{}'),('thematic/test','d','{}');
        INSERT INTO uses VALUES('concept/a','dn2:74.4','primary',1,'[]'),
          ('concept/b','dn2:74.4','primary',0,'[]'),('textual/dn2','dn2:74.4','base',0,'[]'),
          ('thematic/test','dn2:74.4','citation',1,'[]');
        INSERT INTO notes VALUES(1,'thematic/test','d','result','','[3,4]','text','[]'),
          (2,'concept/a','a','own','','null','text','[]');
        INSERT INTO citations VALUES('thematic/test','dn2:74.4',1,'block-link'),
          ('concept/a','dn2:74.4',2,'block-link');
        """)
        self.row = impact.block('concept/a','a','own','old',[URL])

    def test_move_and_formatting(self):
        same = impact.block('concept/a','a','own',' old  ',[URL],position=[10,4])
        self.assertEqual(impact.difference([self.row],[same]),[])

    def test_removed_source_self_and_lexical_excluded(self):
        changes = impact.difference([self.row],[])
        queue = impact.trace(self.db,changes,[])
        self.assertEqual(changes[0]['side'],'removed')
        self.assertEqual([(r['target'],r['reason']) for r in queue],
                         [('thematic/test','direct'),('textual/dn2','base')])
        self.assertEqual(queue[0]['locations'][0]['position'],[3,4])

    def test_merge_and_card(self):
        edited = impact.block('concept/a','a','own','new',[URL])
        card = impact.block('research/Q','research.html','Q','question',[URL])
        queue = impact.trace(self.db,impact.difference([self.row],[edited]),[card])
        self.assertEqual(len(queue),3)
        self.assertTrue(all(r['changes']==[1,2] for r in queue))

    def test_translation_and_other_edition(self):
        ledger = {'finding-a':[{'originals':{'bilara':'older','pali':URL}}]}
        html = '<p id="finding-a"><a href="'+URL.replace('pli/ms','en/sujato')+'">text</a></p>'
        row, = impact.page_blocks('concept/a','a',html,ledger,'edition')
        self.assertEqual(row['refs'],[])
        self.assertTrue(row['edition_warning'])

    def test_missing_baseline(self):
        self.assertEqual(impact.compare(self.db,'','head')['status'],'baseline-required')
        with self.assertRaises(ValueError):
            impact.compare(self.db,'','stale')

    def test_end_to_end(self):
        docs = {'scripts/concept-reviews.json':'[]','scripts/hypothesis-evidence.json':
                '{"bilara":"edition","profiles":{}}','research.html':
                '<details class="faq-item thesis" id="q"><p>text</p></details>',
                'texts/sutta-studies.html':'<a data-discourse="dn2" href="dn2.html">DN</a>',
                'thematic-studies.html':'<a class="theme-entry" href="test.html">theme</a>',
                'study/a/index.html':'<p id="finding-x"><a href="'+URL+'">old</a></p>'}
        latest = dict(docs)
        latest['study/a/index.html'] = '<p id="finding-x">new</p>'
        with patch.object(impact,'source',side_effect=[(set(docs),docs.__getitem__),
                (set(latest),latest.__getitem__)]),patch.object(impact,'git',return_value='study/a/index.html'):
            data = impact.compare(self.db,'a'*40,'head')
        self.assertEqual(data['targets'],['textual/dn2','thematic/test'])
        self.assertEqual(len(data['changes']),2)
        self.assertIn('manually: 1',impact.report(data))
