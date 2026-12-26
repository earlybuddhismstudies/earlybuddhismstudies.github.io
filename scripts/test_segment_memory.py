import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
import segment_memory as m


class SegmentTests(unittest.TestCase):
    def card(self,notes=()):
        return m.segment('sn8.4:3.1','<source>','a',{'one','two'},['previous'],notes,[])

    def test_exact_identity(self):
        r=self.card()
        note=dict(ref=r['ref'],bilara='a',sha256=r['sha256'],provenance='fixture',status='reviewed')
        self.assertFalse(self.card([note])['notes'][0]['recheck'])
        self.assertTrue(self.card([dict(note,bilara='b')])['notes'][0]['recheck'])
        self.assertTrue(self.card([dict(note,sha256='x')])['notes'][0]['recheck'])
        with self.assertRaises(ValueError):
            self.card([dict(note,translation='unattributed')])

    def test_no_script_or_promoted_status(self):
        r=self.card()
        html=m.draft('one',[r],'a')
        self.assertNotIn('<source>',html)
        self.assertIn('two',html)
        self.assertIn('previous',html)
        self.assertIn('Editorial review',html)

    def test_ambiguous(self):
        with self.assertRaises(ValueError):
            m.fetch([('mn1:1','x'),('mn1:1','y')],{'mn1:1'})

    def test_budget(self):
        with TemporaryDirectory() as name:
            out=Path(name)
            report=dict(revision='a',hashes={'a':1,'b':2})
            stats=dict(revision='a',changes={},shared_lookups=1,tasks=2)
            result=m.budget(report,{'a':0,'c':1},{},stats,out)
            self.assertEqual([result[k] for k in ('new_cards','changed_cards','removed_cards')],[1,1,1])
            self.assertLess((out/'budget.json').stat().st_size,m.LIMIT)
            self.assertNotIn('new_cards',m.budget(report,None,{},stats,out))
            for invalid in [dict(report,revision='b'),dict(report,extra='x'*m.LIMIT)]:
                with self.assertRaises(ValueError):
                    m.budget(invalid,None,{},stats,out)

    def test_only_linked_evidence_is_counted(self):
        import sqlite3
        with TemporaryDirectory() as name:
            root=Path(name)
            memory=root/'research-memory'
            for file,data in [('stats',dict(revision='a')),('index',{}),('reuse/cards',{}),
                              ('pages',['study/test/index.html']),
                              ('citations',{'mn1:1':['study/test/index.html'],'mn1:2':['study/test/index.html']})]:
                m.save(memory/(file+'.json'),data)
            m.save(root/'_research-memory/segment-notes.json',dict(schema=1,notes=[],supplements=[]))
            item=dict(segments=['mn1:1'],role='test',reason='test')
            profile=dict(evidence=[item,item],open_question='test')
            m.save(root/'scripts/hypothesis-evidence.json',dict(bilara='p',profiles={'T':profile}))
            core=root/'core.sqlite'
            db=sqlite3.connect(core)
            db.executescript("""CREATE TABLE metadata(key,value);
                INSERT INTO metadata VALUES('commit','p');
                CREATE TABLE segments(ref,original,scope,heading);
                INSERT INTO segments VALUES('mn1:1','first','core',0),('mn1:2','second','core',0);""")
            db.close()
            m.build(root,core,root/'out','a','p')
            s=m.read(root/'out/summary.json')
            self.assertEqual((s['addresses'],s['linked_evidence']),(2,1))

    def test_scoped_lookup(self):
        from read_segments import select
        rev,pin='b'*40,'a'*40
        cards={r:m.segment(r,t,pin,[],['shared'],[],[]) for r,t in
               [('mn1:1','first'),('mn1:2','second'),('mn1:3',None)]}
        data={'summary.json':dict(revision=rev,bilara=pin,addresses=3),
              'segments.json':cards,'memory-links.json':{'shared':{},'other':{}}}
        get=data.__getitem__
        r=select(get,rev,pin,['mn1:1','mn1:2','mn1:1','mn1:4'],True)
        self.assertEqual(list(r['segments']),['mn1:1','mn1:2'])
        self.assertEqual(r['missing'],['mn1:4'])
        self.assertEqual(list(r['memory']),['shared'])
        self.assertEqual(select(get,rev,pin,['mn1:3'])['unresolved'],['mn1:3'])
        for a,b,c in [(pin,pin,'mn1:1'),(rev,rev,'mn1:1'),(rev,pin,'mn1:*')]:
            with self.assertRaises(ValueError):
                select(get,a,b,[c])
        cards['mn1:1']['original']='changed'
        with self.assertRaises(ValueError):
            select(get,rev,pin,['mn1:1'])

    def test_compact_keeps_witness_context(self):
        from read_segments import compact
        rows = {r:m.segment(r,t,'a',[],[],[],[]) for r,t in
                [('sn1:1','same'),('sn2:1','same'),('sn3:1','same '),
                 ('sn4:1',None),('sn5:1',None)]}
        rows['sn1:1']['notes'] = [{'status':'provisional'}]
        rows['sn2:1']['evidence'] = [{'role':'contrary'}]
        result = compact(dict(segments=rows,unresolved=['sn4:1','sn5:1']))
        self.assertEqual(result['unresolved'],['sn4:1','sn5:1'])
        out = result['segments']
        self.assertEqual(out['sn2:1']['same_text_as'],'sn1:1')
        self.assertNotIn('notes',out['sn2:1'])
        for key,row in out.items():
            restored = dict(notes=[],evidence=[],memory=[],studies=[])
            restored.update(row)
            if 'same_text_as' in restored:
                source = out[restored.pop('same_text_as')]
                for field in ('original','sha256'):
                    restored[field] = source[field]
            self.assertEqual(restored,rows[key])
        self.assertIn('original',out['sn3:1'])
        self.assertIn('original',out['sn5:1'])
