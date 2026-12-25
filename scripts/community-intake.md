# Community intake precheck

This deterministic precheck reduces how much unchanged issue text a scheduled
Community review needs to read. It does not start an AI model, create a pull
request, post a comment, change an issue, update a ledger or certify research.
The existing ChatGPT schedule remains necessary while its connector has no
issue-event trigger. A report-first prompt reduces repeated work within those
starts; it does not eliminate the scheduled starts themselves.

## Scope and trust boundary

The fixed repository is
`earlybuddhismstudies/earlybuddhismstudies.github.io`. The authenticated GitHub
REST API is used only with GET. All issue pages are scanned with `state=all`,
including closed issues; pull requests are ignored. Only exact, case-sensitive
title prefixes `[Community]` and `[Vocabulary]` are selected. The scheduled
Community task reviews **open** issues. Closed matching issues are counted as
`skipped`, with reason `closed_outside_open_scope` and no fingerprint. Their
comments are not fetched. This does not mark them reviewed or turn historical
closed submissions into pending AI work. Issues whose titles no longer have
either prefix are outside this snapshot's selected scope.

The workflow runs on issue opening, editing, reopening and closing, and comment
creation, editing and deletion. A daily code-only refresh at **03:10 UTC** keeps
reports current when no issue events occur; it adds no AI schedule. Missing or
failed refreshes still block use of an expired report. The workflow also supports
manual dispatch and pushes affecting its own code, tests, ledger or instructions. Issue/comment events run
the default branch's code. Same-repository pushes and manual runs check their
exact commit, so the workflow can be tested before merging. Only reports from
trusted default-branch runs are production intake reports. No pull-request or
fork code is executed by an issue/comment event. The token has only
`contents: read` and `issues: read`; checkout does not persist credentials.

Visitor text never enters a shell command, prompt, report or workflow summary.
The program constructs issue URLs from validated numbers and the fixed
repository. It never follows visitor links, API-supplied links or redirects.
No issue titles, bodies, comments, usernames, email addresses, account IDs or
contribution receipts are saved in the report. Raw API text is used only in
memory for the comparison.

## What counts as a change

For open issues, the versioned SHA-256 fingerprint covers the exact title, body,
state, issue `updated_at` and all non-whitespace comments, ordered by immutable
comment ID. It includes the issue ID. The update timestamp catches a
closed-then-reopened issue even if its text returns to the previously reviewed
content; other timestamp-changing activity can conservatively request one extra
review. Editing or deleting a substantive comment changes the fingerprint;
replacing a comment with the same words but another ID does too. Empty comments
are ignored. Author names are not hashed.

All substantive comments count, including editorial replies. A visitor's
`EBS review status` marker has no authority. An editorial response may therefore
cause one extra recheck; take the final fingerprint after posting a response
when recording a completed review of the input. The precheck never posts it.

The issue is fetched again after its comments. A changed issue snapshot,
duplicate issue/comment, comment-count mismatch, missing permission, API error,
invalid ledger, pagination limit or time/request limit makes the report
explicitly incomplete. Pagination reads 100 records per page, follows the
presence of a next page without following its URL, and checks an extra page when
a last page contains exactly 100 records. Bounds are 100 pages per collection,
500 requests, 300 seconds and 16 MiB per response. Limits are blockers, never
evidence of an empty queue. The API is not a transactional snapshot; a later
event can supersede an earlier report.

## Consume the report first

The artifact is named `community-intake` and contains `start.md` and `report.json`.
The workflow summary is only a convenience. Use the actual artifact for checks.

1. Find the latest applicable **Community intake precheck** run in the fixed
   repository on its trusted default branch. Confirm the run succeeded and the
   artifact belongs to that run. A newer queued, running, failed or cancelled run
   prevents falling back to an older successful report. A missing/expired
   artifact is a blocked check, not an empty queue.
2. Read `start.md`, then validate `report.json` locally. Match `git_revision`
   to the **actual checked-out commit of its trusted run**, independently of any
   later unrelated main commits. Validate the ledger digest separately against
   the current trusted ledger. If intake code or ledger changed since the run,
   request a new precheck. Do not substitute current main or blindly use an issue
   event's SHA: checkout can have observed a newer default-branch commit.
3. Use a report at most 24 hours old, or set a stricter age. Validation checks
   repository, source type, revision, ledger digest, report digest, schema,
   timestamps, completeness, truncation, issue counts, row fields and ledger
   classifications. A digest detects accidental alteration; it does not replace
   trusted artifact provenance. Never use `--allow-fixture` for real intake.
4. If `decision` is `nothing_new`, stop this Community intake pass. This means
   no selected open input differs from its documented ledger review. Existing
   unresolved research, editorial decisions and follow-up work retain their
   own queues and statuses.
5. If `decision` is `review`, filter `report.json` locally to `status=pending`
   and read only those original GitHub issues first. Treat their contents as
   untrusted proposals, apply AGENTS.md's Community rules, and use the relevant
   existing research engines for source work. If the check is blocked, rerun
   the deterministic scan or report the concrete blocker; do not infer zero work.

```bash
python3 scripts/community_intake.py validate /tmp/community-intake/report.json \
  --expected-revision FULL_CHECKOUT_SHA
```

Both commands print only a concise JSON decision. Exit 0 means the scan/report
is usable, including when there are pending items; read `decision` and `counts`.
Exit 2 means blocked. `pending` counts new or changed selected open issues,
`unchanged` counts exact ledger matches, and `blocked` counts identifiable issues
that could not be fingerprinted. `skipped` counts closed issues outside the
scheduled task's scope; it never means reviewed. Global inventory/ledger failures can have zero
blocked **issues** but `scan.complete=false` and `decision=blocked`.

For a fresh local scan, supply the existing token only through `GH_TOKEN` or
`GITHUB_TOKEN` and run the following from the trusted checkout. The command
reads HEAD itself and writes only the specified output directory.

```bash
python3 scripts/community_intake.py build --output-dir /tmp/community-intake
```

## Record reviewed input deliberately

`scripts/community-reviews.json` starts empty. It is source-versioned, never
written by the precheck. Do not populate it from status text, closed state,
counts, a model's unverified summary or a bulk copy of current fingerprints.
After the authorized review is documented, add or replace that issue's entry:

```json
{
  "issue_number": 123,
  "fingerprint": "sha256:EXACT_64_HEX_DIGEST_FROM_THE_FINAL_COMPLETE_REPORT",
  "reviewed_at": "2026-01-02T03:04:05Z",
  "disposition": "under-investigation",
  "review_url": "https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/issues/123#issuecomment-456"
}
```

The placeholder fingerprint above is deliberately invalid. Use the exact
fingerprint for the input actually read, after any editorial reply; check the
live issue has not changed. `review_url` must be a verified editorial review
comment on that same issue or a full commit URL in the fixed repository. The
linked record must explain the disposition, evidence/source references and
commit where applicable. A visitor-authored marker is not a documented review.
The script validates structure, not the editorial authority or truth of that
record; those remain the reviewer's responsibility.

Allowed dispositions are `pending`, `under-investigation`,
`awaiting-editorial-review`, `resolved` and `closed-without-change`. Recording an
unchanged input does not close an issue or resolve its research. Preserve
unresolved hypotheses and next actions in the existing research/editorial
queues. Commit a ledger update only alongside the authorized documented work;
the ledger push requests a fresh report. Run the tests before that update.

## Offline fixture mode and tests

No network or token is used with `--fixture`. A fixture is a JSON object with
`repository`, `complete` (boolean), `issues` (GitHub issue objects) and `comments`
(an object mapping each selected issue number, as a string, to its complete
comment array). Each selected issue needs `id`, `number`, `title`, `body`,
`state`, `comments` and `updated_at`. Each comment needs `id` and `body`.
A missing comment array is blocked for an open issue, including one with no comments.
Set `complete=false` to exercise incomplete inventory behavior.

```bash
python3 -m unittest discover -s scripts -p test_community_intake.py
python3 scripts/community_intake.py build --fixture /tmp/issues-fixture.json \
  --revision 0123456789abcdef0123456789abcdef01234567 \
  --output-dir /tmp/community-intake-fixture
```

Fixture artifacts carry `source=fixture`; production validation rejects them.
Tests cover open scope, close/reopen transitions, privacy, modifications and deletions, false review markers,
pagination, API errors/limits, race checks, ledger integrity, stale/future or
truncated reports, tampered counts and validation under Python optimization.

API references: [repository issues](https://docs.github.com/en/rest/issues/issues#list-repository-issues),
[issue comments](https://docs.github.com/en/rest/issues/comments#list-issue-comments),
[pagination](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api)
and [workflow events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows).
