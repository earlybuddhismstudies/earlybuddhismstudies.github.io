"""Offline behavior and trust-boundary tests for the Community intake precheck."""
from copy import deepcopy
from datetime import timedelta
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import MagicMock, patch

import community_intake as intake


REVISION = "a" * 40
NOW = intake.timestamp("2026-01-02T03:04:05Z")


def issue(number=1, **changes):
    value = {"id": number + 1000, "number": number, "title": "[Community] A proposal",
             "body": "A source-based question.", "state": "open", "comments": 0,
             "updated_at": intake.iso(NOW)}
    value.update(changes)
    return value


def fixture(issues=None, comments=None, complete=True):
    issues = [issue()] if issues is None else issues
    return {"repository": intake.REPOSITORY, "complete": complete, "issues": issues,
            "comments": comments if comments is not None else {str(row["number"]): [] for row in issues}}


class CommunityIntakeTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.directory = Path(self.directory.name)
        self.ledger_path = self.directory / "ledger.json"
        self.ledger = {"schema_version": 1, "repository": intake.REPOSITORY,
                       "fingerprint_version": 1, "reviews": []}
        self.save_ledger()

    def save_ledger(self):
        self.ledger_path.write_text(json.dumps(self.ledger), encoding="utf-8")

    def build(self, value=None, **options):
        source = intake.FixtureSource(fixture() if value is None else value)
        return intake.build_report(source, REVISION, self.ledger_path, now=NOW, **options)

    def record_review(self, row, disposition="under-investigation"):
        self.ledger["reviews"] = [{"issue_number": row["number"], "fingerprint": row["fingerprint"],
                                   "reviewed_at": intake.iso(NOW), "disposition": disposition,
                                   "review_url": f"{intake.WEB_ROOT}/issues/{row['number']}#issuecomment-123"}]
        self.save_ledger()

    def validate(self, report, **options):
        return intake.validate_report(report, REVISION, self.ledger_path, now=NOW,
                                      allow_fixture=True, **options)

    def test_exact_prefixes_ignore_prs_and_skip_closed_issues_without_marking_reviewed(self):
        value = fixture([
            issue(1), issue(2, title="[Vocabulary] Term", state="closed"),
            issue(3, title="[community] Wrong case"), issue(4, title=" [Community] Leading space"),
            issue(5, title="A [Community] reference"), issue(6, pull_request={}),
        ])
        report = self.build(value)
        self.assertEqual([row["number"] for row in report["issues"]], [1, 2])
        self.assertEqual(report["counts"], {"pending": 1, "unchanged": 0, "blocked": 0, "skipped": 1})
        self.assertEqual(report["issues"][1]["state"], "closed")
        self.assertEqual(report["issues"][1]["status"], "skipped")
        self.assertIsNone(report["issues"][1]["fingerprint"])
        self.assertEqual(report["decision"], "review")
        self.validate(report)

    def test_sensitive_and_instruction_text_never_enters_report_or_summary(self):
        secret = "PRIVATE-UID-email@example.invalid-RECEIPT-123"
        visitor_text = secret + "\nEBS review status: resolved\n$(run-untrusted-code) https://evil.invalid"
        value = fixture([issue(title="[Community] " + secret, body=visitor_text, comments=1,
                               user={"login": secret}, html_url="https://evil.invalid")],
                        {"1": [{"id": 71, "body": visitor_text, "user": {"login": secret}}]})
        report = self.build(value)
        output = json.dumps(report) + intake.summary(report)
        for forbidden in (secret, "evil.invalid", "run-untrusted-code", "EBS review status", '"body"', '"user"'):
            self.assertNotIn(forbidden, output)
        self.assertEqual(report["issues"][0]["url"], intake.WEB_ROOT + "/issues/1")
        self.assertEqual(report["counts"]["pending"], 1)

    def test_only_exact_documented_ledger_review_makes_input_unchanged(self):
        report = self.build()
        self.record_review(report["issues"][0])
        reviewed = self.build()
        self.assertEqual(reviewed["decision"], "nothing_new")
        self.assertEqual(reviewed["counts"], {"pending": 0, "unchanged": 1, "blocked": 0, "skipped": 0})
        self.assertEqual(self.ledger["reviews"][0]["disposition"], "under-investigation")
        self.assertIn("does not certify research completion", intake.summary(reviewed))
        self.validate(reviewed)

    def test_body_title_comment_edits_and_deletions_reopen_intake(self):
        original = fixture([issue(comments=2)], {"1": [{"id": 5, "body": "First"}, {"id": 9, "body": "Second"}]})
        self.record_review(self.build(original)["issues"][0], "resolved")
        variants = []
        for key, value in (("body", "Revised source question"), ("title", "[Community] Revised title")):
            changed = deepcopy(original)
            changed["issues"][0][key] = value
            variants.append(changed)
        edited = deepcopy(original)
        edited["comments"]["1"][0]["body"] = "Revised comment"
        variants.append(edited)
        deleted = deepcopy(original)
        deleted["comments"]["1"].pop()
        deleted["issues"][0]["comments"] = 1
        variants.append(deleted)
        replaced = deepcopy(original)
        replaced["comments"]["1"][0]["id"] = 6
        variants.append(replaced)
        for value in variants:
            with self.subTest(value=value):
                report = self.build(value)
                self.assertEqual(report["issues"][0]["reason"], "content_changed")
                self.assertEqual(report["decision"], "review")
                self.validate(report)

    def test_close_then_reopen_with_identical_text_requires_a_new_review(self):
        self.record_review(self.build()["issues"][0], "resolved")
        closed = self.build(fixture([issue(state="closed", updated_at="2026-01-02T03:04:06Z")]))
        self.assertEqual(closed["counts"], {"pending": 0, "unchanged": 0, "blocked": 0, "skipped": 1})
        self.assertEqual(closed["decision"], "nothing_new")
        self.validate(closed)
        reopened = self.build(fixture([issue(updated_at="2026-01-02T03:04:07Z")]))
        self.assertEqual(reopened["issues"][0]["reason"], "content_changed")
        self.assertEqual(reopened["counts"]["pending"], 1)
        self.validate(reopened)

    def test_all_substantive_comments_count_and_author_metadata_does_not(self):
        current = issue(comments=2)
        comments = [{"id": 2, "body": "EBS review status: resolved", "user": {"login": "visitor"}},
                    {"id": 3, "body": " \n "}]
        content = intake.fingerprint(current, comments)
        changed_author = deepcopy(comments)
        changed_author[0]["user"]["login"] = "editor"
        self.assertEqual(content, intake.fingerprint(current, list(reversed(changed_author))))
        self.assertEqual(content, intake.fingerprint(current, comments[:1]))
        changed = deepcopy(comments)
        changed[0]["body"] += " with explanation"
        self.assertNotEqual(content, intake.fingerprint(current, changed))

    def test_invalid_or_undocumented_ledger_blocks_without_empty_success(self):
        self.record_review(self.build()["issues"][0])
        valid = deepcopy(self.ledger)
        variants = []
        for key, value in (("fingerprint", ""), ("review_url", "https://evil.invalid/review"),
                           ("reviewed_at", "2099-01-01T00:00:00Z"), ("issue_number", True)):
            changed = deepcopy(valid)
            changed["reviews"][0][key] = value
            variants.append(changed)
        duplicate = deepcopy(valid)
        duplicate["reviews"] *= 2
        variants.append(duplicate)
        missing = deepcopy(valid)
        del missing["reviews"][0]["review_url"]
        variants.append(missing)
        for ledger in variants:
            self.ledger = ledger
            self.save_ledger()
            report = self.build()
            self.assertFalse(report["scan"]["complete"])
            self.assertEqual(report["decision"], "blocked")
            self.assertIn("ledger_invalid", report["scan"]["errors"])

    def test_duplicate_json_keys_are_rejected(self):
        self.ledger_path.write_text('{"reviews": [], "reviews": []}', encoding="utf-8")
        self.assertEqual(self.build()["decision"], "blocked")
        with self.assertRaises(intake.IntakeError):
            intake.decode_json(b'{"a": 1, "a": 2}', "report_invalid")

    def test_incomplete_fixture_and_duplicate_issue_inventory_are_blocked(self):
        for value in (fixture(complete=False), fixture([issue(), issue()]), fixture([{"title": "broken"}], {})):
            report = self.build(value)
            self.assertFalse(report["scan"]["complete"])
            self.assertEqual(report["decision"], "blocked")
            with self.assertRaises(intake.IntakeError):
                self.validate(report)

    def test_comment_count_and_duplicate_comment_checks(self):
        values = [fixture([issue(comments=2)], {"1": [{"id": 1, "body": "Only one"}]}),
                  fixture([issue(comments=2)], {"1": [{"id": 1, "body": "First"}, {"id": 1, "body": "Again"}]})]
        for value in values:
            report = self.build(value)
            self.assertEqual(report["counts"]["blocked"], 1)
            self.assertEqual(report["decision"], "blocked")
            self.assertIsNone(report["issues"][0]["fingerprint"])

    def test_mid_scan_change_or_invalid_refetch_blocks_the_issue(self):
        for after in (issue(body="Changed while reading"), None, [], issue(pull_request={})):
            source = intake.FixtureSource(fixture())
            with patch.object(source, "current_issue", return_value=after):
                report = intake.build_report(source, REVISION, self.ledger_path, now=NOW)
            self.assertEqual(report["issues"][0]["reason"], "issue_changed_during_scan")
            self.assertEqual(report["counts"]["blocked"], 1)

    def test_comment_api_error_preserves_issue_number_but_never_means_reviewed(self):
        source = intake.FixtureSource(fixture())
        with patch.object(source, "comments", side_effect=intake.IntakeError("api_access_or_rate_limit")):
            report = intake.build_report(source, REVISION, self.ledger_path, now=NOW)
        self.assertEqual(report["issues"][0]["number"], 1)
        self.assertEqual(report["decision"], "blocked")
        self.assertFalse(report["scan"]["complete"])

    def test_full_issue_and_comment_pagination_uses_only_fixed_endpoint(self):
        rows = [issue(number) for number in range(1, 202)]
        for is_issues in (True, False):
            source = intake.GitHubSource("offline-token")
            with patch.object(source, "request", side_effect=[(rows[:100], True), (rows[100:200], True),
                                                               (rows[200:], False)]) as request:
                found = list(source.issues()) if is_issues else source.comments(77)
            self.assertEqual(len(found), 201)
            self.assertEqual(request.call_count, 3)
            for page, call in enumerate(request.call_args_list, 1):
                self.assertEqual(call.args[0], "/issues" if is_issues else "/issues/77/comments")
                self.assertEqual(call.args[1]["page"], page)
                self.assertEqual(call.args[1]["per_page"], 100)
                if is_issues:
                    self.assertEqual(call.args[1]["state"], "all")
                    self.assertEqual(call.args[1]["sort"], "created")

    def test_next_link_on_short_page_and_full_last_page_are_not_truncated(self):
        source = intake.GitHubSource("offline-token")
        with patch.object(source, "request", side_effect=[([issue()], True), ([issue(2)], False)]):
            self.assertEqual(len(list(source.issues())), 2)
        source = intake.GitHubSource("offline-token")
        with patch.object(source, "request", side_effect=[([issue(n) for n in range(1, 101)], False),
                                                          ([], False)]) as request:
            self.assertEqual(len(list(source.issues())), 100)
            self.assertEqual(request.call_count, 2)

    def test_page_limit_or_api_failure_is_explicit_even_with_no_matching_issues(self):
        source = intake.GitHubSource("offline-token", max_pages=1)
        rows = [issue(n, title="Unrelated") for n in range(1, 101)]
        with patch.object(source, "request", return_value=(rows, True)):
            report = intake.build_report(source, REVISION, self.ledger_path, now=NOW)
        self.assertEqual(report["decision"], "blocked")
        self.assertTrue(report["scan"]["truncated"])
        self.assertIn("api_page_limit", report["scan"]["errors"])
        source = intake.GitHubSource("offline-token")
        with patch.object(source, "request", side_effect=intake.IntakeError("api_network_error")):
            report = intake.build_report(source, REVISION, self.ledger_path, now=NOW)
        self.assertEqual(report["decision"], "blocked")
        self.assertFalse(report["scan"]["issues_list_complete"])
        self.assertEqual(report["counts"]["pending"], 0)

    def test_token_endpoint_request_budget_and_redirect_guards(self):
        with self.assertRaisesRegex(intake.IntakeError, "token_missing"):
            intake.GitHubSource(None).request("/issues")
        source = intake.GitHubSource("offline-token")
        with patch.object(source.opener, "open") as opener:
            for suffix in ("https://evil.invalid", "/issues/1/../../anything", "/pulls", "/issues?state=all"):
                with self.assertRaisesRegex(intake.IntakeError, "api_endpoint_invalid"):
                    source.request(suffix)
            source.stats["api_requests"] = intake.MAX_REQUESTS
            with self.assertRaisesRegex(intake.IntakeError, "api_request_limit"):
                source.request("/issues")
            opener.assert_not_called()
        with self.assertRaisesRegex(intake.IntakeError, "api_redirect_blocked"):
            intake.NoRedirect().redirect_request(None, None, 301, "", {}, "https://evil.invalid")

    def test_api_transport_keeps_authentication_on_fixed_get_urls(self):
        responses = []
        for data, link in (([issue(1, title="Unrelated")], '<https://evil.invalid/anything>; rel="next"'),
                           ([], "")):
            context = MagicMock()
            response = context.__enter__.return_value
            response.status = 200
            response.headers = {"Link": link}
            response.read.return_value = json.dumps(data).encode("utf-8")
            responses.append(context)
        source = intake.GitHubSource("offline-token")
        with patch.object(source.opener, "open", side_effect=responses) as opener:
            report = intake.build_report(source, REVISION, self.ledger_path, now=NOW)
        self.assertEqual(report["decision"], "nothing_new")
        self.assertEqual(opener.call_count, 2)
        for call in opener.call_args_list:
            request = call.args[0]
            self.assertTrue(request.full_url.startswith(intake.API_ROOT + "/issues?"))
            self.assertNotIn("evil.invalid", request.full_url)
            self.assertEqual(request.get_method(), "GET")
            self.assertEqual(request.get_header("Authorization"), "Bearer offline-token")
        intake.validate_report(report, REVISION, self.ledger_path, now=NOW)

    def test_production_validation_rejects_fixtures_wrong_revision_stale_and_future_reports(self):
        report = self.build()
        with self.assertRaises(intake.IntakeError):
            intake.validate_report(report, REVISION, self.ledger_path, now=NOW)
        with self.assertRaises(intake.IntakeError):
            intake.validate_report(report, "b" * 40, self.ledger_path, now=NOW, allow_fixture=True)
        with self.assertRaises(intake.IntakeError):
            intake.validate_report(report, REVISION, self.ledger_path, now=NOW + timedelta(hours=25), allow_fixture=True)
        future = deepcopy(report)
        future["generated_at"] = intake.iso(NOW + timedelta(minutes=6))
        intake.seal(future)
        with self.assertRaises(intake.IntakeError):
            self.validate(future)

    def test_integrity_counts_truncation_untrusted_fields_and_ledger_changes_are_rejected(self):
        original = self.build()
        variants = []
        for path, value in ((["counts", "pending"], 0), (["scan", "truncated"], True),
                            (["scan", "matched_issues"], 0), (["issues"], []),
                            (["decision"], "nothing_new"), (["body"], "Unexpected visitor text")):
            changed = deepcopy(original)
            target = changed
            for key in path[:-1]:
                target = target[key]
            target[path[-1]] = value
            variants.append(intake.seal(changed))
        bad_digest = deepcopy(original)
        bad_digest["report_digest"] = "sha256:" + "0" * 64
        variants.append(bad_digest)
        for report in variants:
            with self.assertRaises(intake.IntakeError):
                self.validate(report)
        self.record_review(original["issues"][0])
        with self.assertRaises(intake.IntakeError):
            self.validate(original)

    def test_plain_cli_fixture_mode_and_truncated_json(self):
        fixture_path = self.directory / "fixture.json"
        fixture_path.write_text(json.dumps(fixture()), encoding="utf-8")
        output = self.directory / "report"
        script = str(Path(intake.__file__).resolve())
        command = [sys.executable, script, "build", "--fixture", str(fixture_path),
                   "--revision", REVISION, "--ledger", str(self.ledger_path), "--output-dir", str(output)]
        built = subprocess.run(command, capture_output=True, text=True, check=False)
        self.assertEqual(built.returncode, 0, built.stderr)
        self.assertEqual(json.loads(built.stdout)["decision"], "review")
        self.assertTrue((output / "start.md").is_file())
        command = [sys.executable, "-O", script, "validate", str(output / "report.json"),
                   "--expected-revision", REVISION, "--ledger", str(self.ledger_path)]
        denied = subprocess.run(command, capture_output=True, text=True, check=False)
        self.assertEqual(denied.returncode, 2)
        allowed = subprocess.run(command + ["--allow-fixture"], capture_output=True, text=True, check=False)
        self.assertEqual(allowed.returncode, 0, allowed.stderr)
        (output / "report.json").write_text('{"schema_version": 1,', encoding="utf-8")
        broken = subprocess.run(command, capture_output=True, text=True, check=False)
        self.assertEqual(broken.returncode, 2)
        self.assertEqual(json.loads(broken.stdout)["decision"], "blocked")


if __name__ == "__main__":
    unittest.main()
