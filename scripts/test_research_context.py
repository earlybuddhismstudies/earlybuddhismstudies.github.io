"""Offline preparation fixtures; the placeholder text is not research evidence."""
from contextlib import redirect_stdout, redirect_stderr
import io
import json
from pathlib import Path
import sqlite3
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import research_context as context
import research_work as work
from research_dependencies import Editorial


BILARA, SC = 'b' * 40, 'c' * 40
NOW = work.timestamp('2026-12-26T09:00:00Z')
ORIGINAL = 'Literal fixture text. ' * 60 + 'The final fixture line must remain available.'
HTML = '''<html><body><nav>Navigation excluded</nav><main><h1>Fixture study</h1>
<p>Shared qualification.</p><h2 id="context">Context</h2>
<p lang="pi"> First   fixture paragraph. <a href="https://suttacentral.net/mn1/pli/ms#1.1">Source one</a></p>
<blockquote>FULL_TEXT</blockquote><figcaption>Fixture attribution.</figcaption>
<table><tr><th>Heading</th><td>Complete cell.</td></tr></table>
<h2 id="other">Separate discussion</h2><p><a href="https://suttacentral.net/mn9">Other source</a></p>
</main><script>Scripts excluded</script></body></html>'''.replace('FULL_TEXT', ORIGINAL)


class ResearchContext(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        self.page = self.repo / 'study/example/index.html'
        self.page.parent.mkdir(parents=True)
        self.page.write_text(HTML, encoding='utf-8')
        self.state = self.repo / 'scripts/research-work.json'
        self.state.parent.mkdir()
        self.state.write_bytes(context.encoded(work.initial_state()))
        self.git('init', '-q')
        self.git('add', '.')
        self.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Fixture')
        self.head = self.git('rev-parse', 'HEAD').strip()
        self.inputs = self.root / 'inputs'
        self.inputs.mkdir()
        self.queue_path = self.inputs / 'queue.json'
        self.packets = self.inputs / 'task-packets'
        (self.packets / 'tasks').mkdir(parents=True)
        self.core = self.inputs / 'core.sqlite'
        with sqlite3.connect(self.core) as db:
            db.executescript('CREATE TABLE metadata(key TEXT PRIMARY KEY,value TEXT);'
                'CREATE TABLE segments(id INTEGER PRIMARY KEY,ref TEXT UNIQUE,file TEXT,scope TEXT,heading INTEGER,original TEXT);')
            db.executemany('INSERT INTO metadata VALUES(?,?)', [('commit', BILARA), ('schema', '1')])
            for n in range(1, 11):
                file = f'mn/mn{n}_root-pli-ms.json'
                rows = [(f'mn{n}:0.1', file, 'core', 1, f'Fixture heading {n}'),
                        (f'mn{n}:1.1', file, 'core', 0, ORIGINAL),
                        (f'mn{n}:1.2', file, 'core', 0, 'Final surrounding fixture context.')]
                db.executemany('INSERT INTO segments(ref,file,scope,heading,original) VALUES(?,?,?,?,?)', rows)
        self.refresh()
        self.counter = 0

    def git(self, *args):
        return subprocess.check_output(['git', *args], cwd=self.repo, text=True, stderr=subprocess.PIPE)

    def refresh(self, *, category='parallel', refs=None, detail=None, selected_sections=None):
        sections = Editorial(self.page.read_text()).sections
        chosen = sections[:2] if selected_sections is None else selected_sections
        deps = dict(schema_version=1, study='concept/example', scope='linked-sections',
            editions=dict(bilara=BILARA, sc_data=SC), source_uids=['mn1', 'ma1'],
            editorial=[dict(study='concept/example', sections=[dict(page='study/example/index.html',
                section=s['section'], sources=s['sources'], fingerprint=s['fingerprint']) for s in chosen])])
        key = work.digest(['fixture', category])
        dep_hash = work.digest(deps)
        snapshot = work.digest(['research-queue-snapshot-v2', key, dep_hash])
        self.row = dict(task_key=key, id=snapshot, dependency_hash=dep_hash,
            dependency_scope='linked-sections', dependencies=deps, priority=2, study='concept/example',
            category=category, action='Read the complete fixture context', page='study/example/index.html',
            packet='tasks/' + snapshot + '.json',
            detail=detail if detail is not None else dict(base='mn1', witness='ma1', refs=['mn1:1.1']))
        self.queue = dict(schema_version=2, dependency_schema_version=1, revision=self.head,
            bilara=BILARA, sc_data=SC, baseline='d' * 40, comparison='compared', total=1, queue=[self.row])
        self.packet = {k: self.row[k] for k in ('id', 'task_key', 'dependency_hash', 'dependency_scope', 'study', 'category')}
        self.packet.update(revision=self.head, bilara=BILARA, sc_data=SC, additional_addresses=3,
            passages=[dict(ref=ref, pali=ORIGINAL[:650] + '…', truncated=True, basis='fixture sample')
                      for ref in (['mn1:1.1'] if refs is None else refs)],
            pair=dict(base='https://suttacentral.net/mn1', witness='https://suttacentral.net/ma1'),
            prior_work=[dict(bilara='e' * 40, edition_check=True, pali='https://suttacentral.net/mn1/pli/ms#1.1')])
        self.write_inputs()

    def write_inputs(self):
        self.queue_path.write_bytes(context.encoded(self.queue))
        self.packet_path = self.packets / self.row['packet']
        self.packet_path.write_bytes(context.encoded(self.packet))

    def output(self):
        self.counter += 1
        return self.root / ('out-' + str(self.counter))

    def run_export(self, **kwargs):
        out = kwargs.pop('out', self.output())
        args = dict(repo=self.repo, out=out, queue=self.queue_path, state=self.state,
                    packets=self.packets, core=self.core, now=NOW)
        args.update(kwargs)
        result = context.build(**args)
        return result, out

    def saved(self, operation='paused'):
        args = dict(task_key=self.row['task_key'], owner='fixture-worker', snapshot_id=self.row['id'],
                    dependency_hash=self.row['dependency_hash'], queue_revision=self.head, now=NOW)
        state = work.transition(work.initial_state(), self.queue, 'claim', **args)
        token = state['tasks'][self.row['task_key']]['lease']['token']
        state = work.transition(state, self.queue, 'checkpoint', token=token,
            verified_summary='Recorded fixture checkpoint only.', references_=['mn1:1.1'],
            next_step='Read fixture MN 2; skip fixture MN 3.',
            unreviewed_notes=['Unreviewed fixture observation.'], **args)
        if operation != 'owned':
            state = work.transition(state, self.queue, 'release', token=token,
                status=operation, blockers=['Fixture source unavailable'] if operation == 'blocked' else [], **args)
        self.state.write_bytes(context.encoded(state))
        return state

    def test_complete_ordered_source_and_normalized_editorial_are_separate_from_summary(self):
        result, out = self.run_export()
        self.assertEqual((result['status'], result['outcome']), ('prepared', 'context_prepared'))
        source = json.loads((out / result['sources'][0]['path']).read_text())
        self.assertEqual([s['ref'] for s in source['segments']], ['mn1:0.1', 'mn1:1.1', 'mn1:1.2'])
        self.assertTrue(source['segments'][0]['heading'])
        self.assertEqual(source['segments'][1]['original'], ORIGINAL)
        self.assertGreater(len(source['segments'][1]['original']), 650)
        self.assertEqual(source['bilara'], BILARA)
        self.assertIn('including headings', source['completeness_scope'])
        sections = [json.loads((out / r['path']).read_text()) for r in result['editorial']]
        self.assertIn('First fixture paragraph.', sections[1]['text'])
        self.assertIn('Fixture attribution. Heading Complete cell.', sections[1]['text'])
        self.assertIn(ORIGINAL, sections[1]['text'])
        self.assertNotIn('Navigation excluded', ''.join(s['text'] for s in sections))
        self.assertNotIn('Separate discussion', ''.join(s['text'] for s in sections))
        self.assertNotIn(ORIGINAL, (out / 'start.md').read_text())
        self.assertNotIn(ORIGINAL, (out / 'manifest.json').read_text())
        self.assertEqual(json.loads((out / 'packet.json').read_text()), self.packet)

    def test_shared_source_file_is_whole_and_exported_once(self):
        with sqlite3.connect(self.core) as db:
            db.execute("UPDATE segments SET file='mn/mn1_root-pli-ms.json' WHERE ref LIKE 'mn2:%'")
        self.refresh(refs=['mn1:1.1', 'mn2:1.1'])
        result, _ = self.run_export(max_sources=1)
        self.assertEqual(len(result['sources']), 1)
        self.assertEqual(result['sources'][0]['included_uids'], ['mn1', 'mn2'])
        self.assertEqual(result['sources'][0]['segments'], 6)

    def test_existing_ranged_segments_remain_literal_and_unexpanded(self):
        with sqlite3.connect(self.core) as db:
            db.execute("INSERT INTO segments(ref,file,scope,heading,original) VALUES(?,?,?,?,?)",
                ('mn1:9-10.8', 'mn/mn1_root-pli-ms.json', 'core', 0, 'Abbreviated fixture …'))
        self.refresh(refs=['mn1:9-10.8'])
        result, out = self.run_export()
        self.assertEqual(result['status'], 'prepared')
        source = json.loads((out / result['sources'][0]['path']).read_text())
        self.assertEqual(source['segments'][-1]['ref'], 'mn1:9-10.8')
        self.assertEqual(source['segments'][-1]['original'], 'Abbreviated fixture …')
        self.assertEqual(len(source['segments']), 4)

    def test_filters_do_not_fall_back_to_another_study_or_category(self):
        for filters in [dict(study='concept/missing'), dict(category='register'), dict(task_key='f' * 64)]:
            with self.subTest(filters=filters):
                result, out = self.run_export(**filters)
                self.assertEqual((result['status'], result['outcome']), ('report_only', 'no_matching_queue_items'))
                self.assertEqual(result['sources'], [])
                self.assertFalse((out / 'packet.json').exists())

    def test_empty_missing_and_stale_queues_are_distinct(self):
        self.queue.update(total=0, queue=[])
        self.write_inputs()
        result, _ = self.run_export()
        self.assertEqual((result['status'], result['outcome']), ('report_only', 'no_queue_items'))
        result, _ = self.run_export(queue=self.inputs / 'missing.json')
        self.assertEqual((result['status'], result['outcome']), ('invalid', 'missing_queue'))
        self.refresh()
        self.page.write_text(HTML.replace('Shared qualification.', 'Changed source qualification.'))
        result, out = self.run_export()
        self.assertEqual((result['status'], result['outcome']), ('invalid', 'stale_queue'))
        self.assertFalse((out / 'sources').exists())

    def test_missing_state_packet_and_core_are_distinct(self):
        for key in ('state', 'packets', 'core'):
            with self.subTest(key=key):
                result, _ = self.run_export(**{key: self.inputs / 'missing'})
                self.assertEqual(result['status'], 'invalid')
                self.assertEqual(result['outcome'], 'missing_packet' if key == 'packets' else 'missing_' + key)

    def test_mixed_packet_fields_cannot_produce_context(self):
        for field in ('id', 'task_key', 'dependency_hash', 'dependency_scope', 'study', 'category', 'revision', 'bilara', 'sc_data'):
            with self.subTest(field=field):
                original = self.packet[field]
                self.packet[field] = 'wrong'
                self.write_inputs()
                result, out = self.run_export()
                self.assertEqual(result['outcome'], 'mixed_packet')
                self.assertFalse((out / 'editorial').exists())
                self.packet[field] = original

    def test_core_pin_is_checked_and_database_is_not_modified(self):
        with sqlite3.connect(self.core) as db:
            db.execute("UPDATE metadata SET value='wrong' WHERE key='commit'")
        before = self.core.read_bytes()
        result, out = self.run_export()
        self.assertEqual(result['outcome'], 'mixed_core')
        self.assertEqual(before, self.core.read_bytes())
        self.assertFalse((out / 'editorial').exists())

    def test_dependency_hash_is_verified_before_context_selection(self):
        self.row['dependencies']['source_uids'].append('mn9')
        self.write_inputs()
        result, _ = self.run_export()
        self.assertEqual(result['status'], 'invalid')
        self.assertIn('dependencies', ' '.join(result['diagnostics']))

    def test_section_fingerprint_is_verified_against_full_current_section(self):
        self.row['dependencies']['editorial'][0]['sections'][1]['fingerprint'] = 'f' * 64
        self.row['dependency_hash'] = work.digest(self.row['dependencies'])
        self.row['id'] = work.digest(['research-queue-snapshot-v2', self.row['task_key'], self.row['dependency_hash']])
        self.row['packet'] = 'tasks/' + self.row['id'] + '.json'
        self.packet.update(id=self.row['id'], dependency_hash=self.row['dependency_hash'])
        self.write_inputs()
        result, out = self.run_export()
        self.assertEqual(result['outcome'], 'stale_editorial')
        self.assertFalse((out / 'editorial').exists())

    def test_repeated_section_labels_use_original_fingerprints_and_occurrences(self):
        self.page.write_text(HTML.replace('<h2 id="other">Separate discussion</h2>', '<h2 id="other">Context</h2>'))
        self.git('add', '.')
        self.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Duplicate fixture label')
        self.head = self.git('rev-parse', 'HEAD').strip()
        self.refresh(selected_sections=Editorial(self.page.read_text()).sections)
        result, out = self.run_export()
        self.assertEqual(result['status'], 'prepared')
        sections = [json.loads((out / r['path']).read_text()) for r in result['editorial']]
        self.assertEqual([s['source_section_index'] for s in sections], [0, 1, 2])

    def test_register_without_precise_refs_needs_explicit_uid_from_full_scope(self):
        detail = dict(count=8, ids=[f'mn{n}' for n in range(1, 9)])
        self.refresh(category='register', refs=[], detail=detail)
        self.packet['scope'] = dict(total=8, sample=detail['ids'][:5])
        self.write_inputs()
        result, _ = self.run_export()
        self.assertEqual((result['status'], result['outcome']), ('report_only', 'source_selection_required'))
        self.assertFalse(result['sources'])
        result, _ = self.run_export(uids=['mn8'])
        self.assertEqual(result['selection']['selected_uids'], ['mn8'])
        self.assertEqual(result['selection']['basis'], 'explicit-uids')
        self.assertEqual(result['selection']['packet_scope']['total'], 8)
        self.assertFalse(result['selection']['task_scope_complete'])

    def test_source_limit_is_visible_and_explicit_requests_are_not_silently_truncated(self):
        self.refresh(refs=[f'mn{n}:1.1' for n in range(1, 7)])
        result, _ = self.run_export()
        self.assertEqual(len(result['sources']), 4)
        self.assertEqual(result['selection']['omitted_uids'], ['mn5', 'mn6'])
        self.assertEqual(result['selection']['packet_additional_addresses'], 3)
        result, _ = self.run_export(uids=[f'mn{n}' for n in range(1, 7)])
        self.assertEqual(result['outcome'], 'source_limit_exceeded')
        result, _ = self.run_export(uids=[f'mn{n}' for n in range(1, 7)], max_sources=6)
        self.assertEqual(len(result['sources']), 6)
        with self.assertRaises(work.WorkError):
            self.run_export(max_sources=9)

    def test_explicit_scope_includes_dependency_sources_but_never_free_text_instructions(self):
        self.saved()
        result, out = self.run_export()
        self.assertEqual(result['work_outcome'], 'paused')
        self.assertEqual(result['selection']['selected_uids'], ['mn1'])
        self.assertFalse(result['selection']['checkpoint_priority_inferred'])
        checkpoint = json.loads((out / 'checkpoint.json').read_text())
        self.assertIn('skip fixture MN 3', checkpoint['saved_checkpoint']['next_step'])
        self.assertNotIn('token', (out / 'checkpoint.json').read_text())
        self.assertIn(checkpoint['saved_checkpoint']['next_step'], (out / 'start.md').read_text())
        self.assertIn('[mn1](sources/01.json)', (out / 'start.md').read_text())
        result, _ = self.run_export(uids=['mn2'])
        self.assertEqual(result['outcome'], 'outside_task_scope')
        self.page.write_text(HTML.replace('Complete cell.',
            'Complete cell. <a href="https://suttacentral.net/mn2">Additional fixture source</a>'))
        self.git('add', '.')
        self.git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'Added source fixture')
        self.head = self.git('rev-parse', 'HEAD').strip()
        self.refresh()
        result, _ = self.run_export(uids=['mn2'])
        self.assertEqual(result['selection']['selected_uids'], ['mn2'])
        self.assertEqual(result['work_outcome'], 'revalidation_required')
        self.assertTrue(any('revalidation' in d for d in result['diagnostics']))

    def test_unknown_exact_packet_address_is_explicit_without_reconstructing_it(self):
        self.refresh(refs=['mn1:99.1'])
        result, _ = self.run_export()
        self.assertEqual(result['status'], 'prepared_with_limits')
        self.assertEqual(result['selection']['unresolved_packet_refs'], ['mn1:99.1'])
        self.assertEqual(result['sources'][0]['segments'], 3)

    def test_upstream_scope_and_missing_context_remain_distinct_from_stale_extraction(self):
        self.row['dependencies']['editorial'][0]['reasons'] = ['Fixture scope remains unresolved']
        self.row['dependencies']['missing_evidence_profile'] = 'concept/example'
        self.row['dependency_hash'] = work.digest(self.row['dependencies'])
        self.row['id'] = work.digest(['research-queue-snapshot-v2', self.row['task_key'], self.row['dependency_hash']])
        self.row['packet'] = 'tasks/' + self.row['id'] + '.json'
        self.packet.update(id=self.row['id'], dependency_hash=self.row['dependency_hash'])
        self.write_inputs()
        result, out = self.run_export()
        self.assertEqual(result['status'], 'prepared_with_limits')
        self.assertEqual(result['upstream_missing']['missing_evidence_profile'], 'concept/example')
        self.assertEqual(result['dependency_context'][0]['reasons'], ['Fixture scope remains unresolved'])
        self.assertIn('Fixture scope remains unresolved', (out / 'start.md').read_text())
        self.refresh(selected_sections=[])
        result, _ = self.run_export()
        self.assertEqual((result['status'], result['outcome']), ('report_only', 'upstream_context_unavailable'))
        self.assertFalse(result['context_prepared'])

    def test_external_witness_and_old_edition_are_not_filled_in(self):
        result, out = self.run_export(uids=['ma1'])
        self.assertEqual(result['outcome'], 'source_unavailable')
        self.assertEqual(result['selection']['unavailable'][0]['url'], 'https://suttacentral.net/ma1')
        packet = json.loads((out / 'packet.json').read_text())
        self.assertTrue(packet['prior_work'][0]['edition_check'])
        self.assertEqual(packet['prior_work'][0]['bilara'], 'e' * 40)

    def test_blocked_and_owned_tasks_produce_only_a_distinct_report(self):
        for status in ('blocked', 'owned'):
            with self.subTest(status=status):
                self.state.write_bytes(context.encoded(work.initial_state()))
                self.saved(status)
                result, out = self.run_export()
                self.assertEqual(result['status'], 'report_only')
                self.assertEqual(result['outcome'], 'owned_elsewhere' if status == 'owned' else 'blocked')
                self.assertFalse((out / 'sources').exists())
                self.assertTrue((out / 'checkpoint.json').exists())

    def test_changed_dependencies_do_not_override_an_active_owners_wait_instruction(self):
        self.saved('owned')
        self.row['dependencies']['marker'] = 'Changed fixture dependency'
        self.row['dependency_hash'] = work.digest(self.row['dependencies'])
        self.row['id'] = work.digest(['research-queue-snapshot-v2', self.row['task_key'], self.row['dependency_hash']])
        self.row['packet'] = 'tasks/' + self.row['id'] + '.json'
        self.packet.update(id=self.row['id'], dependency_hash=self.row['dependency_hash'])
        self.write_inputs()
        result, out = self.run_export()
        self.assertEqual((result['status'], result['work_outcome']), ('report_only', 'revalidation_required'))
        checkpoint = json.loads((out / 'checkpoint.json').read_text())
        self.assertEqual(checkpoint['current_selection']['operation'], 'wait')
        self.assertFalse((out / 'sources').exists())

    def test_traversal_symlinks_overlap_and_existing_output_are_rejected(self):
        for output in (self.repo / 'report', self.inputs, self.root):
            with self.subTest(output=output), self.assertRaises(work.WorkError):
                self.run_export(out=output)
        with self.assertRaises(work.WorkError):
            self.run_export(queue='../inputs/queue.json')
        link = self.root / 'linked-input'
        link.symlink_to(self.inputs, target_is_directory=True)
        with self.assertRaises(work.WorkError):
            self.run_export(core=link / 'core.sqlite')
        result, out = self.run_export()
        before = (out / 'manifest.json').read_bytes()
        with self.assertRaises(work.WorkError):
            self.run_export(out=out)
        self.assertEqual(before, (out / 'manifest.json').read_bytes())

    def test_packet_and_editorial_traversal_cannot_escape_inputs(self):
        self.row['packet'] = '../other.json'
        self.queue_path.write_bytes(context.encoded(self.queue))
        result, _ = self.run_export()
        self.assertEqual(result['status'], 'invalid')
        self.refresh()
        self.row['dependencies']['editorial'][0]['sections'][0]['page'] = '../secret.html'
        self.row['dependency_hash'] = work.digest(self.row['dependencies'])
        self.row['id'] = work.digest(['research-queue-snapshot-v2', self.row['task_key'], self.row['dependency_hash']])
        self.row['packet'] = 'tasks/' + self.row['id'] + '.json'
        self.packet.update(id=self.row['id'], dependency_hash=self.row['dependency_hash'])
        self.write_inputs()
        result, out = self.run_export()
        self.assertEqual(result['status'], 'invalid')
        self.assertFalse((out / 'editorial').exists())

    def test_inputs_and_work_state_are_byte_identical_after_preparation(self):
        self.saved()
        paths = [self.queue_path, self.packet_path, self.state, self.page, self.core]
        before = {p: p.read_bytes() for p in paths}
        git_before = self.git('status', '--porcelain')
        result, _ = self.run_export()
        self.assertEqual(result['status'], 'prepared')
        self.assertEqual(before, {p: p.read_bytes() for p in paths})
        self.assertEqual(git_before, self.git('status', '--porcelain'))
        self.assertFalse(Path(str(self.core) + '-journal').exists())

    def test_relative_inputs_resolve_against_repo_and_cli_exit_distinguishes_data_outcomes(self):
        # Existing artifact directory names are already allowed by the work revision guard.
        destination = self.repo / 'research-queue'
        destination.mkdir()
        (destination / 'index.json').write_bytes(self.queue_path.read_bytes())
        stdout, stderr = io.StringIO(), io.StringIO()
        args = ['--repo', str(self.repo), '--queue', 'research-queue/index.json',
                '--packets', str(self.packets), '--core', str(self.core), '--out', str(self.output())]
        with redirect_stdout(stdout), redirect_stderr(stderr):
            self.assertEqual(context.main(args + ['--study', 'concept/missing']), 0)
        self.assertEqual(json.loads(stdout.getvalue())['outcome'], 'no_matching_queue_items')
        args[-1] = str(self.output())
        self.packet['revision'] = 'wrong'
        self.write_inputs()
        with redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            self.assertEqual(context.main(args), 2)

    def test_atomic_publication_does_not_leave_partial_directory_on_failure(self):
        out = self.output()
        with patch.object(context.os, 'rename', side_effect=OSError('Fixture publication failure')):
            with self.assertRaises(OSError):
                self.run_export(out=out)
        self.assertFalse(out.exists())
        self.assertEqual(list(self.root.glob('.' + out.name + '-*')), [])

    def test_input_change_before_publication_discards_all_context_files(self):
        original = context.source_context
        def changed(*args, **kwargs):
            original(*args, **kwargs)
            self.packet_path.write_text(self.packet_path.read_text() + ' ')
        with patch.object(context, 'source_context', side_effect=changed):
            result, out = self.run_export()
        self.assertEqual(result['outcome'], 'changed_input')
        self.assertFalse((out / 'sources').exists())
        self.assertFalse((out / 'editorial').exists())


class PreviewTests(unittest.TestCase):
    def test_exact_groups_scope_and_escape(self):
        manifest=dict(selected=dict(study='concept/sanna',category='register'),
                      queue_revision='a'*40,bilara='b'*40,selection={'precise_packet_refs':['mn1:1']},
                      sources=[dict(path='sources/01.json')],diagnostics=[])
        segments=[dict(ref='mn1:'+str(i), heading=i==0, original=t,
                       url='https://suttacentral.net/mn1/pli/ms#'+str(i))
                  for i,t in enumerate(['saññā','saññā<x>','saññā<x>','Saññā<x>','other','saññ'+'a'*4000])]
        files={'sources/01.json':context.encoded(dict(segments=segments))}
        context.register_preview(files, manifest)
        packet=json.loads(files['register-candidates.json'])
        self.assertEqual((packet['matched'],packet['omitted'],len(packet['groups'])),(4,1,2))
        self.assertEqual([x['packet_locator'] for x in packet['groups'][0]['attestations']],[True,False])
        self.assertNotIn(b'<x>',files['register-preview.html'])
        self.assertIn(b'&lt;x&gt;',files['register-preview.html'])
        manifest['selected']['study']='concept/other'
        untouched={}
        context.register_preview(untouched,manifest)
        self.assertFalse(untouched)


class SelectionTests(unittest.TestCase):
    def test_explicit_scope_and_stale_selection(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp).resolve()
            (root/'scripts').mkdir()
            path=root/'scripts/research-context-selection.json'
            row=dict(study='concept/sanna',category='register',task_key='a'*64,
                     detail=dict(ids=['sn8.4','sn11.9']),dependencies={})
            checkpoint=dict(next_step='A fixed checkpoint')
            hint=dict(task_key=row['task_key'],next_step_digest=work.digest(checkpoint['next_step']),
                      uids=['sn8.4','sn11.9'])
            packet=dict(passages=[dict(ref='mn1:1.1')])
            def select(**options):
                args=dict(root=root,row=row,packet=packet,checkpoint=checkpoint,uids=[],
                          seen={},manifest=dict(diagnostics=[]),maximum=4)
                return context.planned_selection(**(args|options))
            self.assertEqual(select()['candidate_uids'],['mn1'])
            path.write_bytes(context.encoded(hint))
            self.assertEqual(select()['candidate_uids'],hint['uids'])
            self.assertEqual(select()['basis'],'checkpoint-bound-uids')
            self.assertEqual(select(uids=['sn11.9'])['candidate_uids'],['sn11.9'])
            self.assertEqual(select(maximum=1)['candidate_uids'],['mn1'])
            self.assertEqual(select(checkpoint=dict(next_step='changed'))['candidate_uids'],['mn1'])
            self.assertEqual(select(row=dict(row,task_key='b'*64))['candidate_uids'],['mn1'])
            for ids in (['mn99'],['sn8.4','sn8.4'],['../bad'],[],['sn8.4',None]):
                path.write_bytes(context.encoded(dict(hint,uids=ids)))
                self.assertEqual(select()['candidate_uids'],['mn1'])


if __name__ == '__main__':
    unittest.main()
