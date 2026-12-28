# Guided Course: Foundation connections checkpoint

Content batch: 29 December 2026.

## Completed scope

Foundation units 11–14 now have substantial worked-reading extensions after the
earlier coursebook material: `pali-infinitives`, `pali-sandhi-compounds`,
`pali-connectives` and `pali-quotation`. Each extension has four connected
sections. Together they add about 1,800 words of explanation and 25 original-text
examples, plus 20 varied tasks (14 assessed and six explicitly self-reviewed).

The reading data is in `pali/study/lesson-foundation-connections.js`; the tasks
are in `pali/study/lesson-connection-practice.js`. The existing renderer, exercise
bank, feedback controls and review engine are reused. The four units now have
10, 11, 10 and 14 additional exercises respectively; the Foundation course has
233 additional exercises in total, apart from its existing core questions.

The new tasks distinguish infinitives from purpose nouns, joined spellings from
lexical compounds, different scopes of connectives, and inner quotations from
their surrounding reports. They include numbered cloze, matching, exact-source
reconstruction, bounded written answers, grammatical analysis and translation.
Whole analyses and translations remain self-reviewed, without an automatic
correctness score. Reconstruction tests the cited order, not the claim that it
is the only grammatical Pāli order.

## Primary-source reuse and limits

MN 19 and AN 5.57 reuse the existing EBS reader originals and reviewed language
notes. Their MS Pāli blobs are respectively
`a2ba4fe312fee317c6ac433aefb6d19ee1160226` and
`3168502b2f9d1f0ce7a6d6249b4396f4bce51191`.

The additional infinitive examples were checked with their actual original
context: MN 18:10.1–11.2 around `pahoti … vibhajituṁ`, and MN 118:6.1–9.2 around
`dassanāya gantuṁ`. Their original source pin is Bilara
`f77b67d6433076bbde3649d0a7c733ca8ed5b49c`; their source blobs are recorded in the
existing adaptive grammar data and the new test fixture. MN 18:10.10 belongs to
the mendicants' thought about Mahākaccāna's ability, not to the Buddha speaking
that sentence. MN 118:8.9 continues the assembly description in 8.8 and is not
presented as an independent complete sentence.

Retrieval used EBS `research-core` artifact 18098326662 from successful workflow
run 52409776390 at EBS revision
`ee15c851ebb0df493689348e46fa5966ee0f4cd0`. The archive SHA-256
`90ad0c98ff7e6176adb4b112107a7473edddc0342d1386653202184d986fd5c1` matched GitHub's
artifact digest. The extracted SQLite SHA-256 was
`bcf6b4c99f0bda12735ad473eea77e83adbd65588ea56fe58da534b75b1d0e2a`; it was opened
read-only and its source pin checked. This small artifact has no separate
manifest. Only the necessary bounded Pāli contexts were retrieved; no external
web search or new full-discourse/parallel review was performed.

New English examples and the two free-translation models were prepared directly
from the inspected Pāli and credited **EBS study translation**. Excerpts,
grammatical glosses and supplied English words are identified. The new reading
examples use the shared paired-source component with exact source-range and
revision attributes. Existing accurately credited translations elsewhere in the
course are retained, not relabelled. These language readings do not establish
new doctrinal findings or independent expert review.

## Compatibility and validation

All original unit IDs, versions, core questions, choices and existing exercise
IDs retain their meanings and order. The new IDs use the `connections-` prefix
and append after existing tasks. Historic completion, saved drafts/feedback,
skips, shared skill records and the exercise-count/day repetition schedule are
preserved. The source fixture and tests cover exact quotations, independent
answer keys, incorrect/partial responses, nasal/Unicode equivalents, diacritic
distinctions, self-review acknowledgement, saved progress and source attribution.

Run the course regression suite with `node --test scripts/test-*.mjs` and the
translation policy check with
`python3 scripts/check_translation_policy.py --report translation-inventory.json`.
The shared GitHub translation-quality workflow checks the full repository before
the staged content is advanced to the published branch. No translation baseline
allowances are added or reset.

## Next course-content work

The next adjacent batch is the five-reflections reading section, followed by the
longer-sentence and independent-reading sections. Inspect their existing tasks
and source coverage before adding material; reuse this checkpoint and the
earlier Foundation workshops rather than rebuilding the curriculum. Keep the
course home compact. Do not equate any fixed exercise set with general language
mastery, and do not require new grammar rules before they have been taught.
