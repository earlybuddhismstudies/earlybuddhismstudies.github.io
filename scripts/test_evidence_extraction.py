import sqlite3
import unittest

from evidence_extraction import Locator, enrich, spans, tokens
from research_database import schema


class Extraction(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.execute("INSERT INTO studies VALUES('textual/mn1','a','{}')")
        self.phrase = 'sammā samādhi hoti dhammaṁ passati'
        self.texts = {'mn1:1.1':self.phrase,'mn2:2.1':'start','mn2:10.1':self.phrase}
        self.db.execute("INSERT INTO passages VALUES('mn1:1.1',?,'url')",(self.phrase,))
        self.db.execute("""INSERT INTO uses VALUES('textual/mn1','mn1:1.1','base',0,'["samādhi"]')""")

    def test_exact_direction_and_range(self):
        locator = Locator(self.db,self.texts)
        r = locator.search('other','mn2','ma1',[['ma1#t01','full','mn2#2.1-#10.1']])
        hit,=r['candidates']
        self.assertEqual((hit['ref'],hit['end']),('mn2:2.1','mn2:10.1'))

    def test_invalid_routing(self):
        for addr,kind,witness in [('mn20#2.1','full','ma1'),('mn2#2.1','full','ma10'),
                ('mn2#2.1','mentions','ma1'),('mn2#2.1-#7.1','full','ma1'),
                ('mn2#10.1-#2.1','full','ma1')]:
            self.assertFalse(list(spans('mn2','ma1',[(addr,kind,witness)],{'mn2:2.1':1,'mn2:10.1':2})))

    def test_phrase_and_normalization(self):
        self.texts['mn2:10.1'] = self.phrase.replace('ṁ','ṃ')
        r = Locator(self.db,self.texts).search('textual/mn1','mn2','ma1',[])
        hit,=r['candidates']
        self.assertEqual((hit['source_ref'],hit['method']),('mn1:1.1','repeated-phrase'))

    def test_common_and_self_excluded(self):
        self.texts.update({f'dn{i}:1.1':self.phrase for i in range(8)})
        loc = Locator(self.db,self.texts)
        for uid in ['mn1','mn2']:
            self.assertEqual(loc.search('textual/mn1',uid,'ma1',[])['status'],'no-match')

    def test_subject_boundary(self):
        loc = Locator(self.db,{'an1:1.1':'gahapatiputto','an1:1.2':'gahapati'})
        r = loc.search('thematic/lay-teachings','an1','ma1',[])
        self.assertEqual([x['ref'] for x in r['candidates']],['an1:1.2'])
        self.assertEqual(loc.search('other','an1','ma1',[])['status'],'no-match')
        self.assertEqual(loc.search('other','an10','ma1',[])['status'],'base-unavailable')

    def test_leads_are_separate_and_bounded(self):
        texts = {f'mn2:{i}.1':f'micchādiṭṭhi {i}' for i in range(4)}
        packet = dict(passages=[])
        task = dict(study='thematic/rejected-views',category='parallel',detail=dict(base='mn2',witness='ma1'))
        enrich(packet,task,Locator(self.db,texts),lambda a,b:dict(relations=[]))
        self.assertEqual(packet['passages'],[])
        self.assertEqual(len(packet['search']['candidates']),2)
        for hit in packet['search']['candidates']:
            self.assertEqual(texts[hit['ref']],hit['pali'])

    def test_existing_passages_untouched(self):
        packet = dict(passages=[dict(pali='original')])
        enrich(packet,dict(category='parallel'),None,None)
        self.assertNotIn('search',packet)

    def test_word_form_and_compound(self):
        self.db.execute("UPDATE uses SET role='primary'")
        loc = Locator(self.db,{'mn1:1.1':'samādhi','mn2:2.1':'samādhibhāvanā','mn2:3.1':'samādhi'})
        result = loc.search('textual/mn1','mn2','ma1',[])
        self.assertEqual([h['method'] for h in result['candidates']],['registered-form','possible-compound'])
