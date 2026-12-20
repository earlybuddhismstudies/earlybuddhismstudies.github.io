from compare_breathing import compare, differences, locate, first_hits
import unittest


class Compare(unittest.TestCase):
    def test_order(self):
        hits=locate([('b','yxxy')],{'b':{'x':'x','y':'y'}})
        self.assertEqual(len(hits),4)
        self.assertEqual([x['label'] for x in first_hits(hits)],['y','x'])

    def test_shift(self):
        left=[dict(label=k) for k in 'abcd']
        right=[dict(label=k) for k in 'axbc']
        diff=differences(left,right)
        self.assertEqual(diff['left_only'],['d'])
        self.assertEqual(diff['right_only'],['x'])
        self.assertEqual(diff['shifted'][-1],dict(label='c',left=3,right=4))
        self.assertIsNone(compare(left,right[:2])[-1]['right'])

    def test_offsets(self):
        text=' a\nbc'
        hit,=locate([('b',text)],{'b':{'key':'abc'}})
        self.assertEqual(text[hit['start']:hit['end']],'a\nbc')

    def test_barriers(self):
        self.assertFalse(locate([('a','x\ufffcy'),('b','x'),('c','y')],
                                {k:{'xy':'xy'} for k in 'abc'}))

    def test_missing(self):
        with self.assertRaises(ValueError):
            locate([],{'absent':{'key':'x'}})

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            locate([('b','x'),('b','y')],{'b':{'x':'x'}})


if __name__=='__main__':
    unittest.main()
