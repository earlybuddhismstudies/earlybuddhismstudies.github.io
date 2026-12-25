"""Verify a bounded new-page patch and request its existing research workflow.

This helper never creates research, approves a request, commits, pushes, changes
workflow/Pages configuration or follows a returned URL. The workflow retains
those explicitly separated steps. A successful dispatch is an acknowledgement,
not evidence that the research run or Pages deployment finished successfully.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess
import sys
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "earlybuddhismstudies/earlybuddhismstudies.github.io"
API_VERSION = "2022-11-28"
WORKFLOW = "concept-quality.yml"
SHARED_PATHS = frozenset({
    "concepts.html", "texts/sutta-studies.html", "thematic-studies.html",
    "assets/white-lotus.js", "assets/search-references.json",
    "scripts/page-factory/created.json", "scripts/agama-terms.json",
    "scripts/indic-terms.tsv",
})
RECEIPTS = "scripts/page-factory/created.json"
SHA = re.compile(r"[0-9a-f]{40}")
DIGEST = re.compile(r"[0-9a-f]{64}")
SLUG = r"[a-z0-9][a-z0-9-]{0,100}"
TEXTUAL = re.compile(r"texts/([a-z0-9][a-z0-9._-]{0,100})\.html")
CONCEPT = re.compile(r"study/(" + SLUG + r")/index\.html")
THEMATIC = re.compile(r"(" + SLUG + r")\.html")
DEFINITIONS = re.compile(r"scripts/concept-definitions/(" + SLUG + r")\.json")


def sha256(value: bytes) -> str:
    return hashlib.sha256(value).hexdigest()


def change_digest(changes: list[dict]) -> str:
    """The core factory's public manifest digest convention, checked here too."""
    payload = json.dumps(sorted(changes, key=lambda row: row["path"]),
                         ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    return sha256(payload.encode("utf-8"))


def git(root: Path, *arguments: str) -> bytes:
    result = subprocess.run(["git", "-C", str(root), *arguments],
                            capture_output=True, check=False)
    if result.returncode:
        raise ValueError("Git check failed: " + " ".join(arguments[:3]))
    return result.stdout


def validate_root(root: Path) -> Path:
    root = root.resolve()
    actual = Path(git(root, "rev-parse", "--show-toplevel").decode().strip()).resolve()
    if actual != root:
        raise ValueError("The supplied root must be the exact Git checkout root")
    return root


def safe_file(root: Path, value: str) -> Path:
    if (not isinstance(value, str) or not value or len(value) > 250 or "\\" in value
            or any(c in value for c in "\r\n\0") or value.startswith("/")):
        raise ValueError("Invalid output path")
    relative = PurePosixPath(value)
    if relative.as_posix() != value or any(p in {"", ".", ".."} for p in relative.parts):
        raise ValueError("Output paths must be normalized repository-relative paths")
    current = root
    for part in relative.parts:
        current = current / part
        if current.is_symlink():
            raise ValueError("A publication path must not traverse a symbolic link")
    if not current.resolve().is_relative_to(root):
        raise ValueError("Output path leaves the checkout")
    if not current.is_file() or not stat.S_ISREG(current.stat().st_mode):
        raise ValueError("A publication output must be an existing regular file")
    if current.stat().st_mode & 0o111:
        raise ValueError("Page-factory outputs must not be executable")
    return current


def head_blob(root: Path, path: str) -> bytes | None:
    rows = git(root, "ls-tree", "-z", "HEAD", "--", path)
    if not rows:
        return None
    entries = [entry for entry in rows.split(b"\0") if entry]
    if len(entries) != 1:
        raise ValueError("Unexpected Git tree entry")
    metadata, name = entries[0].split(b"\t", 1)
    mode, kind, object_id = metadata.split()
    if name.decode() != path or mode != b"100644" or kind != b"blob":
        raise ValueError("Only regular non-executable files may be updated")
    return git(root, "cat-file", "blob", object_id.decode())


def dirty_paths(root: Path) -> set[str]:
    # Include ignored untracked files too. Reports/previews and validator output
    # belong outside the checkout; an unreported new output must not disappear
    # from the audit merely because Git ignores it.
    tracked = git(root, "diff", "--name-only", "-z")
    untracked = git(root, "ls-files", "--others", "-z")
    return {entry.decode() for entry in (tracked + untracked).split(b"\0") if entry}


def check_page_path(path: str) -> str | None:
    if path in SHARED_PATHS:
        return None
    if TEXTUAL.fullmatch(path):
        return "textual"
    if CONCEPT.fullmatch(path):
        return "concept"
    if THEMATIC.fullmatch(path):
        return "thematic"
    return None


def validate_changes(root: Path, report: dict, expected_revision: str,
                     expected_plan_digest: str | None = None) -> dict:
    """Validate the complete on-disk patch against HEAD and the audited plan."""
    root = validate_root(root)
    if not SHA.fullmatch(expected_revision or ""):
        raise ValueError("A full expected Git commit SHA is required")
    if git(root, "rev-parse", "HEAD").decode().strip() != expected_revision:
        raise ValueError("The checkout no longer matches the audited revision")
    if (not isinstance(report, dict) or report.get("schema_version") != 1
            or report.get("revision") != expected_revision or report.get("applied") is not True):
        raise ValueError("Expected a successfully applied report for the current revision")
    if report.get("errors") != []:
        raise ValueError("The report has unresolved errors")
    summary = report.get("summary")
    if not isinstance(summary, dict) or summary.get("blocked") != 0:
        raise ValueError("Ready requests remain blocked or the summary is invalid")
    changes, created = report.get("changes"), report.get("created_paths")
    requests = report.get("requests")
    if (not isinstance(changes, list) or len(changes) > 1024
            or not isinstance(created, list) or not isinstance(requests, list)):
        raise ValueError("Invalid bounded publication manifest")
    if any(not isinstance(path, str) for path in created) or len(set(created)) != len(created):
        raise ValueError("Repeated or invalid newly created page path")
    expected_created = set()
    for request in requests:
        if not isinstance(request, dict):
            raise ValueError("Invalid request report")
        if request.get("status") == "created":
            output = request.get("output")
            if not isinstance(output, str) or output in expected_created:
                raise ValueError("Repeated or missing created request output")
            family = check_page_path(output)
            if family is None or family != request.get("family"):
                raise ValueError("Created request family does not match its output path")
            expected_created.add(output)
    if expected_created != set(created):
        raise ValueError("Created page list differs from the successful request reports")
    paths = []
    for row in changes:
        if not isinstance(row, dict) or set(row) != {"path", "before_sha256", "after_sha256"}:
            raise ValueError("Unexpected fields in a publication change")
        path, before, after = row["path"], row["before_sha256"], row["after_sha256"]
        if not isinstance(path, str) or path in paths:
            raise ValueError("Repeated or invalid publication path")
        if (before is not None and (not isinstance(before, str) or not DIGEST.fullmatch(before))
                or not isinstance(after, str) or not DIGEST.fullmatch(after) or before == after):
            raise ValueError("Invalid or unchanged content hash")
        current = safe_file(root, path)
        original = head_blob(root, path)
        if (sha256(original) if original is not None else None) != before:
            raise ValueError("Before hash differs from the audited Git parent: " + path)
        if sha256(current.read_bytes()) != after:
            raise ValueError("After hash differs from the generated file: " + path)
        profile = DEFINITIONS.fullmatch(path)
        if path in SHARED_PATHS:
            if original is None and path != RECEIPTS:
                raise ValueError("A shared site registry must already exist: " + path)
        elif path in created and check_page_path(path):
            if original is not None:
                raise ValueError("The factory must not replace an existing study: " + path)
        elif profile and "study/" + profile[1] + "/index.html" in created:
            if original is not None:
                raise ValueError("A definition profile must be new with its Concept Study")
        else:
            raise ValueError("Out-of-scope publication path: " + path)
        paths.append(path)
    if not set(created) <= set(paths):
        raise ValueError("A created study is missing from the change manifest")
    if bool(changes) != bool(created):
        raise ValueError("Registry changes require newly created studies")
    if summary.get("changed_files") != len(changes):
        raise ValueError("The reported changed-file count is incorrect")
    digest = change_digest(changes)
    if report.get("plan_digest") != digest:
        raise ValueError("The plan digest does not match its change manifest")
    if expected_plan_digest is not None and (not DIGEST.fullmatch(expected_plan_digest)
                                            or expected_plan_digest != digest):
        raise ValueError("The reproduced plan differs from the successful audit")
    if git(root, "diff", "--cached", "--name-only", "-z"):
        raise ValueError("The staging index must be empty before publication")
    if dirty_paths(root) != set(paths):
        raise ValueError("Actual changed/new files differ from the bounded publication plan")
    return {"revision": expected_revision, "changed": bool(paths),
            "plan_digest": digest, "paths": sorted(paths), "created_paths": sorted(created)}


def stage_changes(root: Path, report: dict, expected_revision: str,
                  expected_plan_digest: str) -> dict:
    result = validate_changes(root, report, expected_revision, expected_plan_digest)
    if not result["changed"]:
        raise ValueError("There are no approved page changes to stage")
    git(root, "add", "--", *result["paths"])
    staged = {p.decode() for p in git(root, "diff", "--cached", "--name-only", "-z").split(b"\0") if p}
    if staged != set(result["paths"]):
        raise ValueError("Staging changed an unexpected path")
    for row in report["changes"]:
        if sha256(git(root, "show", ":" + row["path"])) != row["after_sha256"]:
            raise ValueError("A staged file changed after validation")
    result["staged"] = True
    return result


def save_record(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def api(repository: str, suffix: str, *, method: str = "GET", payload: dict | None = None) -> tuple[int, object]:
    command = ["gh", "api", "--include", "--method", method,
               "-H", "Accept: application/vnd.github+json",
               "-H", "X-GitHub-Api-Version: " + API_VERSION, "repos/" + repository + suffix]
    if payload is not None:
        command.extend(["--input", "-"])
    result = subprocess.run(command, input=json.dumps(payload) if payload is not None else None,
                            capture_output=True, text=True, check=False)
    if result.returncode:
        raise RuntimeError("GitHub API request failed: " + method + " " + suffix)
    header, separator, body = result.stdout.replace("\r\n", "\n").partition("\n\n")
    match = re.match(r"HTTP/[^ ]+ ([0-9]{3})(?: |$)", header)
    if not separator or not match:
        raise ValueError("GitHub returned an unreadable HTTP acknowledgement")
    return int(match[1]), json.loads(body) if body.strip() else None


def validate_dispatch(status: int, response: object) -> dict:
    if status == 204 and response is None:
        return {"request_accepted": True, "run_identified": False}
    if status != 200 or not isinstance(response, dict):
        raise ValueError("GitHub did not acknowledge a workflow dispatch")
    run_id = response.get("workflow_run_id")
    if isinstance(run_id, bool) or not isinstance(run_id, int) or run_id < 1:
        raise ValueError("The dispatch response has no valid workflow run ID")
    expected = {
        "run_url": ("api.github.com", "/repos/" + REPOSITORY + "/actions/runs/" + str(run_id)),
        "html_url": ("github.com", "/" + REPOSITORY + "/actions/runs/" + str(run_id)),
    }
    for key, (host, path) in expected.items():
        value = response.get(key)
        if not isinstance(value, str):
            raise ValueError("The dispatch response is missing its " + key)
        parsed = urlsplit(value)
        if parsed.scheme != "https" or parsed.netloc != host or parsed.path != path or parsed.query or parsed.fragment:
            raise ValueError("The workflow run pointer does not identify this fixed repository")
    return {"request_accepted": True, "run_identified": True,
            "workflow_run_id": run_id, "run_url": response["run_url"], "html_url": response["html_url"]}


def request_quality(root: Path, repository: str, commit: str, parent: str | None,
                    output: Path, *, preflight: bool = False) -> dict:
    if repository != REPOSITORY or not SHA.fullmatch(commit or ""):
        raise ValueError("Use the fixed EBS repository and a full published commit SHA")
    root = validate_root(root)
    if output.resolve().is_relative_to(root):
        raise ValueError("Publication receipts must be outside the checkout")
    if git(root, "rev-parse", "HEAD").decode().strip() != commit:
        raise ValueError("The checkout differs from the intended published commit")
    if not preflight:
        if not SHA.fullmatch(parent or "") or git(root, "rev-parse", "HEAD^").decode().strip() != parent:
            raise ValueError("The published commit must have the audited revision as its direct parent")
    record = {"repository": repository, "workflow": WORKFLOW, "ref": "main",
              "requested_commit": commit, "review_base": parent,
              "status": "not-requested", "request_attempted": False,
              "request_http_success": None, "request_accepted": False,
              "run_identified": False, "research_run_verified": False}
    try:
        status, head = api(repository, "/git/ref/heads/main")
        if status != 200 or not isinstance(head, dict) or (head.get("object") or {}).get("sha") != commit:
            raise ValueError("Main advanced or its current commit could not be confirmed")
        status, workflow = api(repository, "/actions/workflows/" + WORKFLOW)
        if (status != 200 or not isinstance(workflow, dict) or workflow.get("state") != "active"
                or workflow.get("path") != ".github/workflows/" + WORKFLOW):
            raise ValueError("The existing Concept quality audit is unavailable or disabled")
        if preflight:
            record["status"] = "source-checked"
            return record
        # The dispatch ref is a branch. Check it immediately before the POST,
        # then report its state afterwards instead of promising an exact run.
        status, head = api(repository, "/git/ref/heads/main")
        if status != 200 or not isinstance(head, dict) or (head.get("object") or {}).get("sha") != commit:
            raise ValueError("Main advanced before the workflow dispatch; inspect the newer revision")
        record.update(status="requesting", request_attempted=True)
        save_record(output, record)
        status, response = api(repository, "/actions/workflows/" + WORKFLOW + "/dispatches",
                               method="POST", payload={"ref": "main", "inputs": {"review_base": parent}})
        record.update(status="response-received", request_http_status=status,
                      request_http_success=200 <= status < 300, dispatch_receipt=response)
        save_record(output, record)
        record.update(validate_dispatch(status, response), status="accepted")
        save_record(output, record)
        status, head = api(repository, "/git/ref/heads/main")
        observed = (head.get("object") or {}).get("sha") if isinstance(head, dict) else None
        record.update(observed_main_after_request=observed, head_still_matches=status == 200 and observed == commit)
        if not record["head_still_matches"]:
            record["status"] = "accepted-revision-unconfirmed"
        record["verification_note"] = (
            "The workflow was requested. Inspect the returned or matching Actions run's actual head SHA, "
            "conclusion and artifacts before using its research queue. Request acceptance is not research success.")
        return record
    except (RuntimeError, ValueError, TypeError, KeyError) as error:
        record.update(status="error", error=str(error))
        if record["request_attempted"]:
            record["retry_note"] = "Inspect the saved acknowledgement and existing Actions runs before retrying; the request may already have succeeded."
        raise
    finally:
        save_record(output, record)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("inspect", "stage", "check-quality", "request-quality"))
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--report", type=Path)
    parser.add_argument("--expected-revision", default=os.getenv("GITHUB_SHA"))
    parser.add_argument("--expected-plan-digest")
    parser.add_argument("--repository", default=os.getenv("GITHUB_REPOSITORY", REPOSITORY))
    parser.add_argument("--commit")
    parser.add_argument("--parent")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args(argv)
    try:
        if args.mode in {"inspect", "stage"}:
            if args.report is None or args.report.stat().st_size > 8 * 1024 * 1024:
                raise ValueError("A bounded report JSON file is required")
            if args.report.resolve().is_relative_to(args.root.resolve()):
                raise ValueError("Audit reports must be outside the checkout")
            report = json.loads(args.report.read_text(encoding="utf-8"))
            if args.mode == "stage":
                if not args.expected_plan_digest:
                    raise ValueError("Staging requires the successful audit's plan digest")
                result = stage_changes(args.root, report, args.expected_revision, args.expected_plan_digest)
            else:
                result = validate_changes(args.root, report, args.expected_revision, args.expected_plan_digest)
            if os.getenv("GITHUB_OUTPUT"):
                with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as handle:
                    handle.write("changed=" + str(result["changed"]).lower() + "\n")
                    handle.write("plan_digest=" + result["plan_digest"] + "\n")
        else:
            if not os.getenv("GH_TOKEN"):
                raise ValueError("GH_TOKEN is required; this helper does not request credentials")
            if not args.output:
                raise ValueError("An external receipt path is required")
            result = request_quality(args.root, args.repository, args.commit, args.parent,
                                     args.output, preflight=args.mode == "check-quality")
        print(json.dumps(result, ensure_ascii=False, sort_keys=True))
        return 0
    except (OSError, RuntimeError, ValueError, TypeError, KeyError) as error:
        print("Page factory publication: " + str(error), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
