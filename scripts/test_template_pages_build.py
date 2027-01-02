"""Offline checks for acknowledging Pages builds without following receipt URLs."""
from contextlib import ExitStack, redirect_stderr, redirect_stdout
import io
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

import request_template_pages_build as pages


REPOSITORY = "earlybuddhismstudies/earlybuddhismstudies.github.io"
COMMIT = "a" * 40
REPO_DATA = {"default_branch": "main"}
SITE = {"build_type": "legacy", "source": {"branch": "main", "path": "/"}}
HEAD = {"object": {"sha": COMMIT}}


class TemplatePagesBuild(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.sequence = 0

    def invoke(self, responses, *, mode="request", repository=REPOSITORY, validator=None):
        self.sequence += 1
        output = Path(self.directory.name) / f"receipt-{self.sequence}.json"
        argv = ["pages-helper", mode, "--repository", repository, "--output", str(output)]
        if mode == "request":
            argv += ["--commit", COMMIT]
        stdout, stderr, error = io.StringIO(), io.StringIO(), None
        with ExitStack() as stack:
            stack.enter_context(patch.dict(os.environ, {"GH_TOKEN": "offline-test-token"}))
            stack.enter_context(patch.object(sys, "argv", argv))
            mocked = stack.enter_context(patch.object(pages, "api", side_effect=responses))
            stack.enter_context(redirect_stdout(stdout))
            stack.enter_context(redirect_stderr(stderr))
            if validator:
                stack.enter_context(patch.object(pages, "validate_request",
                                                side_effect=lambda response: validator(response, output)))
            try:
                pages.main()
            except SystemExit as exc:
                error = str(exc)
        record = json.loads(output.read_text()) if output.exists() else None
        return record, mocked, stdout.getvalue(), error

    def test_receipt_urls_are_optional_opaque_metadata(self):
        variants = [
            {}, {"url": None},
            {"url": "https://api.github.com/repositories/123/pages/builds/latest"},
            {"url": "https://another.invalid/never-follow-this"},
        ]
        for metadata in variants:
            with self.subTest(metadata=metadata):
                response = {"status": "queued", "extra": {"receipt": 7}, **metadata}
                record, mocked, diagnostic, error = self.invoke([REPO_DATA, SITE, HEAD, response])
                self.assertIsNone(error)
                self.assertEqual(record["status"], "accepted")
                self.assertTrue(record["request_accepted"])
                self.assertTrue(record["request_http_success"])
                self.assertFalse(record["deployment_verified"])
                self.assertEqual(record["build_receipt"], response)
                self.assertEqual(record["build_url"], metadata.get("url"))
                self.assertEqual(mocked.call_count, 4)
                mocked.assert_called_with(REPOSITORY, "/pages/builds", method="POST")
                line = json.loads(diagnostic.splitlines()[0])
                self.assertEqual(line["status"], "queued")
                self.assertEqual(line["url"], metadata.get("url"))

    def test_all_acknowledged_statuses_are_accepted(self):
        for status in ("queued", "building", "built"):
            with self.subTest(status=status):
                record, _, _, error = self.invoke(
                    [REPO_DATA, SITE, HEAD, {"status": status, "error": {"message": None}}])
                self.assertIsNone(error)
                self.assertEqual(record["status"], "accepted")
                self.assertFalse(record["deployment_verified"])

    def test_invalid_status_keeps_complete_receipt(self):
        for status in ("errored", None, ["queued"]):
            with self.subTest(status=status):
                response = {"status": status, "url": "opaque-value", "detail": {"id": 99}}
                record, mocked, diagnostic, error = self.invoke([REPO_DATA, SITE, HEAD, response])
                self.assertIsNotNone(error)
                self.assertEqual(record["build_receipt"], response)
                self.assertTrue(record["request_attempted"])
                self.assertTrue(record["request_http_success"])
                self.assertFalse(record["request_accepted"])
                self.assertIn("before retrying", record["retry_note"])
                self.assertEqual(json.loads(diagnostic.splitlines()[0])["status"], status)
                self.assertEqual(mocked.call_count, 4)

    def test_errors_are_not_accepted(self):
        for error_value in ({"message": "Build failed"}, "invalid error", [], False):
            with self.subTest(error=error_value):
                response = {"status": "queued", "error": error_value}
                record, _, _, error = self.invoke([REPO_DATA, SITE, HEAD, response])
                self.assertIsNotNone(error)
                self.assertFalse(record["request_accepted"])
                self.assertEqual(record["build_receipt"], response)

    def test_receipt_is_on_disk_before_validation(self):
        response = {"status": "queued", "url": "opaque", "additional": [1, 2]}

        def reject_after_inspection(value, path):
            saved = json.loads(path.read_text())
            self.assertEqual(saved["build_receipt"], response)
            self.assertEqual(value, response)
            self.assertEqual(saved["status"], "response-received")
            self.assertTrue(saved["request_http_success"])
            raise ValueError("Offline validation failure")

        record, _, _, error = self.invoke([REPO_DATA, SITE, HEAD, response], validator=reject_after_inspection)
        self.assertEqual(error, "Offline validation failure")
        self.assertEqual(record["build_receipt"], response)
        self.assertEqual(record["status"], "error")

    def test_invalid_sources_never_request_a_build(self):
        sources = [
            ({"default_branch": "other"}, SITE),
            (REPO_DATA, {"build_type": "unknown", "source": SITE["source"]}),
            (REPO_DATA, {"build_type": "legacy", "source": {"branch": "other", "path": "/"}}),
            (REPO_DATA, {"build_type": "legacy", "source": {"branch": "main", "path": "/docs"}}),
        ]
        for repository_data, site in sources:
            with self.subTest(repository=repository_data, site=site):
                record, mocked, _, error = self.invoke([repository_data, site])
                self.assertIsNotNone(error)
                self.assertFalse(record["request_attempted"])
                self.assertEqual(mocked.call_count, 2)

    def test_workflow_dispatch_does_not_require_exact_head(self):
        record, mocked, _, error = self.invoke([REPO_DATA, {"build_type": "workflow"}, {}])
        self.assertIsNone(error)
        self.assertTrue(record["request_accepted"])
        self.assertFalse(record["deployment_verified"])
        self.assertEqual(record["build_status"], "dispatched")
        mocked.assert_called_with(REPOSITORY, "/actions/workflows/ebs-pages-publication.yml/dispatches",
                                  method="POST", fields={"ref": "main"})

    def test_workflow_preflight_has_no_post(self):
        record, mocked, _, error = self.invoke([REPO_DATA, {"build_type": "workflow"}], mode="check")
        self.assertIsNone(error)
        self.assertEqual(record["status"], "source-checked")
        self.assertEqual(mocked.call_count, 2)

    def test_advanced_head_never_requests_a_build(self):
        record, mocked, _, error = self.invoke([REPO_DATA, SITE, {"object": {"sha": "b" * 40}}])
        self.assertIn("advanced", error)
        self.assertFalse(record["request_attempted"])
        self.assertEqual(mocked.call_count, 3)

    def test_preflight_has_no_post(self):
        record, mocked, _, error = self.invoke([REPO_DATA, SITE], mode="check")
        self.assertIsNone(error)
        self.assertEqual(record["status"], "source-checked")
        self.assertFalse(record["request_attempted"])
        self.assertEqual(mocked.call_count, 2)

    def test_failed_api_request_is_recorded_without_retry(self):
        record, mocked, _, error = self.invoke([REPO_DATA, SITE, HEAD, RuntimeError("Request failed")])
        self.assertEqual(error, "Request failed")
        self.assertTrue(record["request_attempted"])
        self.assertIsNone(record["request_http_success"])
        self.assertFalse(record["request_accepted"])
        self.assertEqual(mocked.call_count, 4)

    def test_invalid_repository_is_rejected_before_api_access(self):
        record, mocked, _, error = self.invoke([], repository="owner/repo/extra")
        self.assertIsNotNone(error)
        self.assertIsNone(record)
        mocked.assert_not_called()

    def test_api_uses_only_the_fixed_requested_endpoint(self):
        response = {"status": "queued", "url": "https://another.invalid/metadata"}
        success = subprocess.CompletedProcess([], 0, stdout=json.dumps(response), stderr="")
        with patch.object(pages.subprocess, "run", return_value=success) as mocked:
            self.assertEqual(pages.api(REPOSITORY, "/pages/builds", method="POST"), response)
        command = mocked.call_args.args[0]
        self.assertEqual(command[-1], "repos/" + REPOSITORY + "/pages/builds")
        self.assertEqual(command[command.index("--method") + 1], "POST")
        self.assertNotIn(response["url"], command)


if __name__ == "__main__":
    unittest.main()
