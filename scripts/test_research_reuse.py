import unittest
from research_reuse import card,select,classify,render

class Reuse(unittest.TestCase):
    def setUp(self):
        self.c = dict(kind='parallel',flags=[],state='recorded comparison',label='mn61',paths=[])
    def test_scopes(self):
        self.assertEqual(classify(self.c,False,['mn61']),'lead')
        self.assertEqual(classify(self.c,False,['mn61:11.10']),'prior')
        self.assertEqual(classify(self.c,True,['mn61:11.10']),'local')
        self.assertEqual(classify(dict(self.c,flags=['revision']),False,['mn61:11.10']),'recheck')
        self.assertEqual(classify(dict(self.c,kind='thesis'),False,['mn61:11.10']),'lead')
    def test_open(self):
        c=dict(self.c,kind='event',state='open')
        self.assertEqual(classify(c,True,[]),'open')
        self.assertEqual(classify(c,False,['mn61']),'lead')
        self.assertEqual(classify(c,False,['mn61:1.1']),'open')
    def test_retired(self):
        for d in [dict(retired=True),dict(status='withdrawn')]:
            self.assertIsNone(card(dict(type='event',data=d)))
        self.assertIsNone(card(dict(type='queue-decision',data={})))
    def test_merge_and_empty(self):
        cards={'a':self.c}
        groups=select([],['mn61','mn61:1.1'],{'mn61':['a'],'mn61:1.1':['a']},cards)
        self.assertEqual(len(groups['prior']),1)
        self.assertFalse(groups['lead'])
        self.assertIn('No eligible',render('test',select([],[],{},cards),cards,'rev'))
    def test_suppress_changed_note(self):
        c=card(dict(type='event',pages=['a.html'],data=dict(kind='conclusion',sources=['ref'],
            limits='limited',status='reviewed',recheck=['a.html'],note='outdated')))
        self.assertEqual(c['text'],'')
