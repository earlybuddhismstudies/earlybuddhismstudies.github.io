import unittest
from nikaya_witnesses import Markers, relations


class WitnessTests(unittest.TestCase):
    def test_direction_sections_and_ranges(self):
        edge = ['sf1#2','resembling','sn1.3-5#4']
        self.assertEqual(relations({'sn1.3-5':[edge, edge]}),
                         [('sn','sn1.3-5','sf1',*edge)])

    def test_scope(self):
        self.assertEqual(relations({'an1':[['an1','parallel','d290']],
                                    'dn1':[['dn1','parallel','da1']]}), [])

    def test_wrong_index(self):
        with self.assertRaises(ValueError):
            relations({'mn1':[['mn2','parallel','d290']]})

    def parse(self, body, uid='sf1'):
        parser = Markers('sf1','san')
        parser.feed(f'<article id="{uid}" lang="san"><p>abcdefgh{body}</p></article>')
        parser.close()
        return parser.references()

    ref = '<a class="ref" href="#a" id="a">123</a>'

    def test_unique(self):
        self.assertEqual(self.parse(self.ref+'word'), ['a'])
        self.assertEqual(self.parse((self.ref+'word')*2), [])

    def test_ignore_editorial_and_empty(self):
        self.assertEqual(self.parse(self.ref+'<span class="note">note</span></p><p>word'), [])
        self.assertEqual(self.parse(self.ref+'word','sf2'), [])

    def test_tibetan(self):
        parser = Markers('d1','xct')
        parser.feed('<article id="d1" lang="xct"><p>'+self.ref+'བོད་སྐད་དུ་བོད་སྐད་དུ་</p></article>')
        parser.close()
        self.assertEqual(parser.references(), ['a'])
