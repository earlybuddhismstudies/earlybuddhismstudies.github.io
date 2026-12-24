import unittest
from unittest.mock import patch
from review_brief import changes, compare, packet, PAGE, LEDGER


class BriefTests(unittest.TestCase):
    def setUp(self):
        self.page={'CP-01':'a','CP-02':'b'}
        self.ledger={'bilara':'one','profiles':{}}

    def test_isolate_edit(self):
        result=compare([PAGE],self.page,{'CP-01':'a','CP-02':'c'},self.ledger,self.ledger)
        self.assertEqual(result['theses'],{'CP-02':['edited']})

    def test_add_and_delete(self):
        delta=compare([PAGE],self.page,{'CP-03':'c'},self.ledger,self.ledger)
        self.assertEqual(delta['theses'],{'CP-01':['removed'],'CP-02':['removed'],'CP-03':['added']})

    def test_edition_reopens_all(self):
        result=compare([LEDGER],self.page,self.page,self.ledger,dict(self.ledger,bilara='two'))
        self.assertEqual(set(result['theses']),set(self.page))

    def test_profile_only(self):
        result=compare([LEDGER],self.page,self.page,self.ledger,dict(self.ledger,profiles={'CP-01':{}}))
        self.assertEqual(result['theses'],{'CP-01':['profile']})

    def test_missing_base(self):
        self.assertEqual(changes('', 'a', {}, {})['mode'],'baseline-required')

    @patch('review_brief.git',return_value='study/sati/index.html\0scripts/concept-definitions/sati.json\0assets/x.js\0')
    def test_paths(self,git):
        result=changes('a'*40,'b'*40,self.page,self.ledger)
        self.assertEqual(result['study_paths'],['sati'])
        self.assertEqual(result['other_paths'],['assets/x.js'])
        self.assertEqual(result['theses'],{})

    def test_incomplete_card(self):
        self.assertTrue(packet('CP-01','<div/>',dict(tracked=False,quotations=[]))['inspect_full_entry'])

    def test_assessment_variants(self):
        for suffix in ('remaining questions','remaining work','further questions'):
            card = f'<span class="faq-question">Q</span><h3>Assessment and {suffix}</h3><p>First <i>reading</i>.</p>'
            item = packet('CP-11',card,dict(tracked=False,quotations=[]))
            self.assertFalse(item['inspect_full_entry'])
            self.assertIn('reading',item['assessment_excerpt'])
