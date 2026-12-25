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
