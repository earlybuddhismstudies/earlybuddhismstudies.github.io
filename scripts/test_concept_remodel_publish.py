"""Exercise the bounded staging helper in isolated local Git repositories."""
from __future__ import annotations

import copy
from contextlib import redirect_stderr, redirect_stdout
import io
import json
from pathlib import Path
from unittest.mock import patch
import unittest

import concept_remodel_publish as publisher
from test_concept_remodel import PAGE, RECIPE, RECEIPTS, RemodelFixture


class ConceptRemodelPublicationTests(RemodelFixture):
    def setUp(self):
        super().setUp()
        self.write('.gitignore', 'ignored-preview/\n')
        self.write('README.md', 'Synthetic publication repository.\n')
        self.request()
        publisher.git(self.root, 'init', '--quiet')
        publisher.git(self.root, 'config', 'user.email', 'fixture@example.invalid')
        publisher.git(self.root, 'config', 'user.name', 'Synthetic fixture')
        publisher.git(self.root, 'add', '--all')
        publisher.git(self.root, 'commit', '--quiet', '-m', 'Synthetic source fixture')
        self.revision = publisher.git(self.root, 'rev-parse', 'HEAD').decode().strip()
        self.report = self.execute('apply')
        self.assertEqual(self.report['errors'], [], self.report)
        self.digest = self.report['plan_sha256']

    def stage(self, report=None, expected=None):
        return publisher.stage_changes(self.root, report or self.report, self.revision, expected or self.digest)

    def assert_rejected(self, report=None, expected=None, text=None):
        with self.assertRaises(ValueError) as caught:
            self.stage(report, expected)
        if text:
            self.assertIn(text.lower(), str(caught.exception).lower())
        return caught.exception

    def refresh_manifest(self, report):
        for change in report['changes']:
            path = self.root / change['path']
            if path.is_file():
                change['after_sha256'] = publisher.sha256(path.read_bytes())
        report['changed_paths'] = [row['path'] for row in report['changes']]
        report['summary']['changed_files'] = len(report['changes'])
        report['plan_sha256'] = publisher.change_digest(report['changes'])
        report['plan_digest'] = report['plan_sha256']
        return report['plan_sha256']

    def test_exact_patch_stages_without_a_commit(self):
        result = self.stage()
        self.assertTrue(result['staged'])
        self.assertEqual(result['changed_pages'], [PAGE])
        self.assertEqual(set(result['paths']), {PAGE, RECEIPTS, 'assets/search-references.json'})
        self.assertEqual(publisher.git(self.root, 'rev-parse', 'HEAD').decode().strip(), self.revision)
        self.assertEqual(publisher.git(self.root, 'rev-list', '--count', 'HEAD').strip(), b'1')
        self.assertEqual(publisher.dirty_paths(self.root), set())
        staged = {path.decode() for path in publisher.git(self.root, 'diff', '--cached', '--name-only', '-z').split(b'\0') if path}
        self.assertEqual(staged, set(result['paths']))

    def test_manifest_digest_must_match_successful_audit(self):
        self.assert_rejected(expected='0' * 64, text='audit')
        report = copy.deepcopy(self.report)
        report['plan_sha256'] = '0' * 64
        self.assert_rejected(report, text='manifest')

    def test_stage_api_requires_the_external_audit_hash(self):
        for missing in (None, '', 'not-a-digest'):
            with self.subTest(hash=missing), self.assertRaisesRegex(ValueError, 'audit'):
                publisher.stage_changes(self.root, self.report, self.revision, missing)

    def test_before_and_after_hashes_cannot_be_forged(self):
        for field in ('before_sha256', 'after_sha256'):
            with self.subTest(field=field):
                report = copy.deepcopy(self.report)
                report['changes'][0][field] = '0' * 64
                report['plan_sha256'] = publisher.change_digest(report['changes'])
                self.assert_rejected(report, report['plan_sha256'], text='hash')

    def test_report_counts_and_applied_rows_must_agree(self):
        for mutate in (
            lambda report: report['summary'].__setitem__('changed_pages', 2),
            lambda report: report.__setitem__('changed_pages', []),
            lambda report: report['requests'][0].__setitem__('status', 'ready'),
            lambda report: report['requests'][0].__setitem__('input_sha256', '0' * 64),
            lambda report: report.__setitem__('applied', False),
            lambda report: report.__setitem__('errors', ['Unresolved fixture error']),
        ):
            with self.subTest(mutation=mutate):
                report = copy.deepcopy(self.report)
                mutate(report)
                self.assert_rejected(report)

    def test_recipe_change_after_application_is_not_accepted(self):
        path = self.root / RECIPE
        recipe = json.loads(path.read_text())
        recipe['approval']['reviewed'] = '2026-12-24'
        path.write_text(json.dumps(recipe))
        self.assert_rejected(text='input')

    def test_different_recipe_page_is_not_accepted_even_when_indexed(self):
        report = copy.deepcopy(self.report)
        report['requests'][0]['page'] = 'study/other/index.html'
        report['changed_pages'] = ['study/other/index.html']
        self.assert_rejected(report, text='indexed')

    def test_indexed_existing_page_still_requires_exact_recipe_identity(self):
        report = copy.deepcopy(self.report)
        report['requests'][0]['id'] = 'unreviewed-change'
        self.assert_rejected(report, text='identity')

    def test_unrelated_tracked_file_cannot_join_a_valid_manifest(self):
        self.write('README.md', 'An unrelated change.\n')
        report = copy.deepcopy(self.report)
        report['changes'].append({
            'path': 'README.md',
            'before_sha256': publisher.sha256(publisher.head_blob(self.root, 'README.md')),
            'after_sha256': publisher.sha256((self.root / 'README.md').read_bytes()),
        })
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest, text='out-of-scope')

    def test_new_page_cannot_be_adopted_as_existing_output(self):
        self.write('study/extra/index.html', '<p>A new page must use its own owner.</p>')
        report = copy.deepcopy(self.report)
        report['changes'].append({'path': 'study/extra/index.html', 'before_sha256': None,
                                  'after_sha256': publisher.sha256((self.root / 'study/extra/index.html').read_bytes())})
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest)

    def test_receipt_only_patch_cannot_stage(self):
        report = copy.deepcopy(self.report)
        report['requests'] = []
        report['changed_pages'] = []
        report['changes'] = [row for row in report['changes'] if row['path'] == RECEIPTS]
        report['summary'].update(total=0, ready=0, changed=0, changed_pages=0)
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest, text='actual remodeled pages')

    def test_missing_receipt_cannot_stage(self):
        report = copy.deepcopy(self.report)
        report['changes'] = [row for row in report['changes'] if row['path'] != RECEIPTS]
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest, text='receipts')

    def test_receipt_cannot_report_unrelated_output_or_add_another_identity(self):
        original = (self.root / RECEIPTS).read_text()
        for kind in ('output', 'extra'):
            with self.subTest(kind=kind):
                receipts = json.loads(original)
                if kind == 'output':
                    receipts['requests']['remodel-fixture']['output_sha256'] = '0' * 64
                else:
                    receipts['requests']['unrelated'] = copy.deepcopy(receipts['requests']['remodel-fixture'])
                self.write(RECEIPTS, json.dumps(receipts))
                report = copy.deepcopy(self.report)
                digest = self.refresh_manifest(report)
                self.assert_rejected(report, digest, text='receipt')
        self.write(RECEIPTS, original)

    def test_unlisted_output_including_ignored_untracked_file_blocks_staging(self):
        for relative in ('unexpected.txt', 'ignored-preview/preview.html'):
            with self.subTest(path=relative):
                target = self.write(relative, 'Unreported output.')
                self.assert_rejected(text='changed/new')
                target.unlink()

    def test_unlisted_source_index_change_blocks_staging(self):
        report = copy.deepcopy(self.report)
        report['changes'] = [row for row in report['changes'] if row['path'] != 'assets/search-references.json']
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest, text='changed/new')

    def test_dirty_staging_index_is_never_overwritten(self):
        self.write('README.md', 'A staged editorial change.\n')
        publisher.git(self.root, 'add', '--', 'README.md')
        before = publisher.git(self.root, 'diff', '--cached', '--binary')
        self.assert_rejected(text='index')
        self.assertEqual(publisher.git(self.root, 'diff', '--cached', '--binary'), before)

    def test_changed_head_is_rejected(self):
        publisher.git(self.root, 'commit', '--allow-empty', '--quiet', '-m', 'Concurrent fixture commit')
        self.assert_rejected(text='revision')

    def test_subdirectory_cannot_substitute_for_checkout_root(self):
        with self.assertRaisesRegex(ValueError, 'exact Git checkout root'):
            publisher.stage_changes(self.root / 'study', self.report, self.revision, self.digest)

    def test_symlink_and_executable_outputs_are_blocked(self):
        target = self.root / PAGE
        original = target.read_bytes()
        external = self.base / 'source.html'
        external.write_bytes(original)
        target.unlink()
        target.symlink_to(external)
        self.assert_rejected(text='symbolic link')
        target.unlink()
        target.write_bytes(original)
        target.chmod(0o755)
        self.assert_rejected(text='executable')

    def test_traversal_output_is_out_of_scope(self):
        report = copy.deepcopy(self.report)
        report['changes'][0]['path'] = '../outside.html'
        digest = self.refresh_manifest(report)
        self.assert_rejected(report, digest, text='out-of-scope')

    def test_file_tampering_after_render_is_rejected(self):
        self.write(PAGE, (self.root / PAGE).read_text() + '<!-- concurrent edit -->')
        self.assert_rejected(text='after hash')

    def test_concurrent_head_change_during_staging_is_detected(self):
        real_git = publisher.git

        def concurrent(root, *arguments):
            result = real_git(root, *arguments)
            if arguments[0] == 'add':
                commit = real_git(root, 'commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'Concurrent source commit').decode().strip()
                real_git(root, 'update-ref', 'HEAD', commit, self.revision)
            return result

        with patch.object(publisher, 'git', side_effect=concurrent):
            self.assert_rejected(text='revision changed during staging')

    def test_concurrent_file_change_during_staging_is_detected(self):
        real_git = publisher.git

        def concurrent(root, *arguments):
            result = real_git(root, *arguments)
            if arguments[0] == 'add':
                self.write(PAGE, (self.root / PAGE).read_text() + '<!-- concurrent write -->')
            return result

        with patch.object(publisher, 'git', side_effect=concurrent):
            self.assert_rejected(text='working tree changed')

    def test_concurrent_index_replacement_during_staging_is_detected(self):
        real_git = publisher.git

        def concurrent(root, *arguments):
            result = real_git(root, *arguments)
            if arguments[0] == 'add':
                self.write(PAGE, (self.root / PAGE).read_text() + '<!-- index tampering -->')
                real_git(root, 'add', '--', PAGE)
            return result

        with patch.object(publisher, 'git', side_effect=concurrent):
            self.assert_rejected(text='staged file changed')

    def test_stage_cli_writes_an_external_receipt(self):
        report_path = self.out / 'publish-report.json'
        report_path.write_text(json.dumps(self.report))
        receipt_path = self.out / 'stage-receipt.json'
        with redirect_stdout(io.StringIO()):
            code = publisher.main(['stage', '--root', str(self.root), '--report', str(report_path),
                                   '--expected-revision', self.revision, '--expected-plan-sha256', self.digest,
                                   '--output', str(receipt_path)])
        self.assertEqual(code, 0)
        receipt = json.loads(receipt_path.read_text())
        self.assertTrue(receipt['staged'])
        self.assertEqual(receipt['plan_sha256'], self.digest)

    def test_cli_rejects_receipt_in_repository_before_staging(self):
        report_path = self.out / 'publish-report.json'
        report_path.write_text(json.dumps(self.report))
        with redirect_stderr(io.StringIO()):
            code = publisher.main(['stage', '--root', str(self.root), '--report', str(report_path),
                                   '--expected-revision', self.revision, '--expected-plan-sha256', self.digest,
                                   '--output', str(self.root / 'stage-receipt.json')])
        self.assertEqual(code, 2)
        self.assertEqual(publisher.git(self.root, 'diff', '--cached', '--name-only'), b'')

    def test_preserved_noop_checks_successfully_but_cannot_stage(self):
        publisher.git(self.root, 'add', '--all')
        publisher.git(self.root, 'commit', '--quiet', '-m', 'Applied fixture arrangement')
        self.revision = publisher.git(self.root, 'rev-parse', 'HEAD').decode().strip()
        report = self.execute('apply')
        self.assertEqual(report['errors'], [])
        self.assertEqual(report['changes'], [])
        self.assertFalse(report['applied'])
        result = publisher.validate_changes(self.root, report, self.revision, report['plan_sha256'])
        self.assertFalse(result['changed'])
        self.assert_rejected(report, report['plan_sha256'], text='no approved remodeling changes')


if __name__ == '__main__':
    unittest.main()
