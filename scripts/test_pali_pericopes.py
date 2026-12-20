import unittest
from pali_pericopes import compare,tokens,paradigms


class Pilot(unittest.TestCase):
    def check(self,a,b):
        return compare(tokens(a),tokens(b),{})

    def test_normalization(self):
        self.assertEqual(self.check('Dīghaṃ vā','dīghaṁ, vā')['kind'],'exact')
        self.assertNotEqual(tokens('sati'),tokens('satī'))

    def test_order(self):
        self.assertEqual(self.check('a b c','c a b')['kind'],'reordered')
        self.assertNotEqual(self.check('a a b','a b b')['kind'],'reordered')

    def test_insertion_and_omission(self):
        self.assertEqual(self.check('a b','a a b')['positions'],[0,1])
        self.assertEqual(self.check('a b','a c b')['kind'],'extra')
        self.assertEqual(self.check('a c b','a b')['kind'],'absent')

    def test_repeated_difference(self):
        self.assertEqual(self.check('pa a pa','ppa a ppa')['kind'],'doubling')
        self.assertIsNone(self.check('a b c','d b e'))

    def test_lookup(self):
        forms = paradigms({'bhikkhu'})
        hit=compare(('bhikkhu',),('bhikkhave',),forms)
        self.assertEqual(hit['kind'],'shared_paradigm')
        self.assertTrue(any(x['entry'][0]=='bhikkhu' for x in hit['paradigms']))


if __name__=='__main__':
    unittest.main()
