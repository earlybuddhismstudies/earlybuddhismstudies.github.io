import unittest
from indic_definitions import inspect,find,scope,language

class Tests(unittest.TestCase):
    def test_fragment(self):
        src = """<article id='sf36' lang='san'><header><p>smṛti</p></header>
        <p class='add'>smṛti</p><p><a id='sc1'>smṛti</a>katama smṛti</p>
        <p>sm<span class='supplied2'>ṛ</span>ti sm<span class='gap'></span>ṛti</p>
        <p>katama<span class='note'>smṛti</span>smṛti</p></article>"""
        self.assertEqual(inspect('sf81','san',src)[1],[])
        self.assertEqual(inspect('sf36','pgd',src)[1],[])
        hits = list(find(inspect('sf36','san',src)[1],'san',['smṛt']))
        self.assertEqual([x['cues'] for x in hits],[['question'],[]])
        self.assertEqual(hits[0]['anchors'],['sc1'])

    def test_scope(self):
        e = [{'target':'gdhp201-223#jb201'}]
        self.assertEqual(scope(e,['jb201']),'anchor-in-paragraph')
        self.assertEqual(scope(e,['jb202']),'same-document')
        self.assertEqual(scope([],[]),'independent')
        self.assertIsNone(language('d4106'))
        self.assertEqual(language('uv-kg15'),'xct')
        self.assertEqual(language('gdhp201-223'),'pgd')
        self.assertEqual(list(find([(1,[],'གང་ཞེ་ན་དྲན་པ')],'xct',['དྲན']))[0]['cues'],['question'])
