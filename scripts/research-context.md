# Preparing the reading context for one research task

`research_context.py` joins existing research outputs without model calls. It
uses the task and checkpoint selected by `research_work.py`, the matching task
packet, the queue's existing editorial dependencies and the pinned core corpus.
It does not choose a new subject, reserve work or update a review record.

## Saved Saññā selection

For a prepared Saññā register task, `scripts/research-context-selection.json`
can specify up to four distinct discourse IDs in the current task scope.
Record the stable `task_key`, `next_step_digest` from
`research_work.digest(checkpoint['next_step'])` and an array named `uids`.
Choose the IDs editorially when advancing the checkpoint. Never infer them
from free text. Explicit CLI choices take precedence. An outdated selection
falls back to the labelled packet sample. Check the actual basis in start.md.
This selection never grants a lease or revalidates changed dependencies.
The preview groups literal hits within the selected files only.
Always check omitted hits, unavailable witnesses and the full source contexts.

## Checkpoint witnesses

Open `checkpoint-witnesses/start.md` from the same audit. Compare the revision,
task, dependency hash and edition IDs with the selected reading context.
The companion report filters SC Data's full-type edges to the selected bases,
retains both directions and section anchors, and checks the short list against
the complete index. A section anchor may exclude the passage being studied.
The block list points to pinned XML openings only. Read full divisions with
the same audit's agama-definitions reader. Unmapped witnesses, variant readings
and other relation types require independent checks. No CBETA prose is copied.

## Start with the GitHub artifact

The **Concept quality audit** now prepares:

- `research-context`: the next task selected by the existing general queue.
- `research-context-sanna`: the existing Saññā register continuation.
- `research-context-selected`: an additional exact study/category when supplied
  through the workflow's optional `context_study` and `context_category` inputs.

The optional `context_uids` input selects one to eight comma-separated source
IDs already linked to that task. It requires `context_study`. These are explicit
source choices, not instructions for a model to interpret. With no source
selection, the exporter follows only the precise addresses already present in
the task packet, up to four source files. A packet's samples are not necessarily
the next sources named in a saved checkpoint.

Use the requested study's artifact only after the matching audit succeeds.
Open `start.md` first. It names the task, saved continuation, source selection,
available files and gaps. Open only the relevant source or editorial files.
The user's chosen subject and actual checkpoint still take precedence over a
general queue ranking or a packet's sample order.

Both the page-creation writer and the template writer explicitly request a
fresh quality audit after their bot commit, because that push does not start
ordinary push workflows. Each also requests the Pages build independently.
Check the separate run and its revision; an accepted refresh request alone is
not a completed audit or a usable new context.

## What the folder contains

- `manifest.json`: task identity, revisions, source selection, upstream limits
  and the outcome of preparation. `status.json` separately preserves the work
  selector's report; a task marked ready there does not establish a valid export.
- `packet.json`: the selected existing task packet.
- `checkpoint.json`: the current work report and continuation information.
- `editorial/`: complete normalized text extracts of the sections already named
  by the task's dependency records, with source paths and fingerprints.
- `sources/`: every ordered original segment and heading in each selected
  available indexed Pāli source file, with segment IDs and edition provenance.

Whole indexed files can contain more than one discourse identifier. The export
preserves those boundaries and lists the included identifiers. It does not
expand abbreviations, restore missing text or supply a translation. Normalized
editorial extracts are not byte-identical copies of the original HTML. Read the
original linked pages when layout, embedded material or markup matters.

Chinese and other non-Pāli witnesses remain source links and explicit gaps or
follow-up pointers. Earlier-edition records still require rechecking. Gathering
the context does not establish agreement, relevance, coverage or review of it.

## Select another task locally

Use a clean checkout and artifacts from one applicable successful audit. Relative
input paths resolve against `--repo`. Put the output in a new directory outside
the checkout; an existing output is not silently combined with a fresh export.

```bash
python3 scripts/research_context.py \
  --repo /path/to/clean/ebs \
  --queue /path/to/artifacts/research-queue/index.json \
  --packets /path/to/artifacts/task-packets \
  --core /path/to/artifacts/research-core/core.sqlite \
  --study concept/sanna --category register \
  --out /tmp/ebs-sanna-context
```

Use `--task-key` for one exact stable task. Repeat `--uid` to select exact source
IDs for that task. `--max-sources` accepts one to eight, with four as the default.
Selections outside the known task material remain visible errors rather than
being quietly substituted. No complete source text is placed in the short
starting summary.

## Applicability and diagnostics

The exporter reuses the work-state revision guard, including the allowed
state-only interval, current checkout checks and committed state history. It
checks the selected packet's snapshot, task key, dependency hash, study,
category, EBS revision and source pins. Editorial section fingerprints are
checked against the actual source before export.

Distinguish a prepared context from a task that is ready to resume. A checkpoint
requiring revalidation may be accompanied by current material to support that
revalidation; it is not silently renewed. No matching task, blocked work,
another worker's reservation, unavailable sources and invalid or stale inputs
retain separate diagnostic outcomes. A report-only outcome is not evidence that
the research backlog is empty or that a study is complete.

`prepared_with_limits` identifies a usable preparation with explicit upstream
limitations. Missing exact segment addresses stay visible even when the broader
source file is available. Legitimate report-only outcomes exit successfully so
an empty selection or another worker's reservation does not break the research
audit; invalid or mixed inputs return exit code 2.

The command never changes the queue, state, studies, source pins or publication
status. Counts and byte sizes describe the produced files. They are not token
measurements, AI savings percentages or account-usage measurements.
