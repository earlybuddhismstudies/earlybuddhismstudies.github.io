# Resumable research work

`research_work.py` coordinates bounded work on the existing research queue. It
does not perform source review, establish a research finding, certify coverage,
modify Research Findings or write `queue-reviews.json`. A completed **work item**
can still be present in the queue. Its disposition must be assessed separately.

New work states begin empty. Existing records may import a documented published
checkpoint, clearly identified as an import. Do not invent a starting checkpoint.
When no record exists, read the matching published research log and task packet,
then record the actual continuation point with its source. If importing an earlier
log, state explicitly that it is an imported checkpoint and that no new source
review was performed. Keep preliminary observations in `unreviewed_notes`.

## Read a compact continuation packet

```bash
python3 scripts/research_work.py build \
  --queue research-queue/index.json \
  --state scripts/research-work.json \
  --study concept/sanna --category register \
  --current-revision FULL_CHECKED_OUT_COMMIT \
  --out research-work
```

Open `research-work/start.md` and `next.json`. `status.json` provides machine
readable provenance, the state revision and digest, attention items and observed
counts. The next packet's byte count is measured from the actual serialized
packet; no token-cost estimates are invented. The full task remains in its
matching `task-packets` artifact. Reports never change state.
Long verification summaries and observation lists are bounded in the next
packet, with total counts and `full_checkpoint_pointer` identifying the complete
record in the supplied state file. The next step itself is retained in full.

`report` prints the report without writing files. `select` prints only the next
packet when one exists, otherwise the diagnostic report. `show --task-key KEY`
restricts the report to that exact stable key. All read commands accept exact
`--study`, `--category` and `--task-key` filters together. They never substitute
another study or category when no match exists. This allows a scheduled Saññā
register/formulation task to retain that scope even when definitions sort first
in the general queue. Without a filter, the existing queue priority applies;
saved resumable work wins ties before new work. Live leases owned elsewhere,
blocked items and already completed work are shown and counted separately.

Supply `--owner scheduled-concepts` to recognize that public worker's active
lease in a report. A worker label is a public role, **not a private chat ID**.
Only public, actionable summaries, references, next steps and blockers belong
in this file. Never store private deliberations, personal data or credentials.

`--as-of 2026-12-26T09:00:00Z` makes a report reproducible at a fixed time. It is
not available to mutation commands, which use the actual UTC clock.

## Freshness and state-only commits

The queue requires schema version 2 and dependency schema version 1. Each row
has a stable `task_key`, a dependency hash and an exact snapshot ID. Changed
dependencies require explicit revalidation; neither lease expiry nor a missing
queue row completes work. A revision-only change with identical task
dependencies preserves the earlier work's applicability.

Read commands and mutations normally resolve the intended current commit from
`GITHUB_SHA` or the local Git checkout. `--current-revision SHA --repo PATH`
requires that checkout to be at the supplied full commit, verifies that the
queue commit is an ancestor, and checks committed changes, the staging index,
the working tree and a bounded untracked-path inventory. Only these tracked
paths may differ without a new queue:

- `scripts/research-work.json`
- `scripts/community-reviews.json`
- `AGENTS.md`
- `project-guide.html`
- `_maintainers/project-handbook.md`

Fresh `AGENTS.md` and maintainer-handbook instructions still have to be read.
The Project Guide is visitor documentation, not an instruction file. The report lists changed instruction files under
`revision_compatibility.instructions_to_reread`. The check fails for source,
code or unrecognized file changes, missing Git history, or another checkout
revision. Untracked sources also block reuse, even if ignored by Git. Named
generated artifact directories/files in `ARTIFACT_DIRECTORIES` and
`ARTIFACT_FILES`, plus Python's script cache, are exempt only as untracked
artifacts. These include the existing queue, task-packets, corpus and audit
outputs, and the two standard work report directories; custom outputs should
go outside the checkout. A tracked edit in these directories is not exempt.
The mutation must resolve a current Git commit; there is no offline CLI claim.
`--expected-queue-revision SHA` on **read commands** supports an exact
offline artifact check without consulting the working checkout. It asserts the
expected queue revision; it does not prove that remote main is still there.
For source changes, use a fresh applicable successful audit and matching queue.

`missing_queue`, `invalid_queue`, `stale_queue`, `unconfirmed_queue`,
`queue_comparison_required`, `missing_state` and `invalid_state` are diagnostic
outcomes, never an empty backlog. A valid queue with no matching rows is reported
as `no_matching_queue_items`; even this does not establish study completeness.
Saved work absent from the current queue remains visible as `missing_from_queue`.
With a current-revision guard, a working state older than or divergent from its
committed version is reported as `stale_state`. Legitimate local additions are
shown as events ahead of the inspected commit; they still need shared publication.

## Claim, checkpoint and release

Copy the stable key, snapshot ID, dependency hash, queue revision, state revision
and state digest from the current `next.json`. Every mutation requires all six;
the expected revision and digest are a compare-and-swap check on the whole state.

```bash
python3 scripts/research_work.py claim \
  --queue research-queue/index.json --state scripts/research-work.json \
  --task-key KEY --snapshot SNAPSHOT --dependency-hash DEPENDENCIES \
  --queue-revision QUEUE_COMMIT \
  --expected-revision STATE_REVISION --expected-digest STATE_DIGEST \
  --owner scheduled-concepts --lease-seconds 900
```

The response contains the new state revision/digest and `lease.token`. Subsequent
`checkpoint`, `renew`, `release` and `complete` calls need that token, the same
owner, the current queue identity and the latest expected state revision/digest.
A lease lasts 30–1,800 seconds (15 minutes by default). `renew` extends an active
lease without changing the research checkpoint. A stale token or expired lease
cannot authorize a write, even if its owner label is reused.

`checkpoint` accepts:

- `--next-step "A precise next source or action"`
- `--verified-summary "What was actually checked" --reference EXACT_REFERENCE`
- repeated `--blocker` and `--unreviewed-note` values
- `--clear-blockers` or `--clear-unreviewed` when explicitly resolved
- `--status in_progress|ready|paused|blocked`

Omitted fields preserve earlier work. A verified summary requires exact
references and retains its own snapshot provenance. References may be source
addresses such as `sn8.4:3.1`, exact HTTP(S) source links, or repository file paths
with an optional anchor. An assertion plus a reference is a contributor's
recorded verification, not verification by this script. Unreviewed observations
remain separate. Blocked status requires a blocker.

`release` defaults to paused, keeps every checkpoint field and removes the
lease. A paused/blocked/ready checkpoint also releases it. Expired in-progress
work is reported as interrupted; a new `claim` acquires a new token and preserves
the previous next step, verification, blockers and observations. Every mutation
appends a public checkpoint event; earlier work is not silently discarded.

`revalidate` is required when the snapshot or dependencies changed. It needs
`--reason`, one or more `--reference` values and a concrete `--next-step`, plus
the token if a live lease already exists. It acquires a fresh lease and records
the new queue provenance. Previous verification is retained with its original
provenance and marked as old until explicitly checked again. It can also
explicitly reopen an already completed work item. Another live owner prevents
takeover; an expired token cannot authorize revalidation.

`complete` requires an active matching lease, reason, evidence references, a
concrete next step and no unresolved blockers. It changes only this bounded
work item's status. The next step can be a separate assessment of the queue
disposition or related study work. Remaining unreviewed leads stay visible.

## Two chats and shared main

**A local claim is not a global reservation.** Different checkouts do not share
the local filesystem lock. Before acting on a task:

1. Read/fetch current shared GitHub main and the current state from that exact
   commit. Read fresh instructions and obtain a compatible queue.
2. Select/claim locally with the expected state revision/digest.
3. Persist that concrete state update to shared main using a GitHub commit
   operation with the exact `expected_sha` parent, or an ordinary fast-forward
   push from the inspected parent. Never force-push or blindly merge state.
4. If the parent changed, discard the unreserved local claim, reload the winning
   shared state, recompute selection and retry. Confirm the committed lease
   before treating the work as globally reserved.
5. Apply the same checked-parent procedure to checkpoints, renewals, release and
   completion. Before resuming after interruption, fetch main again and inspect
   the active owner, expiry and dependency status.

Before a mutation, the CLI also reads canonical `scripts/research-work.json`
from the supplied current commit. The working state must match it exactly at
the same revision, or extend its full checkpoint and lease history without
divergence. A stale local copy therefore cannot replace an already committed
owner or erase newer work merely by supplying its own old revision and digest.
Local sequential updates may append to the same committed baseline; global
reservation still requires the checked-parent publication above.

### Checkpointing after actual source edits

Publish the claim before editing and retain ownership while preparing the
source change. If renewal is needed while the working checkout is dirty, use a
separate clean checkout of current main and fresh shared state to renew the
lease, publishing that renewal with the same checked-parent rule. Do not waive
the dirty-source guard or release ownership merely to prepare an edit. Renew
before publishing if the lease is close to expiry.

Publish the source change while retaining the lease, then obtain the successful
audit and queue for that source revision. If the task's dependency hash and
snapshot are unchanged, checkpoint directly. If they changed, `revalidate` with
references to the concrete work and changed source, then checkpoint the result
and release. Revalidation records what was actually checked; it does not demand
repeating sound research. Keep unpublished observations locally until those
inputs are available. If the lease expired, reread shared main, check that no
other worker owns the task, and reacquire (or revalidate against changed
dependencies) before saving. An audit failure or missing queue is a blocker,
not permission to save against stale dependencies.

Source/code changes trigger the research audit; state-only commits use its same
queue through the guarded allowed-path interval. This avoids an audit loop for
each claim or checkpoint. Release before editing only when deliberately
abandoning that work and recording its continuation point.

The CLI uses a local advisory lock, validates the expected state revision and
digest, writes a temporary file, fsyncs and atomically replaces the state.
`scripts/.research-work.json.lock` is a local coordination file and must not be
committed. A conflict exits 3; invalid inputs or missing prerequisites exit 2.
Re-read shared state before retrying a failed or uncertain write. CLI checks
cover supplied files and Git history; the caller must verify remote main and
the upstream audit's successful outcome.

## Lightweight validation

```bash
python3 scripts/research_work.py validate-state --state scripts/research-work.json
python3 -m unittest discover -s scripts -p 'test_research_work.py'
```

State validation needs neither a queue nor corpus artifacts. It checks schema,
IDs, timestamps, evidence fields, ownership shape, full revision history and the
latest checkpoint. It does not declare any source statement true. Keep state-only
CI separate from expensive corpus builds; report generation remains read only.
