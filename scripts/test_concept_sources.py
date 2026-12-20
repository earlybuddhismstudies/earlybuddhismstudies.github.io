import unittest
from check_concept_sources import classify


class References(unittest.TestCase):
    def check(self, path, status):
        refs = {'mn43': {'9.1': 'segment', '0.1': 'heading', '10.1': 'empty'},
                'an1.2': {'1.1': 'segment'}, 'an1.297-305': {'1.3': 'segment'}}
        self.assertEqual(classify('https://suttacentral.net/' + path, refs, {'an1.1-10'}), status)

    def test_exact(self):
        self.check('mn43/pli/ms#9.1', 'segment')
        self.check('mn43#9%2E1', 'segment')
        self.check('mn43', 'discourse')

    def test_missing(self):
        self.check('mn999', 'missing-uid')
        self.check('mn43/pli/ms#9.10', 'missing-segment')

    def test_grouped(self):
        self.check('an1.2/pli/ms#1.1', 'segment')
        self.check('an1.1-10', 'group-review')
        self.check('an1.297-305/pli/ms#1.3', 'segment')
        self.check('an1.998-999', 'range-review')

    def test_boundaries(self):
        self.check('mn43/pli/ms#9.1-9.4', 'anchor-review')
        self.check('mn43#0.1', 'heading')
        self.check('mn43#10.1', 'empty')

    def test_editions(self):
        self.check('ma211/lzh/taisho#t0791b01', 'outside-scope')
        self.check('mn43/en/sujato#9.1', 'other-edition')
