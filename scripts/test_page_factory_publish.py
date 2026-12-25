"""Offline publication checks using real temporary Git indexes and API fixtures."""
from __future__ import annotations

import copy
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import page_factory_publish as publish


class RepositoryCase(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "repo"
        self.root.mkdir()
        self.command("init", "-q", "-b", "main")
        self.command("config", "user.name", "Publication test")
        self.command("config", "user.email", "test@example.invalid")
        for path, content in {
            "README.md": "Existing unrelated content.\n",
            ".gitignore": "ignored-*\n",
            "texts/sutta-studies.html": "<main>Existing textual directory.</main>\n",
            "concepts.html": "<main>Existing concept directory.</main>\n",
            "thematic-studies.html": "<main>Existing thematic directory.</main>\n",
            "existing-theme.html": "<main>Existing research.</main>\n",
            "assets/white-lotus.js": "const existing = true;\n",
            "assets/search-references.json": "[]\n",
            "scripts/page-factory/created.json": '{"schema_version":1,"pages":{}}\n',
        }.items():
            target = self.root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(content)
        self.command("add", ".")
        self.command("commit", "-qm", "Initial test repository")
        self.revision = self.command("rev-parse", "HEAD").strip()

    def command(self, *args):
        return subprocess.check_output(["git", "-C", str(self.root), *args], text=True,
                                       stderr=subprocess.PIPE)

    def make_report(self, page="texts/mn999.html", family="textual"):
        outputs = {
            page: "<!doctype html><html lang=\"en\"><body>Renderer fixture.</body></html>\n",
            "texts/sutta-studies.html": "<main>Existing textual directory. New fixture link.</main>\n",
            "scripts/page-factory/created.json": '{"schema_version":1,"pages":{"fixture":{}}}\n',
        }
        changes = []
        for path, content in outputs.items():
            target = self.root / path
            target.parent.mkdir(parents=True, exist_ok=True)
            before = publish.sha256(target.read_bytes()) if target.exists() else None
            target.write_text(content)
            changes.append({"path": path, "before_sha256": before,
                            "after_sha256": publish.sha256(target.read_bytes())})
        return {"schema_version": 1, "revision": self.revision, "applied": True,
                "errors": [], "summary": {"blocked": 0, "changed_files": len(changes)},
                "requests": [{"family": family, "id": "fixture", "status": "created", "output": page}],
                "created_paths": [page], "changes": changes, "plan_digest": publish.change_digest(changes)}

    def refresh_manifest(self, report):
        report["summary"]["changed_files"] = len(report["changes"])
        report["plan_digest"] = publish.change_digest(report["changes"])


class PublicationPatchTests(RepositoryCase):
    def test_new_and_existing_files_are_verified_and_staged_together(self):
        report = self.make_report()
        result = publish.stage_changes(self.root, report, self.revision, report["plan_digest"])
        self.assertTrue(result["staged"])
        self.assertEqual(set(self.command("diff", "--cached", "--name-only").splitlines()),
                         set(row["path"] for row in report["changes"]))
        self.assertIn("texts/mn999.html", result["created_paths"])
        self.assertEqual(self.command("show", "HEAD:README.md"), "Existing unrelated content.\n")

    def test_empty_apply_is_a_valid_read_only_result(self):
        report = {"schema_version": 1, "revision": self.revision, "applied": True,
                  "errors": [], "summary": {"blocked": 0, "changed_files": 0},
                  "requests": [{"status": "draft", "blockers": ["Needs reviewed content"]}],
                  "created_paths": [], "changes": [], "plan_digest": publish.change_digest([])}
        self.assertFalse(publish.validate_changes(self.root, report, self.revision)["changed"])
        with self.assertRaisesRegex(ValueError, "no approved"):
            publish.stage_changes(self.root, report, self.revision, report["plan_digest"])

    def test_existing_study_cannot_be_replaced(self):
        report = self.make_report("existing-theme.html", "thematic")
        with self.assertRaisesRegex(ValueError, "replace an existing study"):
            publish.validate_changes(self.root, report, self.revision)

    def test_wrong_parent_and_unapplied_reports_fail(self):
        report = self.make_report()
        with self.assertRaisesRegex(ValueError, "audited revision"):
            publish.validate_changes(self.root, report, "f" * 40)
        report["applied"] = False
        with self.assertRaisesRegex(ValueError, "applied report"):
            publish.validate_changes(self.root, report, self.revision)

    def test_changed_file_after_audit_is_rejected(self):
        report = self.make_report()
        (self.root / "texts/mn999.html").write_text("Edited after the plan.\n")
        with self.assertRaisesRegex(ValueError, "After hash"):
            publish.validate_changes(self.root, report, self.revision)

    def test_wrong_before_hash_is_rejected(self):
        report = self.make_report()
        report["changes"][1]["before_sha256"] = "0" * 64
        self.refresh_manifest(report)
        with self.assertRaisesRegex(ValueError, "Before hash"):
            publish.validate_changes(self.root, report, self.revision)

    def test_audit_digest_and_manifest_digest_are_both_checked(self):
        report = self.make_report()
        with self.assertRaisesRegex(ValueError, "successful audit"):
            publish.validate_changes(self.root, report, self.revision, "0" * 64)
        report["plan_digest"] = "1" * 64
        with self.assertRaisesRegex(ValueError, "change manifest"):
            publish.validate_changes(self.root, report, self.revision)

    def test_unreported_new_and_ignored_files_are_not_hidden(self):
        report = self.make_report()
        for name in ("unreported.txt", "ignored-output.txt"):
            with self.subTest(name=name):
                target = self.root / name
                target.write_text("Unreported output")
                with self.assertRaisesRegex(ValueError, "Actual changed/new files"):
                    publish.validate_changes(self.root, report, self.revision)
                target.unlink()

    def test_out_of_scope_file_is_rejected_even_with_matching_hashes(self):
        report = self.make_report()
        target = self.root / "AGENTS.md"
        target.write_text("Unapproved instructions")
        report["changes"].append({"path": "AGENTS.md", "before_sha256": None,
                                  "after_sha256": publish.sha256(target.read_bytes())})
        self.refresh_manifest(report)
        with self.assertRaisesRegex(ValueError, "Out-of-scope"):
            publish.validate_changes(self.root, report, self.revision)

    def test_definition_profile_requires_a_matching_new_concept(self):
        report = self.make_report()
        target = self.root / "scripts/concept-definitions/unrelated.json"
        target.parent.mkdir(parents=True)
        target.write_text("{}\n")
        report["changes"].append({"path": "scripts/concept-definitions/unrelated.json",
                                  "before_sha256": None, "after_sha256": publish.sha256(target.read_bytes())})
        self.refresh_manifest(report)
        with self.assertRaisesRegex(ValueError, "Out-of-scope"):
            publish.validate_changes(self.root, report, self.revision)

    def test_duplicate_manifest_entry_is_rejected(self):
        report = self.make_report()
        report["changes"].append(copy.deepcopy(report["changes"][0]))
        self.refresh_manifest(report)
        with self.assertRaisesRegex(ValueError, "Repeated"):
            publish.validate_changes(self.root, report, self.revision)

    def test_shared_registry_cannot_masquerade_as_a_created_study(self):
        report = self.make_report()
        report["requests"][0] = {"status": "created", "output": "concepts.html", "family": None}
        report["created_paths"] = ["concepts.html"]
        with self.assertRaisesRegex(ValueError, "family"):
            publish.validate_changes(self.root, report, self.revision)

    def test_registry_only_patch_is_not_a_page_creation(self):
        report = self.make_report()
        report["requests"] = []
        report["created_paths"] = []
        report["changes"] = report["changes"][1:]
        (self.root / "texts/mn999.html").unlink()
        self.refresh_manifest(report)
        with self.assertRaisesRegex(ValueError, "Registry changes require"):
            publish.validate_changes(self.root, report, self.revision)

    def test_symlink_parent_is_rejected(self):
        report = self.make_report("study/example/index.html", "concept")
        original = self.root / "study/example/index.html"
        external = Path(self.temp.name) / "outside"
        external.mkdir()
        (external / "index.html").write_bytes(original.read_bytes())
        original.unlink()
        original.parent.rmdir()
        original.parent.symlink_to(external, target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "symbolic link"):
            publish.validate_changes(self.root, report, self.revision)

    def test_executable_page_is_rejected(self):
        report = self.make_report()
        (self.root / "texts/mn999.html").chmod(0o755)
        with self.assertRaisesRegex(ValueError, "executable"):
            publish.validate_changes(self.root, report, self.revision)

    def test_unrelated_staged_change_is_rejected(self):
        report = self.make_report()
        (self.root / "README.md").write_text("Unrelated staged edit")
        self.command("add", "README.md")
        with self.assertRaisesRegex(ValueError, "staging index"):
            publish.validate_changes(self.root, report, self.revision)

    def test_a_change_during_staging_is_detected_before_commit(self):
        report = self.make_report()
        original_git = publish.git

        def race(root, *args):
            if args[0] == "add":
                (self.root / "texts/mn999.html").write_text("Changed at staging time")
            return original_git(root, *args)

        with patch.object(publish, "git", side_effect=race):
            with self.assertRaisesRegex(ValueError, "staged file changed"):
                publish.stage_changes(self.root, report, self.revision, report["plan_digest"])

    def test_traversal_and_noncanonical_paths_fail(self):
        report = self.make_report()
        for name in ("../outside.html", "texts//mn999.html", "texts/../mn999.html", "/tmp/out.html", "texts\\mn999.html"):
            with self.subTest(name=name):
                changed = copy.deepcopy(report)
                changed["changes"][0]["path"] = name
                self.refresh_manifest(changed)
                with self.assertRaises(ValueError):
                    publish.validate_changes(self.root, changed, self.revision)


class QualityDispatchTests(RepositoryCase):
    def setUp(self):
        super().setUp()
        self.parent = self.revision
        (self.root / "README.md").write_text("Published child commit\n")
        self.command("add", "README.md")
        self.command("commit", "-qm", "Published fixture")
        self.commit = self.command("rev-parse", "HEAD").strip()
        self.receipt = Path(self.temp.name) / "receipt.json"
        self.head = (200, {"object": {"sha": self.commit}})
        self.workflow = (200, {"state": "active", "path": ".github/workflows/concept-quality.yml"})

    def invoke(self, responses, *, preflight=False):
        with patch.object(publish, "api", side_effect=responses) as api:
            error = None
            try:
                result = publish.request_quality(self.root, publish.REPOSITORY, self.commit, self.parent,
                                                 self.receipt, preflight=preflight)
            except (ValueError, RuntimeError) as exc:
                result, error = None, str(exc)
        saved = json.loads(self.receipt.read_text()) if self.receipt.exists() else None
        return result, saved, api, error

    def test_preflight_has_no_dispatch(self):
        result, saved, api, error = self.invoke([self.head, self.workflow], preflight=True)
        self.assertIsNone(error)
        self.assertEqual(result["status"], "source-checked")
        self.assertFalse(saved["request_attempted"])
        self.assertEqual(api.call_count, 2)

    def test_204_acknowledgement_is_not_research_completion(self):
        result, saved, api, error = self.invoke([self.head, self.workflow, self.head, (204, None), self.head])
        self.assertIsNone(error)
        self.assertTrue(saved["request_accepted"])
        self.assertFalse(saved["run_identified"])
        self.assertFalse(saved["research_run_verified"])
        self.assertTrue(result["head_still_matches"])
        post = api.call_args_list[3]
        self.assertEqual(post.args, (publish.REPOSITORY, "/actions/workflows/concept-quality.yml/dispatches"))
        self.assertEqual(post.kwargs, {"method": "POST", "payload": {"ref": "main", "inputs": {"review_base": self.parent}}})

    def test_200_acknowledgement_records_fixed_repository_run(self):
        response = {"workflow_run_id": 123,
                    "run_url": "https://api.github.com/repos/" + publish.REPOSITORY + "/actions/runs/123",
                    "html_url": "https://github.com/" + publish.REPOSITORY + "/actions/runs/123"}
        _, saved, _, error = self.invoke([self.head, self.workflow, self.head, (200, response), self.head])
        self.assertIsNone(error)
        self.assertTrue(saved["run_identified"])
        self.assertEqual(saved["workflow_run_id"], 123)
        self.assertEqual(saved["dispatch_receipt"], response)
        self.assertFalse(saved["research_run_verified"])

    def test_foreign_returned_url_is_preserved_but_never_followed_or_accepted(self):
        response = {"workflow_run_id": 123, "run_url": "https://another.invalid/run",
                    "html_url": "https://github.com/" + publish.REPOSITORY + "/actions/runs/123"}
        _, saved, api, error = self.invoke([self.head, self.workflow, self.head, (200, response)])
        self.assertIn("fixed repository", error)
        self.assertEqual(saved["dispatch_receipt"], response)
        self.assertTrue(saved["request_http_success"])
        self.assertFalse(saved["request_accepted"])
        self.assertIn("before retrying", saved["retry_note"])
        self.assertEqual(api.call_count, 4)

    def test_acknowledgement_is_saved_before_its_interpretation(self):
        def inspect_receipt(status, response):
            saved = json.loads(self.receipt.read_text())
            self.assertEqual(saved["status"], "response-received")
            self.assertEqual(saved["request_http_status"], status)
            self.assertEqual(saved["dispatch_receipt"], response)
            raise ValueError("Offline interpretation failure")

        with patch.object(publish, "validate_dispatch", side_effect=inspect_receipt):
            _, saved, api, error = self.invoke([self.head, self.workflow, self.head, (204, None)])
        self.assertEqual(error, "Offline interpretation failure")
        self.assertTrue(saved["request_http_success"])
        self.assertEqual(api.call_count, 4)

    def test_advanced_main_before_post_is_not_dispatched(self):
        advanced = (200, {"object": {"sha": "f" * 40}})
        for responses in ([advanced], [self.head, self.workflow, advanced]):
            with self.subTest(count=len(responses)):
                _, saved, api, error = self.invoke(responses)
                self.assertIn("advanced", error)
                self.assertFalse(saved["request_attempted"])
                self.assertEqual(api.call_count, len(responses))

    def test_disabled_workflow_is_not_dispatched(self):
        _, saved, api, error = self.invoke([self.head, (200, {"state": "disabled_manually", "path": ".github/workflows/concept-quality.yml"})])
        self.assertIn("disabled", error)
        self.assertFalse(saved["request_attempted"])
        self.assertEqual(api.call_count, 2)

    def test_advancement_after_acceptance_is_explicit(self):
        _, saved, _, error = self.invoke([self.head, self.workflow, self.head, (204, None),
                                          (200, {"object": {"sha": "e" * 40}})])
        self.assertIsNone(error)
        self.assertTrue(saved["request_accepted"])
        self.assertFalse(saved["head_still_matches"])
        self.assertEqual(saved["status"], "accepted-revision-unconfirmed")

    def test_ambiguous_network_failure_does_not_prompt_blind_retry(self):
        _, saved, api, error = self.invoke([self.head, self.workflow, self.head, RuntimeError("Network failure")])
        self.assertEqual(error, "Network failure")
        self.assertTrue(saved["request_attempted"])
        self.assertIsNone(saved["request_http_success"])
        self.assertIn("may already have succeeded", saved["retry_note"])
        self.assertEqual(api.call_count, 4)

    def test_followup_failure_preserves_successful_acknowledgement(self):
        _, saved, _, error = self.invoke([self.head, self.workflow, self.head, (204, None), RuntimeError("Follow-up failed")])
        self.assertEqual(error, "Follow-up failed")
        self.assertTrue(saved["request_accepted"])
        self.assertTrue(saved["request_http_success"])

    def test_wrong_parent_or_repository_fails_before_network(self):
        with patch.object(publish, "api") as api:
            for repository, parent in (("another/repository", self.parent), (publish.REPOSITORY, "a" * 40)):
                with self.subTest(repository=repository, parent=parent):
                    with self.assertRaises(ValueError):
                        publish.request_quality(self.root, repository, self.commit, parent, self.receipt)
            api.assert_not_called()

    def test_api_handles_empty_and_json_http_responses(self):
        for status, body, expected in ((204, "", None), (200, '{"id":12}', {"id": 12})):
            response = subprocess.CompletedProcess([], 0,
                                                   stdout=f"HTTP/2.0 {status} Response\r\ncontent-type: application/json\r\n\r\n{body}", stderr="")
            with self.subTest(status=status), patch.object(publish.subprocess, "run", return_value=response) as run:
                result = publish.api(publish.REPOSITORY, "/actions/workflows/concept-quality.yml/dispatches",
                                     method="POST", payload={"ref": "main"})
                self.assertEqual(result, (status, expected))
                self.assertEqual(json.loads(run.call_args.kwargs["input"]), {"ref": "main"})
                self.assertIn("repos/" + publish.REPOSITORY + "/actions/workflows/concept-quality.yml/dispatches",
                              run.call_args.args[0])


if __name__ == "__main__":
    unittest.main()
