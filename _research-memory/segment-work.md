# Reading and preserving segment work

The Concept quality audit builds segment-memory from the Git history of
segment-notes.json, events.jsonl, the review registers, linked pages and
the pinned Bilara core. The downloadable index and HTML drafts are disposable
derivatives. Keep durable notes in Git. Never publish generated drafts directly.

Open research-budget/budget.json first. Its 8192-byte ceiling applies to
initial routing only. Never truncate a source or independent witness to fit.
Check audit revision, work state and reservations before reading or editing.
A priority sample cannot select a task. On a missing cache, change counts are
unknown. Card changes include links and study associations. These are not counts
of newly composed texts, tokens or account spending. Delivery counts from
the signal job refer to distinct claim files at checkout, not finished work.

Use the exact reference to look up segments.json locally. The original and
its fingerprint refer to the unmodified Bilara segment. Check full source
context separately. Follow the keyed records in memory-links.json, original
event ledger and same-run reuse report. Group shared retrieval by exact reference
and pin. A study link is not evidence that the term occurs in that segment.
Separate unresolved addresses, headings, abbreviations and other languages
from the core. Inspect checkpoint-witnesses for independent sources.

When a passage is studied, append an editorial note in segment-notes.json.
Use the exact ref, bilara commit and sha256 from the card. Include provenance,
speaker, context, concepts, parallels, question and status (provisional or
reviewed). For a translation include translator and licence. Only use text
cleared for that purpose. Never infer approval from a matching hash. Retain
distinct interpretations and their limitations. Leave new claims open until
the corresponding complete sources have been checked. Treat a changed edition
or fingerprint as requiring fresh review. Keep normal evidence and checkpoint
procedures, updating notes with the substantive source edit.

The supplements list records additions to previously tracked arguments.
The original assessment and recorded evidence were retained. No validation of
a supplemental interpretation follows from a passing structural check.

## Narrow lookups after reservation

Use the trusted reader from the matching audit revision. Pass the verified
audit and Bilara commits independently. Read only the addresses selected
from the current work packet. For example, with the relevant references selected

```sh
python3 scripts/read_segments.py segment-memory.zip "$AUDIT_SHA" "$BILARA_PIN" an10.72:6.3 an6.63:24.1
```

An extracted artifact folder also works. Add --links when the associated
memory is needed. Each record appears once. Exit 1 returns a partial selection
with gaps listed explicitly. Exit 2 means the input failed validation.
Check recheck flags and open the full sources independently. Missing addresses
do not demonstrate absence. The report cannot authorize a task or a conclusion.

For repeated passages use --compact. On each card an absent studies, memory,
notes or evidence list means an empty list. A same_text_as pointer supplies
only the exact original and its SHA-256 from the first matching address in
this selection. Never transfer speaker, context, translation, evidence or
review status. Each address retains its own link. Unresolved addresses
stay separate. Omit --compact for the full standalone cards.

The minimizer reader separates indexed and unindexed packet addresses before
lookup. Once the reservation is verified, use --compact for indexed references.
An index hit may lack the original. For unindexed addresses use the packet's
source links and full witnesses directly. additional_addresses counts omitted
addresses, which still require separate attention. A sample with no indexed
references says nothing about open work or full discourse coverage.

When a parallel packet has no sampled passages, the reader displays up to
three unverified base-text leads. Local search candidates take precedence.
Otherwise the reader can point to another study's sampled Pāli passage in
the same audit for the identical base and witness. Check the named packet
for provenance. These pointers do not identify a corresponding passage in
the other witness or transfer a finding. Locate both passages independently
and check their full contexts. Manual location means no eligible lead here.
Task priority, dependency checks, reservations and review status are unchanged.

## Shared Pāli retrieval

After checking each reservation, use the matching successful audit's minimizer
and research-core. Select only exact parallel keys within the current work.
Save the extract locally and open one base at a time.

```sh
python3 read.py --sources core.sqlite "$AUDIT_SHA" "$PARALLEL_KEY" > selected.json
```

Additional verified keys may follow the first. Each exact base appears once.
Row order follows the index. file_index addresses the zero-based files list.
Exit 1 may indicate a partial result. Inspect missing and discard output on
validation errors. If the artifact expired, use the pinned original sources.
A catalogue link identifies a witness to retrieve independently. It supplies
neither its text nor an edition pin. Check abbreviations, grouped files and
missing context against the original. Never merge study-specific assessments.
