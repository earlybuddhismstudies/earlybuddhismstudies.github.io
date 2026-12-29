import copy
import json
import sqlite3
import unittest

from research_database import schema
from research_impact import digest
from study_briefs import Article
import research_queue as q


class Queue(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(':memory:')
        self.addCleanup(self.db.close)
        schema(self.db)
        self.db.executescript("""
        INSERT INTO editions VALUES('h','b','s');
        INSERT INTO studies VALUES('textual/dn2','dn2.html',
          '{"addresses_to_check":[],"unindexed_bases":[],"exact_anchors":["dn2:1.1"],"actions":[]}');
        INSERT INTO parallels VALUES('textual/dn2','dn2','da1','catalogue',
          '{"focus":"base","status":"same-block"}');
        INSERT INTO parallels VALUES('textual/dn2','dn2','da2','finding','{}');
        """)
        self.impact = dict(head='h',base='start',status='compared',changes=[],queue=[])
        self.quality = dict(revision='h',pages={})
        self.quotes = dict(revision='h',corpus=dict(commit='b'),rows=[],conflicts=0)
        self.brief = dict(revision='h',edition='b',pending=[],review={},errors=[])
        self.ledger = dict(baseline='start',reviewed={})

    def build(self):
        return q.build(self.db,self.impact,self.quality,self.quotes,self.brief,self.ledger)

    def test_skip_findings_and_keep_catalogue_as_lead(self):
        row, = self.build()['queue']
        self.assertEqual((row['priority'],row['detail']['witness']),(2,'da1'))
        self.assertEqual(self.build(),self.build())

    def test_write_compact_index_preserves_all_values_and_hashes(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        data = self.build()
        # JSON normalizes integer object keys, so compare decoded representations.
        expected = json.loads(json.dumps(data, ensure_ascii=False))
        with TemporaryDirectory() as tmp:
            out = Path(tmp)/'queue'
            q.write(out, data, self.impact)
            raw = (out/'index.json').read_text(encoding='utf-8')
            self.assertEqual(json.loads(raw), expected)
            self.assertLess(len(raw.encode('utf-8')), len(json.dumps(data, ensure_ascii=False, indent=2).encode('utf-8')))
            self.assertEqual(json.loads((out/'impact.json').read_text(encoding='utf-8')), self.impact)
            self.assertTrue((out/'start.md').is_file())

    def test_stale(self):
        self.brief['revision'] = 'old'
        with self.assertRaises(ValueError):
            self.build()

    def test_missing_baseline_blocks_first(self):
        self.impact['status'] = 'baseline-required'
        self.assertEqual(self.build()['queue'][0]['priority'],0)

    def test_reopen_after_evidence_change(self):
        key = self.build()['queue'][0]['id']
        self.ledger['reviewed'][key] = dict(reason='Checked witness',source='dn2.html#comparison')
        self.assertFalse(self.build()['queue'])
        self.db.execute("INSERT INTO notes(study,body) VALUES('textual/dn2','new')")
        self.assertEqual(self.build()['unmatched_decisions'],[key])
        self.assertEqual(self.build()['total'],1)

    def test_rotation(self):
        rows = [dict(priority=p,study=s,id=i,category='c',action='a')
                for i,(p,s) in enumerate([(2,'a'),(2,'a'),(2,'b'),(1,'b')])]
        self.assertEqual([r['id'] for r in q.order(rows)],[3,0,2,1])

    def test_impact_id_independent_of_change_number(self):
        def task(n):
            self.impact['changes'] = [dict(id=n,study='concept/a',side='removed',
                fingerprint='abc',refs=['dn2:1.1'],unmatched=[],edition_warning=False)]
            self.impact['queue'] = [dict(reason='direct',target='textual/dn2',ref='dn2:1.1',changes=[n])]
            row = self.build()['queue'][0]
            self.assertEqual(row['priority'],1)
            return row['id']
        self.assertEqual(task(1),task(50))

    def test_no_silent_closure(self):
        self.ledger['reviewed']['a'*64] = dict(reason='',source='x')
        with self.assertRaises(ValueError):
            self.build()

    def test_new_fields_and_old_snapshot_algorithm(self):
        row, = self.build()['queue']
        self.assertEqual(self.build()['schema_version'], 2)
        for field in ('id', 'task_key', 'dependency_hash', 'legacy_snapshot_id'):
            self.assertRegex(row[field], r'^[a-f0-9]{64}$')
        self.assertEqual(row['dependency_hash'], digest(row['dependencies']))
        self.assertEqual(row['id'], digest(['research-queue-snapshot-v2', row['task_key'], row['dependency_hash']]))
        self.assertEqual(row['legacy_snapshot_id'], digest([row['study'], row['category'], row['action'], row['detail'], None, 'b', 's']))

    def test_legacy_decisions_remain_open_with_auditable_candidate(self):
        row, = self.build()['queue']
        key = row['legacy_snapshot_id']
        self.ledger['reviewed'][key] = dict(reason='Earlier complete review', source='dn2.html#comparison')
        original = copy.deepcopy(self.ledger)
        result = self.build()
        self.assertEqual(result['total'], 1)
        self.assertFalse(result['reviewed'])
        self.assertEqual(result['unmatched_decisions'], [key])
        self.assertEqual(result['legacy_decisions'], [key])
        candidate, = result['legacy_review_candidates']
        self.assertEqual((candidate['legacy_snapshot_id'], candidate['id']), (key, row['id']))
        self.assertTrue(candidate['requires_full_context_check'])
        self.assertEqual(result['review_decisions'][0]['status'], 'legacy-candidate')
        self.assertEqual(self.ledger, original)

    def test_wrong_review_metadata_cannot_close_a_snapshot(self):
        row, = self.build()['queue']
        self.ledger['reviewed'][row['id']] = dict(reason='Checked', source='dn2.html',
            task_key=row['task_key'], dependency_hash='a'*64)
        with self.assertRaisesRegex(ValueError, 'does not match'):
            self.build()

    def test_explicit_migration_keeps_history_without_repeat_migration_work(self):
        row, = self.build()['queue']
        old = row['legacy_snapshot_id']
        self.ledger['reviewed'][old] = dict(reason='Earlier complete review', source='dn2.html#comparison')
        self.ledger['reviewed'][row['id']] = dict(reason='Compared full context and retained the earlier decision',
            source='dn2.html#comparison and recorded source revisions', task_key=row['task_key'],
            dependency_hash=row['dependency_hash'], migrated_from=old,
            migration=dict(method='Explicit comparison of complete context and pinned editions'))
        original = copy.deepcopy(self.ledger)
        result = self.build()
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['reviewed'], [row['id']])
        self.assertEqual(result['migrated_decisions'], [old])
        self.assertFalse(result['unmatched_decisions'])
        self.assertFalse(result['legacy_review_candidates'])
        decision = next(r for r in result['review_decisions'] if r['id'] == old)
        self.assertEqual((decision['status'], decision['migrated_to']), ('migrated-legacy', [row['id']]))
        self.assertEqual(self.ledger, original)

    def test_migration_metadata_never_closes_a_changed_snapshot(self):
        row, = self.build()['queue']
        old = row['legacy_snapshot_id']
        self.ledger['reviewed'][old] = dict(reason='Earlier review', source='dn2.html')
        self.ledger['reviewed'][row['id']] = dict(reason='Explicit context comparison', source='dn2.html',
            task_key=row['task_key'], dependency_hash=row['dependency_hash'], migrated_from=old)
        self.db.execute("INSERT INTO notes(study,body) VALUES('textual/dn2','A new unlinked qualification')")
        result = self.build()
        self.assertEqual(result['total'], 1)
        self.assertFalse(result['migrated_decisions'])
        self.assertFalse(result['reviewed'])
        self.assertEqual(set(result['unmatched_decisions']), {old, row['id']})

    def test_protected_error_stays_open_even_with_exact_review(self):
        self.impact['status'] = 'baseline-required'
        row = self.build()['queue'][0]
        self.ledger['reviewed'][row['id']] = dict(reason='Looked at the failure', source='run log')
        result = self.build()
        self.assertIn(row['id'], [r['id'] for r in result['queue']])
        self.assertEqual(result['review_decisions'][0]['status'], 'protected-task')

    def test_ambiguous_stable_identity_is_rejected(self):
        self.db.execute("INSERT INTO parallels VALUES('textual/dn2','dn2','da1','catalogue',?)", (json.dumps(
            dict(focus='base', status='same-block', relevant_refs=['dn2:9.1'])),))
        with self.assertRaisesRegex(ValueError, 'Ambiguous stable task identity'):
            self.build()


class ScopedQueue(Queue):
    def setUp(self):
        super().setUp()
        from test_research_dependencies import HTML
        self.html = HTML
        self.sync_notes()

    def sync_notes(self):
        self.db.execute('DELETE FROM notes')
        for row in Article(self.html).rows:
            self.db.execute('INSERT INTO notes(study,page,anchor,section,position,body,links) VALUES(?,?,?,?,?,?,?)',
                ('textual/dn2', 'dn2.html', row['id'], row['section'], json.dumps(row['position']), row['text'], json.dumps(row['links'])))

    def build(self):
        from test_research_dependencies import CONFIG
        return q.build(self.db, self.impact, self.quality, self.quotes, self.brief, self.ledger,
                       source_reader=lambda path: {'dn2.html': self.html, **CONFIG}[path])

    def review(self, row):
        self.ledger['reviewed'][row['id']] = dict(reason='Read the complete witnesses and surrounding discussion',
            source='dn2.html#first', task_key=row['task_key'], dependency_hash=row['dependency_hash'])

    def test_new_fields_and_old_snapshot_algorithm(self):
        row, = self.build()['queue']
        versions = digest(self.db.execute('SELECT body,links FROM notes ORDER BY id').fetchall())
        self.assertEqual(row['legacy_snapshot_id'], digest([row['study'], row['category'], row['action'], row['detail'], versions, 'b', 's']))

    def test_review_survives_unrelated_linked_change_and_reopens_for_relevant_context(self):
        row, = self.build()['queue']
        self.review(row)
        self.assertEqual(self.build()['total'], 0)
        self.html = self.html.replace('Independent discussion of', 'Revised separate discussion of')
        self.sync_notes()
        result = self.build()
        self.assertEqual(result['total'], 0)
        self.assertEqual(result['reviewed'], [row['id']])
        self.html = self.html.replace('unlinked surrounding reply', 'materially different unlinked reply')
        self.sync_notes()
        result = self.build()
        current, = result['queue']
        self.assertEqual(current['task_key'], row['task_key'])
        self.assertNotEqual(current['dependency_hash'], row['dependency_hash'])
        self.assertEqual(result['unmatched_decisions'], [row['id']])

    def test_review_reopens_for_source_pin_change(self):
        row, = self.build()['queue']
        self.review(row)
        self.db.execute("UPDATE editions SET bilara='new-source'")
        self.quotes['corpus']['commit'] = self.brief['edition'] = 'new-source'
        current, = self.build()['queue']
        self.assertEqual(current['task_key'], row['task_key'])
        self.assertNotEqual(current['id'], row['id'])

    def test_review_reopens_for_task_scope_change(self):
        row, = self.build()['queue']
        self.review(row)
        self.db.execute("UPDATE parallels SET record=? WHERE witness='da1'", (json.dumps(
            dict(focus='base', status='same-block', relevant_refs=['dn2:2.1'])),))
        current, = self.build()['queue']
        self.assertEqual(current['task_key'], row['task_key'])
        self.assertNotEqual(current['id'], row['id'])
