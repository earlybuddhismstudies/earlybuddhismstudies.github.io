# Nīvaraṇa magazine remodeling — arrangement and preservation review

**Status: reviewed for arrangement and preservation, 26 December 2026.** The exact draft was inspected in source and browser screenshots before readiness. This review covers an editorial rearrangement of previously published material. It adds no new canonical verification or completeness assessment.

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

## Completed preservation checks

The unchanged renderer accepted the exact draft through `request_inputs` and `render_request`.

| Check | Observed result |
| --- | --- |
| Source partition | All 196,014 original article-root bytes accounted for: 29,882 selected bytes and 166,132 remainder bytes. |
| Arrangement | 22 complete selections, including 11 heading blocks grouped into five chapters; no added fragments. |
| Text and protected markup | Original text, the existing figure and the exact research-coverage record preserved. |
| IDs | All 529 original IDs preserved. |
| Citation and asset destinations | All 1,227 original href/src entries retained with their multiplicity. This is citation preservation, not a new external-source audit. |
| Research structure | All eight primary headings retained in their original relative order. |

## Completed browser review and audit evidence

The [draft audit on d6c7861010897dfe687c697c678ab25b6b961d95](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51950422883) completed successfully. Its `concept-remodel` artifact contains the exact preview, preservation report, diff, browser report and nine screenshots. The downloaded ZIP matched the reported SHA-256 `49dbd029ddcf2d7944645d6201b89ce37fdf7cd2c8d2976c9a5ced744fb5c0d9`. The CI preview was byte-identical to the locally inspected render, with HTML SHA-256 `2579d77c1207d706644d71e2c135e1bee0b4fbd642f97add24a6f9a263f99b0d`.

| Check | Work completed and observed result |
| --- | --- |
| Desktop and mobile appearance | Inspected all nine opening, first-reading-section and reference screenshots at 390 × 844, 1280 × 900 and 1920 × 900 CSS pixels. Heading wrapping, reading line lengths, chapter spacing and retained reference controls fit these widths. The existing warm line-drawn illustration remains integrated with the opening text. |
| Geometry | At all three widths, the browser found one fitting title and no document horizontal overflow. Existing table markup is copied unchanged; the screenshots cover the opening, first reading section and reference destination, rather than every row of every table. |
| Links and navigation | All 529 original IDs remain once. All 52 contents links in the browser report resolve. The old `niv-pairs` fragment opens the retained reference disclosure, which starts closed during ordinary reading. |
| Shared design | The browser verified dotted prose-link decoration, one opening image within the article, no title or right-rail illustration duplicate, and opening-art placement in Focus mode at all three widths. Shared stylesheet and interaction rules are unchanged by this request. |
| Guarded publication | All 56 engine and publisher tests passed. The audit changed no public page while the request was a draft. It also confirmed that the already-applied Pīti request preserves subsequent edits rather than replaying an older article. |

This establishes arrangement and preservation review for the exact recorded inputs. It does not certify canonical completeness, refresh scholarly review dates or establish that a deployment has already succeeded. The ready request must still reproduce its plan on current main, pass the structural checks and separately verify the actual Pages and research-refresh runs. Artifacts expire; the recipe, source pin, review record and applied receipt remain in Git.

## Scope of the eventual published change

> Editorial reorganization. The previously published Nīvaraṇa study is arranged into visible reading sections and subject chapters. Existing passages, citations, qualifications, artwork and fragment identifiers are retained. Detailed research records remain available as reference materials. Review scope for this change is arrangement and preservation; the existing Research Coverage statement continues to define the scholarly scope and outstanding work.
