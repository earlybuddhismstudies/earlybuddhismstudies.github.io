import unittest
from sanskrit_review import examine, volumes, title, name_uid, split_files


class ReviewTests(unittest.TestCase):
    def check_heading(self, heading, catalogue):
        html = f'<article id="sf2" lang="san"><header>{heading}</header><p>abcdefgh</p></article>'
        return examine('sf1', 'sf2', html, catalogue)

    def test_section_uid(self):
        self.assertEqual(name_uid('sf-name:208.sf210.61'), 'sf210.61')
        self.assertEqual(name_uid('sf-name:179.sf177.2-3'), 'sf177.2-3')

    def test_companion(self):
        html, other = split_files([{'path':'sf276.json'}, {'path':'sf276.html'}])
        self.assertEqual(html['path'], 'sf276.html')
        self.assertEqual(other, [{'path':'sf276.json'}])

    def test_duplicates(self):
        row = self.check_heading('<h1><span>Abcsūtra (1st)</span></h1>', {'sf1':'Abc','sf2':'Def','sf3':'Abc (2nd)'})
        self.assertEqual(row['title_candidates'], ['sf1','sf3'])
        self.assertFalse(row['internal_match'])
        self.assertEqual(row['status'], 'identity-review')

    def test_blank_not_evidence(self):
        self.assertFalse(self.check_heading('', {'sf1':''})['filename_match'])

    def test_multiple_headings(self):
        self.assertFalse(self.check_heading('<h1>A</h1><h1>B</h1>', {'sf1':'A'})['filename_match'])

    def test_no_fuzzy_match(self):
        self.assertNotEqual(title('Candrasūtra'), title('Candropama'))

    def test_volume_collision(self):
        with self.assertRaises(ValueError):
            volumes({'sht':[{'a':['x']},{'b':['x']}]})
