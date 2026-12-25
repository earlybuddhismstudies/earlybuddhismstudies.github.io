"""Validate and stage only an audited existing-Concept remodeling patch.

This helper never commits, pushes, calls a model or requests a deployment. The
workflow reproduces the audited plan before invoking it, then performs its own
current-head, ordinary-push and publication checks. A staging receipt records
the exact local patch; it is not evidence that publication finished.
"""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import sys

import concept_remodel as remodel
from page_factory_publish import (
    CONCEPT, DIGEST, SHA, change_digest, dirty_paths, git, head_blob,
    safe_file, save_record, sha256, validate_root,
)
from template_sync import discover_pages


ROOT = Path(__file__).resolve().parents[1]
REQUESTS = "_concept_remodels"
RECEIPTS = "scripts/concept-remodel/applied.json"
SOURCE_INDEX = "assets/search-references.json"
PILOT = "study/anapanasati/index.html"
IDENT = re.compile(r"[a-z0-9][a-z0-9-]{0,100}")
MAX_REQUESTS = 100


def string_list(value: object, label: str) -> list[str]:
    if (not isinstance(value, list) or any(not isinstance(item, str) for item in value)
            or len(value) != len(set(value))):
        raise ValueError("Invalid or repeated " + label)
    return value


def unchanged_input(root: Path, path: str) -> bytes:
    """Inputs must have been present in the audited, ordinary-file Git parent."""
    current = safe_file(root, path).read_bytes()
    previous = head_blob(root, path)
    if previous is None or current != previous:
        raise ValueError("A remodeling input differs from the audited Git parent: " + path)
    return current


def receipt_registry(raw: bytes) -> dict:
    if len(raw) > 4 * 1024 * 1024:
        raise ValueError("The remodeling receipt registry is too large")
    registry = json.loads(raw)
    if (not isinstance(registry, dict) or set(registry) != {"schema_version", "requests"}
            or registry.get("schema_version") != 1 or not isinstance(registry.get("requests"), dict)):
        raise ValueError("Invalid remodeling receipt registry")
    return registry["requests"]


def validate_changes(root: Path, report: dict, expected_revision: str,
                     expected_plan_sha256: str | None = None) -> dict:
    """Verify all inputs, allowed outputs and actual Git/file hashes before staging."""
    root = validate_root(root)
    if not isinstance(expected_revision, str) or not SHA.fullmatch(expected_revision):
        raise ValueError("A full expected Git commit SHA is required")
    if git(root, "rev-parse", "HEAD").decode().strip() != expected_revision:
        raise ValueError("The checkout no longer matches the audited revision")
    if git(root, "diff", "--cached", "--name-only", "-z"):
        raise ValueError("The staging index must be empty before remodeling publication")
    if (not isinstance(report, dict) or type(report.get("schema_version")) is not int
            or report["schema_version"] != 1
            or report.get("revision") != expected_revision
            or (report.get("applied") is not True
                and not (report.get("applied") is False and report.get("changes") == []))):
        raise ValueError("Expected a successfully applied remodeling report for the current revision")
    if report.get("errors") != []:
        raise ValueError("The remodeling report has unresolved errors")
    summary, rows, changes = report.get("summary"), report.get("requests"), report.get("changes")
    if (not isinstance(summary, dict) or type(summary.get("blocked")) is not int
            or summary["blocked"] != 0 or not isinstance(rows, list) or len(rows) > MAX_REQUESTS
            or not isinstance(changes, list) or len(changes) > MAX_REQUESTS + 2):
        raise ValueError("Invalid bounded remodeling manifest")
    changed_pages = string_list(report.get("changed_pages"), "remodeled page path")
    changed_paths = string_list(report.get("changed_paths"), "changed output path")
    for key in ("total", "draft", "ready", "changed", "changed_pages", "changed_files"):
        if type(summary.get(key)) is not int or summary[key] < 0:
            raise ValueError("Invalid remodeling summary count: " + key)

    # Discovery is bounded by the actual tracked directory, never by report data.
    unchanged_input(root, "concepts.html")
    indexed = set(discover_pages(root, {"directory": "concepts.html", "path_pattern": CONCEPT.pattern}))
    applied: dict[str, tuple[dict, dict]] = {}
    seen_ids = set()
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Invalid remodeling request report")
        ident, page, status = row.get("id"), row.get("page"), row.get("status")
        if (not isinstance(ident, str) or not IDENT.fullmatch(ident) or ident in seen_ids
                or not isinstance(page, str) or not CONCEPT.fullmatch(page)
                or page not in indexed or page == PILOT):
            raise ValueError("Request must identify one indexed existing Concept landing page")
        if status not in {"applied", "draft", "preserved"}:
            raise ValueError("An applied report contains an unresolved request status")
        if not isinstance(row.get("input_sha256"), str) or not DIGEST.fullmatch(row["input_sha256"]):
            raise ValueError("Invalid request input hash")
        seen_ids.add(ident)
        if status != "applied":
            continue
        if page in applied:
            raise ValueError("Two applied requests target the same page")
        relative = REQUESTS + "/" + ident + ".json"
        if row.get("request") != relative:
            raise ValueError("Request path does not match the reviewed remodeling identity")
        unchanged_input(root, relative)
        request, bodies, digest, fragment_hashes = remodel.request_inputs(root, relative)
        if remodel.readiness_errors(root, request, bodies, digest):
            raise ValueError("The applied request no longer passes its recorded review checks")
        if (request.get("id") != ident or request.get("page") != page
                or request.get("publication") != "ready" or digest != row["input_sha256"]
                or request.get("approval", {}).get("input_sha256") != digest):
            raise ValueError("The applied request differs from its reviewed inputs")
        for fragment in fragment_hashes:
            unchanged_input(root, fragment)
        applied[page] = (row, request)
    if set(changed_pages) != set(applied):
        raise ValueError("Remodeled page list differs from the applied request reports")
    if (summary["total"] != len(rows) or summary["draft"] != sum(row["status"] == "draft" for row in rows)
            or summary["ready"] != len(applied) or summary["changed"] != len(applied)
            or summary["changed_pages"] != len(applied) or summary["changed_files"] != len(changes)):
        raise ValueError("The reported remodeling counts are incorrect")

    paths, originals = [], {}
    for row in changes:
        if not isinstance(row, dict) or set(row) != {"path", "before_sha256", "after_sha256"}:
            raise ValueError("Unexpected fields in a remodeling change")
        path, before, after = row["path"], row["before_sha256"], row["after_sha256"]
        if (not isinstance(path, str) or path in paths or not isinstance(before, str)
                or not DIGEST.fullmatch(before) or not isinstance(after, str)
                or not DIGEST.fullmatch(after) or before == after):
            raise ValueError("Repeated path or invalid existing-file content hash")
        if path not in applied and path not in {RECEIPTS, SOURCE_INDEX}:
            raise ValueError("Out-of-scope remodeling publication path: " + path)
        current, previous = safe_file(root, path), head_blob(root, path)
        if previous is None or sha256(previous) != before:
            raise ValueError("Before hash differs from the audited Git parent: " + path)
        if sha256(current.read_bytes()) != after:
            raise ValueError("After hash differs from the remodeled file: " + path)
        paths.append(path)
        originals[path] = previous
    if set(changed_paths) != set(paths):
        raise ValueError("Changed-path list differs from its content manifest")
    if not set(applied) <= set(paths) or bool(changes) != bool(applied):
        raise ValueError("Registry changes require actual remodeled pages in the manifest")
    if applied and RECEIPTS not in paths:
        raise ValueError("Remodeled pages require their applied receipts")

    if applied:
        previous_receipts = receipt_registry(originals[RECEIPTS])
        current_receipts = receipt_registry(safe_file(root, RECEIPTS).read_bytes())
        new_ids = {row["id"] for row, _ in applied.values()}
        if new_ids & set(previous_receipts) or set(current_receipts) != set(previous_receipts) | new_ids:
            raise ValueError("Receipt changes must add only newly applied request identities")
        for ident, previous in previous_receipts.items():
            if current_receipts[ident] != previous:
                raise ValueError("A prior remodeling receipt was altered")
        for page, (row, request) in applied.items():
            original = originals[page].decode("utf-8")
            current = safe_file(root, page).read_text(encoding="utf-8")
            receipt = current_receipts[row["id"]]
            expected = {
                "request": row["request"], "page": page, "mode": request["mode"],
                "input_sha256": row["input_sha256"], "source_sha256": request["source_sha256"],
                "output_sha256": sha256(current.encode("utf-8")),
                "output_source_sha256": remodel.source_digest(current, page),
                "applied_from_revision": expected_revision, "approval": request["approval"],
                "preservation": row.get("preservation"),
            }
            if not isinstance(receipt, dict) or receipt != expected:
                raise ValueError("The applied receipt differs from the reviewed page output: " + page)
            if remodel.source_digest(original, page) != request["source_sha256"]:
                raise ValueError("The source pin differs from the audited original page: " + page)

    digest = change_digest(changes)
    if report.get("plan_sha256") != digest:
        raise ValueError("The plan hash does not match its change manifest")
    if "plan_digest" in report and report["plan_digest"] != digest:
        raise ValueError("The plan hash alias does not match its change manifest")
    if expected_plan_sha256 is not None and (
            not isinstance(expected_plan_sha256, str) or not DIGEST.fullmatch(expected_plan_sha256)
            or expected_plan_sha256 != digest):
        raise ValueError("The reproduced plan differs from the successful audit")
    if dirty_paths(root) != set(paths):
        raise ValueError("Actual changed/new files differ from the bounded remodeling plan")
    if git(root, "rev-parse", "HEAD").decode().strip() != expected_revision:
        raise ValueError("The checkout revision changed during validation")
    if git(root, "diff", "--cached", "--name-only", "-z"):
        raise ValueError("The staging index changed during validation")
    return {"schema_version": 1, "revision": expected_revision, "changed": bool(paths),
            "plan_sha256": digest, "paths": sorted(paths), "changed_pages": sorted(applied)}


def stage_changes(root: Path, report: dict, expected_revision: str,
                  expected_plan_sha256: str) -> dict:
    if not isinstance(expected_plan_sha256, str) or not DIGEST.fullmatch(expected_plan_sha256):
        raise ValueError("Staging requires the successful audit's full plan hash")
    result = validate_changes(root, report, expected_revision, expected_plan_sha256)
    if not result["changed"]:
        raise ValueError("There are no approved remodeling changes to stage")
    git(root, "add", "--", *result["paths"])
    if git(root, "rev-parse", "HEAD").decode().strip() != expected_revision:
        raise ValueError("The Git revision changed during staging")
    staged = {path.decode() for path in git(root, "diff", "--cached", "--name-only", "-z").split(b"\0") if path}
    if staged != set(result["paths"]):
        raise ValueError("Staging changed an unexpected path")
    for row in report["changes"]:
        entries = git(root, "ls-files", "--stage", "-z", "--", row["path"]).split(b"\0")
        if len(entries) != 2 or not entries[0].startswith(b"100644 ") or b" 0\t" not in entries[0]:
            raise ValueError("A staged output is not an ordinary non-executable file")
        if sha256(git(root, "show", ":" + row["path"])) != row["after_sha256"]:
            raise ValueError("A staged file changed after validation")
    if dirty_paths(root):
        raise ValueError("The working tree changed during staging")
    result["staged"] = True
    return result


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("check", "stage"))
    parser.add_argument("--root", type=Path, default=ROOT)
    parser.add_argument("--report", type=Path, required=True)
    parser.add_argument("--expected-revision", default=os.getenv("GITHUB_SHA"))
    parser.add_argument("--expected-plan-sha256")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args(argv)
    try:
        root = args.root.resolve()
        if args.report.resolve().is_relative_to(root) or args.report.stat().st_size > 8 * 1024 * 1024:
            raise ValueError("A bounded report JSON file outside the checkout is required")
        if args.output and args.output.resolve().is_relative_to(root):
            raise ValueError("The staging receipt must be outside the checkout")
        if args.mode == "stage" and (not args.expected_plan_sha256 or not args.output):
            raise ValueError("Staging requires the audit plan hash and an external receipt path")
        report = json.loads(args.report.read_text(encoding="utf-8"))
        if args.mode == "stage":
            result = stage_changes(root, report, args.expected_revision, args.expected_plan_sha256)
        else:
            result = validate_changes(root, report, args.expected_revision, args.expected_plan_sha256)
        if args.output:
            save_record(args.output, result)
        print(json.dumps(result, ensure_ascii=False, sort_keys=True))
        return 0
    except (OSError, RuntimeError, ValueError, TypeError, KeyError) as error:
        print("Concept remodeling publication: " + str(error), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
