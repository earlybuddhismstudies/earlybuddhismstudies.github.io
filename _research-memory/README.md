# EBS research memory

The tracked sources and events are permanent across sessions. Generated indexes are disposable. Run the builder from a clean repository root, then use the lookup tool in research-memory. Check the printed Git revision. Use the existing workflow for source validation and the shared work state for task ownership.

## Recording a review

Use `open` for incomplete research. Put bibliographic descriptions in `note`, `limits` or `source_descriptions`; `sources` must be actual HTTPS locators or tracked paths. Use the existing `--append` helper and validate the complete proposed ledger before publication; do not create new `partial` or `revision_blobs` records.

Reuse an existing structured catalogue or review when it already documents the result. Otherwise prepare one JSON object outside the repository. Use a unique lowercase id, kind (question, definition, parallel, conclusion, counterevidence or decision), status (open, reviewed or withdrawn), pages (tracked HTML paths with optional anchors), sources (precise HTTPS references or tracked files), note and limits. Include the relevant opposing evidence and edition information. Cite original sources for reviewed claims. Keep the distinction between source text and interpretation explicit. Do not copy restricted text or private data.

From a clean checkout of the exact reviewed revision run

    python3 scripts/research_memory.py --append < /path/to/event.json
    git diff -- _research-memory/events.jsonl
    python3 -m unittest discover -s scripts -p test_research_memory.py

The helper derives revision and blobs from Git. Verify the resulting record and commit the appended log using a fresh main head. If working through the GitHub connector, use the same schema with the reviewed commit and the Git blob SHA of each local dependency. Preserve all earlier bytes, refresh on conflicts and verify the resulting workflow. Use a new ID with supersedes pointing to the latest event for corrections and withdrawals. Inspect prior events by ID. A failed workflow reports a problem after push and does not undo the commit.

### Historical provenance normalization

The existing reader preserves six exact historical records through complete
canonical-record digest guards. It retains all raw ledger bytes and ordinary
validation. The parallel checkpoint's two omitted local fingerprints are verified
at its recorded revision. The three early partial-report adapters already in the
repository are reused unchanged; the SHT and MN 117 print-scan reports additionally
use exact verified publication snapshots because no review revision or fingerprints
were supplied. Publication snapshots never establish the timing of source review.

The partial historical reports stay `open`. The derived view retains their former
status and mixed source strings in `original_status` and `legacy_source_labels`,
with explicit revision/source-basis fields. Appended open corrections retain the
same limits in `legacy_status` and `source_descriptions` and attribute the earlier
coverage statements without claiming fresh primary-text review. The collection
record keeps all eight pins at its recorded revision, including clearly identified
metadata and checker dependencies. All historical dependency-change flags remain;
newer files never silently replace the recorded pins. These repairs do not upgrade
evidence or create generic acceptance of malformed new records.

## Reuse

Lookup accepts a page, study ID, exact SuttaCentral reference or record ID. Use --all when checking full coverage. Match the exact task snapshot before reusing a queue decision. Event flags are conservative file-level checks. Recheck external sources, versions, context and publication status independently. Review prose outside structured records is available through the cited pages and their Git history. Do not infer a review from a link, a checkpoint, or absence of a flag.

## Automatic reuse

After building the memory, run python3 scripts/research_reuse.py. The main workflow runs both scripts. From the extracted research-memory folder run

    python3 reuse.py study/jhana/index.html
    python3 reuse.py 'research.html#JH-02' --all

Supply a listed ID instead of --all to retrieve the full record, limits, citation keys and source paths. An exact study page key also works when there is no queue task. The first three entries per category are in each brief. All IDs are in the adjacent JSON file. The revision is in reuse/index.json. Use lookup.py for historical decisions.

The script checks recorded comparison and finding hashes with the existing source audit and checks definition catalogue structure. Changed or incomplete records go to recheck. Open questions and coverage limitations are separate. A shared precise Pāli segment can retrieve a previous interpretation or definition. Confirm that the occurrence, topic, speaker and scope correspond and inspect contrary evidence. A thesis remains an editorial proposition. Shared discourse references alone only suggest reading. A blank list can reflect missing links or a study without a structured record. Review the underlying sources as needed. Nothing here changes published prose, verifies doctrine, or closes a research task.

## Recurring Pāli wording

The formulations job reuses the same run's core Bilara index and builds revision-matched memory cards without AI calls. Extract recurring-formulations and run python3 read.py study/jhana/index.html, then add a group ID and optionally a record ID. The exact page key also works for a thesis including its quoted fragment. The adjacent JSON lists all group IDs. Check stats.json against the intended EBS and Bilara revisions and consult the current memory for later corrections.

A segment match requires at least two study keys and two discourse IDs linked by precise references. Concept subpages count as one study and Vinaya chapters share their parent. The Research Findings hub aggregates its individual thesis lists. Other page paths are separate keys. A broad reference can only suggest reading. Where a page has any precise citation to a discourse it receives no additional broad matches for that discourse. Unlinked occurrences of retained wording are supplied for context.

The search covers the Pāli core without headings. Five-token complete segments and eight-token windows use the existing pericope tokenizer. Each seed extends while every occurrence agrees, with complete segments retained separately when necessary. The result is a candidate index, not an exhaustive list of variants. It does not span segment boundaries, reconstruct abbreviations, align translations or establish doctrinal identity. Check the original before quoting. Never transfer an interpretation without checking the speakers, surrounding argument, exclusions and contrary readings.

## AI Work Minimizer

Use the ai-work-minimizer artifact of a successful Concept quality audit. Match stats.json to the requested revision and refresh the live shared work report and lease before acting. No model is called by this job.

    python3 read.py concept/sanna register
    python3 read.py texts/an11.12.html --changes --all

Pass a task key to inspect a single question. The default retains outstanding tasks. Page briefs are available under pages/ even without a queue entry. Expand only the relevant task, memory card, parallel-library source unit and full discourse in the corresponding artifacts. Treat previous interpretations as scoped to their original question. Technical preparation never verifies doctrine.

GitHub checks task and source versions, groups shared parallel retrieval, checks previous finding anchors and editions, and records the work state at build time. The source-unit totals measure grouping potential. They are not measurements of token use, billing or eliminated reviews. Inspect source-units.json for all task keys per pair. changes.json preserves the queue's snapshot decisions and removed keys. Unmatched and legacy decisions remain subject to review.

Use gates.json only for routine scans. automated-only means the technical scan found no queue row or open/recheck signal. no-new-trigger means outstanding tasks have unchanged fingerprints. inspect-flags and check-baseline need investigation. wait reflects an active lease at build time. inspect-delta includes new or changed tasks. A missing cache yields a full baseline. The cached snapshot is the last available build, not a human review. Respect explicit study requests and scheduled backlog work regardless of gate. No schedules, publications, lease or review decisions are modified by this job.

## Primary-text retrieval and source dependencies

Start with [EBS Research Gateway](research-gateway.md), which orchestrates the existing revision-matched indexes, local witness locations and technical retrieval gap logging.

See [Primary Text Corpus](primary-text-corpus.md) and [version-pinned source registry](primary-sources.json). Reuse published or local-only source indexes as appropriate. The optional graph lookup links exact original-text references and broader discourse leads to the current propagation graph. It does not create, revise, or approve findings; use the existing queue, findings and review ledger and retain opposing evidence. No new schedule or AI call is required.

For expanded parallel locations, variant apparatus and a revision-matched historical source review, see [Parallel corpus](parallel-corpus.md). Reuse its metadata-only archive and source-unit leads without creating duplicate review decisions.
