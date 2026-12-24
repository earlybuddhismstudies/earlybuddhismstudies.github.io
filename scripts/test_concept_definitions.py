import json
from pathlib import Path
import unittest
from check_concept_definitions import validate

ROOT = Path(__file__).resolve().parents[1]


class DefinitionQuality(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.page = (ROOT / 'study/anapanasati/index.html').read_text(encoding='utf-8')
        cls.profile = json.loads((ROOT / 'scripts/concept-definitions/anapanasati.json').read_text(encoding='utf-8'))

    def test_pilot_catalogue(self):
        self.assertEqual(validate(self.page, self.profile, 'anapanasati'), [])

    def test_missing_definitions(self):
        self.assertTrue(validate(self.page.replace('id="definitions"', 'id="other"'), self.profile, 'anapanasati'))

    def test_missing_record(self):
        self.assertTrue(validate(self.page.replace('id="ANA-F001"', 'id="bad"'), self.profile, 'anapanasati'))

    def test_false_complete(self):
        self.assertTrue(validate(self.page, dict(self.profile, status='complete'), 'anapanasati'))

    def test_missing_reader_link(self):
        self.assertTrue(validate(self.page.replace('href="#def-aritta"', 'href="#other"'), self.profile, 'anapanasati'))

    def test_missing_source(self):
        url = self.profile['families'][0]['sources'][0]['url']
        self.assertTrue(validate(self.page.replace(url, 'https://example.invalid'), self.profile, 'anapanasati'))


if __name__ == '__main__':
    unittest.main()
