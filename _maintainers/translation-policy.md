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
