import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
import research_database as r


class Concordance(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        r.schema(self.db)
        self.url = 'https://suttacentral.net/mn1/pli/ms#1.2'
        self.row = dict(ref='mn1:1.2',original='test',url=self.url)

    def test_conflict(self):
        r.passage(self.db,self.row)
        r.passage(self.db,self.row)
        with self.assertRaises(ValueError):
            r.passage(self.db,dict(self.row,original='different'))

    def test_revisions(self):
        b = dict(revision='a',corpus=dict(commit='b'),relationships='c')
        a = dict(b,relationships=dict(commit='c'))
        self.assertEqual(r.pins(a,b),('a','b','c'))
        for key in b:
            with self.assertRaises(ValueError):
                r.pins(a,dict(b,**{key: a['corpus'] | {'commit':'x'} if key=='corpus' else 'x'}))

    def test_scope(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp)
            (p/'review.json').write_text('{}')
            (p/'pali.jsonl').write_text(json.dumps(self.row))
            (p/'parallels.jsonl').write_text('')
            links = [[],[self.url.replace('pli/ms','en/sujato')],[self.url.split('#')[0]],[self.url]]
            (p/'editorial.jsonl').write_text('\n'.join(json.dumps(dict(text=str(i),links=l)) for i,l in enumerate(links)))
            r.index_study(self.db,p,'textual/mn1','a','current')
            (p/'findings.json').write_text('[{"anchor":"result","text":"old"}]')
            ev = dict(originals=dict(bilara='old',pali=self.url),finding=dict(id='result'))
            (p/'parallels.jsonl').write_text(json.dumps(dict(base='mn1',witness='ma1',stage='finding',evidence=ev)))
            r.index_study(self.db,p,'concept/example','b','current')
            self.assertEqual(self.db.execute('SELECT body FROM passage_notes').fetchall(),[('3',)])
            self.assertEqual(self.db.execute('SELECT kinds FROM shared_passages').fetchall(),[(2,)])
            self.assertEqual(self.db.execute('SELECT bilara FROM recheck').fetchall(),[('old',)])
