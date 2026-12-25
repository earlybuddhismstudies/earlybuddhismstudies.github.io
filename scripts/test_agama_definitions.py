import json
from pathlib import Path
import tempfile
import unittest
from xml.etree import ElementTree as ET

import agama_definitions as a
from cbeta_pilot import reading


class Agama(unittest.TestCase):
    def setUp(self):
        self.owners = a.term_index({'mind':['心','一心'],'unity':['一心']})

    def test_barriers(self):
        for xml in ('<p>云何<gap/>心</p>','<p>云何<note>心</note></p>',
                    '<p>云何<choice>心</choice></p>'):
            self.assertFalse(list(a.scan(reading(ET.fromstring(xml)),self.owners)))

    def test_cues(self):
        result = list(a.scan('云何一心？是謂一心。',self.owners))
        self.assertEqual({s for s,_,_ in result},{'mind','unity'})
        self.assertTrue(all('question' in kinds for _,_,kinds in result))
        self.assertFalse(list(a.scan('云何'+'。'*25+'心',self.owners)))
        self.assertFalse(list(a.scan('心乃至',self.owners)))

    def test_one_block_per_concept(self):
        found,stats = a.search([('T01n0001:x:p',[('p','云何一心？是謂一心。')])],
                               self.owners,{'T01n0001':{'p':4}})
        self.assertEqual(stats['blocks'],1)
        self.assertEqual(len(found['mind']),1)
        self.assertTrue(found['mind'][0]['broad'])

    def test_scope_and_unresolved(self):
        info = {'lookup':{'sa1':'T02n0099:x:p'},'divisions':{'T02n0099:x:p':
            dict(scope='combined',members=['sa1','sa2'],paragraph_ids=['p'],start='x',end='y')}}
        with tempfile.TemporaryDirectory() as name:
            path = Path(name)
            a.save(path/'summary.json',dict(revision='r',concept='mind',bilara='b',sc_data='s',
                                             metrics=dict(direct_pairs=2)))
            a.save(path/'witnesses.json',dict(direct=[dict(base='mn1',witness=u,relations=[],stage='identified')
                                                      for u in ['sa1','sa3']]))
            result,_ = a.compile_study('mind',path,['心'],info,{'T02n0099':{'p':4}},[],'r')
            self.assertEqual(result['metrics']['mapped'],1)
            self.assertEqual(result['pairs'][0]['members'],['sa1','sa2'])
            self.assertEqual(result['pairs'][1]['status'],'unresolved')
            with self.assertRaises(ValueError):
                a.compile_study('mind',path,['心'],info,{},[],'old')

    def test_search_terms(self):
        for values in ([],['心','心'],['.*']):
            with self.assertRaises(ValueError):
                a.term_index({'mind':values})

    def test_da_boundaries(self):
        a.index['SOURCES']['da']='T01n0001'
        raw = '<TEI xmlns="http://www.tei-c.org/ns/1.0" xmlns:cb="http://www.cbeta.org/ns/1.0" xml:id="T01n0001"><text><body><lb n="0001a01" ed="T"/><cb:div type="jing"><cb:mulu type="經">2 名</cb:mulu><p xml:id="p">文</p></cb:div></body></text></TEI>'
        rows,skipped = a.index['divisions'](raw.encode(),'da')
        self.assertEqual((rows[0]['members'],skipped),(['da2'],0))
