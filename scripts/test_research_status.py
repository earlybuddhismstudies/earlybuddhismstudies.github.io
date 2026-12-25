import json
import unittest
from check_research_status import ROOT, stage, audit


class Evidence(unittest.TestCase):
    def setUp(self):
        self.item = next(r for r in json.loads((ROOT/'scripts/concept-reviews.json').read_text())
                         if r['concept']=='anapanasati' and r['base']=='an9.1' and r['witness']=='ma57')
        self.page = (ROOT/'study/anapanasati/index.html').read_text()

    def test_grouped_segments(self):
        del self.item['comparison'], self.item['finding']
        self.item['originals']['pali'] = 'https://suttacentral.net/an9.1/pli/ms#22-26.2'
        self.assertEqual(stage(self.item, self.page), 'originals')
        self.item['originals']['pali'] = 'https://suttacentral.net/an9.1/pli/ms#22-.2'
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_levels(self):
        self.assertEqual(stage(None, self.page), 'identified')
        self.assertEqual(stage(self.item, self.page), 'finding')
        del self.item['finding']
        self.assertEqual(stage(self.item, self.page), 'comparison')
        del self.item['comparison']
        self.assertEqual(stage(self.item, self.page), 'originals')

    def test_floating_illustrations(self):
        rows = json.loads((ROOT/'scripts/concept-reviews.json').read_text())
        for anchor in ('four-approaches','rain-on-dust'):
            item = next(r for r in rows if r.get('comparison',{}).get('id')==anchor)
            captured = {}
            self.assertEqual(stage(item,self.page,captured),'finding')
            self.assertNotIn('<figure',captured['comparison'])
            start = self.page.index('<p>',self.page.index('<h3 id="'+anchor+'">'))
            with self.assertRaises(ValueError):
                stage(item,self.page[:start]+'<p>New wording</p>'+self.page[start:])

    def test_stale(self):
        with self.assertRaises(ValueError):
            stage(self.item, self.page.replace(self.item['originals']['pali'], 'changed'))

    def test_no_shortcut(self):
        del self.item['comparison']
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_wrong_edition(self):
        self.item['originals']['chinese'] = ['https://suttacentral.net/ma57']
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_duplicate_or_orphan(self):
        for items in ([self.item], [self.item, self.item]):
            with self.assertRaises(ValueError):
                audit({'concepts':{}}, items, lambda slug: '')

    def test_co_mention(self):
        data = {'concepts':{'pilot':{'pairs':[dict(base='mn78',witness='ma179',status='same-block')]}}}
        self.assertEqual(audit(data, [], lambda slug: '')['pilot'][0]['stage'], 'identified')
