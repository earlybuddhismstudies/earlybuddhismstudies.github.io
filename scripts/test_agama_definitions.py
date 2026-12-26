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

    def test_whitespace_and_ordered_topics(self):
        owners = a.term_index({'anupubbikatha':['施論']})
        self.assertIn(('anupubbikatha','施論',{'ordered-topics'}),
                      list(a.scan('施論、戒\n論、生天之論',owners)))
        self.assertFalse(list(a.scan('施論、戒論、\ufffc生天之論',owners)))
        self.assertFalse(list(a.scan('戒論、施論、生天之論',owners)))
        self.assertTrue(list(a.scan('云\n何一\n心',self.owners)))

    def test_one_block_per_concept(self):
        found,stats = a.search([('T01n0001:x:p',[('p','云何一心？是謂一心。')])],
                               self.owners,{'T01n0001':{'p':4}})
        self.assertEqual(stats['blocks'],1)
        self.assertEqual(len(found['mind']),1)
        self.assertTrue(found['mind'][0]['broad'])

    def test_context_is_separate(self):
        context = a.defaultdict(lambda:a.defaultdict(dict))
        found,_ = a.search([('T01n0001:x:p',[('p','一心'),('q','云何一心')])],
                           self.owners,{'T01n0001':{'p':4,'q':6}},context)
        self.assertEqual(context['mind']['T01n0001:x:p'],{'p':4})
        self.assertEqual([r['block'] for r in found['mind']],['q'])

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


class BatchReader(unittest.TestCase):
    def setUp(self):
        import agama_reader as reader
        from unittest.mock import patch
        from contextlib import redirect_stdout
        import io
        self.reader=reader
        self.root=Path(self.enterContext(tempfile.TemporaryDirectory()))
        code='T02n0099'
        xml=('<TEI xmlns="http://www.tei-c.org/ns/1.0" xmlns:cb="http://www.cbeta.org/ns/1.0" '
             'xml:id="T02n0099"><text><body>'
             '<cb:div><cb:mulu type="經">1</cb:mulu><p xml:id="p1">甲</p></cb:div>'
             '<cb:div><cb:mulu type="經">3</cb:mulu><p xml:id="p3">乙</p></cb:div>'
             '</body></text></TEI>').encode()
        self.fetch=self.enterContext(patch.object(reader,'fetch',return_value=xml))
        self.output=self.enterContext(redirect_stdout(io.StringIO()))
        self.info=dict(commit=reader.PIN,files={code:dict(path=reader.path_for(code),
                       collection='sa',sha256=reader.digest(xml))},lookup={},divisions={})
        for n,members in [('1',['sa1','sa2']),('3',['sa3'])]:
            sid=code+':'+n
            self.info['lookup'].update({u:sid for u in members})
            self.info['divisions'][sid]=dict(source_id=sid,members=members,
                                             paragraph_ids=['p'+n],start=n,end=n)
        self.save()

    def save(self):
        a.save(self.root/'sources.json',self.info)

    def test_one_fetch_shared_divisions_and_requested_order(self):
        self.reader.display_many(self.root,['sa3','sa2','sa1','sa3'])
        self.fetch.assert_called_once()
        s=self.output.getvalue()
        self.assertEqual(s.count('Source division:'),2)
        self.assertLess(s.index('p3 乙'),s.index('p1 甲'))

    def test_invalid_batch_before_fetch(self):
        for uids in ([],['sa1']*17,['sa1','missing']):
            with self.assertRaises(ValueError):
                self.reader.display_many(self.root,uids)
        self.fetch.assert_not_called()

    def test_no_partial_output(self):
        self.info['divisions']['T02n0099:3']['paragraph_ids']=['wrong']
        self.save()
        with self.assertRaises(ValueError):
            self.reader.display_many(self.root,['sa1','sa3'])
        self.assertEqual(self.output.getvalue(),'')

    def test_single_focus(self):
        self.reader.display(self.root,'sa1','p1')
        self.assertIn('p1 甲',self.output.getvalue())
