import unittest
from inventory_comparisons import inventory, resembling


class Inventory(unittest.TestCase):
    def screen(self, html, stage='identified'):
        rows = [dict(base='mn43', witness='ma211', citation='same-block', stage=stage)]
        return inventory(rows, [('a.html', html),('b.html', html)])

    note = '<p>Both MN 43 and MĀ 211 ask whether these two factors can be separated from each other.</p>'

    def test_duplicates(self):
        rows = self.screen(self.note)
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['signal'], 'prose')
        self.assertEqual(len(rows[0]['passages']), 2)

    def test_no_promotion(self):
        self.assertFalse(self.screen(self.note, 'finding'))
        self.assertEqual(self.screen('<p>MN 43 / MĀ 211</p>')[0]['signal'], 'no-match')
        self.assertEqual(self.screen('<nav>'+self.note+'</nav>')[0]['signal'], 'no-match')

    def test_caution(self):
        self.assertEqual(self.screen(self.note.replace('Both','Pending review. Both'))[0]['signal'], 'caution')

    def test_split(self):
        raw = ('<aside id="a"><p>Both versions ask whether these two factors can be separated from each other.</p>'
               '<ul><li><a href="https://suttacentral.net/mn43">MN 43</a></li>'
               '<li><a href="https://suttacentral.net/ma211">MĀ 211</a></li></ul></aside>')
        self.assertEqual(self.screen(raw)[0]['signal'], 'two-links')
        self.assertEqual(self.screen(raw.replace('Both','MN 44 and both'))[0]['signal'], 'no-match')
        self.assertEqual(self.screen(raw.replace(' id="a"', ''))[0]['signal'], 'no-match')

    def test_different_pair(self):
        self.assertEqual(self.screen(self.note.replace('MĀ 211','MĀ 212'))[0]['signal'], 'no-match')

    def test_resemblance(self):
        edges = [['ma211','resembling','mn43#9.1'], ['mn43','resembling','ma211'],
                 ['ma210','mentions','mn44'], ['mn43','resembling','mn44']]
        self.assertEqual(resembling({'excluded':edges}, []), {('mn43','ma211'):edges[:2]})
        self.assertFalse(resembling({'excluded':edges}, [dict(base='mn43',witness='ma211')]))

    def test_unverified_original(self):
        html = self.note.replace('Both', 'Chinese original not independently collated. Both')
        self.assertEqual(self.screen(html)[0]['signal'], 'caution')
