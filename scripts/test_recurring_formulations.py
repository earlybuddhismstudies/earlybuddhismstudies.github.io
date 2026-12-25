import unittest
from recurring_formulations import generate,runs

class TestPhrases(unittest.TestCase):
    def setUp(self):
        self.text='So satova assasati satova passasati.'
        self.rows=[('mn1:1.1',self.text),('mn2:1.2',self.text.upper())]
        self.refs={'mn1:1.1':['study/a/index.html'],'mn2:1.2':['study/b/index.html']}

    def matches(self):
        return [g for k,g,d,b in generate(self.rows,self.refs,{}, {})]

    def test_whole(self):
        self.assertEqual(self.matches()[0]['complete'],2)
        self.rows[1]=('mn2:1.2','So satova … assasati satova passasati.')
        self.assertFalse(self.matches())

    def test_study_and_uid(self):
        self.refs['mn2:1.2']=['study/a/register.html']
        self.assertFalse(self.matches())
        self.rows[1]=('mn1:1.2',self.text)
        self.refs['mn1:1.2']=['study/b/index.html']
        self.assertFalse(self.matches())

    def test_lead(self):
        self.refs['mn2']=self.refs.pop('mn2:1.2')
        self.assertEqual(self.matches()[0]['scope'],'discourse-lead')

    def test_maximal(self):
        s='eka dve tīṇi cattāri pañca cha satta aṭṭha nava dasa'
        self.rows=[('mn1:1.1','a '+s),('mn2:1.2',s+' b')]
        self.assertEqual([x['words'] for x in self.matches()],[s])
        self.assertFalse(list(runs([('mn1:1.1','eka dve tīṇi pe pañca cha satta')])))

    def test_shared_prefix(self):
        s='eka dve tīṇi cattāri pañca cha satta aṭṭha nava dasa'
        self.rows=[('mn1:1.1',s),('mn2:1.2',s),('mn3:1.3',s.replace('nava','atha'))]
        self.assertIn(s,[x['words'] for x in self.matches()])
