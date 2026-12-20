import unittest
from concept_pericopes import directory,lexicon,windows,inside,summarize,tokens


class Concepts(unittest.TestCase):
    def test_title(self):
        raw='<a class="study-card" href="/study/caga/index.html"><span class="study-card-title">Cāga &amp; Dāna</span>'
        self.assertEqual(directory(raw),{'caga':('cāga','dāna')})

    def test_lexicon(self):
        lookup=lexicon({'sanna':('saññā',)}, {'sanna':['sañjānāti']},
                       {'saññaṁ':{('saññā','noun'):set()}})
        self.assertEqual(set(lookup),{'saññā','sañjānāti','saññaṁ'})

    def test_card_and_homonyms(self):
        forms=lexicon({'vitakka':('vitakka',)}, {}, {}, [
            ('vitakko','vitakka','card'),('vitakke','vitakka 1.1','dpd-fallback'),
            ('vitakkavicārā','vitakkavicāra','card')])
        self.assertEqual(set(forms),{'vitakka','vitakko','vitakke'})

    def test_windows(self):
        seq=tokens('a b c d e a b c d e')
        result=list(windows(seq,{'a':{'a'},'b':{'b'}}))
        self.assertEqual([i for k,i in result if k==seq[:5]],[0,5])
        self.assertEqual(len(result),len(set(result)))
        self.assertFalse(list(windows(tokens('a b c d'),{'a':{'x'}})))

    def test_scope(self):
        stats,rows=summarize({tokens('a b c d e'):[('mn1:1',0),('mn1:1',5)]},
                             {'x':('a',),'y':('b',)},{'a':{'x'},'b':{'y'}})
        self.assertEqual(stats['x']['cross_uid'],0)
        self.assertEqual(stats['y']['windows'],2)
        self.assertEqual(len(rows),1)

    def test_embedded(self):
        key=tokens('a b c d e')
        for s,kind in [('a b c d e','exact'),('a c b d e','reordered'),
                       ('a b d e','absent'),('a b g c d e','extra')]:
            hits=list(inside(tokens('pre '+s+' post'),{'a':[key]},{}))
            self.assertEqual([(i,end,e['kind']) for _,i,end,e in hits],
                             [(1,1+len(tokens(s)),kind)])
        self.assertFalse(list(inside(tokens('x b c d e'),{'a':[key]},{})))


if __name__=='__main__':
    unittest.main()
