import sqlite3
import unittest
from check_concept_registers import scan, diff, sanna, problems, breathing, formulation_count, witness_id, sanna_counts


class Registers(unittest.TestCase):
    def test_duplicates(self):
        result = diff({'mn1','mn2'}, ['mn1','mn1','mn3'])
        self.assertEqual(result, dict(duplicates={'mn1':2}, missing=['mn2'], extra=['mn3']))

    def test_screen(self):
        db = sqlite3.connect(':memory:')
        db.execute('create table segments(id integer primary key, ref, file, original, scope)')
        db.executemany("insert into segments(ref,file,original,scope) values (?, 'an/an1/an1.1-3_root-pli-ms.json', ?, 'core')",
            [('an1.1:0.1','saññā'), ('an1.1:1.1','saññā saññā'), ('an1.2:1.1','saññā'),
             ('an1.3:1.1','saññattā'), ('an1.3:1.2','saññupādānakkhandha'),
             ('an1.3:1.3','ānāpānassati'), ('an1.3:1.4','Ānāpānasatī')])
        files, uids = scan(db)
        self.assertEqual(files['an1.1-3'], ['an1.1:1.1','an1.2:1.1','an1.3:1.2'])
        self.assertEqual(len(uids['an1.3']), 2)
        db.close()

    def test_wrong_anchor(self):
        result = sanna({'mn1':['mn1:1.1']}, '<section id="occurrence-register"></section>',
                       '<li><a href="https://suttacentral.net/mn2/pli/ms#1.1">mn1 · 2 matching segments</a></li>')
        self.assertEqual(result['counts'], {'mn1':[2,1]})
        self.assertEqual(result['anchors'], {'mn1':'mn2:1.1'})

    def test_partial_formula_is_allowed_but_missing_lexical_row_fails(self):
        san = dict(register=diff(['a'], ['a']), landing=diff(['a'], ['a']), counts={}, anchors={})
        ana = dict(missing=[], duplicates={}, other_rows=['mn10'])
        self.assertFalse(problems(san, ana, {}))
        self.assertTrue(problems(san, ana, {'dn':diff(['SAN-R001'], ['SAN-R002'])}))
        ana['missing'] = ['mn118']
        self.assertTrue(problems(san, ana, {}))

    def test_heading_link(self):
        result = sanna({'dn9':['dn9:6.0','dn9:6.4']}, '<section id="occurrence-register"></section>',
                       '<li><a href="https://suttacentral.net/dn9/pli/ms#6.0">dn9 · 2 matching segments</a></li>')
        self.assertEqual(result['heading_candidates'], ['dn9:6.0'])
        self.assertEqual(result['anchors'], {'dn9':'dn9:6.0'})

    def test_row_wording(self):
        template = ('<section id="occurrence-register"><tr><td><a href="https://suttacentral.net/mn1">'
                    'MN 1</a></td></tr><p id="register-count">{}</p></section>')
        for label in ('1 row', 'The register has 1 row'):
            self.assertEqual(breathing({'mn1':[]}, template.format(label))['rows'], 1)
        for label in ('The register has 2 rows', 'Unknown'):
            with self.assertRaises(ValueError):
                breathing({}, template.format(label))

    def test_formulation_wording(self):
        for label in ('82 provisional formulation posts', '82 provisional formulations'):
            self.assertEqual(formulation_count(label), 82)
            with self.assertRaises(ValueError):
                formulation_count(label + ' ' + label)

    def test_cbeta_identifiers(self):
        names = [witness_id(f'https://github.com/cbeta-org/xml-p5/blob/rev/T/T04/T04n0{i}.xml#L12')
                 for i in [210,212,213]]
        self.assertEqual(names, ['t210','t212','t213'])
        names.append(witness_id('https://suttacentral.net/t210/lzh/taisho'))
        self.assertEqual(diff([], names)['duplicates'], {'t210':2})

    def test_sanna_summary_ignores_discourse_references(self):
        page = ('<section id="research-coverage"><p>AN 6.63 and MN 1</p>'
                '<p>149 existing research records: DN 12, MN 55, SN 57, AN 14, KN 11.</p></section>')
        total, counts = sanna_counts(page)
        self.assertEqual((total, counts['an'], counts['mn']), (149, 14, 55))
        for bad in ('AN 14, AN 6', 'AN 6.63', 'missing'):
            with self.assertRaises(ValueError):
                sanna_counts(page.replace('AN 14', bad))
