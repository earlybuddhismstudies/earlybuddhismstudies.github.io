# Viveka: encyclopedic reader review

## Scope and baseline

This editorial task applies the standing latest-style instruction to the existing Viveka study. The baseline is `13aa8a8402f6fda96810ea12c4ae35c1bcc4df94`. It reuses the published research rather than advancing the occurrence or parallel-review queues.

The current EBS Gateway query used matching research memory from workflow `52000386962`, together with the verified immutable primary and parallel corpus caches. The definition profile, candidate sidecars and five-tradition research assessments are unchanged: **27 editorial definition/function/context entries; 108/529 broad candidate dispositions; 9/128 related-form dispositions; all five traditions partial**.

## Reader composition

The main reader now has approximately 5,700 words in 15 directly navigable sections:

1. Overview.
2. Meaning and terminology.
3. Definitions in the Early Buddhist Texts.
4. A secluded place and a secluded mind.
5. What is left behind.
6. Joy and pleasure born of seclusion.
7. A basis of path development.
8. Seclusion within a practising community.
9. Seclusion in accounts of liberation.
10. Renunciation and imagery in verse.
11. What the different witnesses preserve.
12. Understanding seclusion in practice.
13. Summary and related concepts.
14. Further study.
15. References.

Six semantic tables explain terminology, all identified usage families, bodily/mental withdrawal, the three abandonments in AN 3.93, first/second-jhāna wording, and consequential differences between witnesses. The definition synthesis retains all 27 existing summaries and their primary links, arranged into eight explicitly editorial topic groups. These groups are not canonical stages or exclusive meanings.

Two source-linked figures show selected sequences in MN 39 and SN 55.40. Their captions state their bounds. The SN 55.40 figure does not identify a numbered jhāna and records the account's continuation at 6.10. The existing Lotus opening illustration remains owned by the shared presentation module.

The ordinary single-page reader/archive architecture is retained. The existing nested teaching sections become direct reader chapters. The older research scaffolding is moved into the accessible archive in its existing order. No parallel copy of the full research is introduced, and no shared rendering logic needs to change.

## Source review and qualifications

The complete rewritten reader received a bounded semantic review against the existing source records and definition profile. Complete preserved Pāli contexts were rechecked for concrete questions in **AN 4.138, SN 55.40, AN 2.12 and MN 39**. Other comparative claims and retained scholarly attributions reuse the existing documented reviews; they were not all independently re-collated during this presentation task.

One substantive drafting correction was made: AN 4.138's negative bodily-withdrawal cases say that the practitioner **does not use remote forest lodgings**. The first draft's “living among others” added a circumstance the passage does not expressly state. The final table and prose use the exact positive/negative lodging distinction. This correction concerns the new explanatory draft; it does not change the existing source record or candidate counts.

The reader retains the distinction between AN 3.93's reported external ascetic practices and the Buddha's account, awakened recognition and trainees' questions in Iti 38, seclusion as a condition and as an accomplished inclination, the provisional scope of `upadhivivekā`, and the separately introduced harmony sequence in AN 3.95. AN 10.99's warning and concluding advice to Upāli remain contextual. AN 4.138 remains a thematic comparator using `nikaṭṭha`.

The relevant JH-04 discussion, JH-12 qualifications and the seclusion section in `ethical-purification-to-jhana.html` were compared with the reader's synthesis. The new presentation does not alter their conclusions; their existing evidence assessments and hashes are retained.

## Preservation and local validation

The exact-span transformation retains:

- All **102 previous static IDs**, with no duplicate IDs; the expanded page has 114 static IDs.
- All **87 previous blockquote blocks**, byte for byte.
- Every previous link occurrence.
- The complete definition catalogue, source/formulation records, coverage section and full research synthesis, byte for byte.
- The original lexical, formulation, occurrence, comparison, research-coverage and related-concept scaffolding, preserved as source material.

The final local definition audit and concept-structure audit pass. Shared template verification reports 69 connected pages, no required changes and no exceptions. Feedback coverage passes with 653 covered documents and no missing entrypoints. Regenerating the source-search index retains the existing 2,967 cited source identifiers without changing the generated file. These checks verify structure and preservation, not scholarly completeness.

## Responsive and publication verification

The local browser wrapper lacks its underlying Chromium executable, so no local screenshot pass is claimed. The existing GitHub browser job supplied the review images and checks; no new workflow or scheduled AI job was added.

The initial PR review at `a2d3ebb` exposed two issues. Its desktop geometry assertion counted the shared diagram's intentional connector as overflowing content. Separately, actual mobile image inspection showed the bold diagram terms running directly into their explanations. The repair uses the existing block label/term classes and whitespace, and checks each flow step's actual child and text-line bounds while retaining step, figure and page geometry checks. No content-overflow gate was simply disabled.

Repaired content revision: [e632480](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/commit/e6324801298a763c5d59ca4141f82b27eae3c224), merged through [PR 7](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/pull/7). Prepublication template run [52003191359](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003191359), full quality run [52003187210](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003187210) and feedback run [52003187203](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003187203) succeeded. The PR template checkout was the synthetic merge `e7f3a8501b531fb20979601061e3552619edfccf`.

The reader report passes at **390, 1440 and 1920 CSS pixels**, in ordinary and Focus modes: 15 chapters, 27 linked families, six tables, two figures, preserved identifiers, source disclosure and no measured page/text overflow. Its 24 screenshot captures were delivered in artifact `17932839528`, whose SHA-256 was verified as `cfd46afa53f17b4f1b7aae1c492020cb350827f8bb264e604a6854d22d7f2a70`.

Separate visual inspection covered the mobile opening, definition and bodily/mental-withdrawal tables, both mobile teaching figures, desktop overview and definition table, both desktop figures, source disclosure and Focus mode. The repaired phase labels, bold terms and italic explanations remain distinct. The horizontal connectors fit the reading column. Table references wrap without clipping; original Pāli and English source passages remain distinguishable. Selected captures establish the inspected presentation, not every possible viewport or scholarly completeness.

### Exact published revision

All of these automatic runs succeeded at the published `e632480` revision:

| Check | Successful run |
| --- | --- |
| Pages build and deployment | [52003667751](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003667751) |
| Concept template application | [52003670117](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003670117) |
| Concept quality audit | [52003670132](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003670132) |
| Community feedback coverage | [52003670138](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003670138) |
| EBS research memory | [52003670116](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/52003670116) |

The [published reader](https://earlybuddhismstudies.github.io/study/viveka/index.html) was inspected in a live browser at 1363 CSS pixels. Its opening and all 15 chapters were present, with no horizontal page overflow. The terminology and definitions destinations settled below the fixed header; the definitions table linked all 27 families. Keyboard activation of the diagram's “Full context and Chinese comparisons” link opened the research disclosure at `#VIV-R002`, showing the original Pāli, English editorial rendering and Chinese comparison. Returning to the unfragmented page restored the reader with the archive closed.

The live interaction check used keyboard activation after two browser-tool pointer activations of the definitions link did not change the fragment. No HTTP or site error was shown, and keyboard navigation worked. This session therefore does not independently certify physical pointer behavior; no shared navigation implementation was changed on the basis of that ambiguous observation.

The canonical research work register is not relabelled or completed for this presentation task: no matching presentation item exists in its current queue. The page now satisfies the latest textbook composition within the reviewed editorial scope. Candidate adjudication, independent parallel review and the final complete research review remain open; continue from the existing research checkpoint.
