# Nīvaraṇa magazine remodeling — arrangement and preservation review

**Status: source arrangement inspected; browser review pending, 26 December 2026.** This draft records an editorial rearrangement of previously published material. It adds no new canonical verification or completeness assessment. The request remains a draft until the exact preview has been inspected on mobile and desktop.

## Scope and pinned inputs

- Request: `_concept_remodels/nivarana-magazine-v1.json`.
- Page: `study/nivarana/index.html`.
- [Inspected source revision](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/e9507e4f726af1a69ed45a5f8b8089136ef3f31c/study/nivarana/index.html): `e9507e4f726af1a69ed45a5f8b8089136ef3f31c`.
- Normalized source SHA-256: `a53958270151aaa74a05e79e5a14b805e4e6fdfbb153a825d7e026726bf5c862`.
- Request-input SHA-256: `bffefd413193a2516274723dc2453d5ee49439842aa67190699f41f2663788d7`.
- Mode: `reorganize`; no added fragments, new claims or replacement passages.

The article already contains both an accessible introduction and detailed explanations within its research sections. The arrangement brings those explanations into the visible reading flow. It retains the shared Concept Study design, original illustration, title, lead, source citations, qualifications and research-status wording. Existing scholarly review dates and scope counts remain historical statements from the source page.

## Inspected reading order

The seven existing substantive reader sections are moved intact. They must not be left hidden in the reference remainder merely because they use H2 rather than H3 headings.

| Order | Visible section or chapter | Complete source blocks |
| --- | --- | --- |
| 1 | Overview | `concept-overview` |
| 2 | Relief before collectedness | `reader-section-1` |
| 3 | Seeing a change without over-interpreting it | `reader-section-2`, including its nested discussion of abiding and cultivation |
| 4 | What hindrances make harder | `reader-section-3` |
| 5 | Why hindrances matter beyond meditation | `reader-discernment` |
| 6 | What to do when drowsiness persists | `reader-section-4` |
| 7 | Resentment toward a person | `reader-resentment` |
| 8 | Hindrances and awakening factors: the integrated path | `hindrances-awakening-core` |
| 9 | What can a practitioner recognize? | `niv-results`; `niv-observe`; `niv-joy` |
| 10 | What feeds a hindrance? | `niv-food`; `niv-conduct`; `niv-ten` |
| 11 | Freedom while listening | `niv-listening`; `niv-factors` |
| 12 | Can an abandoned hindrance return? | `breathing-study-20261220`; `niv-stream` |
| 13 | A verse and two lists beyond the Pāli collection | `niv-witnesses` |
| 14 | Sources and research records | Every unselected source span |
| 15 | Further study | `reader-further-study` |
| 16 | References | `reader-references` |
| 17 | Related Concepts | `related-concepts` |

The first existing H3 in each of the five grouped chapters becomes H2; its wording, attributes and original anchor are retained. The whole reader sections keep their original H2 headings. The chapter wrappers receive separate stable IDs.

The breathing-study block explicitly ends before `reader-section-1`. Selecting it to the end of `research-findings` would incorrectly absorb the subsequent reader sections. Every other heading block has an explicit, inspected direct-sibling boundary.

## Context and qualifications checked

The complete selected passages were read in the proposed order. The short introductory sections lead into the more detailed comparisons without detaching references or changing the status of claims. The existing textual register remains below the introduction that points to it; the final Further study links remain navigation to the retained material.

- The recognition chapter keeps the full DN 2 sequence, the comparison table, distinctions between witnesses and its interpretative limits together.
- The conditions chapter preserves differences between Pāli, Chinese and Sanskrit lists. The warning against restoring missing Sanskrit words remains attached to the relevant comparison.
- The listening and first-jhāna discussions retain their qualifications about temporary absence, the limits of an attainment inference and the lack of a one-to-one pairing between hindrances and factors.
- The discussion of return distinguishes present abandonment from irreversible ending, including the differing descriptions in the Pāli and Chinese passages.
- The integrated-path section remains explicitly a **Working hypothesis** and **Preliminary synthesis**. Its open inventory, source-independence limits and absence of a fresh full-witness collation remain unchanged.
- The attributed Polak and Arbel interpretations retain their attribution and qualifications. The arrangement is not a new verification or endorsement of their historical claims.

## Retained reference material

The complete lexical analysis, unique formulations, occurrence register, `niv-pairs` introduction and detailed pair records, `niv-findings` introduction and findings, and `research-coverage` statement remain in the reference remainder. The original eight primary research headings and their order are preserved. The five anchored reader references remain visible after the reference disclosure; all original fragment links remain available.

## Checks completed before the browser review

The unchanged renderer accepted the exact draft through `request_inputs` and `render_request`.

| Check | Observed result |
| --- | --- |
| Source partition | All 196,014 original article-root bytes accounted for: 29,882 selected bytes and 166,132 remainder bytes. |
| Arrangement | 22 complete selections, including 11 heading blocks grouped into five chapters; no added fragments. |
| Text and protected markup | Original text, the existing figure and the exact research-coverage record preserved. |
| IDs | All 529 original IDs preserved. |
| Citation and asset destinations | All 1,227 original href/src entries retained with their multiplicity. This is citation preservation, not a new external-source audit. |
| Research structure | All eight primary headings retained in their original relative order. |

Pending before readiness: inspect the CI-rendered exact preview at 390, 1280 and 1920 CSS pixels; examine opening art, heading rhythm, tables and reference controls; confirm old anchors open the retained disclosure; record the actual workflow and artifact evidence. A successful mechanical render alone is not visual approval or research completion.

## Scope of the eventual published change

> Editorial reorganization. The previously published Nīvaraṇa study is arranged into visible reading sections and subject chapters. Existing passages, citations, qualifications, artwork and fragment identifiers are retained. Detailed research records remain available as reference materials. Review scope for this change is arrangement and preservation; the existing Research Coverage statement continues to define the scholarly scope and outstanding work.
