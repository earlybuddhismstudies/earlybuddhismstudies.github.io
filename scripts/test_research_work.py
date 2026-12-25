"""Offline coordination tests. Fixtures are not research findings."""
from contextlib import redirect_stdout, redirect_stderr
from copy import deepcopy
from datetime import timedelta
import fcntl
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import research_work as work


NOW = work.timestamp('2026-12-26T09:00:00Z')
HEAD, BILARA, SC = 'a' * 40, 'b' * 40, 'c' * 40


def row(study='concept/sanna', category='register', priority=3, marker='initial'):
    key = work.digest(['fixture', study, category])
    dependencies = dict(schema_version=1, study=study, category=category, marker=marker,
                        editions=dict(bilara=BILARA, sc_data=SC))
    fingerprint = work.digest(dependencies)
    snapshot = work.digest(['research-queue-snapshot-v2', key, fingerprint])
    return dict(task_key=key, id=snapshot, dependency_hash=fingerprint,
                dependency_scope='linked-sections', dependencies=dependencies,
                priority=priority, round=1, study=study, category=category,
                action='Inspect the fixture register checkpoint', detail={},
                page='study/sanna/index.html#register', packet='tasks/' + snapshot + '.json')


def queue(*rows, revision=HEAD):
    return dict(schema_version=2, dependency_schema_version=1, revision=revision,
                bilara=BILARA, sc_data=SC, baseline='d' * 40, comparison='compared',
                total=len(rows), queue=list(rows))


class WorkFixtures:
    def setUp(self):
        self.row = row()
        self.queue = queue(self.row)
        self.key = self.row['task_key']
        self.empty = work.initial_state()

    def step(self, state, operation, *, current_queue=None, owner='scheduled-concepts', now=NOW, **kwargs):
        q = current_queue or self.queue
        r = q['queue'][0]
        if operation not in ('claim', 'revalidate') and 'token' not in kwargs:
            item = state['tasks'].get(r['task_key'])
            kwargs['token'] = item['lease']['token'] if item and item['lease'] else None
        return work.transition(state, q, operation, task_key=r['task_key'], owner=owner,
                               snapshot_id=r['id'], dependency_hash=r['dependency_hash'],
                               queue_revision=q['revision'], now=now, **kwargs)

    def claimed(self):
        return self.step(self.empty, 'claim')

    def checked(self):
        return self.step(self.claimed(), 'checkpoint', verified_summary='Verified fixture entry A only.',
                         references_=['study/sanna/index.html#fixture-a'],
                         next_step='Inspect fixture entry B in its complete context.',
                         unreviewed_notes=['Fixture candidate C remains unreviewed.'])

    def report(self, state=None, current_queue=None, **kwargs):
        q = self.queue if current_queue is None else current_queue
        return work.report(q, self.empty if state is None else state,
                           expected_queue_revision=kwargs.pop('expected_queue_revision', q['revision']),
                           now=kwargs.pop('now', NOW), **kwargs)

class ResearchWork(WorkFixtures, unittest.TestCase):
    def test_initial_state_contains_no_invented_work(self):
        self.assertEqual(self.empty, dict(schema_version=1, revision=0, tasks={}))
        work.validate_state(self.empty)
        self.assertEqual(self.report()['outcome'], 'ready')

    def test_exact_study_category_and_task_filters_do_not_fall_back(self):
        urgent = row('concept/other', 'quality-error', 0)
        definition = row(category='definitions', priority=2)
        q = queue(urgent, definition, self.row)
        selected = self.report(current_queue=q, study='concept/sanna', category='register')
        self.assertEqual(selected['next']['task_key'], self.key)
        self.assertEqual(selected['metrics']['matching_rows'], 1)
        self.assertEqual(self.report(current_queue=q, task_key=self.key)['next']['task_key'], self.key)
        absent = self.report(current_queue=q, study='concept/sanna', category='parallel')
        self.assertEqual(absent['outcome'], 'no_matching_queue_items')
        self.assertIsNone(absent['next'])
        self.assertEqual(self.report(current_queue=q, study='concept/absent')['outcome'], 'no_matching_queue_items')

    def test_queue_absence_invalidity_and_staleness_are_not_no_work(self):
        empty_queue = queue()
        self.assertEqual(self.report(current_queue=empty_queue)['outcome'], 'no_queue_items')
        missing = work.report(None, self.empty, expected_queue_revision=HEAD, now=NOW)
        self.assertEqual(missing['outcome'], 'missing_queue')
        invalid = deepcopy(empty_queue)
        invalid['total'] = 1
        self.assertEqual(self.report(current_queue=invalid)['outcome'], 'invalid_queue')
        self.assertEqual(self.report(expected_queue_revision='e' * 40)['outcome'], 'stale_queue')
        self.assertEqual(self.report(expected_queue_revision=None)['outcome'], 'unconfirmed_queue')
        no_state = work.report(self.queue, None, expected_queue_revision=HEAD, now=NOW)
        self.assertEqual(no_state['outcome'], 'missing_state')
        incomplete = deepcopy(empty_queue)
        incomplete['comparison'] = 'baseline-required'
        self.assertEqual(self.report(current_queue=incomplete)['outcome'], 'queue_comparison_required')

    def test_lease_ownership_cannot_be_overwritten_even_by_same_named_worker(self):
        state = self.claimed()
        original = deepcopy(state)
        for owner in ('scheduled-concepts', 'interactive-review'):
            with self.assertRaises(work.Conflict):
                self.step(state, 'claim', owner=owner)
        with self.assertRaises(work.Conflict):
            self.step(state, 'checkpoint', owner='interactive-review', next_step='Other work')
        with self.assertRaises(work.Conflict):
            self.step(state, 'checkpoint', token='0' * 32, next_step='Other work')
        self.assertEqual(state, original)
        self.assertEqual(self.report(state)['outcome'], 'owned_elsewhere')
        self.assertEqual(self.report(state, owner='scheduled-concepts')['outcome'], 'in_progress')

    def test_expiry_preserves_checkpoint_and_rejects_late_writer(self):
        checked = self.checked()
        expired_at = NOW + timedelta(seconds=900)
        result = self.report(checked, now=expired_at)
        self.assertEqual(result['outcome'], 'interrupted')
        self.assertEqual(result['metrics']['expired_leases'], 1)
        self.assertEqual(checked['tasks'][self.key]['status'], 'in_progress')
        with self.assertRaises(work.Conflict):
            self.step(checked, 'checkpoint', now=expired_at, next_step='Late update')
        with self.assertRaises(work.Conflict):
            self.step(checked, 'complete', now=expired_at, reason='Fixture completed',
                      references_=['study/sanna/index.html#fixture-a'], next_step='Review queue separately')
        resumed = self.step(checked, 'claim', owner='interactive-review', now=expired_at)
        before, after = checked['tasks'][self.key], resumed['tasks'][self.key]
        for name in ('next_step', 'last_verified', 'unreviewed_notes', 'blockers'):
            self.assertEqual(before[name], after[name])
        self.assertEqual(len(after['history']), 3)
        self.assertNotEqual(before['lease']['token'], after['lease']['token'])
        with self.assertRaises(work.Conflict):
            self.step(resumed, 'checkpoint', now=expired_at, token=before['lease']['token'])

    def test_release_and_reclaim_preserve_work_and_history(self):
        state = self.checked()
        released = self.step(state, 'release')
        self.assertEqual(released['tasks'][self.key]['status'], 'paused')
        self.assertIsNone(released['tasks'][self.key]['lease'])
        self.assertEqual(released['tasks'][self.key]['last_verified'], state['tasks'][self.key]['last_verified'])
        resumed = self.step(released, 'claim', owner='interactive-review')
        changed = self.step(resumed, 'checkpoint', owner='interactive-review', next_step='Read fixture entry D.')
        self.assertEqual(changed['tasks'][self.key]['last_verified'], state['tasks'][self.key]['last_verified'])
        self.assertEqual(changed['tasks'][self.key]['history'][1]['checkpoint']['next_step'],
                         'Inspect fixture entry B in its complete context.')

    def test_stale_dependencies_require_explicit_evidenced_revalidation(self):
        checked = self.checked()
        changed_queue = queue(row(marker='changed'), revision='e' * 40)
        self.assertEqual(self.report(checked, current_queue=changed_queue)['outcome'], 'revalidation_required')
        for operation in ('claim', 'checkpoint', 'complete'):
            with self.assertRaises(work.Conflict):
                self.step(checked, operation, current_queue=changed_queue)
        with self.assertRaises(work.WorkError):
            self.step(checked, 'revalidate', current_queue=changed_queue, reason='Rechecked fixture', next_step='Continue')
        with self.assertRaises(work.Conflict):
            self.step(checked, 'revalidate', current_queue=changed_queue, owner='interactive-review',
                      reason='Rechecked fixture', references_=['study/sanna/index.html#fixture-a'], next_step='Continue')
        resumed = self.step(checked, 'revalidate', current_queue=changed_queue,
                            token=checked['tasks'][self.key]['lease']['token'],
                            reason='Inspected the changed fixture section; earlier verification still needs a new context check.',
                            references_=['study/sanna/index.html#fixture-a'], next_step='Recheck fixture entry A against the new section.')
        item = resumed['tasks'][self.key]
        self.assertEqual(item['dependency_hash'], changed_queue['queue'][0]['dependency_hash'])
        self.assertEqual(item['last_verified'], checked['tasks'][self.key]['last_verified'])
        result = self.report(resumed, current_queue=changed_queue, owner='scheduled-concepts')
        self.assertFalse(result['next']['last_verified_current'])
        self.assertEqual(result['outcome'], 'in_progress')

    def test_unchanged_dependencies_can_cross_queue_revision(self):
        paused = self.step(self.checked(), 'release')
        q = queue(self.row, revision='e' * 40)
        report = self.report(paused, current_queue=q)
        self.assertEqual(report['outcome'], 'paused')
        self.assertTrue(report['next']['last_verified_current'])
        resumed = self.step(paused, 'claim', current_queue=q)
        self.assertEqual(resumed['tasks'][self.key]['queue_revision'], q['revision'])

    def test_missing_task_keeps_interrupted_work_visible(self):
        checked = self.checked()
        result = self.report(checked, current_queue=queue(), study='concept/sanna', category='register')
        self.assertEqual(result['outcome'], 'missing_from_queue')
        self.assertEqual(result['metrics']['missing_from_queue'], 1)
        self.assertEqual(result['next']['next_step'], checked['tasks'][self.key]['next_step'])
        with self.assertRaises(work.Conflict):
            work.transition(checked, queue(), 'claim', task_key=self.key, owner='scheduled-concepts',
                            snapshot_id=self.row['id'], dependency_hash=self.row['dependency_hash'],
                            queue_revision=HEAD, now=NOW)

    def test_completion_requires_reason_references_and_separate_queue_disposition(self):
        state = self.checked()
        for kwargs in ({}, {'reason': 'Fixture work complete'},
                       {'reason': 'Fixture work complete', 'references_': ['study/sanna/index.html#fixture-a']}):
            with self.assertRaises(work.WorkError):
                self.step(state, 'complete', **kwargs)
        completed = self.step(state, 'complete', reason='Completed the bounded fixture check.',
                              references_=['study/sanna/index.html#fixture-a'],
                              next_step='Assess the remaining queue row separately; the broader study is not completed.')
        result = self.report(completed)
        self.assertEqual(result['outcome'], 'completed_work_item_still_queued')
        self.assertEqual(result['metrics']['queue_rows'], 1)
        self.assertEqual(result['metrics']['completed_items_still_queued'], 1)
        self.assertEqual(self.queue['queue'], [self.row])
        self.assertEqual(completed['tasks'][self.key]['unreviewed_notes'], state['tasks'][self.key]['unreviewed_notes'])
        with self.assertRaises(work.Conflict):
            self.step(completed, 'claim')
        changed = queue(row(marker='changed'))
        self.assertEqual(self.report(completed, current_queue=changed)['outcome'], 'revalidation_required')

    def test_blocker_and_verification_fields_cannot_be_silently_discarded(self):
        state = self.claimed()
        with self.assertRaises(work.WorkError):
            self.step(state, 'checkpoint', status='blocked')
        with self.assertRaises(work.WorkError):
            self.step(state, 'checkpoint', verified_summary='A fixture statement without evidence')
        blocked = self.step(state, 'checkpoint', status='blocked', blockers=['Fixture source unavailable'],
                            next_step='Obtain the fixture source before continuing')
        self.assertEqual(self.report(blocked)['outcome'], 'blocked')
        resumed = self.step(blocked, 'claim')
        with self.assertRaises(work.WorkError):
            self.step(resumed, 'complete', reason='Fixture done', references_=['study/sanna/index.html'], next_step='Review queue')

    def test_report_and_packet_byte_counts_are_deterministic(self):
        state = self.checked()
        first = self.report(state, owner='scheduled-concepts')
        self.assertEqual(first, self.report(state, owner='scheduled-concepts'))
        self.assertEqual(first['metrics']['next_packet_bytes'], len(work.encoded(first['next'])))
        self.assertNotIn('token', first['next']['lease'])
        self.assertNotIn('token_cost', first['metrics'])

    def test_bounded_renewal_and_clock_rollback(self):
        state = self.checked()
        renewed = self.step(state, 'renew', now=NOW + timedelta(seconds=600), lease_seconds=600)
        self.assertEqual(renewed['tasks'][self.key]['lease']['expires_at'], '2026-12-26T09:20:00Z')
        self.assertEqual(renewed['tasks'][self.key]['last_verified'], state['tasks'][self.key]['last_verified'])
        with self.assertRaises(work.WorkError):
            self.step(state, 'renew', lease_seconds=86400)
        with self.assertRaises(work.Conflict):
            self.step(renewed, 'checkpoint', now=NOW)
        corrupted = deepcopy(state)
        corrupted['tasks'][self.key]['lease']['expires_at'] = '2027-01-01T00:00:00Z'
        with self.assertRaises(work.WorkError):
            work.validate_state(corrupted)

    def test_large_observations_stay_in_state_but_packet_is_bounded(self):
        observations = ['Fixture observation ' + str(i) + ': ' + 'x' * 3000 for i in range(40)]
        state = self.step(self.claimed(), 'checkpoint', unreviewed_notes=observations,
                          next_step='Read fixture B before forming any conclusion.')
        packet = self.report(state, owner='scheduled-concepts')['next']
        self.assertEqual(len(state['tasks'][self.key]['unreviewed_notes']), 40)
        self.assertEqual(packet['unreviewed_note_count'], 40)
        self.assertEqual(len(packet['unreviewed_notes']), 6)
        self.assertLess(len(work.encoded(packet)), 8000)
        self.assertEqual(packet['next_step'], 'Read fixture B before forming any conclusion.')

    def test_bad_ids_paths_dependencies_and_schema_fail_closed(self):
        for changed in [dict(task_key='../source'), dict(packet='../private.json'),
                        dict(page='study/../../private.html'), dict(dependency_hash='0' * 64),
                        dict(id='0' * 64), dict(dependency_scope=[]), dict(priority=True)]:
            invalid = deepcopy(self.queue)
            invalid['queue'][0].update(changed)
            with self.subTest(changed=changed), self.assertRaises(work.WorkError):
                work.validate_queue(invalid)
        invalid_state = deepcopy(self.empty)
        invalid_state['revision'] = 10 ** 30
        with self.assertRaises(work.WorkError):
            work.validate_state(invalid_state)
        for ref in ('javascript:alert(1)', '../../private.html', 'https://example.test/../secret',
                    'https://name:password@example.test/source', 'source without an address'):
            with self.subTest(ref=ref), self.assertRaises(work.WorkError):
                work.reference(ref)
        for key in ('../concept/sanna', 'concept/../sanna', '/concept/sanna'):
            with self.assertRaises(work.WorkError):
                self.report(study=key)

    def test_history_tampering_is_rejected(self):
        for change in ('status', 'last_verified', 'history'):
            state = self.checked()
            if change == 'status':
                state['tasks'][self.key]['status'] = 'completed'
            elif change == 'last_verified':
                state['tasks'][self.key]['last_verified']['summary'] = 'Unrecorded alteration'
            else:
                state['tasks'][self.key]['history'] = state['tasks'][self.key]['history'][1:]
            with self.subTest(change=change), self.assertRaises(work.WorkError):
                work.validate_state(state)


class Persistence(WorkFixtures, unittest.TestCase):
    def setUp(self):
        super().setUp()
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.queue_file, self.state_file = self.root / 'queue.json', self.root / 'state.json'
        self.queue_file.write_bytes(work.encoded(self.queue))
        self.state_file.write_bytes(work.encoded(self.empty))

    def claim_file(self, **overrides):
        kwargs = dict(expected_revision=0, expected_digest=work.digest(self.empty), operation='claim',
                      task_key=self.key, owner='scheduled-concepts', snapshot_id=self.row['id'],
                      dependency_hash=self.row['dependency_hash'], queue_revision=HEAD, now=NOW)
        kwargs.update(overrides)
        return work.mutate_file(self.queue_file, self.state_file, **kwargs)

    def test_competing_optimistic_writers_and_local_lock(self):
        result = self.claim_file()
        self.assertEqual(result['state_revision'], 1)
        self.assertEqual(work.read_json(self.state_file)['revision'], 1)
        with self.assertRaises(work.Conflict):
            self.claim_file(owner='interactive-review')
        lock_path = self.state_file.with_name('.state.json.lock')
        with lock_path.open('rb') as lock:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaises(work.Conflict):
                self.claim_file()

    def test_digest_check_rejects_changed_state_at_same_revision(self):
        self.claim_file()
        state = work.read_json(self.state_file)
        changed = deepcopy(state)
        # A concurrent editor modified both current and history consistently, but
        # reused the same revision. The digest check still refuses an overwrite.
        changed['tasks'][self.key]['next_step'] = 'Different fixture checkpoint'
        changed['tasks'][self.key]['history'][-1]['checkpoint']['next_step'] = 'Different fixture checkpoint'
        self.state_file.write_bytes(work.encoded(changed))
        with self.assertRaises(work.Conflict):
            self.claim_file(expected_revision=1, expected_digest=work.digest(state))

    def test_interrupted_atomic_replace_keeps_previous_state(self):
        before = self.state_file.read_bytes()
        with patch.object(work.os, 'replace', side_effect=OSError('simulated interrupted write')):
            with self.assertRaises(OSError):
                self.claim_file()
        self.assertEqual(self.state_file.read_bytes(), before)
        self.assertEqual(list(self.root.glob('.state.json.*')), [self.root / '.state.json.lock'])

    def test_invalid_json_and_symlink_paths(self):
        self.state_file.write_text('{"schema_version":1,"revision":0,"revision":1,"tasks":{}}')
        with self.assertRaises(work.WorkError):
            work.read_json(self.state_file)
        with self.assertRaises(work.WorkError):
            work.file_path(self.root / '..' / 'state.json')
        link = self.root / 'link.json'
        link.symlink_to(self.queue_file)
        with self.assertRaises(work.WorkError):
            work.read_json(link)

    def test_build_writes_read_only_compact_packet_and_distinct_missing_report(self):
        out = self.root / 'report'
        before = self.state_file.read_bytes()
        with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            result = work.main(['build', '--queue', str(self.queue_file), '--state', str(self.state_file),
                                '--expected-queue-revision', HEAD, '--study', 'concept/sanna',
                                '--category', 'register', '--as-of', work.stamp(NOW), '--out', str(out)])
        self.assertEqual(result, 0)
        status = work.read_json(out / 'status.json')
        self.assertEqual(status['metrics']['next_packet_bytes'], (out / 'next.json').stat().st_size)
        self.assertIn('No topic/category fallback', (out / 'start.md').read_text())
        self.assertEqual(self.state_file.read_bytes(), before)
        self.queue_file.unlink()
        with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            result = work.main(['build', '--queue', str(self.queue_file), '--state', str(self.state_file),
                                '--expected-queue-revision', HEAD, '--out', str(out)])
        self.assertEqual(result, 2)
        self.assertEqual(work.read_json(out / 'status.json')['outcome'], 'missing_queue')
        self.assertIsNone(work.read_json(out / 'next.json'))

    def test_validate_state_needs_no_queue_or_git(self):
        self.queue_file.unlink()
        output = io.StringIO()
        with redirect_stdout(output):
            code = work.main(['validate-state', '--state', str(self.state_file)])
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(output.getvalue())['work_items'], 0)

    def test_cli_mutation_cannot_omit_git_guard(self):
        before = self.state_file.read_bytes()
        with patch.object(work, 'intended_revision', return_value=None), \
                redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            code = work.main(['claim', '--queue', str(self.queue_file), '--state', str(self.state_file),
                              '--task-key', self.key, '--owner', 'scheduled-concepts',
                              '--snapshot', self.row['id'], '--dependency-hash', self.row['dependency_hash'],
                              '--queue-revision', HEAD, '--expected-revision', '0',
                              '--expected-digest', work.digest(self.empty)])
        self.assertEqual(code, 2)
        self.assertEqual(self.state_file.read_bytes(), before)


class RevisionGuard(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.git('init', '-q')
        self.git('config', 'user.name', 'Fixture Worker')
        self.git('config', 'user.email', 'fixture@example.invalid')
        (self.root / 'scripts').mkdir()
        (self.root / 'scripts/research-work.json').write_bytes(work.encoded(work.initial_state()))
        (self.root / 'source.html').write_text('fixture source')
        self.base = self.commit()

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.root, stderr=subprocess.PIPE).decode().strip()

    def commit(self):
        self.git('add', '.')
        self.git('commit', '-qm', 'Fixture checkpoint')
        return self.git('rev-parse', 'HEAD')

    def test_only_named_state_and_instruction_paths_can_cross_queue_revision(self):
        (self.root / 'scripts/research-work.json').write_text('{"fixture":true}')
        (self.root / 'AGENTS.md').write_text('Fixture instructions must be read afresh.')
        (self.root / '_maintainers').mkdir()
        (self.root / '_maintainers/project-handbook.md').write_text('Moved maintainer instructions must be read afresh.')
        (self.root / 'project-guide.html').write_text('Visitor orientation only.')
        head = self.commit()
        proof = work.compatible_revision(self.base, head, self.root)
        self.assertEqual(proof['allowed_changes'], ['AGENTS.md', '_maintainers/project-handbook.md', 'project-guide.html', 'scripts/research-work.json'])
        self.assertEqual(proof['instructions_to_reread'], ['AGENTS.md', '_maintainers/project-handbook.md'])
        (self.root / 'source.html').write_text('changed fixture source')
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, head, self.root)
        source_head = self.commit()
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, source_head, self.root)

    def test_missing_history_wrong_checkout_and_unknown_paths_block_reuse(self):
        with self.assertRaises(work.WorkError):
            work.compatible_revision('f' * 40, self.base, self.root)
        (self.root / 'unknown.md').write_text('Unrecognized metadata is not implicitly exempt.')
        head = self.commit()
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, self.base, self.root)
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, head, self.root)

    def test_untracked_source_is_detected_but_named_artifacts_are_allowed(self):
        output = self.root / 'research-work'
        output.mkdir()
        (output / 'status.json').write_text('{}')
        proof = work.compatible_revision(self.base, self.base, self.root)
        self.assertIn('research-work/', proof['untracked_artifacts'])
        (self.root / '.git/info/exclude').write_text('new-study.html\n')
        (self.root / 'new-study.html').write_text('Untracked source, even if ignored.')
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, self.base, self.root)

    def test_quality_overview_csv_is_allowed_only_as_an_untracked_artifact(self):
        artifact = self.root / 'research-overview.csv'
        artifact.write_text('concept,status\nfixture,pending\n')
        proof = work.compatible_revision(self.base, self.base, self.root)
        self.assertIn('research-overview.csv', proof['untracked_artifacts'])
        self.git('add', 'research-overview.csv')
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, self.base, self.root)
        head = self.commit()
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, head, self.root)
        artifact.write_text('concept,status\nfixture,changed\n')
        with self.assertRaises(work.Conflict):
            work.compatible_revision(head, head, self.root)

    def test_staged_source_cannot_hide_behind_restored_worktree(self):
        source = self.root / 'source.html'
        source.write_text('staged changed source')
        self.git('add', 'source.html')
        source.write_text('fixture source')
        self.assertEqual(self.git('diff', '--name-only', 'HEAD'), '')
        with self.assertRaises(work.Conflict):
            work.compatible_revision(self.base, self.base, self.root)

    def test_committed_lease_and_history_cannot_be_replaced_by_old_local_copy(self):
        entry = row()
        q = queue(entry, revision=self.base)
        qdir = self.root / 'research-queue'
        qdir.mkdir()
        qfile = qdir / 'index.json'
        qfile.write_bytes(work.encoded(q))
        state_file = self.root / 'scripts/research-work.json'
        args = dict(operation='claim', task_key=entry['task_key'], owner='worker-a',
                    snapshot_id=entry['id'], dependency_hash=entry['dependency_hash'],
                    queue_revision=self.base, expected_revision=0,
                    expected_digest=work.digest(work.initial_state()), current_revision=self.base,
                    repo=self.root, now=NOW)
        claimed = work.mutate_file(qfile, state_file, **args)
        # A second legitimate local operation may append to the empty committed
        # baseline before a single publication of the concrete checkpoint.
        checked = dict(args, operation='checkpoint', token=claimed['lease']['token'],
                       expected_revision=claimed['state_revision'], expected_digest=claimed['state_digest'],
                       next_step='Inspect fixture B')
        work.mutate_file(qfile, state_file, **checked)
        self.git('add', 'scripts/research-work.json')
        self.git('commit', '-qm', 'Commit worker A checkpoint')
        head = self.git('rev-parse', 'HEAD')
        # The old local file agrees with its own CAS expectations, but it no
        # longer agrees with the state at the parent commit being updated.
        state_file.write_bytes(work.encoded(work.initial_state()))
        with self.assertRaises(work.Conflict):
            work.mutate_file(qfile, state_file, **dict(args, owner='worker-b', current_revision=head))
        report = work.file_report(qfile, state_file, current_revision=head, repo=self.root,
                                   expected_queue_revision=None, now=NOW)
        self.assertEqual(report['outcome'], 'stale_state')
        self.assertIsNone(report['next'])
        committed = work.committed_state(head, self.root)
        self.assertEqual(committed['revision'], 2)
        self.assertEqual(committed['tasks'][entry['task_key']]['lease']['owner'], 'worker-a')

    def test_divergent_history_prefix_is_rejected(self):
        entry = row()
        q = queue(entry)
        def claim(owner):
            return work.transition(work.initial_state(), q, 'claim', task_key=entry['task_key'],
                                   owner=owner, snapshot_id=entry['id'], dependency_hash=entry['dependency_hash'],
                                   queue_revision=HEAD, now=NOW)
        committed, local = claim('worker-a'), claim('worker-b')
        with self.assertRaises(work.Conflict):
            work.require_committed_prefix(local, committed)
        local = work.transition(local, q, 'checkpoint', task_key=entry['task_key'], owner='worker-b',
                                snapshot_id=entry['id'], dependency_hash=entry['dependency_hash'], queue_revision=HEAD,
                                token=local['tasks'][entry['task_key']]['lease']['token'], now=NOW)
        with self.assertRaises(work.Conflict):
            work.require_committed_prefix(local, committed)


if __name__ == '__main__':
    unittest.main()
