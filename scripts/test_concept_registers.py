import sqlite3
import unittest
from check_concept_registers import scan, diff, sanna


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
