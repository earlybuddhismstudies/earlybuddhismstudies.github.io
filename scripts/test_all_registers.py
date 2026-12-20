import unittest
import sqlite3
from check_all_registers import assess, scan, Register, profile


class Coverage(unittest.TestCase):
    def test_partition(self):
        hits = {f'mn{i}:1.1': {'word'} for i in range(1,4)}
        links = [{'https://suttacentral.net/mn2/pli/ms#1.1': ['segment',1],
                  'https://suttacentral.net/mn3/en/test': ['other-edition',1]}]
        r = assess(hits, {'mn1:1.1','mn5:1.2'}, ['mn1'], links, [])
        self.assertEqual(r['register_matches'], ['mn1'])
        self.assertEqual(r['cited_elsewhere'], ['mn2'])
        self.assertEqual(r['no_direct_citation'], ['mn3'])
        self.assertEqual(r['secondary_only'], ['mn5:1.2'])

    def test_duplicates(self):
        r = assess({}, set(), ['mn1','mn1'], [], [('a','A-01','same'),('b','A-01','same')])
        self.assertEqual(r['identical_copies'], {'A-01':['a','b']})
        self.assertEqual(r['repeated_register_targets'], {'mn1':2})

    def test_boundaries(self):
        raw = '<article id="SAN-R001"><section id="occurrence-register"><section></section><a href="https://suttacentral.net/mn1">A</a></section><a href="https://suttacentral.net/mn2">B</a></article>'
        p = Register(raw)
        self.assertEqual(p.rows, ['mn1'])
        self.assertEqual([k for k,_ in p.records], ['SAN-R001'])

    def test_repeated_word_and_heading(self):
        db = sqlite3.connect(':memory:')
        db.executescript('create table tokens(token); create table segments(id integer primary key, ref, original, scope, heading);')
        db.executemany("insert into segments(ref, original, scope, heading) values (?, ?, 'core', 0)",
                       [('mn1:1.1','Sati sati'), ('mn1:1.0','sati'), ('mn2:2.1','sati')])
        hits,_ = scan(db, {'sati': {'sati'}}, {'sati': ('sati',)})
        self.assertEqual(hits['sati'], {'mn1:1.1':{'sati'}, 'mn2:2.1':{'sati'}})
        db.close()

    def test_conflicting_links_and_duplicate_on_one_page(self):
        def article(href):
            return Register('\n<article id="B-01"><a href="'+href+'">MN</a></article>').records[0]
        a, b = article('mn1'), article('mn2')
        for path, other in [('a', a), ('b', b)]:
            r = assess({}, set(), [], [], [('a', *a), (path, *other)])
            self.assertIn('B-01', r['conflicting_records'])
            self.assertFalse(r['identical_copies'])

    def test_equivalent_local_link(self):
        def fingerprint(path, href):
            return Register('<article id="B-01"><a href="'+href+'">A</a></article>', path).records[0]
        a = fingerprint('study/a/index.html', '#B-02')
        self.assertEqual(a, fingerprint('study/a/mn.html', '/study/a/index.html#B-02'))
        self.assertNotEqual(a, fingerprint('study/a/mn.html', '#B-02'))

    def test_existing_mirror(self):
        targets = {'/study/a/index.html': {'A-01'}, '/study/a/mn.html': {'A-01'}}
        raw = '<article id="B-01"><a href="#A-01">A</a></article>'
        a, b, c = [Register(raw, 'study/a/'+p+'.html', targets).records for p in ('index','mn','sn')]
        self.assertEqual(a,b)
        self.assertNotEqual(a,c)

    def test_direction_and_boundaries(self):
        self.assertEqual(list(profile(('anupubbiṁ','kathaṁ')))[0][3], 1)
        for seq in [('kathaṁ','anupubbiṁ'), ('anupubbiṁ','pe','kathaṁ'), ('anupubbiṁ',)]:
            self.assertFalse(list(profile(seq)))

    def test_compound(self):
        hits = list(profile(('dhammavicayasambojjhaṅgassa','dhammavicayasambojjhaṅgo')))
        self.assertEqual([x[3] for x in hits], [1,2])
        self.assertFalse(list(profile(('adhammavicayasambojjhaṅgo',))))

    def test_mannana(self):
        seq = ('moghamaññan','brahmaññan','atimaññanti','maññitametaṁ','sabbamaññitānaṁ')
        self.assertEqual([x[3] for x in profile(seq)], [4,5])
        self.assertEqual(list(profile(('taṁ','kiṁ','maññasi')))[0][1], 'question')
        self.assertFalse(list(profile(('maññati',)))[0][-1])

    def test_negated_context(self):
        rows = list(profile(('maññati','mā','maññi','na','maññati')))
        self.assertEqual([x[1] for x in rows], ['verb-review','mā-verb','na-verb'])
        self.assertTrue(all(not x[-1] for x in rows))
