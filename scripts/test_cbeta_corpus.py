from pathlib import Path
import json
import tempfile
import unittest
from cbeta_corpus import audit,extract,digest


class Corpus(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root=Path(tmp.name)
        self.source=self.root/'T02n0099.xml'
        self.source.write_text('<TEI xmlns="http://www.tei-c.org/ns/1.0" xmlns:cb="http://www.cbeta.org/ns/1.0" xml:id="T02n0099"><text><body><cb:div type="jing"><cb:mulu type="經">811-812</cb:mulu><p xml:id="p1">left<note>hidden</note><gap/>right</p><lg xml:id="lg1"><l>verse</l></lg></cb:div></body></text></TEI>')
        files=[dict(path=self.source.name,sha256=digest(self.source.read_bytes()))]
        (self.root/'manifest.json').write_text(json.dumps(dict(repository='fixture',commit='rev',records=files)))
        sid='T02n0099:start:p1'
        row=dict(source_id=sid,members=['sa811','sa812'],scope='combined',start='start',end='end',paragraph_ids=['p1'])
        self.idx=dict(repository='fixture',source_commit='rev',sources=files,locations={sid:row},
                      by_uid={'sa811':[sid],'sa812':[sid]})
        self.save()

    def save(self):
        (self.root/'locations.json').write_text(json.dumps(self.idx))

    def test_shared(self):
        (row,blocks), = extract(self.root,self.root,['sa811','sa812'])
        self.assertEqual(blocks,[('p1','left\ufffcright'),('lg1','verse')])
        self.assertEqual(row['members'],['sa811','sa812'])

    def test_metadata(self):
        result=audit(self.root,self.root)
        self.assertEqual(result['counts']['T02n0099']['marked_divisions'],1)
        for word in ('left','right','hidden','verse'):
            self.assertNotIn(word,json.dumps(result))

    def test_unknown(self):
        with self.assertRaises(ValueError):
            list(extract(self.root,self.root,['sa810']))

    def test_ambiguous(self):
        self.idx['by_uid']['sa811']*=2
        self.save()
        with self.assertRaises(ValueError):
            audit(self.root,self.root)

    def test_checksum(self):
        self.source.write_text('changed')
        with self.assertRaises(ValueError):
            audit(self.root,self.root)

    def test_reverse_mapping(self):
        del self.idx['by_uid']['sa811']
        self.save()
        with self.assertRaises(ValueError):
            audit(self.root,self.root)

    def test_stale(self):
        self.idx['source_commit']='other'
        self.save()
        with self.assertRaises(ValueError):
            audit(self.root,self.root)


if __name__=='__main__':
    unittest.main()
