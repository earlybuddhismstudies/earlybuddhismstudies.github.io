"""Request publication after a bot commit. Legacy requests keep their receipt;
custom Pages mode dispatches the single serialized publisher. Neither acknowledges
a live deployment until the publisher checks its public commit marker.
"""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
from urllib.parse import quote


API_VERSION = "2022-11-28"


def api(repository, suffix="", method="GET", fields=None):
    endpoint = "repos/" + repository + suffix
    command = ["gh", "api", "--method", method,
               "-H", "Accept: application/vnd.github+json",
               "-H", "X-GitHub-Api-Version: " + API_VERSION]
    for key, value in (fields or {}).items():
        command.extend(["-f", f"{key}={value}"])
    result = subprocess.run(
        command + [endpoint],
        capture_output=True, text=True, check=False,
    )
    if result.returncode:
        raise RuntimeError(f"GitHub API request failed: {method} {endpoint}")
    return json.loads(result.stdout) if result.stdout.strip() else {}


def validate_site(repository_data, site, branch="main"):
    """Fail before committing if the existing publishing route has changed."""
    if not isinstance(repository_data, dict) or not isinstance(site, dict):
        raise ValueError("GitHub returned an invalid Pages configuration")
    if repository_data.get("default_branch") != branch:
        raise ValueError("The template branch must still be the default branch")
    if site.get("build_type") == "workflow":
        return
    if site.get("build_type") != "legacy":
        raise ValueError("Unsupported Pages publishing source; settings were not changed")
    source = site.get("source") or {}
    if not isinstance(source, dict) or source.get("branch") != branch or source.get("path") != "/":
        raise ValueError("Pages must publish the repository root on the template branch")


def validate_request(response):
    if not isinstance(response, dict):
        raise ValueError("Pages returned an invalid build response")
    status = response.get("status")
    if not isinstance(status, str) or status not in {"queued", "building", "built"}:
        raise ValueError("Pages did not acknowledge a build request")
    error = response.get("error")
    if error is not None and (not isinstance(error, dict) or error.get("message")):
        raise ValueError("Pages reported a build error")
    # The authenticated, fixed POST endpoint establishes the request's origin.
    # Its optional URL is opaque receipt metadata, never a request destination.


def save_record(path, record):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("check", "request"))
    parser.add_argument("--repository", default=os.getenv("GITHUB_REPOSITORY"))
    parser.add_argument("--branch", default="main")
    parser.add_argument("--commit", help="Exact pushed commit; required when requesting a build")
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", args.repository or ""):
        parser.error("A valid owner/repository is required")
    if not re.fullmatch(r"[A-Za-z0-9_/-]+", args.branch):
        parser.error("Invalid branch")
    if args.mode == "request" and not re.fullmatch(r"[0-9a-f]{40}", args.commit or ""):
        parser.error("--commit must be the full pushed commit SHA")
    if not os.getenv("GH_TOKEN"):
        parser.error("GH_TOKEN is required; this helper does not request credentials")

    record = {"repository": args.repository, "branch": args.branch,
              "mode": args.mode, "requested_commit": args.commit,
              "status": "not-requested", "request_attempted": False,
              "request_http_success": None, "request_accepted": False,
              "deployment_verified": False}
    try:
        repository_data = api(args.repository)
        site = api(args.repository, "/pages")
        if isinstance(repository_data, dict) and isinstance(site, dict):
            record["observed_source"] = {
                "default_branch": repository_data.get("default_branch"),
                "build_type": site.get("build_type"), "source": site.get("source"),
            }
        validate_site(repository_data, site, args.branch)
        build_type = site["build_type"]
        record["publishing_source"] = {"build_type": build_type, "branch": args.branch, "path": "/"}
        if build_type == "workflow" and args.mode == "request":
            record.update(status="requesting", request_attempted=True)
            save_record(args.output, record)
            # The publisher checks out latest main, so newer commits do not invalidate this request.
            response = api(args.repository, "/actions/workflows/ebs-pages-publication.yml/dispatches",
                           method="POST", fields={"ref": args.branch})
            record.update(status="accepted", request_http_success=True, request_accepted=True,
                          build_status="dispatched", build_receipt=response)
            print("Serialized Pages publisher dispatched; live verification is performed by that workflow.")
            return
        if args.mode == "request":
            head = api(args.repository, "/git/ref/heads/" + quote(args.branch, safe=""))
            if (head.get("object") or {}).get("sha") != args.commit:
                raise ValueError("The branch advanced after the template commit; no build was requested")
            record.update(status="requesting", request_attempted=True)
            save_record(args.output, record)
            response = api(args.repository, "/pages/builds", method="POST")
            record.update(status="response-received", request_http_success=True, build_receipt=response)
            if isinstance(response, dict):
                record.update(build_status=response.get("status"), build_url=response.get("url"))
            # Persist the complete acknowledgement before interpreting it. An
            # interpretation error must not hide a successful request or invite
            # a blind retry of a build already queued by GitHub.
            save_record(args.output, record)
            print(json.dumps({"event": "pages-build-response", "status": record.get("build_status"),
                              "url": record.get("build_url"), "request_http_success": True}, ensure_ascii=False))
            validate_request(response)
            record.update(status="accepted", request_accepted=True)
            print("GitHub Pages build request accepted; deployment is tracked by the Pages workflow.")
        else:
            record["status"] = "source-checked"
            print("Existing GitHub Pages publishing source checked.")
    except (RuntimeError, ValueError, TypeError, KeyError) as error:
        record.update(status="error", error=str(error))
        if record["request_attempted"]:
            record["retry_note"] = "A build request was attempted. Inspect its stored receipt and existing Pages runs before retrying."
        raise SystemExit(str(error)) from error
    finally:
        save_record(args.output, record)


if __name__ == "__main__":
    main()
