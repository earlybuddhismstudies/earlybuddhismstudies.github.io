"""Read-only Community intake. Visitor text is hashed in memory, never reported.

See community-intake.md for the report contract and the editorial review ledger.
Only Python's standard library is needed; no model, write API or visitor URL is used.
"""
import argparse
from collections import Counter
from datetime import datetime, timedelta, timezone
import hashlib
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import HTTPRedirectHandler, Request, build_opener


REPOSITORY = "earlybuddhismstudies/earlybuddhismstudies.github.io"
API_ROOT = "https://api.github.com/repos/" + REPOSITORY
WEB_ROOT = "https://github.com/" + REPOSITORY
VERSION = 1
PER_PAGE = 100
MAX_PAGES = 100
MAX_REQUESTS = 500
MAX_SECONDS = 300
MAX_JSON_BYTES = 16 * 1024 * 1024
LEDGER = Path(__file__).with_name("community-reviews.json")
PREFIXES = {"[Community]": "community", "[Vocabulary]": "vocabulary"}
COUNT_FIELDS = ("pending", "unchanged", "blocked", "skipped")
DISPOSITIONS = {"pending", "under-investigation", "awaiting-editorial-review",
                "resolved", "closed-without-change"}
SHA = re.compile(r"[0-9a-f]{40}")
FINGERPRINT = re.compile(r"sha256:[0-9a-f]{64}")
LIMIT_ERRORS = {"api_page_limit", "api_request_limit", "api_response_too_large",
                "scan_time_limit", "report_size_limit"}


class IntakeError(Exception):
    """Only fixed, non-user-controlled reason codes may cross the output boundary."""


def require(condition):
    # Input checks must also run when Python is invoked with -O.
    if not condition:
        raise ValueError("Invalid structure")


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":"), ensure_ascii=True).encode("utf-8")


def digest(value):
    return "sha256:" + hashlib.sha256(canonical(value)).hexdigest()


def positive_int(value):
    return type(value) is int and value > 0


def utc_now():
    return datetime.now(timezone.utc).replace(microsecond=0)


def timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", value):
        raise ValueError("Invalid timestamp")
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def iso(value):
    return value.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def unique_keys(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key")
        result[key] = value
    return result


def decode_json(raw, code):
    try:
        if len(raw) > MAX_JSON_BYTES:
            raise ValueError("Size limit")
        return json.loads(raw, object_pairs_hook=unique_keys,
                          parse_constant=lambda _: (_ for _ in ()).throw(ValueError("Invalid constant")))
    except (ValueError, UnicodeError, RecursionError) as error:
        raise IntakeError(code) from error


def read_json(path, code):
    try:
        with path.open("rb") as handle:
            return decode_json(handle.read(MAX_JSON_BYTES + 1), code)
    except OSError as error:
        raise IntakeError(code) from error


def load_ledger(path, now):
    ledger = read_json(path, "ledger_invalid")
    try:
        require(set(ledger) == {"schema_version", "repository", "fingerprint_version", "reviews"})
        require(type(ledger["schema_version"]) is int and ledger["schema_version"] == VERSION)
        require(type(ledger["fingerprint_version"]) is int and ledger["fingerprint_version"] == VERSION)
        require(ledger["repository"] == REPOSITORY and isinstance(ledger["reviews"], list))
        reviews = {}
        for entry in ledger["reviews"]:
            require(set(entry) == {"issue_number", "fingerprint", "reviewed_at", "disposition", "review_url"})
            number = entry["issue_number"]
            require(positive_int(number) and number not in reviews)
            require(isinstance(entry["fingerprint"], str) and FINGERPRINT.fullmatch(entry["fingerprint"]))
            require(timestamp(entry["reviewed_at"]) <= now + timedelta(minutes=5))
            require(entry["disposition"] in DISPOSITIONS)
            review_url = entry["review_url"]
            require(isinstance(review_url, str) and re.fullmatch(
                re.escape(WEB_ROOT) + rf"/(issues/{number}#issuecomment-[1-9]\d*|commit/[0-9a-f]{{40}})",
                review_url))
            reviews[number] = entry
        return reviews, digest(ledger)
    except (AssertionError, KeyError, TypeError, ValueError) as error:
        raise IntakeError("ledger_invalid") from error


def issue_kind(issue):
    if not isinstance(issue, dict) or not positive_int(issue.get("number")):
        raise IntakeError("issue_invalid")
    if "pull_request" in issue:
        return None
    if not isinstance(issue.get("title"), str):
        raise IntakeError("issue_invalid")
    return next((kind for prefix, kind in PREFIXES.items() if issue["title"].startswith(prefix)), None)


def snapshot(issue):
    try:
        require(positive_int(issue["id"]) and positive_int(issue["number"]))
        require(isinstance(issue["title"], str))
        require(issue["body"] is None or isinstance(issue["body"], str))
        require(issue["state"] in {"open", "closed"})
        require(type(issue["comments"]) is int and issue["comments"] >= 0)
        timestamp(issue["updated_at"])
        return {key: issue[key] for key in ("id", "number", "title", "body", "state", "comments", "updated_at")}
    except (AssertionError, KeyError, TypeError, ValueError) as error:
        raise IntakeError("issue_invalid") from error


def fingerprint(issue, comments):
    value = snapshot(issue)
    substantive = []
    seen = set()
    for comment in comments:
        if (not isinstance(comment, dict) or not positive_int(comment.get("id"))
                or not isinstance(comment.get("body"), str) or comment["id"] in seen):
            raise IntakeError("comments_invalid")
        seen.add(comment["id"])
        if comment["body"].strip():
            substantive.append({"id": comment["id"], "body": comment["body"]})
    # IDs preserve deletions/replacements. No author or visitor status has special authority.
    return digest({"version": VERSION, "issue_id": value["id"], "title": value["title"],
                   "body": value["body"] or "", "state": value["state"],
                   "updated_at": value["updated_at"],
                   "comments": sorted(substantive, key=lambda row: row["id"])})


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise IntakeError("api_redirect_blocked")


class GitHubSource:
    name = "github-api"

    def __init__(self, token, *, max_pages=MAX_PAGES):
        self.token = token
        self.max_pages = max_pages
        self.started = time.monotonic()
        self.stats = {"api_requests": 0, "issue_pages": 0, "comment_pages": 0}
        self.opener = build_opener(NoRedirect())

    def request(self, suffix, query=None):
        if not self.token:
            raise IntakeError("token_missing")
        if not re.fullmatch(r"/issues(?:/[1-9]\d*(?:/comments)?)?", suffix):
            raise IntakeError("api_endpoint_invalid")
        if self.stats["api_requests"] >= MAX_REQUESTS:
            raise IntakeError("api_request_limit")
        if time.monotonic() - self.started >= MAX_SECONDS:
            raise IntakeError("scan_time_limit")
        self.stats["api_requests"] += 1
        url = API_ROOT + suffix + ("?" + urlencode(query) if query else "")
        request = Request(url, method="GET", headers={
            "Authorization": "Bearer " + self.token,
            "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "EBS-community-intake",
        })
        try:
            with self.opener.open(request, timeout=15) as response:
                if response.status != 200:
                    raise IntakeError("api_http_error")
                raw = response.read(MAX_JSON_BYTES + 1)
                if len(raw) > MAX_JSON_BYTES:
                    raise IntakeError("api_response_too_large")
                data = decode_json(raw, "api_response_invalid")
                # Only the presence of 'next' is used. Returned URLs are never followed.
                more = bool(re.search(r';\s*rel="next"', response.headers.get("Link", "")))
                return data, more
        except HTTPError as error:
            code = "api_access_or_rate_limit" if error.code in {401, 403, 429} else "api_http_error"
            raise IntakeError(code) from error
        except (URLError, TimeoutError, socket.timeout, OSError) as error:
            raise IntakeError("api_network_error") from error

    def pages(self, suffix, *, issues=False):
        for page in range(1, self.max_pages + 1):
            query = {"per_page": PER_PAGE, "page": page}
            if issues:
                query.update(state="all", sort="created", direction="asc")
            data, more = self.request(suffix, query)
            if not isinstance(data, list) or len(data) > PER_PAGE:
                raise IntakeError("api_response_invalid")
            self.stats["issue_pages" if issues else "comment_pages"] += 1
            yield data
            if len(data) < PER_PAGE and not more:
                return
        raise IntakeError("api_page_limit")

    def issues(self):
        for page in self.pages("/issues", issues=True):
            yield from page

    def comments(self, number):
        return [comment for page in self.pages(f"/issues/{number}/comments") for comment in page]

    def current_issue(self, number):
        return self.request(f"/issues/{number}")[0]


class FixtureSource:
    """Explicit local fixtures can never pass production report validation."""
    name = "fixture"

    def __init__(self, value):
        if (not isinstance(value, dict) or value.get("repository") != REPOSITORY
                or type(value.get("complete")) is not bool
                or not isinstance(value.get("issues"), list)
                or not isinstance(value.get("comments"), dict)):
            raise IntakeError("fixture_invalid")
        self.value = value
        self.stats = {"api_requests": 0, "issue_pages": 0, "comment_pages": 0}

    def issues(self):
        yield from self.value["issues"]
        if not self.value["complete"]:
            raise IntakeError("fixture_declared_incomplete")

    def comments(self, number):
        comments = self.value["comments"].get(str(number))
        if not isinstance(comments, list):
            raise IntakeError("fixture_invalid")
        return comments

    def current_issue(self, number):
        return next(issue for issue in self.value["issues"] if issue["number"] == number)


def classification(number, content_fingerprint, reviews):
    if number not in reviews:
        return "pending", "not_in_review_ledger"
    if reviews[number]["fingerprint"] != content_fingerprint:
        return "pending", "content_changed"
    return "unchanged", "reviewed_fingerprint_unchanged"


def seal(report):
    report.pop("report_digest", None)
    report["report_digest"] = digest(report)
    return report


def build_report(source, revision, ledger_path=LEDGER, *, now=None):
    started = now or utc_now()
    report = {"schema_version": VERSION, "fingerprint_version": VERSION,
              "repository": REPOSITORY, "source": source.name, "git_revision": revision,
              "started_at": iso(started), "generated_at": iso(started), "ledger_digest": None,
              "scan": {"complete": False, "issues_list_complete": False, "truncated": False,
                       "fetched_items": 0, "matched_issues": 0, "errors": [], **source.stats},
              "counts": {key: 0 for key in COUNT_FIELDS}, "issues": [], "decision": "blocked"}
    scan = report["scan"]
    try:
        if not isinstance(revision, str) or not SHA.fullmatch(revision):
            raise IntakeError("git_revision_invalid")
        reviews, report["ledger_digest"] = load_ledger(ledger_path, started)
        selected, seen = [], set()
        try:
            for issue in source.issues():
                scan["fetched_items"] += 1
                kind = issue_kind(issue)
                if issue["number"] in seen:
                    raise IntakeError("pagination_inconsistent")
                seen.add(issue["number"])
                if kind:
                    selected.append((issue, kind))
            scan["issues_list_complete"] = True
        except IntakeError as error:
            scan["errors"].append(str(error))
        scan["matched_issues"] = len(selected)
        for issue, kind in selected:
            number = issue["number"]
            row = {"number": number, "url": f"{WEB_ROOT}/issues/{number}", "kind": kind,
                   "state": issue.get("state") if issue.get("state") in ("open", "closed") else None,
                   "fingerprint": None, "status": "blocked", "reason": "issue_invalid"}
            try:
                before = snapshot(issue)
                if before["state"] == "closed":
                    # The scheduled task reviews open contributions. Closed is
                    # outside that scope, never evidence of editorial review.
                    row.update(status="skipped", reason="closed_outside_open_scope")
                    report["issues"].append(row)
                    continue
                comments = source.comments(number)
                after = source.current_issue(number)
                if not isinstance(after, dict) or "pull_request" in after or snapshot(after) != before:
                    raise IntakeError("issue_changed_during_scan")
                if len(comments) != before["comments"]:
                    raise IntakeError("comment_count_mismatch")
                row["fingerprint"] = fingerprint(issue, comments)
                row["status"], row["reason"] = classification(number, row["fingerprint"], reviews)
            except IntakeError as error:
                row["reason"] = str(error)
                scan["errors"].append(str(error))
            report["issues"].append(row)
    except IntakeError as error:
        scan["errors"].append(str(error))
    scan.update(source.stats)
    scan["errors"] = sorted(set(scan["errors"]))
    scan["truncated"] = bool(LIMIT_ERRORS.intersection(scan["errors"]))
    scan["complete"] = scan["issues_list_complete"] and not scan["errors"]
    report["issues"].sort(key=lambda row: row["number"])
    totals = Counter(row["status"] for row in report["issues"])
    report["counts"] = {key: totals[key] for key in COUNT_FIELDS}
    if scan["complete"]:
        report["decision"] = "review" if totals["pending"] else "nothing_new"
    report["generated_at"] = iso(now or utc_now())
    if len(canonical(report)) > MAX_JSON_BYTES - 1024:
        report["issues"] = []
        scan.update(complete=False, truncated=True)
        scan["errors"].append("report_size_limit")
        report["decision"] = "blocked"
    return seal(report)


def validate_report(report, revision, ledger_path=LEDGER, *, now=None, max_age_hours=24, allow_fixture=False):
    now = now or utc_now()
    try:
        require(set(report) == {"schema_version", "fingerprint_version", "repository", "source",
                               "git_revision", "started_at", "generated_at", "ledger_digest",
                               "scan", "counts", "issues", "decision", "report_digest"})
        require(type(report["schema_version"]) is int and report["schema_version"] == VERSION)
        require(type(report["fingerprint_version"]) is int and report["fingerprint_version"] == VERSION)
        require(report["repository"] == REPOSITORY)
        require(isinstance(revision, str) and SHA.fullmatch(revision) and report["git_revision"] == revision)
        require(report["source"] == "github-api" or (allow_fixture and report["source"] == "fixture"))
        require(report["report_digest"] == digest({key: value for key, value in report.items() if key != "report_digest"}))
        generated, started = timestamp(report["generated_at"]), timestamp(report["started_at"])
        require(0 < max_age_hours <= 24)
        require(started <= generated <= now + timedelta(minutes=5))
        require(now - started <= timedelta(hours=max_age_hours))
        reviews, ledger_digest = load_ledger(ledger_path, now)
        require(report["ledger_digest"] == ledger_digest)
        scan = report["scan"]
        require(set(scan) == {"complete", "issues_list_complete", "truncated", "fetched_items",
                             "matched_issues", "errors", "api_requests", "issue_pages", "comment_pages"})
        require(scan["complete"] is True and scan["issues_list_complete"] is True)
        require(scan["truncated"] is False and scan["errors"] == [])
        for key in ("fetched_items", "matched_issues", "api_requests", "issue_pages", "comment_pages"):
            require(type(scan[key]) is int and scan[key] >= 0)
        require(isinstance(report["issues"], list))
        require(scan["fetched_items"] >= scan["matched_issues"] == len(report["issues"]))
        if report["source"] == "github-api":
            open_count = sum(row["state"] == "open" for row in report["issues"])
            require(scan["issue_pages"] >= 1)
            require(scan["api_requests"] >= scan["issue_pages"] + scan["comment_pages"] + open_count)
            require(scan["comment_pages"] >= open_count)
        require(set(report["counts"]) == set(COUNT_FIELDS))
        for value in report["counts"].values():
            require(type(value) is int and value >= 0)
        seen, totals = set(), Counter()
        for row in report["issues"]:
            require(set(row) == {"number", "url", "kind", "state", "fingerprint", "status", "reason"})
            number = row["number"]
            require(positive_int(number) and number not in seen)
            seen.add(number)
            require(row["url"] == f"{WEB_ROOT}/issues/{number}")
            require(row["kind"] in PREFIXES.values() and row["state"] in {"open", "closed"})
            if row["state"] == "closed":
                require(row["fingerprint"] is None)
                require((row["status"], row["reason"]) == ("skipped", "closed_outside_open_scope"))
            else:
                require(isinstance(row["fingerprint"], str) and FINGERPRINT.fullmatch(row["fingerprint"]))
                require((row["status"], row["reason"]) == classification(number, row["fingerprint"], reviews))
            totals[row["status"]] += 1
        require(report["counts"] == {key: totals[key] for key in COUNT_FIELDS})
        require(report["decision"] == ("review" if totals["pending"] else "nothing_new"))
    except (AssertionError, KeyError, TypeError, ValueError) as error:
        raise IntakeError("report_not_safe_to_use") from error
    return report


def summary(report):
    scan, counts = report["scan"], report["counts"]
    return ("# Community intake precheck\n\n"
            f"Repository: `{REPOSITORY}`\n\n"
            f"Generated: {report['generated_at']}. Revision: `{report['git_revision']}`.\n\n"
            f"Source: {report['source']}. Complete: {str(scan['complete']).lower()}. "
            f"Truncated: {str(scan['truncated']).lower()}.\n\n"
            f"Pending: **{counts['pending']}**. Unchanged: **{counts['unchanged']}**. "
            f"Blocked issues: **{counts['blocked']}**. Closed/out of scope: **{counts['skipped']}**. "
            f"Decision: **{report['decision']}**.\n\n"
            + ("Blockers: " + ", ".join(scan["errors"]) + ".\n\n" if scan["errors"] else "")
            + "Validate report.json against this trusted run's actual checkout revision and the current review ledger before use. "
            "An unrelated newer main commit does not change the report's checkout revision. "
            "Use only a complete, untruncated report at most 24 hours old from the latest applicable successful run; "
            "a newer pending, cancelled or failed run blocks reuse. If validation fails, run the precheck again. "
            "Filter report.json locally to pending or blocked issue numbers before opening original issues. "
            "Unchanged means the recorded visitor input was already reviewed; it does not certify research completion.\n")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    build = commands.add_parser("build", help="Build sanitized metadata; incomplete scans exit 2")
    build.add_argument("--fixture", type=Path, help="Use explicitly marked local JSON; no network")
    build.add_argument("--output-dir", type=Path, required=True)
    build.add_argument("--revision", help="Full trusted checkout SHA; otherwise read git HEAD")
    build.add_argument("--ledger", type=Path, default=LEDGER)
    check = commands.add_parser("validate", help="Validate before reading; inspect the returned decision")
    check.add_argument("report", type=Path)
    check.add_argument("--expected-revision", required=True)
    check.add_argument("--ledger", type=Path, default=LEDGER)
    check.add_argument("--max-age-hours", type=float, default=24)
    check.add_argument("--allow-fixture", action="store_true", help="For offline tests only")
    args = parser.parse_args(argv)
    try:
        if args.command == "validate":
            report = validate_report(read_json(args.report, "report_invalid"), args.expected_revision,
                                     args.ledger, max_age_hours=args.max_age_hours, allow_fixture=args.allow_fixture)
        else:
            revision = args.revision
            if revision is None:
                result = subprocess.run(["git", "rev-parse", "HEAD"], cwd=Path(__file__).resolve().parent.parent,
                                        capture_output=True, text=True, check=False)
                revision = result.stdout.strip() if result.returncode == 0 else None
            if not isinstance(revision, str) or not SHA.fullmatch(revision):
                raise IntakeError("git_revision_invalid")
            source = (FixtureSource(read_json(args.fixture, "fixture_invalid")) if args.fixture else
                      GitHubSource(os.getenv("GH_TOKEN") or os.getenv("GITHUB_TOKEN")))
            report = build_report(source, revision, args.ledger)
            args.output_dir.mkdir(parents=True, exist_ok=True)
            (args.output_dir / "report.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
            (args.output_dir / "start.md").write_text(summary(report), encoding="utf-8")
        print(json.dumps({"decision": report["decision"], "complete": report["scan"]["complete"],
                          "counts": report["counts"]}))
        return 0 if report["scan"]["complete"] else 2
    except IntakeError as error:
        print(json.dumps({"decision": "blocked", "error": str(error)}))
        return 2
    except (OSError, ValueError) as error:
        # Never echo exception text: it may contain an API response or local fixture content.
        print(json.dumps({"decision": "blocked", "error": "local_io_error"}))
        return 2


if __name__ == "__main__":
    sys.exit(main())
