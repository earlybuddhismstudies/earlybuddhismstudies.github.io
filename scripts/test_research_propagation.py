import unittest
from research_propagation import build, load_reviews, digest

class Propagation(unittest.TestCase):
    def setUp(self):
        self.html = {
            'study/vitakka/index.html':'<p>Vitakka <a href="https://suttacentral.net/sa615">SĀ 615</a></p>',
            'texts/mn19.html':'<p>Compare SĀ 615.</p>',
            'going-forth/a.html':'<p>Vitakka</p><a href="../study/vitakka/index.html">Study</a>',
            'history/index.html':'<aside class="wiki-sidebar"><a href="../study/vitakka/index.html">Vitakka Menu</a></aside>',
            'themes/t.html':'<p><a href="../going-forth/a.html">Context</a></p>',
            'pali/study/guided-lessons.js':'const lesson = "vitakka";',
            'pali/pericopes/t.html':'<p>unrelated</p>',
            'research.html':'<details id="TH-1">Limit</details>',
        }
        self.memory = dict(pages={p:dict(blob=digest(s),title=p) for p,s in self.html.items()},
            stats={'revision':'test'}, index={'sa615':['f1']},
            records={'f1':dict(type='event',pages=['study/vitakka/index.html'],
                data=dict(kind='counterevidence',note='Vitakka',limits='Uncertain',
                          status='reviewed',recheck=[])),
                'TH-1':dict(type='thesis',pages=['research.html#TH-1'],data={'status':'qualified'})})
        self.profiles = {'bilara':'pin','profiles':{'TH-1':{'status':'qualified',
                 'evidence':[{'role':'limit','reason':'not established','segments':{'sa615:1.2':'hash'}}]}}}

    def run_build(self, reviews=None):
        return build(self.memory,self.profiles,self.html.__getitem__,reviews or {})

    def test_graph_scope_and_indirect(self):
        r=self.run_build()
        self.assertEqual(len(r['graph']['pages']),len(self.html))
        rows={v['page']:v for v in r['queue'] if v['finding']=='f1'}
        self.assertIn('texts/mn19.html',rows)
        self.assertIn('pali/study/guided-lessons.js',rows)
        self.assertIn('link-2:going-forth/a.html',rows['themes/t.html']['reasons'])
        self.assertNotIn('history/index.html',rows)
        self.assertNotIn('pali/pericopes/t.html',rows)
        self.assertEqual(r['findings']['TH-1']['profile'],self.profiles['profiles']['TH-1'])
        self.assertIn({'finding':'f1','flag':'counterevidence'},r['consistency'])

    def test_exact_review_and_reopened_snapshot(self):
        row=next(r for r in self.run_build()['queue'] if r['finding']=='f1' and r['page']=='texts/mn19.html')
        decision=dict(finding=row['finding'], page=row['page'],snapshot=row['snapshot'],
                      status='no-change', reason='Examined full passage', sources=['sa615'])
        import json
        reviews=load_reviews(json.dumps(decision))
        self.assertEqual(self.run_build(reviews)['stats']['reviewed'],1)
        self.memory['pages']['texts/mn19.html']['blob']='new'
        self.assertEqual(self.run_build(reviews)['stats']['reviewed'],0)
        self.assertEqual(self.run_build(reviews)['stats']['historical_or_stale_reviews'],1)
        self.assertRaises(ValueError,load_reviews,json.dumps(decision)+'\n'+json.dumps(decision))

    def test_withdrawal_reaches_old_targets(self):
        self.memory['records']['f1']['data']['retired']=True
        data=self.run_build()
        self.assertTrue(data['findings']['f1']['retired'])
        self.assertTrue(all(r['priority']==1 for r in data['queue'] if r['finding']=='f1' and r['page'] in ('texts/mn19.html','study/vitakka/index.html')))
        self.assertIn('3',data['stats']['pending_by_priority'])

    def test_deterministic(self):
        self.assertEqual(self.run_build(),self.run_build())

if __name__ == '__main__':
    unittest.main()
