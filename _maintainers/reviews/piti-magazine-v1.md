# Pīti magazine remodeling — arrangement and preservation review

**Status: reviewed for arrangement and preservation, 25 December 2026.** The exact draft was inspected in source and browser screenshots before readiness. This review covers the reading arrangement and preservation of previously published material. It adds no new canonical verification or completeness assessment.

## Scope and source

The request concerns the existing `study/piti/index.html` landing page. It selects and rearranges existing text blocks into subject chapters and retains the remaining research material. The page's title, lead, claims, quotations, source links, qualifying language, stable fragment identifiers and research-status wording are to be preserved.

- Request: `_concept_remodels/piti-magazine-v1.json`.
- Source revision: `de9cef936d690c3f30e47a7b288046b23d30e38a`.
- [Pinned Pīti source](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/de9cef936d690c3f30e47a7b288046b23d30e38a/study/piti/index.html).
- Source SHA-256 after the shared template-resource exclusions: `03c1dc55e4bfa1272ca5b60387f551c2f3b5efa0a1022adb7eabe194b12ed619`.
- Reviewed request-input SHA-256: `095aa4284ed904c94b5933af943a0a7bab23aec06f81c34436adec2f179a05e2`. This identifies the exact reviewed arrangement, independently of publication status.

This is an arrangement of already-published material. Existing statements about earlier reviews remain historical statements in the source page. This arrangement review creates no additional source, context, translation, parallel, definition or coverage assessment. Missing definitions and catalogues remain part of the separate research backlog.

## Reviewed reading order

Each selected heading travels with its complete following block. The shorter blocks are kept together with their existing qualifications and references.

| Order | Existing heading or section | Blocks selected in order |
| --- | --- | --- |
| 1 | Overview | Entire `concept-overview` section |
| 2 | Does recognizing goodness make a difference? | `review`; `conduct-talk`; “What does a favourable review lead to?”; `mirror` |
| 3 | What can a donor remember? | `giving` |
| 4 | Must joy begin with a review of conduct? | `necessity`; `hearing`; `verse-evidence` |
| 5 | When does the mind need joy? | `timing` |
| 6 | What can joy tell us about attainment? | `implications`; `piti-awakening-and-attainment`; `variants` |
| 7 | Can the joy that helps also become an obstacle? | `fading` |
| 8 | What to try after an action | The exact existing heading and its following paragraph |
| 9 | Technical reference remainder | All source material not selected above or reserved below |
| 10 | Related Concepts | Entire `related-concepts` section, after the reference remainder |

The `review`, `conduct-talk`, `necessity`, `hearing`, `timing`, `implications`, `piti-awakening-and-attainment` and `fading` headings belong to `research-findings`. The `mirror`, `giving`, `verse-evidence` and `variants` headings belong to `comparative-studies`.

The unanchored heading “What does a favourable review lead to?” is selected within `comparative-studies` through its four following paragraphs, ending before “Other early witnesses”. The `verse-evidence` block ends before the `other-readings` disclosure. The unanchored heading “What to try after an action” is selected within `research-findings` and ends before the disclosure with summary “Earlier EBS discussion and bibliography”.

## Material retained as reference

The remainder must retain the entire lexical analysis, formulation and occurrence pointers, “Other early witnesses”, the `other-readings` disclosure, the `pairs` introduction and all 143 pair records, the earlier EBS discussion and bibliography, the `conclusions` introduction and all 143 findings, and the complete `research-coverage` statement. The existing `comparative-studies` and `research-findings` wrapper IDs must remain available, as must `dn2-joy-context`, every `pit-p*` and `pit-result*` ID, and the related-concept anchor `uposatha-connection`.

The original review dates, scope counts, stated limitations and open-review qualifications are carried forward unchanged. Register counts keep their original meaning. Heading promotion and chapter numbers describe the editorial reading order.

## Completed checks and evidence

The [draft audit on d9c1704f84fffd2c27285519e6afd210d546f628](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51802248572) rendered the exact request before publication. Its `concept-remodel` artifact contains the diff, preservation report, preview HTML, browser report and screenshots. The downloaded artifact was checked against its reported SHA-256 `d4b9f9b9ce365e854116bcfef73a7645930cfed6997f24727e123b33884c450c` before inspection. Artifacts expire; the recipe, source pin, review record and applied receipt remain in Git.

| Check | Work completed and observed result |
| --- | --- |
| Arrangement | Read the complete 14 selected heading blocks in their proposed order. Directional references still resolve: the comparisons remain below their introduction; the attainment synthesis follows the mirror, teaching and giving examples. Qualifications remain attached to their claims. Overview and Related Concepts are moved as complete sections. |
| Preservation | The source partition retains all 117,746 bytes of the article root across 16 selections and the remainder. All existing source text, five protected quotations and the complete research-coverage markup survive. The only heading changes promote the first existing h3 in each of seven chapters to h2. No passage is duplicated or shortened. |
| Citations | All 686 existing href/src values survive with their original multiplicity. Source attribution and qualifications were checked in the selected passages. This is citation preservation, not a new verification of every external source. |
| Anchors | All 311 original IDs remain once. The browser reported no missing or repeated original IDs and no missing contents destinations at any tested width. Navigating to the old `pairs` anchor opens the retained reference disclosure. The eight primary research headings and their order remain unchanged. |
| Desktop and mobile | Inspected opening, first-chapter and reference screenshots at 390 × 844 and 1280 × 900 CSS pixels, plus opening and first-chapter screenshots at 1920 × 900. The opening art, chapter hierarchy, line lengths and reference controls fit those widths. Browser checks also verified no horizontal overflow, one opening image in the article, no rail/title duplicates, dotted prose links, and opening-art placement in Focus mode at all three widths. |

The 56 engine and publication tests passed in this audit, including stale-source rejection, reviewed-input matching, exact-span conservation, later-edit preservation and bounded Git staging. The audit was draft-only: its successful result did not change Pīti or certify a deployment. The ready publication must still reproduce the exact plan on current main, run the existing structural checks, and verify the actual research refresh and Pages deployment separately.

Two minor observations do not block this arrangement: the existing Overview quick-link list is an alternative reading map rather than the chapter order; the verse-evidence block broadens from seeing change to drinking and nourishment imagery, retaining its original source distinctions. These passages were preserved rather than rewritten during a layout task.

Existing unresolved scholarly work remains unresolved. Source dates, scope counts, variant qualifications and missing definition work are not promoted to completion by this review.

## Scope of the published change

> Editorial reorganization. The previously published Pīti study is arranged into subject chapters. Existing passages, quotations, source links, qualifying language and fragment identifiers are retained. The register, comparative records, bibliography and research-coverage statement remain available as reference materials. Review scope for this change is arrangement and preservation of the existing content. Research status, including the open-review qualifications, is carried forward from Research Coverage.
