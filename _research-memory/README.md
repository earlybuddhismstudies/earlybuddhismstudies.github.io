# EBS research memory

The tracked sources and events are permanent across sessions. Generated indexes are disposable. Run the builder from a clean repository root, then use the lookup tool in research-memory. Check the printed Git revision. Use the existing workflow for source validation and the shared work state for task ownership.

## Recording a review

Reuse an existing structured catalogue or review when it already documents the result. Otherwise prepare one JSON object outside the repository. Use a unique lowercase id, kind (question, definition, parallel, conclusion, counterevidence or decision), status (open, reviewed or withdrawn), pages (tracked HTML paths with optional anchors), sources (precise HTTPS references or tracked files), note and limits. Include the relevant opposing evidence and edition information. Cite original sources for reviewed claims. Keep the distinction between source text and interpretation explicit. Do not copy restricted text or private data.

From a clean checkout of the exact reviewed revision run

    python3 scripts/research_memory.py --append < /path/to/event.json
    git diff -- _research-memory/events.jsonl
    python3 -m unittest discover -s scripts -p test_research_memory.py

The helper derives revision and blobs from Git. Verify the resulting record and commit the appended log using a fresh main head. If working through the GitHub connector, use the same schema with the reviewed commit and the Git blob SHA of each local dependency. Preserve all earlier bytes, refresh on conflicts and verify the resulting workflow. Use a new ID with supersedes pointing to the latest event for corrections and withdrawals. Inspect prior events by ID. A failed workflow reports a problem after push and does not undo the commit.

## Reuse

Lookup accepts a page, study ID, exact SuttaCentral reference or record ID. Use --all when checking full coverage. Match the exact task snapshot before reusing a queue decision. Event flags are conservative file-level checks. Recheck external sources, versions, context and publication status independently. Review prose outside structured records is available through the cited pages and their Git history. Do not infer a review from a link, a checkpoint, or absence of a flag.

## Automatic reuse

After building the memory, run python3 scripts/research_reuse.py. The main workflow runs both scripts. From the extracted research-memory folder run

    python3 reuse.py study/jhana/index.html
    python3 reuse.py 'research.html#JH-02' --all

Supply a listed ID instead of --all to retrieve the full record, limits, citation keys and source paths. An exact study page key also works when there is no queue task. The first three entries per category are in each brief. All IDs are in the adjacent JSON file. The revision is in reuse/index.json. Use lookup.py for historical decisions.

The script checks recorded comparison and finding hashes with the existing source audit and checks definition catalogue structure. Changed or incomplete records go to recheck. Open questions and coverage limitations are separate. A shared precise Pāli segment can retrieve a previous interpretation or definition. Confirm that the occurrence, topic, speaker and scope correspond and inspect contrary evidence. A thesis remains an editorial proposition. Shared discourse references alone only suggest reading. A blank list can reflect missing links or a study without a structured record. Review the underlying sources as needed. Nothing here changes published prose, verifies doctrine, or closes a research task.
