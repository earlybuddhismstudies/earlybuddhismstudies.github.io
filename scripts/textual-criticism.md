# Textual Criticism Engine — initial research checkpoint (2026-12-20)

This is a pilot, not a full historical reconstruction. The register keeps secondary historical claims, primary-text observations and EBS inference separate. Later literature is used only to trace development, not as normative evidence for Dhamma. Sources are linked, and exact original edition pinning and independent full collation are required before marking a case collated.

## Reading programme

Anālayo, *The Dawn of Abhidharma* (2014): introduction, selected passages across chapters 1–4 and conclusion consulted. Continuous read of all 16 subsections remains open. Review ch. 1 (15–54) for mnemonic forms and comparative list structure; ch. 2 (55–90) for elements, the term abhidharma and relationships between commentary and discourse; ch. 3 (91–128) for truth and attainment analysis and awakening/omniscience; ch. 4 (129–166) for dual path definitions and attribution/authentication; conclusion (167–172). Extract exact passage-level propositions and locate source originals for each. The book is itself selective, not a complete catalogue.

Anālayo (2011), *Comparative Study*, vol. II pp. 635, 660–661, 740–741 consulted directly from project PDFs; Sujato *History of Mindfulness*, pp. 252–254 and Sujato & Brahmali *Authenticity*, pp. 70–71 consulted. Later chapters of History remain pending. Complementary research queue: Schmithausen (1981) on liberating insight, Gombrich *How Buddhism Began* ch. 4, Polak (2011) on jhāna, Cox on smṛti, Frauwallner's *Studies in Abhidharma Literature*, Gethin's Abhidharma overview, von Rospatt on momentariness. Polak (2016), abstract and selected conclusion excerpt checked, and Anālayo (2020), abstract and introductory Udāna comparison checked. Schmithausen (1981) introduction inspected; remaining complementary works are leads, not reviewed evidence in this release.

## Operation

- python3 scripts/textual-criticism-engine.py validate
- python3 scripts/textual-criticism-engine.py render
- python3 scripts/test_textual_criticism_engine.py
- python3 scripts/textual-criticism-engine.py check-page
- Build the normal shared corpus index with scripts/build-corpus-index.py at a pinned Bilara revision.
- python3 scripts/textual-criticism-engine.py scan INDEX.sqlite --collection mn > mn-text-critical-candidates.json
- Use scripts/query-parallel-index.py and scripts/witness_audit.py to locate and verify witnesses; no automatic promotion from lexical candidates or mere citation presence.

The validator checks evidence structure, not truth. The scan is exploratory and can miss inflections, implicit developments and non-Pāli parallels. No bulk corpus scan has been completed in this release; the scanner passed a synthetic SQLite test. The next batch should complete independent originals for TC-001 through TC-004, then review DN 33/34, MN 115, MN 43/44, MN 64, AN 4.123 and related parallel evidence. Distinguish later textual expansion from later interpretation and from historical influence in either direction. A shorter witness is not automatically older (TC-007).

The generated public page derives from assets/textual-criticism/register.json. Keep it synchronized and link individual stable IDs when a study actually depends on a passage. Do not modify the primary text or suppress evidence.

## Additional checkpoint
TC-008 through TC-010 concern scope of knowledge, narrative provenance, and lexical usage. These illustrate why semantic reinterpretation, narrative variation, and textual interpolation must not be conflated. The register now has 10 entries (6 comparison, 4 identified, 0 fully collated). The first validation workflow succeeded; the additional batch passed the same 7 local tests.

## Second research checkpoint (2026-12-20)
Main text of Dawn, pp. 11–171, reviewed in successive batches; selected notes only. Ch. 1 provides controls against inferring Abhidharma from numerical lists or Q&A. Ch. 2 shows expansions and changes in terminology, ch. 3 tests exhaustiveness and meditation function, ch. 4 distinguishes the path as process from event and addresses authentication. The conclusion emphasizes gradual developments rather than a fixed textual boundary. The primary-source audit is independent of reading coverage. Harvey (2014) and Gethin (2004) selected passages checked; further full-text review remains queued.

TC-011 checks the original excerpts in MĀ 98, MN 10, DN 22 and EĀ 12.1; MN 140/MĀ 162 are related controls. TC-012 and TC-013 distinguish functional and semantic reinterpretation from textual expansion. Register schema 2 requires phenomenon, historical direction and an independence note. New records specify target, direct parallel or related comparator, and transmission group; probable assessments with explicit roles require checked target and distinct target/parallel groups. Groups are not proof of genealogical independence. Legacy witness relationship audits are still open, and old assessments are not promoted. No category is assigned by the scanner. Register: 13 entries (9 comparison, 4 identified, 0 fully collated).

Harvey pp. 37–38 and 49–50: possible scholastic influence does not establish a momentary meaning for MN 117; mature-path cultivation is also not identical to generic training. Gethin pp. 529–530, 533–534 and 536–537: a specific challenge to a teachings-only reading of dhammas is registered as scholarly counterargument, not as a verified reading of every mindfulness parallel. Both articles obtained in full, selected passages examined.

## Third research checkpoint (2026-12-20)
TC-014 compares volition in SN 22.56–57 and SĀ 41–42 plus MĀ 30 and MN 44 contextual controls; no textual insertion claimed. TC-015 records EĀ 28.5 as a structurally divergent authenticity scheme, retaining peer discourse variants and counterarguments. TC-016 tests AN 4.123–124 with MĀ 168 and Polak/Anālayo; no direction or Abhidhamma attribution established. TC-013 now includes MĀ 30 original excerpt. Cox (2004) identified bibliographically only. Register: 16 entries, 12 comparison, 4 identified, 0 fully collated. Distinguish shared themes, formula parallels and direct discourse parallels. No inference of lateness merely from doctrinal conflict or absence of a counterpart.

## Fourth research checkpoint (2026-12-20)
TC-001 originals MN 117, MĀ 189 and related SĀ 785 checked. Explicit transmission and relationship labels prevent counting SĀ as a direct parallel. Tibetan remains scholar-reported. SĀ's sustained effort and dual right concentration do not establish an instantaneous path or two jhāna types. TC-017 compares MN 64 with MĀ 205, isolating the more elaborate aggregate/predicate formula as a possible expansion, not a demonstrated Abhidhamma insertion. Both retain liberating insight linked to jhāna. Partial Tibetan and Sanskrit witnesses do not resolve this passage. Register: 17 entries, 13 comparison, 4 identified, 0 fully collated. Next: pin originals, compare AN 9.36, verify SĀ 789 and DĀ 12, and inspect Cox/Gethin further.
The probable-category validator now requires a checked direct parallel in a different transmission group from a checked target; two targets or a related comparator cannot satisfy this threshold. This does not certify genealogical independence or historical causation.

## Fifth research checkpoint (2026-12-20)
TC-018 compares DĀ 12 (Eights, Chinese CBETA) with DĀ 10 and its parallel DN 34; no direct parallel of DĀ 12 is known. A DEDU English line in the Eights disagrees with its Chinese text; primary-language evidence governs. Anālayo 2013 pp. 8–10 offers a derivation hypothesis; no secure historical date. TC-001 adds SĀ 789 (abbreviated seven factors) and DĀ 12 as related comparators, TC-017 adds AN 9.36 as a same-transmission formula comparator, TC-013 adds Gethin pp. 517–521, 529–535 and Ronkin's secondary report on Cox. Cox original remains inaccessible. Optional linked_cases render stable reciprocal research links; validator rejects nonexistent, duplicate and self-links. Links do not count as evidence. Register: 18 entries, 14 comparison, 4 identified, 0 fully collated.

## Sixth research checkpoint (2026-12-20)
TC-002 checks MN 111's conjunction boundary and repetitions; MN 43/MĀ 210 establish five-factor formula distribution (MĀ 210 parallels MN 44, not MN 111). TC-004 verifies AN 8.63/MĀ 76 and DN 33/34 Pāli, with Sanskrit quotations scholar-reported via Anālayo 2019 p. 6; correct MĀ 74 citation there to MĀ 72 (Dawn p. 110 n. 48). TC-019 separates the shared threefold samādhi from divergent additional categories. TC-020 checks MN 52/MĀ 217 insight formula and eleven/twelve doors; T 92 full text and AN numbering pending. Register: 20 entries, 16 comparison, 4 identified, 0 fully collated. No new probable assessment.
