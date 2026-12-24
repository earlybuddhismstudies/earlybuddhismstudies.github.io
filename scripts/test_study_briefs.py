import unittest

from study_briefs import Article, Directory, select


class PacketTests(unittest.TestCase):
    def test_textual(self):
        html='<a data-discourse="mn19" href="/texts/mn19.html">Study</a>'
        self.assertEqual(Directory('textual',html).entries,{'mn19':'texts/mn19.html'})
        with self.assertRaises(ValueError):
            Directory('textual',html+html)

    def test_wrong_target(self):
        with self.assertRaises(ValueError):
            Directory('textual','<a data-discourse="mn19" href="/texts/mn20.html">x</a>')

    def test_thematic(self):
        html='<a href="/abc.html" class="theme-entry">A</a><a href="/help.html">B</a>'
        self.assertEqual(Directory('thematic',html).entries,{'abc':'abc.html'})

    def test_empty(self):
        with self.assertRaises(ValueError):
            Directory('thematic','')

    def test_context_and_translation(self):
        article=Article('<p><a href="https://suttacentral.net/mn1/en/sujato#1.1">MN 1</a></p>')
        selected,anchors,_=select('a',article,None,{'bases':[]},{'mn1':{'1.1':'segment'}},{})
        self.assertEqual(selected,{'mn1'})
        self.assertFalse(anchors)

    def test_exact(self):
        article=Article('<p><a href="https://suttacentral.net/mn1/pli/ms#1.1">MN 1</a></p>')
        _,anchors,_=select('a',article,'mn1',{'bases':[]},{'mn1':{'1.1':'segment'}},{})
        self.assertEqual(anchors,{'mn1:1.1'})

    def test_editorial(self):
        article=Article('<nav><p>Skip</p></nav><h2>Assessment</h2><p>Read <em>this</em>.</p>')
        self.assertEqual(article.rows[-1]['section'],'Assessment')
        self.assertEqual(article.rows[-1]['text'],'Read this.')
        self.assertEqual(len(article.rows),2)
