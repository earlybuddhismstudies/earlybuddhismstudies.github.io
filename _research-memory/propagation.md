# Research propagation and consistency

This layer extends the existing permanent memory, exact-passage impact engine,
research queue, quality audit and AI Work Minimizer. No model is called, no new
schedule or wake-up signal is introduced, and no study is automatically edited.
The existing EBS research memory workflow builds the propagation artifact at the
same revision, after building the central memory and reuse index.

## Registry and coverage

The registry is a generated view of the existing append-only events, definitions,
parallel records and Research Findings cards, including their original evidence
profiles, edition pins, status, qualifications, counterevidence and provenance.
Attributed secondary-source review records are imported separately without
certifying their underlying witnesses. Do not copy these records into another
manually maintained database. New substantive results belong in the established
structured registers or memory event ledger. The registry uses existing record IDs;
a correction to an event must supersede it rather than erase it.

The graph inventories all HTML content already indexed by research_memory.py,
including subsidiary pages, legacy pages and illustrations' surrounding prose,
as well as the tracked guided-course lesson data, curriculum and reading passages.
It records exact source addresses, discourse-level addresses, normalized concept
mentions and directional editorial links. Navigation, scripts, styles and footers in
HTML are excluded. Explicit source/segment matches are stronger routing hints than
a lexical match. Incoming page links are followed up to two steps from origin
pages; known hubs do not serve as indirect bridges. Topic and link edges are
candidate dependencies, not proof of shared interpretation.

Coverage gaps are screening leads for historical material not yet in the registry.
The build reevaluates all registered findings against all inventoried pages, even
without a new commit to that finding; it therefore covers previously existing
research and newly created pages. Unstructured findings not in an existing record
must still be identified and registered in scoped editorial work. Unlinked
paraphrases, untranslated equivalents, unrecognized source identifiers, dynamically
generated content not declared above, and unknown dependencies may be missed.
This is not a comprehensive semantic audit or a guarantee of textual correctness.

## Using the artifact

Extract the current successful workflow's research-memory artifact, then:

    cd propagation
    python3 lookup.py --stats
    python3 lookup.py --finding sa615-jhana-vocabulary-followup
    python3 lookup.py --page study/vitakka/index.html
    python3 lookup.py --page study/vitakka/index.html --all

Check stats.json against the exact intended commit. A failed or missing artifact
is not an empty queue. Read only the selected finding, candidate page and relevant
primary sources. For study work continue to use matching quality, impact,
research-queue, task-packet, research-work and AI Work Minimizer reports. This
supplementary cross-site queue covers destinations outside the existing indexed
study queue. It does not claim a shared task lease or bypass the existing state
guards. For deleted/changed blocks consult the established cumulative impact report
with its last reviewed baseline as well.

Review priorities: exact segment, changed/retired evidence first; then direct
origin/discourse/link; then broader lexical/indirect candidates. Group a shared
source review across pages, but decide the implications for each separately. The
consistency report flags source rechecks, missing origins, mixed evidence roles,
unprofiled hypotheses, missing source addresses, retired findings and coverage
gaps. Different evidence roles at one address are not proof of a contradiction;
read complete passages and competing readings. Correct the underlying register or
article only after scholarly review.

## Recording implementation

For each candidate, append a JSON line to propagation-reviews.jsonl containing
exactly:

    {"finding":"<record ID>","page":"<tracked path>","snapshot":"<current 64-character hash>","status":"updated","reason":"<specific decision and limitations>","sources":["<precise original source and/or revision/anchor>"]}

Other allowed terminal statuses are no-change and not-relevant. All require a
documented substantive reason and source; no automated inference may write them.
Use explicit manual review rather than marking all candidates resolved in bulk.
For an actual edit, obtain the new post-edit artifact and record the confirmed
post-edit snapshot. A changed target blob, finding fingerprint or candidate
dependency causes reopening. Reviews are append-only and stale or missing targets
are retained and reported. Never mark a finding fully addressed while any
identified relevant candidate is pending, or claim that all possible relationships
are known. For no-change decisions record why and what was checked.

Keep the existing task queue and work-state decisions separately intact. A
propagation decision is not canonical evidence, a source comparison, a task
reservation, nor a review of every finding on a page. A completed finding requires
documented per-target dispositions, not a count of lexical matches.

The workflow generates only artifact files; it does not commit generated queues
or start AI tasks. No new public visitor interface or publication is required.

## Need-driven routing and bounded reading

The same-run Concept quality audit exports only a compact propagation summary to
the existing AI Work Minimizer, whose propagation-gates.json includes every
inventoried page, priority counts and a digest of its pending snapshots. The
existing cache distinguishes changed from unchanged pending sets. This is a
supplementary screening signal, not a new task type or a new wake-up channel;
the existing Saññā and contribution signal scopes stay unchanged. A page may
have no existing study task but pending propagation screening. The full current
research-memory artifact is required for substantive work.

Use --priority 1, --priority 2 or --priority 3 to select stronger or broader
leads. The default lookup presents at most 30 candidates and counts the rest;
--limit changes the preview, --all expands it and includes reviewed items.
Priorities and counts are candidates, not scholarly judgments. A large historical
backlog should be screened in groups by finding, source, section and priority.
Do not spend an AI call on every lexical match, or silently discard lower-tier
leads. The same source can be read once and the specific relevance assessed
for multiple targets; record per-target decisions only when actually assessed.
