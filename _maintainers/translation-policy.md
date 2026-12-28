# EBS translation policy and migration

Approved by the founder on 28 December 2026. The current governing standard is [AGENTS.md](../AGENTS.md#default-ebs-translations--founder-decision-28-december-2026). The visitor explanation is [Project Guide](../project-guide.html#method).

## Method

- Retrieve the exact primary-language segments from EBS's version-pinned corpus or source gateway. Record the edition, revision, passage range and any range recovery or expansion.
- Translate from that original wording, not by rewriting an existing translator's English. Reuse an existing checked EBS rendering when it matches the witness and passage; preserve contextual distinctions, variants, source links, and review limits.
- Label each new rendering “EBS translation”. Review meaning and source context; label uncertainty and editorial expansion. Preserve prior published translation credits until replacement. Do not recast scholarly quotations or erase references to translators used in comparisons.
- Preserve anchors and passage range metadata; update aligned English token spans, practice models and any duplicated excerpts as necessary, without changing user progress or calling the resulting translation expert-reviewed.
- Advance by bounded source-based batches as part of ordinary editing, not a bulk paraphrase or a new AI schedule.

## Checkpoint: 28 December 2026 — Sutta Quotations, first batch

The 20 newly translated passages below use the original Pāli in the existing EBS corpus cache, MS/Bilara revision `f77b67d6433076bbde3649d0a7c733ca8ed5b49c` (the revision in `_research-memory/primary-sources.json`). Exact ranges remain in the `data-first` and `data-last` attributes of `quotations.html`; source links now point to the Pāli. This was an excerpt-based translation pass, not an independent full-discourse/parallel or external specialist review. SN 55.21:3.6 expands the abbreviated repetition using its explicit list at 2.3; its caption identifies that expansion. SN 6.1:10.2 uses “bring forth their faith” for the idiom *pamuñcantu saddhaṁ*, a study rendering rather than a settled resolution of its nuances. The existing MN 19 EBS rendering is retained.

- [ mn22-47.2 ](../quotations.html#mn22-47.2)
- [ snp5.19-13.1 ](../quotations.html#snp5.19-13.1)
- [ sn9.11-3.1 ](../quotations.html#sn9.11-3.1)
- [ sn55.21-3.6 ](../quotations.html#sn55.21-3.6)
- [ sn6.1-10.1 ](../quotations.html#sn6.1-10.1)
- [ an11.12-4.7 ](../quotations.html#an11.12-4.7)
- [ mn86-18.15 ](../quotations.html#mn86-18.15)
- [ kp6-3.1 ](../quotations.html#kp6-3.1)
- [ sn45.2-2.2 ](../quotations.html#sn45.2-2.2)
- [ dhp381-1 ](../quotations.html#dhp381-1)
- [ sn11.3-13.1 ](../quotations.html#sn11.3-13.1)
- [ dhp16-1 ](../quotations.html#dhp16-1)
- [ sn22.87-3.2 ](../quotations.html#sn22.87-3.2)
- [ an5.157-8.4 ](../quotations.html#an5.157-8.4)
- [ sn55.24-3.1 ](../quotations.html#sn55.24-3.1)
- [ snp5.19-12.1 ](../quotations.html#snp5.19-12.1)
- [ an6.10-2.3 ](../quotations.html#an6.10-2.3)
- [ iti27-2.1 ](../quotations.html#iti27-2.1)
- [ sn11.3-16.1 ](../quotations.html#sn11.3-16.1)
- [ dn16-5.3.9 ](../quotations.html#dn16-5.3.9)

**Coverage:** 21 of 216 EBS renderings (20 newly translated, one existing); 195 published translations remain individually attributed. Next batch: continue with `data-order` 20 onward, skipping already marked EBS translations and checking original segment ranges. Voices of Awakening, its homepage excerpts and the existing studies/registers have not yet been comprehensively migrated; review them in bounded passes using the same standard. The first example of existing EBS study renderings is [AN 5.57](../texts/an5.57.html#text). 

## Checkpoint: 28 December 2026 — Voices of Awakening, first EBS readings

Five new complete reading units use direct EBS translations from the pinned Pāli corpus; 81 original segments were checked exactly against Mahāsaṅgīti/Bilara `f77b67d6433076bbde3649d0a7c733ca8ed5b49c`. See [the anthology checkpoint](voices-of-awakening.md#translation-and-integration-checkpoint--28-december-2026). Reading source links point to the original Pāli and identify EBS translation; the homepage extract credits EBS where applicable. Exact ranges: Thig 6.6:1.1–6.4; SN 8.7:2.2–2.6 and 6.1–9.4; SN 8.12:2.1–6.4; Thag 5.8:2.1–5.4. Coverage of the anthology: 5 of 24 EBS translations; 19 retain Bhikkhu Sujato attribution. Quotation-bank count and migration status unchanged.


## Checkpoint: 28 December 2026 — complete Voices migration

All 24 Voices of Awakening readings now carry direct EBS study translations. The 19 formerly credited renderings have been replaced, not reattributed. All 496 original segments in the 24 ranges (415 in the 19 replacements) were rechecked exactly against the version-pinned Mahāsaṅgīti/Bilara Pāli corpus `f77b67d6433076bbde3649d0a7c733ca8ed5b49c`; the original blocks and anchors are unchanged. Where the exact range was already translated by EBS, the prior wording was reused (Snp 5.19:12.1–12.4, 13.1–13.4; MN 86:18.15–18.16). All linked short extracts now match the EBS readings; 16 further quotation-bank extracts were replaced from the corresponding aligned lines, without expanding the bank. Current quotation-bank coverage: **37 of 216 EBS translations; 179 remain attributed to Bhikkhu Sujato**. Other study pages and registers have not been comprehensively migrated. The homepage uses the same anthology data, and the reading renderer omits entries lacking an explicit EBS translation marker rather than silently reverting to an older translation. The anthology contextual notes identify several difficult lexemes. This is not a new independent parallel or specialist review. Continue the quotation bank and outstanding study prose in bounded primary-source batches.

New short-extract replacements:
- [snp5.19-11.1](../quotations.html#snp5.19-11.1)
- [sn8.11-3.1](../quotations.html#sn8.11-3.1)
- [sn8.8-5.3](../quotations.html#sn8.8-5.3)
- [mn92-16.9](../quotations.html#mn92-16.9)
- [mn56-30.2](../quotations.html#mn56-30.2)
- [mn92-28.6](../quotations.html#mn92-28.6)
- [thig5.8-4.1](../quotations.html#thig5.8-4.1)
- [thag16.8-23.1](../quotations.html#thag16.8-23.1)
- [ud2.10-7.5](../quotations.html#ud2.10-7.5)
- [thig2.3-2.1](../quotations.html#thig2.3-2.1)
- [thig5.10-5.1](../quotations.html#thig5.10-5.1)
- [thag18.1-12.1](../quotations.html#thag18.1-12.1)
- [mn86-18.3](../quotations.html#mn86-18.3)
- [mn86-18.7](../quotations.html#mn86-18.7)
- [thig3.4-3.1](../quotations.html#thig3.4-3.1)
- [thig3.5-2.1](../quotations.html#thig3.5-2.1)

## Checkpoint: 28 December 2026 — site-wide migration and quality gate

- All 216 Sutta Quotations and all 24 Voices of Awakening readings now use EBS renderings (179 additional quotation replacements). The homepage and its offline fallback use only credited EBS quotations.
- A reusable exact-passage registry at `assets/ebs-study-translations.json` contains 426 source-matched renderings; reuse requires matching the witness, range and original wording, not just a sutta number. 434 register occurrences across 28 pages were replaced, as well as 23 complete Dhammapada verses and seven additional excerpts in language/research articles. Original words and reading identifiers are preserved. The Dhammapada study data now carries individual translation provenance; 400 verses still await direct translation.
- All 101 pericope reading pages select the EBS study rendering on arrival; 100 published alternatives remain explicitly selectable as comparison translations, with their original attribution. No saved preference silently restores a published translation as default.
- The repository-wide inventory deliberately retains attributed legacy material until directly translated and flags other potentially ambiguous renderings for review. The inventory includes repeated occurrences and review candidates, not a count of unique untranslated texts. The raw sutta reader, guided course, remaining Dhammapada verses, witness-specific registers and embedded quotations still need source-by-source work. A bibliographic citation or source link is not itself a translation to replace.
- The dependency-free GitHub quality job audits public reading surfaces, checks source/translation markers, rejects new unresolved fingerprints, detects certain unchanged-text relabelling attempts, and publishes the remaining migration queue as a seven-day artifact. The baseline may only shrink with `python3 scripts/check_translation_policy.py --prune`; it is not permission to add further legacy content. The page factory and concept remodel jobs also check before automated publication. A failing check on a direct push does not itself enforce branch protection or stop GitHub Pages; this is a repository quality check, not a deployment lock.
- This is a staged migration, not certification of every translation. Automated checks cannot determine philological accuracy or detect every uncredited paraphrase. No new external specialist review or full parallel recheck was performed. No scheduled AI use was introduced.

## Checkpoint: 28 December 2026 — high-recurrence register and Dhammapada batch

- 198 distinct original Pāli formulations (including incomplete or canonically abbreviated segments) now cover 3,006 previously published-translation occurrences across 38 public register pages. The original, exact locator, segment range and source revision were checked at every occurrence. Identical wording was reused only after matching the displayed text to its own pinned source; canonical ellipses were preserved, rather than silently expanded. Direct study renderings do not constitute a specialist review. The register keeps 1,788 source-specific entries in total, including the complete source-matched Dhammapada verse additions.
- The first 128 Dhammapada verses now all have EBS English; 147 of 423 verses are EBS overall (124 additionally migrated). The displayed Pāli and all 5,058 contextual annotations/identities remain unchanged. The 60 places in this batch where the displayed reading is not letter-equivalent to Mahāsaṅgīti are translated directly from the displayed original and marked “Compare Pāli source (MS variant)”; the [variant record](dhammapada-translation-variants-1-128.json) preserves both readings and exact ranges. These variant renderings are not imported as exact Mahāsaṅgīti register entries. This is a translation checkpoint, not a critical edition or a specialist review.
- The Dhammapada selector defaults to EBS every time. Until an EBS rendering exists, it shows the Pāli and a clear pending note; no automatic Sujato fallback. The four complete existing published translations are still available by explicit comparison choice and remain attributed separately. Verse 1 retains its reviewed alignment and other verse reading identifiers remain unchanged. The ordinary Pāli reader also requires an explicit comparison choice for untranslated Dhammapada and imported free-reading segments; the prepared guided-course prompts remain attributed and unchanged.
- The quality baseline is pruned only for resolved findings; migration still needs the remaining Dhammapada verses, Pāli register fragments, other early-language witnesses, guided-course material and remaining excerpt/provenance checks. No external sources or new AI schedule were used.
