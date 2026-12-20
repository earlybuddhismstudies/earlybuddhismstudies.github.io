import unittest
from pali_pericopes import compare,tokens,paradigms,single_limbs,split_pairs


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

    def test_limbs(self):
        a=tokens('aniccānupassī assasissāmī’ti sikkhati')
        b=tokens('aniccānupassī passasissāmī’ti sikkhati')
        self.assertEqual(single_limbs({'step':a+b}),{a:('step','in'),b:('step','out')})
        self.assertFalse(single_limbs({'step':a+a}))
        self.assertFalse(single_limbs({'step':a+('other',)+b[1:]}))

    def test_split_boundaries(self):
        for file,n,seed,joined in [('a',2,'x',True),('b',2,'x',False),
                                   ('a',3,'x',False),('a',2,'y',False)]:
            rows=[dict(seed='x',ordinal=1,source_file='a',present='in',ref='a:1'),
                  dict(seed=seed,ordinal=n,source_file=file,present='out',ref='a:2')]
            split_pairs(rows)
            self.assertEqual('partner' in rows[0],joined)

    def test_lookup(self):
        forms = paradigms({'bhikkhu'})
        hit=compare(('bhikkhu',),('bhikkhave',),forms)
        self.assertEqual(hit['kind'],'shared_paradigm')
        self.assertTrue(any(x['entry'][0]=='bhikkhu' for x in hit['paradigms']))


if __name__=='__main__':
    unittest.main()
