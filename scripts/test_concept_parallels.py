import unittest
from check_concept_parallels import assess


class Audit(unittest.TestCase):
    def screen(self, body):
        return assess(body, [('index.html', body)])

    def test_skip(self):
        self.assertEqual(self.screen('<nav><p>MN 1 MĀ 1</p></nav><script>Chinese</script>')['signal'], 'no signal')

    def test_separate(self):
        self.assertEqual(self.screen('<p>MN 78</p><p>MĀ 179</p>')['signal'], 'lead only')

    def test_link(self):
        self.assertEqual(self.screen('<p>MN 78 <a href="https://suttacentral.net/ma179">source</a></p>')['signal'], 'lead only')

    def test_same_block(self):
        r = self.screen('<tr><td>MN 78</td><td>MĀ 179</td></tr>')
        self.assertEqual(r['paired_blocks'], 1)
        self.assertEqual(r['numbered_blocks'], 1)

    def test_scope(self):
        body = '<section id="comparative-studies"><h2>Comparative Studies</h2><p>Full independent parallel coverage remains pending.</p></section>'
        r = assess(body, [('index.html', body), ('mn.html', '<p>MN 43 and a Tibetan quotation</p>')])
        self.assertTrue(r['pending'])
        self.assertEqual(r['signal'], 'co-mention')
        self.assertEqual(list(r['evidence']), ['mn.html'])

    def test_qualified(self):
        r = self.screen('<p>SN 1.1 and SĀ 1 comparison pending.</p>')
        self.assertTrue(r['evidence']['index.html'][0]['caution'])

    def test_pending_variants(self):
        for phrase in ('Parallel coverage pending', 'Independent parallel collation remains pending'):
            r = self.screen(f'<section><h2>Comparative Studies</h2><p>{phrase}</p></section>')
            self.assertTrue(r['pending'])
        self.assertEqual(self.screen('<p>MN 1 Chinese</p>')['numbered_blocks'], 0)
