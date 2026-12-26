# EBS research orchestrator

The orchestrator is a thin coordinator over existing EBS infrastructure. It does
not replace Research Gateway, Research Work, Research Memory, AI Work Minimizer,
Research Propagation or Page Factory.

It creates a bounded manifest and a short `start.md` from deterministic artifacts
already available in a checkout or Actions run: the current research queue,
resumable `scripts/research-work.json`, research-memory records and page requests.

It selects only an existing unfinished task within an explicitly supplied study
and category. It never interprets a source, changes a lease, marks research
complete, edits a page or calls a model.

Example:

```bash
python3 scripts/research_orchestrator.py \
  --queue research-queue/index.json \
  --state scripts/research-work.json \
  --memory _research-memory/events.jsonl \
  --study concept/viveka \
  --category definitions \
  --out research-orchestrator
```

The generated packet is a routing aid. The selected task still requires the
existing Research Work lease and current-revision checks before any source edit.
Missing generated artifacts are reported as limits, not silently treated as an
empty queue.

The first implementation deliberately remains read-only. Future extensions
should call the established scripts and artifacts instead of duplicating their
state.

## Compact handoff

The orchestrator artifact contains only the task summary, selected department, bounded instructions and a pointer to the separate `research-context` artifact. It does not duplicate full source files. Open the full context only after checking `start.md`, `manifest.json` and `context-pointer.json`, and then read only the required complete source or editorial file.
