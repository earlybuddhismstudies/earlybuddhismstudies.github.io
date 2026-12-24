import sqlite3
import unittest
from concept_briefs import Findings, passages, parallels, validate, collect


class PacketTests(unittest.TestCase):
    def test_deduplicate_and_preserve_original(self):
        reg = dict(candidate_segments={'a:1':['word']}, secondary_only=['a:2'])
        rows = list(passages(reg,{'a:1','a:3'},{'a:1':' Taṃ ', 'a:2':'b','a:3':'c'}))
        self.assertEqual([x['category'] for x in rows],['primary','secondary','linked-only'])
        self.assertTrue(rows[0]['linked'])
        self.assertEqual(rows[0]['original'],' Taṃ ')

    def test_missing_original(self):
        db = sqlite3.connect(':memory:')
        db.executescript('CREATE TABLE metadata(key,value); CREATE TABLE segments(id,ref,original,scope,heading);')
        reg=dict(corpus={},revision='a',concepts={'x':dict(candidate_segments={'a:1':[]},secondary_only=[])})
        with self.assertRaisesRegex(ValueError,'Unresolved'):
            collect(db,reg,dict(corpus={},revision='a',pages={}),[])

    def test_findings(self):
        parser=Findings()
        parser.feed('<p>omit</p><section id="research-findings"><p id="a">One <a href="#b">source</a>.</p></section><p>omit</p>')
        self.assertEqual(parser.rows,[dict(anchor='a',text='One source.',links=['#b'])])

    def test_no_inferred_review(self):
        key=dict(base='mn1',witness='ma1')
        gaps=dict(pairs=[dict(**key,status='same-block')])
        stages=[dict(**key,citation='same-block',stage='identified',evidence=None)]
        row, = parallels(gaps,stages,[])
        self.assertEqual(row['stage'],'identified')
        self.assertIsNone(row['evidence'])

    def test_missing_rank(self):
        key=dict(base='mn1',witness='ma1')
        with self.assertRaises(ValueError):
            list(parallels(dict(pairs=[dict(**key,status='not-detected')]),
                           [dict(**key,citation='not-detected',stage='identified')],[]))

    def test_revision(self):
        row=dict(revision='a',concepts={'x':{}})
        with self.assertRaisesRegex(ValueError,'Revision'):
            validate(row,row,row,row,row,dict(row,revision='b'),'a')

    def test_directory(self):
        row=dict(revision='a',concepts={'x':{}})
        with self.assertRaisesRegex(ValueError,'inventory'):
            validate(row,row,row,row,row,dict(row,concepts={}),'a')

    def test_registered_finding_in_topic_chapter(self):
        parser=Findings({'knowledge-perceptions-finding'})
        parser.feed('<section id="topic"><p>skip</p><p id="knowledge-perceptions-finding">Keep this.</p></section>')
        self.assertEqual([r['text'] for r in parser.rows],['Keep this.'])
