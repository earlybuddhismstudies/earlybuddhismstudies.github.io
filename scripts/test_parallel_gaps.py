import unittest
from check_parallel_gaps import assess, References


class Gaps(unittest.TestCase):
    def row(self, body):
        return assess([('page', body)], {'mn78': [('ma179#2','partial','mn78'),
                       ('mn78','full','ma179'), ('mn78','mention','ma1')]})

    def test_reverse(self):
        r = self.row('<p>MN 78 and MĀ 179</p>')
        self.assertEqual(len(r['pairs']), 1)
        self.assertEqual(r['pairs'][0]['status'], 'same-block')
        self.assertEqual(len(r['pairs'][0]['relations']), 2)
        self.assertEqual(r['pairs'][0]['relations'][0][0], 'ma179#2')
        self.assertEqual(len(r['excluded']), 1)

    def test_elsewhere(self):
        r = self.row('<p>MN 78</p><p><a href="https://suttacentral.net/ma179/lzh/taisho">Text</a></p>')
        self.assertEqual(r['pairs'][0]['status'], 'elsewhere')

    def test_missing(self):
        r = self.row('<p>MN 78 Chinese MĀ 1790</p><nav>MĀ 179</nav>')
        self.assertEqual(r['pairs'][0]['status'], 'not-detected')

    def test_no_inference(self):
        self.assertFalse(self.row('<p>MN 1 MĀ 179</p>')['pairs'])

    def test_ranges(self):
        self.assertEqual(set(References('<p>SN 22.56–57 SĀ 41–42</p>').refs),
                         {'sn22.56','sn22.57','sa41','sa42'})
        self.assertFalse(References('<p>SN 1.1–2.4</p>').refs)

    def test_scope_and_other_sources(self):
        r = assess([('page','<p>MN 44</p>')], {'mn44': [
            ('mn44#14.1-#21.2','full','sa568'), ('mn44','full','t1537.15')]})
        self.assertEqual(len(r['pairs']), 1)
        self.assertEqual(r['pairs'][0]['scopes'], ['section'])
        self.assertEqual(r['other_for_review'][0]['witness'], 't1537.15')
        self.assertEqual(self.row('<p>MN 78</p>')['pairs'][0]['scopes'], ['section','unanchored'])

    def test_article_labels(self):
        html = '<nav><small>MN 1</small></nav><article><small>NIB-352 · SĀ 40 / SN22.53</small><h2>MĀ 210 and MN 44</h2></article><h2>DN 1</h2>'
        self.assertEqual(set(References(html).refs), {'sa40','sn22.53','ma210','mn44'})


class AlternateCollections(unittest.TestCase):
    def test_collection_identity(self):
        html='<p>SN 8.4 / SĀ 230 / SĀ² 230–231 / SĀ³ 15</p>'
        self.assertEqual(set(References(html).refs),{'sn8.4','sa230','sa-2.230','sa-2.231','sa-3.15'})

    def test_links_and_anchor_scope(self):
        edges=[('sn8.4','full','sa-2.230'),('sa-2.230','full','sn8.4'),
               ('sn8.4#1','partial','sa-3.15'),('sn8.4','mentions','sa-2.99'),
               ('sn8.4','full','sa-2x230')]
        html='<p>SN 8.4 <a href="https://suttacentral.net/sa-2.230">text</a></p><p>SĀ 15</p>'
        result=assess([('page',html)],{'sn8.4':edges})
        self.assertEqual([(p['witness'],p['status'],p['scopes']) for p in result['pairs']],
                         [('sa-2.230','same-block',['unanchored']),('sa-3.15','not-detected',['section'])])
        self.assertEqual(len(result['excluded']),2)

    def test_editions_and_pair_paths(self):
        from check_research_status import stage
        from research_dependencies import discourse
        from parallel_library import pair_path
        for uid,code in [('sa-2.230','0100'),('sa-3.15','0101')]:
            self.assertEqual(discourse('https://suttacentral.net/'+uid),uid)
            self.assertEqual(pair_path('sn8.4',uid),'pairs/sn8.4/'+uid+'.json')
            url='https://github.com/cbeta-org/xml-p5/blob/'+'c'*40+'/T/T02/T02n'+code+'.xml#L10-L12'
            item=dict(base='sn8.4',witness=uid,originals=dict(bilara='f'*40,
                pali='https://suttacentral.net/sn8.4/pli/ms#3.1',chinese=[url]))
            self.assertEqual(stage(item,''),'originals')
            item['originals']['chinese']=[url.replace(code,'0099')]
            with self.assertRaises(ValueError):
                stage(item,'')
        for bad in ['sa-2../bad','sa-4.1','sa-2','sa-2.3.4']:
            with self.assertRaises(ValueError):
                pair_path('sn8.4',bad)
