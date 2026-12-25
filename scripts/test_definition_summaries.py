import sqlite3
import unittest

import definition_summaries as d


class Definitions(unittest.TestCase):
    def setUp(self):
        db = sqlite3.connect(':memory:')
        self.addCleanup(db.close)
        db.execute('CREATE TABLE segments(id INTEGER PRIMARY KEY, ref TEXT, file TEXT, original TEXT, scope TEXT, heading INTEGER)')
        db.executemany("INSERT INTO segments(ref,file,original,scope,heading) VALUES(?, 'one',?,?,?)",[
            ('mn1:1.0','Heading','core',0),('mn1:1.1','Katamaṁ?','core',0),
            ('mn1:1.2','Idaṁ vuccati.','core',0),('mn1:1.3','Omitted','scope-review',0),
            ('mn1:2.1','New title','core',1),('mn2:1.1','Katamaṃ?','core',0)])
        self.corpus = d.Corpus(db)

    def hit(self,ref='mn1:1.1',text='Katamaṁ?'):
        return dict(ref=ref,original=text,url=d.source(ref),category='primary',linked=True,forms=['form'])

    def test_discourse_boundary(self):
        row = self.corpus.inspect(self.hit())
        self.assertEqual(row['context'],['mn1:1.1','mn1:1.2'])
        self.assertEqual(row['route'],'explicit')
        self.assertEqual(row['review'],'pending')

    def test_repeated_wording_preserves_both_occurrences(self):
        group, = d.grouped('x',[self.hit(),self.hit('mn2:1.1','Katamaṃ?')],self.corpus)
        self.assertEqual([r['route'] for r in group['occurrences']],['explicit','context'])
        self.assertEqual(len(set(r['url'] for r in group['occurrences'])),2)

    def test_bad_text_and_duplicates(self):
        with self.assertRaises(ValueError):
            self.corpus.inspect(self.hit(text='changed'))
        with self.assertRaises(ValueError):
            d.grouped('x',[self.hit(),self.hit()],self.corpus)

    def test_context_retained(self):
        self.assertEqual(d.route([],{'designation'}),'context')
        self.assertEqual(d.route(d.signals('cattāro'),set()),'classification')
        self.assertEqual(d.route(d.signals('saṁvattati'),set()),'functional')
        self.assertIn('caution',d.signals('na vuccati …pe…'))
        self.assertIn('abbreviated',d.signals('na vuccati …pe…'))

    def test_intro_attribution(self):
        intro = d.Introduction('<section id="overview"><p>Text <a href="#x">1</a></p></section><p>Elsewhere</p>',d.SITE+'a/')
        item, = intro.select()
        self.assertEqual(item['links'],[d.SITE+'a/#x'])
        self.assertEqual(item['text'],'Text 1')

    def test_secondary_not_promoted(self):
        groups = d.grouped('x',[dict(self.hit(),category='secondary')],self.corpus)
        self.assertEqual(d.screen(groups)[1],[])
