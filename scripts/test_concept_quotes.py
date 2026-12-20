import unittest
from check_concept_quotes import compare, quotations, source_text, label, triage, continuation
import sqlite3


class Quotes(unittest.TestCase):
    def test_format(self):
        self.assertEqual(compare('saññā', 'saññā '), 'exact')
        self.assertEqual(compare('a\u0304  b', 'ā b'), 'spacing-or-unicode')
        self.assertEqual(compare('taṃ', 'taṁ'), 'niggahita')
        self.assertEqual(compare('“Dhammo.”', 'dhammo'), 'case-or-punctuation')

    def test_wording(self):
        self.assertEqual(compare('sanna', 'saññā'), 'wording-review')
        self.assertEqual(compare('a … c', 'a b c'), 'ellipsis-review')
        self.assertEqual(compare('a c', 'a b c'), 'wording-review')
        self.assertEqual(compare('a b', 'a b c'), 'excerpt-review')

    def test_inline(self):
        page = '<p class="pali"><small>mn18:4.1</small> <mark>sañ</mark>ñā</p>'
        self.assertEqual(list(quotations(page)), [(0, 'mn18:4.1', None, 'saññā')])

    def test_labels(self):
        page = '<label>PĀLI · sn1.2:1.1</label><p class="pali">a</p><p class="pali">b</p>'
        self.assertEqual([x[1] for x in quotations(page)], ['sn1.2:1.1', None])

    def test_conflict(self):
        page = '<p class="pali">a</p><p>b</p><small><a href="https://suttacentral.net/dn16#6.10.15">DN16:6.10.16</a></small>'
        self.assertEqual(list(quotations(page))[0][1:3], ('dn16:6.10.15', 'dn16:6.10.16'))

    def test_figure(self):
        page = '<figure><blockquote lang="pi"><p>a</p></blockquote><a href="https://suttacentral.net/mn1/pli/ms#1.1">MN 1</a></figure>'
        self.assertEqual(list(quotations(page))[0][1], 'mn1:1.1')

    def test_grouped_and_ranges(self):
        self.assertEqual(label('mn152:11-15.3'), 'mn152:11-15.3')
        self.assertEqual(label('AN5.159:1.1–1.6–1.6'), 'an5.159:1.1–1.6')
        db = sqlite3.connect(':memory:')
        db.execute('create table segments(id integer primary key, ref text, original text, scope text)')
        db.executemany("insert into segments(ref, original, scope) values (?, ?, 'core')",
                       [('mn1:1.1', 'A '), ('mn1:1.2', 'B'), ('mn1:1.3', 'C')])
        self.assertEqual(source_text(db, 'mn1:1.1–3'), 'A B C')
        self.assertIsNone(source_text(db, 'mn1:1.3–1.1'))
        self.assertIsNone(source_text(db, 'mn1:1.1–1.4'))
        db.close()

    def test_multiple_links(self):
        page = '<label>PĀLI · mn2:1.1</label><p class="pali">a</p><p>b</p><p><a href="https://suttacentral.net/mn1#1.1">MN1</a> · <a href="https://suttacentral.net/mn2#1.1">MN2</a></p>'
        self.assertEqual(list(quotations(page))[0][1:3], ('mn2:1.1', None))

    def test_snp_verse(self):
        db = sqlite3.connect(':memory:')
        db.execute('create table segments(id integer primary key, ref text, original text, scope text)')
        db.executemany("insert into segments(ref, original, scope) values (?, ?, 'core')",
                       [('snp1.1:1.1', 'A'), ('snp1.1:1.2', 'B'), ('snp1.1:10.1', 'C')])
        self.assertEqual(source_text(db, 'snp1.1:1–1'), 'A B')
        self.assertIsNone(source_text(db, 'snp1.1:1–2'))
        db.close()

    def test_triage(self):
        db = sqlite3.connect(':memory:')
        db.execute('create table segments(id integer primary key, ref text, original text, scope text)')
        db.executemany("insert into segments(ref, original, scope) values (?, ?, ?)",
                       [('mn1:1.1', 'A', 'core'), ('mn2:1.1', 'A', 'core'), ('ps1:1.1', 'A', 'scope-review')])
        def check(prefix, after, status):
            row = triage(db, prefix + '<p class="pali">A</p>' + after, len(prefix), 'A')
            self.assertEqual(row['status'], status)
        first = '<a href="https://suttacentral.net/mn1#1.1">MN1</a>'
        check('', first, 'linked-match')
        check('', first + first.replace('mn1', 'mn2'), 'multiple-matches')
        check('', '</article>' + first, 'unresolved')
        check('<label>PĀLI · ps1:1.1</label>', first, 'outside-core')
        check('<label>PĀLI · pli-tv-kd1:1.2.1</label>', '', 'vinaya-outside-index')
        check('<label>PĀLI · Selected phrase</label>', '', 'phrase-review')
        db.close()

    def test_contiguous_words(self):
        db = sqlite3.connect(':memory:')
        db.execute('create table segments(id integer primary key, ref text, original text, scope text)')
        db.executemany("insert into segments(ref, original, scope) values (?, ?, 'core')",
                       [('mn1:1.1', 'A'), ('mn1:1.2', 'B'), ('mn1:1.3', 'C'), ('mn2:1.1', 'D')])
        self.assertEqual(continuation(db, 'mn1:1.1', 'A B C'), 'mn1:1.3')
        for quote in ('A C', 'A B C D', 'A b', 'A … C'):
            self.assertIsNone(continuation(db, 'mn1:1.1', quote))
        self.assertIsNone(continuation(db, 'mn1:1.1–1.2', 'A B C'))
        db.close()
