import copy
import json
from pathlib import Path
import unittest
from check_concept_definitions import validate, valid_definition_role, definition_role

ROOT = Path(__file__).resolve().parents[1]


class DefinitionQuality(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = (ROOT / 'study/anapanasati/index.html').read_text(encoding='utf-8')
        cls.profile = json.loads((ROOT / 'scripts/concept-definitions/anapanasati.json').read_text(encoding='utf-8'))

    def test_pilot_catalogue(self):
        self.assertEqual(validate(self.page, self.profile, 'anapanasati'), [])

    def test_variation_is_not_a_definition_role(self):
        for role in ('explicit', 'classification', 'functional', 'context'):
            f = {'kind':'variant','definition_role':role,'formulation_relation':'parallel-variation'}
            self.assertTrue(valid_definition_role(f))
            self.assertEqual(definition_role(f), role)
        self.assertFalse(valid_definition_role({'kind':'variant'}))
        self.assertFalse(valid_definition_role({'kind':'variant','definition_role':'explicit'}))
        self.assertFalse(valid_definition_role({'kind':'functional','definition_role':'explicit'}))
        self.assertTrue(valid_definition_role({'kind':'functional'}))
        self.assertFalse(valid_definition_role({'kind':'context','formulation_relation':'unknown'}))

    def test_missing_definitions(self):
        self.assertTrue(validate(self.page.replace('id="definitions"', 'id="other"'), self.profile, 'anapanasati'))

    def test_missing_record(self):
        self.assertTrue(validate(self.page.replace('id="ANA-F001"', 'id="bad"'), self.profile, 'anapanasati'))

    def test_false_complete(self):
        self.assertTrue(validate(self.page, dict(self.profile, status='complete'), 'anapanasati'))

    def test_internal_final_review_gate(self):
        # Synthetic completion fixture only; does not certify the actual pilot.
        spec = copy.deepcopy(self.profile)
        spec['status'] = 'complete'
        spec['unresolved_candidates'] = 0
        for c in spec['coverage']:
            c['status'] = 'reviewed'
            c['gaps'] = ''
        self.assertTrue(validate(self.page, dict(spec, independent_review='asserted'), 'anapanasati'))
        questions = ['witnesses', 'counterexample', 'translation', 'divergence', 'consequences']
        ids = ['#' + f['id'] for f in spec['families'][:5]]
        spec['final_editorial_review'] = {
            'method': 'internal-ai-assisted', 'reviewed': '2026-12-27',
            'scope': 'Synthetic fixture only', 'external_specialist_review': False,
            'checks': dict(zip(questions, ids)),
        }
        self.assertEqual(validate(self.page, spec, 'anapanasati'), [])
        spec['final_editorial_review']['checks']['translation'] = '#missing-review'
        self.assertTrue(validate(self.page, spec, 'anapanasati'))
        spec['final_editorial_review']['checks']['translation'] = ids[2]
        spec['final_editorial_review']['external_specialist_review'] = True
        self.assertTrue(validate(self.page, spec, 'anapanasati'))

    def test_missing_reader_link(self):
        self.assertTrue(validate(self.page.replace('href="#def-aritta"', 'href="#other"'), self.profile, 'anapanasati'))

    def test_missing_source(self):
        url = self.profile['families'][0]['sources'][0]['url']
        self.assertTrue(validate(self.page.replace(url, 'https://example.invalid'), self.profile, 'anapanasati'))


if __name__ == '__main__':
    unittest.main()
