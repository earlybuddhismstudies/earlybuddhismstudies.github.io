# Early Buddhist Texts: collection guides

The generated section is a public scholarly introduction, separate from individual Textual Studies and from the primary-source corpus. The founder approved this scope on 2026-12-28. Preserve the existing /texts/library.html URL as the entry point; /texts/catalogue.html retains the old directory and the DN/MN discourse registers. Do not copy complete original-text or translation collections to public pages. The collection guides use the common EBS White Lotus shell and existing manuscript illustration.

Edit the English-language section fragments in manifest.json, retaining stable slugs, anchors, source citations, review limits and linked witnesses. Run `python3 scripts/build-collection-guides.py`, then `python3 scripts/build-collection-guides.py --check` and `python3 scripts/build-search-references.py`. Check internal links, feedback and representative mobile/desktop layouts. The output is deterministic and has no model calls.

Initial evidence: EBS Text Library, DN and MN records, Textual Studies and textual criticism; project-held Anālayo (2011) vol. I pp. 149–151 and vol. II MN 122 discussion; Sujato, A History of Mindfulness, pp. 48–49, 60–108; Sujato and Brahmāli, The Authenticity of the Early Buddhist Texts, pp. 97–98. These readings were not a complete direct source collation. No exhaustive corpus or independent expert review is claimed; original Pāli, Chinese, Sanskrit, Tibetan and Gāndhārī passage-level reviews remain to be done where unrecorded in EBS. Do not treat the aṅga, proto-Saṁyutta, audience or direction-of-transfer hypotheses as proved.

Next research tasks: establish collection-level coding schema using the primary-text corpus and existing parallel/source registries; validate a small sample across independent transmissions; audit exceptions, ambiguous addressees, denominator and repetitions; extend to full collections incrementally. Record actual findings and counterevidence in the existing research memory and use the research propagation engine for substantive revisions. This checkpoint does not schedule any AI work.


## 28 December 2026 — direct aṅga witness checkpoint

[anga-evidence-20261228.json](anga-evidence-20261228.json) records the first version-pinned direct-source assessment, including segment references, witness source paths and SHA-256, counterevidence and unresolved work. Replay the Pāli lexical scan using `python3 scripts/check-collection-anga.py /path/to/primary-corpus-release`; the script validates both SQLite checksums before reading. The manual classification and targeted original passages complement, rather than replace, the existing research memory. Keep the historical hypotheses provisional and record competing explanations. No extra scheduled work or AI call is required.


## 28 December 2026 — connected collection order checkpoint

[connected-collection-evidence-20261228.json](connected-collection-evidence-20261228.json) preserves the received T 99/T 100 scroll map (every numbered ID) and the bounded direct-source comparisons for the four-truths hypothesis. Rebuild the map, without AI or network calls, with `python3 scripts/map-connected-collections.py --parallel /path/to/parallel-release --t99 /path/to/T02n0099.xml --t100 /path/to/T02n0100.xml`. The inputs are local-only pinned sources retrieved through EBS; the script checks their SHA-256 against the existing catalogue and retains only location/count metadata. Distinguish exact endpoints, same-group ranges, resembling links, and actual passage review. The attested printed order is not a historical reconstruction. Do not copy raw CBETA XML into Pages or public artifacts. Follow the established research memory and propagation procedures when extending conclusions.


## 28 December 2026 — recitation-summary checkpoint and Vinaya roadmap

The collection-guide programme now explicitly includes recension-by-recension Vinaya contents, structure, comparative mapping and historical formation, without publishing a duplicate text corpus. See the roadmap in the Vinaya guide; coordinate with existing thematic Vinaya studies. Planned rather than completed work. The new uddāna guide records nested Pāli recitation summaries and selected Chinese summary verses. [uddana-evidence-20261228.json](uddana-evidence-20261228.json) includes a checksum-pinned lexical scan and targeted comparisons; replay using `python3 scripts/check-uddana.py --corpus /path/to/corpus.sqlite --t99 /path/to/T02n0099.xml --t100 /path/to/T02n0100.xml`. These counts are not an exhaustive cross-witness inventory. Record ambiguous catchwords and divergent order, and do not conflate summary verses with inspired utterances. No new scheduled AI task.


## 28 December 2026 — Dhamma and Vinaya hierarchy

The founder approved discourse collections and Vinaya collections as peer main sections of Early Buddhist Texts, with manuscripts and textual witnesses as a distinct section. The Vinaya overview keeps its established URL and existing anchors, and exposes structure, traditions, comparative study and historical development directly. The historical and comparative roadmap remains planned, not a completed survey. The former landing-page `#other` deep link still resolves to the witness section.


## 28 December 2026 — received Chinese uddāna inventory research checkpoint

[uddana-inventory-20261228.json](uddana-inventory-20261228.json) records the first systematic verse-element candidate inventory of the pinned T 99/T 100 XML: 15 and 26 provisional list locations, respectively, including two pairs of adjacent verse elements in T 100. Replay with `python3 scripts/check-uddana-inventory.py --t99 /path/to/T02n0099.xml --t100 /path/to/T02n0100.xml --parallel-index /path/to/parallel-index.json`. Short exploratory windows between markers are compared only against exact numeric full SN links in the existing index; unlocated or mixed material is not evidence of absence. Direct comparison of all ten nun-dialogue verse motifs (SN 5, SĀ 1198–1207, SĀ-2 214–223) plus aggregate variants (SĀ 65–71) supports preserving shared group membership separately from sequence, labels and variant counts. The blood motif in the prior Anamatagga checkpoint also has a counterpart in SN 15.13, the second Pāli chapter. The next editorial pass should integrate these qualified results into the guide; full catchword concordance, Sanskrit/Tibetan structural witnesses, exact historical priority and the four-truths macrostructure remain open. No raw CBETA source or scheduled AI job is added.


## 28 December 2026 — comparative uddāna groups and editorial integration

[uddana-group-comparison-20261228.json](uddana-group-comparison-20261228.json) records the four additional ten-ID Chinese comparison windows and the original-language motif checks, together with the previously reviewed SN 5 window in the public uddāna guide. Four of the five T 99/T 100 orders align; Pasenadi has an adjacent fish/deer inversion. One imported full parallel relationship is contradicted by the source: SĀ 909/SĀ-2 124 describe horse training closely corresponding to AN 4.111 and SĀ 923 rather than SN 42.5. Flag the relationship for source-index review without modifying upstream data. These are selected structural and motif comparisons, not full parallel collation. The inventory, aggregate variants and blood-motif clarification are integrated into the guide, the connected-collections and comparative guides, and the linked source index. Next: mixed and incomplete list windows, ambiguous catchwords and other language/recitation witnesses.

## 28 December 2026 — mixed uddāna window research checkpoint

[uddana-mixed-windows-20261228.json](uddana-mixed-windows-20261228.json) records eight previously flagged exploratory intervals (80 received IDs) and targeted source-passage and summary comparisons. Two aggregate windows are mixed only at the restricted SN-link level (Rāhula duplicates; the desire and cut-palm formula also addressed to Rādha). Deity group labels, internal copies, range/segment relationships, and uncertain boundaries require separate treatment. The horse-simile family (SĀ-2 143–151; SĀ 917–926 with SĀ 923 in a different T100 location) provides concrete cross-collection evidence, with AN 3, 4, 8 and 11 counterparts; 142 may not belong to that list episode. Dabba combines a narrative akin to Ud 8.9 and a verse akin to Ud 8.10. The fourfold world analysis in SĀ 1307 and SN 2.26/AN 4.45–46 preserves doctrinal structure independent of recitation location. Original-source checks, candidate link refinements, uncertainty and exact XML element bounds are documented; pinned upstream data is unchanged. This is a research-only checkpoint for the next editorial pass, not an exhaustive collation or a claim that eight historically mixed chapters have been recovered. Next: integrate the bounded findings into the public guides, then examine lower-coverage and long-gap intervals and additional language witnesses.

## 28 December 2026 — mixed uddāna window editorial integration

The eight-window checkpoint is now incorporated into the generated collection guides: `uddana.html#mixed-windows` and `#cross-collection`, with cross-references in the connected, numerical, minor and comparative collection guides. The public synthesis retains the distinction between transmitted list locations and analytical windows, the Dabba motif-level link, horse-family candidate refinements and the fourfold world-end analysis versus original macrostructure. The source record is unchanged. The search reference index includes the additional source citations. Next: lower-coverage and long-gap intervals, uncertain list labels, range/segment-aware comparison and other early recitation witnesses.

## 28 December 2026 — five low-coverage uddāna windows

[uddana-low-coverage-20261228.json](uddana-low-coverage-20261228.json) records five additional exploratory windows (40 received IDs), the exact and range/segment-aware index results, five closing list elements, direct source-passage comparisons and candidate relationship corrections. The ten deity-dialogue topics in SĀ-2 288–297 and SĀ 1290–1299 include a genuine local reversal: SĀ-2 291 ↔ SĀ 1294 and 292 ↔ 1293 by diagnostic questions and answers, contrary to the imported exact links. SĀ 66's SN 22.7/SĀ 43 links also warrant correction. The SĀ-2 199–213 interlocutor sequence explicitly recalls fifteen matters, but 213 is a referral only. The generated uddāna, connected and comparative guides record these findings with uncertainty. Replay the bounded index scan with `python3 scripts/check-uddana-low-coverage.py --t99 /path/to/T02n0099.xml --t100 /path/to/T02n0100.xml --parallel-index /path/to/parallel-index.json`; it validates pinned checksums. No upstream source data changed. Next: remaining low-coverage, long-gap and ambiguous list locations, additional languages and other recitation witnesses.


## 28 December 2026 — long-gap and displaced recitation-group audit

[uddana-long-gaps-20261228.json](uddana-long-gaps-20261228.json) records the T99 received SĀ 82–262 scan (181 IDs, 179 headings, 1591 prose and 36 verse elements; two known closing lists). Direct source checks corroborate the Taishō annotations linking 82–87 → 33–36 and 30–32 → 256–262; SĀ 110 retains a missing catchword with candidate parallels MĀ 20/SN 42.13, not a restored discourse. SĀ 177 and 257 distinguish expansion instructions and fourfold aggregate analysis from list evidence. Replay the received-element audit with `python3 scripts/check-uddana-long-gaps.py --t99 /path/to/T02n0099.xml`. Updated the uddāna, connected and comparative guides. Next: long T100 intervals, remaining candidates, other languages. No upstream change or original macrostructure claim.


## 28 December 2026 — alternative Saṁyukta Āgama long-gap audit

[uddana-t100-long-gaps-20261228.json](uddana-t100-long-gaps-20261228.json): four T100 intervals (122 IDs; 287 verse elements). A list embedded in the quoted element after SĀ-2 100 increases the identified T100 locations from 26 to 27. Nine cues match 92–100; first cue unresolved. List after 121 links the Kassapa sequence with SĀ 1136–1144 / 905–906; after 180 likely reverses sleep/difficulty relative to received T100; after 249 one cue covers three birth dialogues, and after 287 the ten-ID sequence has T99 counterparts. Variant scroll-end labels are not dates. SĀ-2 113/SĀ 1138 enumerate twelve categories absent in SN16.6; 91 and 254 teach the four truths in lay and Vaṅgīsa material. Replay: `python3 scripts/check-uddana-t100-long-gaps.py --t100 /path/to/T02n0100.xml`. Updated the uddāna, connected, aṅga and comparative guides. Initial short-window statistics left intact. Next: recalculate coverage/mixed windows after the inventory correction and investigate Sanskrit/Tibetan manuscript summaries and Vinaya.


## 28 December 2026 — Sanskrit and Tibetan recitation evidence

[uddana-sanskrit-tibetan-20261228.json](uddana-sanskrit-tibetan-20261228.json): bounded lexical scan of 968 Sanskrit/942 Prakrit segments; three sf36 summaries, including clan and tree cues surviving lost prose; DN 14 confirms topics but differs in arrangement. Directly consulted Derge D 4094 ju 235b.4–5 and MĀ Pair Chapter summaries; diagnostic title correspondences and order differences; unresolved intermediate cues explicitly retained. Replay with `python3 scripts/check-uddana-sanskrit-tibetan.py --witness-db /path/to/witnesses.sqlite --pali-db /path/to/corpus.sqlite --tibetan-transcription /path/to/ju.txt --ma /path/to/T01n0026.xml`. Not an exhaustive fragment survey.


## Planned: Manuscript Discoveries and the History of Early Buddhist Scholarship

Founder request, 28 December 2026. Extend **Early Buddhist Texts** with a chronological, illustrated, source-linked timeline, accessible from Manuscripts and Textual Witnesses and Formation and Transmission, cross-linked from History of Early Buddhism. This is a planned feature, not a finished historical account.

- Distinguish the likely date of the underlying teaching or collection, manufacture/copying/printing of a particular witness, discovery/acquisition/cataloguing, edition or translation publication, and digitisation/access. A Tibetan woodblock impression is a later physical witness, not a newly discovered ancient manuscript.
- Include securely documented manuscript finds and collections (Indic, Gāndhārī, Sanskrit, Pāli, Chinese and Tibetan), important printed editions and translations, critical catalogues, comparative Nikāya–Āgama research, philology, and digital archives. Include research milestones that changed an interpretation, and subsequent critical reassessments; avoid a single triumphalist narrative. Examples to investigate include Central Asian expedition finds, Gilgit and Bamiyan/Schøyen material, the Gāndhārī scrolls, Chinese canon editions, Tibetan Kangyur and Tengyur prints, and the development of comparative scholarship. Examples are research leads, not verified dates.
- Use parallel lanes for transmission and material witnesses, discoveries and preservation, and scholarship/publication; filters by period, language, collection and event type. Each entry must carry date or date range with confidence, event type, witness/version identifiers, original discovery/provenance record or scholarly publication, significance, and explicit limitations. Link relevant EBS studies, facsimiles and catalogues; retain uncertain/disputed provenances and avoid equating acquisition with discovery. Use archival images only when rights allow.
- First build a small verified chronological register from existing EBS witness and research records, then extend through the project literature and necessary external authoritative archives and bibliographies. Reuse the collection-guide generator and common layout; prefer a static accessible timeline with an expandable entry detail and no new scheduled AI workflow. Check dates, identities, rights, links, accessibility and mobile layout before publication. Keep the historical timeline separate from the thematic Ethical Purification investigation; resume that investigation now.


## 29 December 2026 — Vinaya recitation and Dīrgha fragment sequences

[uddana-vinaya-and-dirgha-20261229.json](uddana-vinaya-and-dirgha-20261229.json): 73,949 Pāli Vinaya segments; lexical uddāna scan 108 candidates, including 89 exact Tassuddānaṁ markers. T 1451 expressly describes 89 main summaries and contains 111 marked paragraphs (22 internal), with an account of their function; T 1448 medicine has four and T 1421 narrowly zero. Eight-drink and first-council narrative comparisons. Hartmann 1989 pp. 40–43 and SHT V 1290 c R7–9 (OCR of edition) distinguish mnemonic order from manuscript adjacency. Titled Middle Collection candidates remain unresolved. Replay `python3 scripts/check-vinaya-uddana.py --witness-db /path/to/witnesses.sqlite --vinaya-dir /path/to/cached/xml`. Scope is bounded; no original global order or dating asserted.


## 29 December 2026 — Remaining Vinaya recensions and manuscript-loss evidence

[uddana-remaining-recensions-20261229.json](uddana-remaining-recensions-20261229.json): bounded source screening T 1425, 1428, 1435; 57 classified chapter/topic-list elements in T 1425, explicit insect-damage note at 362b24; a numerical summary in T 1435. S-V Māṇavikā 229r3/6 compared with Derge Pa 223a4–7 and T1435 405c7–9; D1 and D6 list/repair examples; SHT V 1290 c plate 85 and edition p.210 directly viewed; Hartmann 2002 folio 454v transcription. No global reconstruction. Replay with `python3 scripts/check-uddana-remaining-recensions.py --source-dir /path/to/cached/files`.


## 29 December 2026 — Sanskrit Vinaya hierarchy and Tibetan print comparison

[uddana-sanskrit-vinaya-and-blockprints-20261229.json](uddana-sanskrit-vinaya-and-blockprints-20261229.json): 348 SHA-verified Sanskrit electronic-edition HTML files, 194 lexical candidates and 178 overlapping class-marked elements. Local group-meal cue confirms the missing-rule position in T 1425; the two Sanskrit male editions share a scribe and are not independent votes. Lokottaravāda monks’ and nuns’ group summaries and Mūlasarvāstivāda nested summaries directly checked in electronic editions. Photographs of D 4094 ju 235b and Q 5595 tu 269a corroborate diagnostic Middle Collection cues, not full diplomatic identity. Updated uddāna, Vinaya, Majjhima and comparative collection guides. Replay: `python3 scripts/check-uddana-sanskrit-vinaya-blockprints.py --source-dir /path/to/pinned/sanskrit/files`. Next: Q 1737 Vinaya print comparison, precise Sanskrit manuscript shelfmarks and plates, individually adjudicate remaining candidates.


## 1 January 2027 — Sanskrit candidate dispositions and fourteen-group comparison

[uddana-sanskrit-candidate-review-20270101.json](uddana-sanskrit-candidate-review-20270101.json): adjudicated 222 elements in all 69 positive files of the earlier 348-file screen. Repeated digital copies, distributed cues, nested lists, headings, editorial numbering, false positives and damaged passages are distinguished. Fourteen corresponding chapter-level topics in Sanskrit Lokottaravāda Bhikṣu-prakīrṇaka and T 1425; exact source locators; Mūlasarvāstivāda Vinaya references to Madhyamāgama Campā and reuse of Poṣadha verses with numerical adjustment. MĀ 37/122 both preserve the episode; named recitation section remains unresolved. Replay `python3 scripts/check-uddana-sanskrit-candidate-review.py --source-dir /path/to/69/files --ma /path/to/T01n0026.xml --vinaya /path/to/T22n1425.xml`. Updated the five relevant guides. Next: broaden lexical variants, individual unmarked verses, Q 1737/Derge and Sanskrit facsimiles. No independent manuscript collation claimed.

## 1 January 2027 — Derge Vinaya label inventory and structural controls

[uddana-derge-vinaya-review-20270101.json](uddana-derge-vinaya-review-20270101.json): thirteen pinned digitized volumes (SHA-256), 366 sdom la and 134 sdom ni hits with exact locations. Primary diagnostic windows establish nested Vinayavastu summaries, two corresponding Indic/Tibetan cross-references, and a post-ending D 7 editorial list. P 1037 is a catalogue number; Q 1737 a dated witness. Peking image collation remains open. Run `python3 scripts/check-uddana-derge-vinaya-review.py --source-dir /path/to/13/volumes`.

## 2 January 2027 — Derge Vinaya alternative-heading and repair audit

[uddana-derge-variants-20270102.json](uddana-derge-variants-20270102.json): all 500 earlier hits retained, two line-split labels recovered and 446 additional formula matches (948 total, 944 verse-like pre-ending candidates; three quoted repair-note references, one editorial summary). Classifies each formal location by text, qualifier, opening tsheg-unit counts and opening four-clause fingerprint. D6 colophon describes repairing twelve bam po and two mnemonic text units; three quoted anchor locations verified, the middle with alternate rubric. D7 na 91a2–92a7 explicitly separates incomplete and complete Upāli-question versions; the second begins na 92b1 with a different formula but corresponding mnemonic cues. No global age or provenance claim. Replay `python3 scripts/check-uddana-derge-variants.py --source-dir /path/to/13/volumes`. Next: content-level alignments, other forms, parallel blockprint and Sanskrit manuscript images.

## 2 January 2027 — Uttaragrantha overlapping alignment

[uddana-uttaragrantha-alignment-20270102.json](uddana-uttaragrantha-alignment-20270102.json) records 95 proposed pairs and two locally unpaired groups within the first 96 received mnemonic headings in each version, plus the complete version’s #97 continuation. Cue similarity is diagnostic, not semantic proof; 53 pairs have repeated first clauses. Direct prose controls show local grouping differences and a distinct offence-classification answer in closely corresponding construction questions, with wording differences to be tested. Replay: python3 scripts/check-uddana-uttaragrantha-alignment.py --source-dir /path/to/13/volumes. Full question-level and cross-language collation open.

## 2 January 2027 — Uttaragrantha prose and recurrent-template audit

[uddana-uttaragrantha-prose-20270102.json](uddana-uttaragrantha-prose-20270102.json) indexes all 192 overlapping spans and 2,496 explicit cir gyur markers with original offsets and text fingerprints. It tests eighteen direct primary-source controls including repeated case templates, question compression, nonmatching formulae, a one-to-many content correspondence and an observed silk-mat offence-wording difference with six-year control. Marker counts are not legal-case counts; semantic collation and edition/cross-language comparisons remain open. Replay: python3 scripts/check-uddana-uttaragrantha-prose.py --source-dir /path/to/13/volumes.

## 2 January 2027 — Peking Uttaragrantha edition control

[uddana-uttaragrantha-peking-20270102.json](uddana-uttaragrantha-peking-20270102.json) pins rKTs Q1036/Q1037 volumes 105–106, catalogue, OCR, image maps, 13 retrieved scans and 11 selected-clause image inspections. Four paired controls corroborate the short/long Derge differences and agreement; OCR errors and edition dependence explicitly distinguished. Replay: python3 scripts/check-uddana-uttaragrantha-peking.py --source-dir /path/to/sources --images (omit --images if scans unavailable). Full diplomatic and cross-language collation still open.

## 2 January 2027 — Peking mnemonic locator and image corrections

[uddana-uttaragrantha-peking-alignment-20270102.json](uddana-uttaragrantha-peking-alignment-20270102.json) records 193 candidate locations, 40 retrieved scans and 15 targeted marker/cue controls. Candidates are not confirmed textual parallels; especially inspect the recovered short #70 and long #60/#62/#63/#74. Reproduce locator (not image review) with scripts/uddana-q-locator-first.py and scripts/uddana-q-locator-second.py, each taking the pinned D register, Q105 OCR and same scratch output directory as arguments.

## 2 January 2027 — Direct D/Q prose controls

[uddana-uttaragrantha-peking-prose-20270102.json](uddana-uttaragrantha-peking-prose-20270102.json) records seven selected diagnostics on seven distinct D groups, 26 scans available and 22 targeted image inspections (not full diplomatic collation). Includes a received-edition answer variance, local omission, counterexamples and multiple recovered Q OCR omissions. The Speech in Early Buddhism dependency is flagged for legal-reception review only.

## 2 January 2027 — Systematic explicit-question screen

[uddana-uttaragrantha-peking-prose-screen-20270102.json](uddana-uttaragrantha-peking-prose-screen-20270102.json) records 130/192 eligible candidate groups, 1,574 approximate pairs, 1,086 recognizable answer incipits on both sides, two diagnostic candidates and five direct print checks. Replayed against existing EBS registers with identical results. 62 groups and unclassified or unmatched responses remain open; a class match is not a full-text match.

## 2 January 2027 — Direct boundary controls and expanded screen

[uddana-uttaragrantha-peking-image-bounds-20270102.json](uddana-uttaragrantha-peking-image-bounds-20270102.json) records 24 new controls including the short colophon, on 22 Peking images; [uddana-uttaragrantha-peking-image-screen-20270102.json](uddana-uttaragrantha-peking-image-screen-20270102.json) reports 190/192 bounded candidate groups and four new direct print diagnostics on eight folios. 130 strict and 60 image-assisted groups are distinguished, 2,214 candidate pairs / 1,548 both classifiable. Short 25–26, unmatched/uncertain cases and longer continuation remain open. No relative edition severity or normative legal inference.

## 2 January 2027 — Complete-version continuation locator

[uddana-uttaragrantha-peking-continuation-20270102.json](uddana-uttaragrantha-peking-continuation-20270102.json) proposes 331 further local heading locations and one editorial summary across Q105–106, with five paired print controls, one partial and one unavailable Q scan. 287 score ≥0.8. The rare condensed heading, chapter boundary and general summary are distinct. All further prose collation and unresolved marker forms remain open.

## 2 January 2027 — Hierarchy and exceptional gaps

[uddana-uttaragrantha-hierarchy-20270102.json](uddana-uttaragrantha-hierarchy-20270102.json) records twenty alternative-form paired electronic contexts, two extended gaps and mātṛkā transitions, with direct controls on D/Q folios. The post-ending statement that gtam gyi dngos po has no sdom summary verse is a counter-control for hypothetical lost lists. No new independent count or absolute historical dating is inferred.

## 2 January 2027 — Numbered doors

[uddana-uttaragrantha-numbered-doors-20270102.json](uddana-uttaragrantha-numbered-doors-20270102.json): independent roster of 86 Derge numbered closures, 83 ordinary local openings, three exceptional opening arrangements, and Q76b7 ordinal omission. Other Q closure candidates await print confirmation.

## 2 January 2027 — Direct print verification of numbered series

[uddana-uttaragrantha-numbered-print-20270102.json](uddana-uttaragrantha-numbered-print-20270102.json): all 86 Peking boundary locations on 85 images checked; 85 ordinal endings retained, one absent label with adjacent material preserved. Both-print controls of three exceptional openings; corrected Maṇavikā side; selected parent/cue/content counterexamples. Full prose and historical cross-recension review remain open.

## 2 January 2027 — Maṇavikā two-door print and content control

[uddana-uttaragrantha-manavika-20270102.json](uddana-uttaragrantha-manavika-20270102.json): all 26 local heading pairs directly checked; 11 + 15, with opening legal question/content controls. Retrospective verse count differs from first local heading count; the parent indexes all eleven. Corrected Q 220a2 for row 418 and noted chapter boundary within the second door. Remaining dialogue and other recensions open.

## 2 January 2027 — Mātṛkā catalogues and content checks

[uddana-uttaragrantha-matrka-20270102.json](uddana-uttaragrantha-matrka-20270102.json): all three catalogue spans visually screened in D/Q; 350 provisional D cue segments, automated D question and Q catalogue candidates, three print-controlled first-catalogue discrepancies, OCR and historical/authentication controls. Full expansion review and comparative witnesses remain open.

## 2 January 2027 — First Mātṛkā expansion (cues 1–56)

[uddana-uttaragrantha-matrka-first-expansion-20270102.json](uddana-uttaragrantha-matrka-first-expansion-20270102.json): sequential D/Q content comparison, 55 identifiable content relations, one unresolved independent cue and one extra Q cue with both explanations; 13 selected print surfaces. Q negative-question omission, ordination chronology as received claim, two training triples, poṣadha, speech, and context-specific restoration. Remaining 77 cues and later divisions open.

## 2 January 2027 — First Mātṛkā division content review completed

[uddana-uttaragrantha-matrka-first-complete-20270102.json](uddana-uttaragrantha-matrka-first-complete-20270102.json): remaining 77 cue relations, 25 selected physical print surfaces examined/re-examined; 132/133 identifiable content relations across both registers, cue 51 unresolved as separate question, one extra Q cue and one missing Q cue with corresponding explanations; contextual famine and regional exceptions; property distinctions, medical wording variant and apparent Q authentication conclusion variation (not fully resolved). Later divisions and cross-recension collation remain open.

## 2 January 2027 — Second Mātṛkā division content review completed

[uddana-uttaragrantha-matrka-second-complete-20270102.json](uddana-uttaragrantha-matrka-second-complete-20270102.json): all 99 provisional D cues, 98 substantive relations in both editions; cue 48 combined monk/novice heading without independent monk answer; cue 49 recovered; 38 selected print surfaces examined, seven OCR placeholder lines confirmed present in print. Fortnightly ethical review, consent, mutual dependence and correction, practical rules and two types of schism. Third division and other recensions remain open.

## 2 January 2027 — Third Mātṛkā division, cues 1–38

[uddana-uttaragrantha-matrka-third-expansion-20270102.json](uddana-uttaragrantha-matrka-third-expansion-20270102.json): 38/118 D cues reviewed in both editions, 18 selected print surfaces, three OCR placeholder lines with actual print text, ethical/institutional distinction, duties, meal contemplation of conditions/dependent arising, forest study of sūtra/Vinaya/Mātṛkā. Resume at cue 39 (D line 4611 and Q line 4367).

## 2 January 2027 — Third Mātṛkā complete and subsequent colophon

[uddana-uttaragrantha-matrka-third-complete-20270102.json](uddana-uttaragrantha-matrka-third-complete-20270102.json): remaining 80/118 cues reviewed in both editions, selected 13 print surfaces, substantive alignment, differentiated recitation and practice, four truths as local list. Separate retrospective synopsis and Tibetan colophon on missing material and book versus conceptual order. Exact OCR/diplomatic collation, independent historical witnesses and direct study propagation remain open.

## 2 January 2027 — Direct propagation and opening Kṣudrakavastu comparison

Updated Speech, Uposatha and Going Forth chapters 9/14/15 with Swedish locale additions, and English/SV draft source updates where available; see the third Mātṛkā register. [uddana-ksudrakavastu-opening-20270102.json](uddana-ksudrakavastu-opening-20270102.json) records refreshed formal coverage: 421 pre-ending candidates outside Uttaragrantha (not 421 known unreviewed), 110 in D 6. Compared D 6 tha 1b2–8a7 and T XXIV 207a7–209b3 directly, three nested list positions and complete first local group. Chinese bezoar cue retained as prose but not clear separate cue in D; rubbing implement differs in order/material. Resume D tha 8a7 and T 1451 209b4. Local executor unavailable, exact pinned sources acquired via GitHub connector; full generator/QC check and guide Swedish integration pending.

## 2 January 2027 — Second Kṣudrakavastu local group: narrative and law

[uddana-ksudrakavastu-second-group-20270102.json](uddana-ksudrakavastu-second-group-20270102.json): D 6 tha 8a7–31a4 and T 1451 209b4–217b19. Entire Chinese group read, Tibetan opening rules and selected narrative loci directly compared. Different mnemonic labels (eight prohibited/two permitted bowls versus Fire-born narrative) index shared prose, including the rule embedded at D 21b1–4 / T 213c21–27. Shared three aspirations at D 18b4–6 / T 213a10–14 counsel against conflating legal content and narrative dating. Full Tibetan narrative, Q and print control remain open; precise unread ranges and next marker in register. No new count or publication claim.

## 2 January 2027 — Second Kṣudrakavastu group: full D/C reading and Pāli check

Completed the remaining 210 Derge source lines; all 366 lines including boundary context now read across two rounds, alongside the full Chinese group. The [updated register](uddana-ksudrakavastu-second-group-20270102.json) documents two Tibetan bam po breaks (tha 14a7; 27a5), one different Chinese fascicle break (210b28–210c7), narrative variations and Pāli Kd 15.8–9.1, 37.1.27–30, plus mango and nail controls. Pāli names sandalwood and diverse bowls in its retrospective list, rather than a biography or the eight-plus-two classification; shared iron/earthenware permission, differing actors, prohibited types and reuse. Chapter 12 of Going Forth updated. P 1035 identified in catalogue but Peking original text/print not retrieved; continue the Q control and other recensions, then third child group. No change to formal marker count.

## 2 January 2027 — Bowl-law controls across six received lineages

[uddana-bowl-cross-recensions-20270102.json](uddana-bowl-cross-recensions-20270102.json) records four additional direct Chinese recensional readings (five pinned DILA/CBETA normalized juan files). T 1421 differentiates two sandalwood gifts and a separate origin episode for the public-display prohibition; T 1428 separates the origin episode from a six-name/two-material taxonomy; T 1435 gives eight prohibited/two permitted and a different personal sanction; T 1425's entire bounded bowl-rule section is indexed by 鉢法 in the fifth-varga mnemonic. All six permit iron/earthenware, but different classifications, disposal, sanctions and narrative contexts; red bowl permission differs. No full-recension negative claim, independent Sanskrit/Peking reading or new marker count. Next: alternative story locations/other languages, third Kṣudrakavastu child group.

## 2 January 2027 — Third Kṣudrakavastu child group and a transcribed manuscript fragment

[uddana-ksudrakavastu-third-group-20270102.json](uddana-ksudrakavastu-third-group-20270102.json) records complete direct substantive D/C local reading D 6 tha 31a4–33a2 and T 1451 217b20–218a20, source lines 475–505 and 59 Chinese lines. Needle cue/case contrast, communal repair tools, many versus three frames, shifted shape instruction; Pāli Kd 15.11, NP 22, Dharmaguptaka and Sarvāstivāda controls. D/C preserve related topics without one unique sequence. Giessen Hs 108 (Adrian 1840 p. 44, Pl. IV:1), Crowther 2026 transcription, aligned to second group D 24b4/T 215b3–6: limited prose evidence, original unlocated, plate image not inspected. Sanskrit bibliography lead not a new text witness. Continue fourth child D 33a2 line 505 and T 218a21; Peking print, plate and other Sanskrit/Gāndhārī remain open.

- **Fourth Kṣudrakavastu local group:** [source-level register](uddana-ksudrakavastu-fourth-group-20270102.json). Entire D 6 tha 33a2–39a6/T 1451 218a21–220c17 reviewed, including physical fascicle boundary. Sarvāstivāda T 1435 270a25–271c5 has same consecutive broad topics, Pāli Kd 15 disperses them; bowl-sanction procedures differ. Chinese bathhouse speech instruction and two explicitly explanatory glosses distinguished from D and bounded Pāli comparison; no new manuscript image or Peking primary reading. Next fifth group D 39a6 / T 220c18.

- **Fifth Kṣudrakavastu local group:** [source-level register](uddana-ksudrakavastu-fifth-group-20270102.json). Whole D 6 tha 39a6–46b7 and T 1451 220c18–223c5 directly reviewed. Distinct doctrinal conclusions, recitation limits and four bowl-handling actions, internal Tibetan bam po boundary, Sarvāstivāda block-order reversal and Dharmaguptaka bathhouse–Licchavi adjacency. Bhaddiya verse controls in Thag 7.2, Sanskrit/Tibetan Udānavarga and T 213: varied order, possible lost negation in D 326 (not emended; image and Peking outstanding). No new formal hit count. Next sixth group D 46b7 / T 223c6.

- **Sixth Kṣudrakavastu group:** [source-level register](uddana-ksudrakavastu-sixth-group-20270102.json). Whole D 6 tha 46b7–49b1/T 1451 223c6–224c20 directly read; physical C juan 4/5 break. Prince Bodhi across discourse and Vinaya, five versus six mental determinations, sitting-mat versus three robes, three bags with different contents; Sarvāstivāda preserves broader Bodhi–bags–mat–water–meal sequence. Initial seventh group: D cue four strainers, D prose five, C both five; complete seventh review pending. Next D 49b1/T 224c21. No new formal count or manuscript-image claim.

- **Seventh Kṣudrakavastu group:** [source-level register](uddana-ksudrakavastu-seventh-group-20270102.json). Whole D 6 tha 49b1–55b3 / T 1451 224c21–227b8 read (99 Tibetan and 220 Chinese source lines including boundary context); six-lineage bounded comparison. Four filters in D cue/five in D prose, C five in both; D triangle/C square; Chinese explanatory gloss distinguished from legal narrative. D/C four truths, stream-entry and different seeing-Buddha verses; SN 22.87 formula absent in Chinese Vakkali story counterparts, Iti 92 thematic, MN 28/MĀ 30 dependent-arising formula distinguished. No unique original sequence, emendation, new formal count or manuscript claim. Next eighth group D 55b3 / C 227b9; Peking and manuscript controls outstanding.

- **Eighth Kṣudrakavastu group:** [source-level register](uddana-ksudrakavastu-eighth-group-20270102.json). Whole D 6 tha 55b3–60a3 / T 1451 227b9–228c19 read (73 Tibetan source lines including markers/boundaries, 127 Chinese lines). D/C differ on one fruit-origin ruling and D has a separate receipt case absent in C. Pāli Kd6.16.2/40.3.39 bean plot and mnemonic; T1435 273b23–273c24 adjacent related block. Gavampati name cues in SN56.30 and EĀ4.1, compared with food cue in D/C. SĀ262/SN22.90, AN3.136/EĀ26.8–9 and Dhp/Uv/Gāndhārī/Patna/T210/T213 three/four-statement comparisons; Tibetan Uv12.8 formations versus Sanskrit/T213 all dhammas. Reported Gāndhārī avadāna name (BL fragment 4) only bibliographic lead; no primary story or image. No new formal count. Next D 60a3 / C 228c27, exact Peking, original print and manuscript checks outstanding.
- **Ninth Kṣudrakavastu group:** [source-level register](uddana-ksudrakavastu-ninth-group-20270102.json). Whole D 6 tha 60a3–61b3 / T 1451 228c27–229b16 directly read (25 Tibetan source lines including markers/boundaries, 48 Chinese lines). Four shared cue topics; D/C differ in emphasis, basin and material details and explicit whisk sanction. Closely adjacent foot-rubbing–fan–whisk–parasol in Pāli Kd 15.22–23/37.1.120–125 and Sarvāstivāda T1435 273c25–274a17; T1428 and T1421 targeted controls. T1425 487b24–488b11 closing verse compresses/reorders topics relative to prose; Sanskrit Lokottaravāda pn9 SC 1 confirms the wider related cluster, not a full prose counterpart. Six major Vinaya lineages represented; no fixed original order inferred, no new formal count or manuscript claim. Next tenth D 61b3 / C 229b17; Peking and manuscript controls outstanding.
- **Tenth Kṣudrakavastu group and first-door completion:** [source-level register](uddana-ksudrakavastu-tenth-group-20270102.json). Whole D 6 tha 61b3–65b2 / C T1451 229b17–230b23 read (64 Tibetan source lines including markers/boundaries, 94 Chinese lines); all ten parent cues D 1b3/C 207a15–17 matched with their corresponding received local groups, uncertain segmentation/glosses retained. Internal bam po six at 63a2, separate first-door closing 65b2/T230b23. Six Vinaya lineage controls; T1435 four-topic contiguous sequence, Pāli distributed; T1425 seventh/eighth and Sanskrit Lokottaravāda pn7/pn8 boundary staff-net/garlic versus D/C same group. Garlic stories differ in doctrinal/legal detail, with SN55.5/SĀ843, AN5.151 and MN44/MĀ210/SN22.47 controls; no food-based awakening criterion or historical age claim. No new formal count or manuscript claim. Next second door D 65b2–3 / C 230b24; Peking and manuscript checks outstanding.

## 2 January 2027 — Kṣudrakavastu second door, first child

[uddana-ksudrakavastu-second-door-first-group-20270102.json](uddana-ksudrakavastu-second-door-first-group-20270102.json): D 6 tha 65b2–68a2 and T 1451 230b24–231a23 read through the first child and next boundary. Two parent slots anchored; separate leg-hair narrative versus compressed three-place rule, shared-bed and covering conditions across six lineages, reversed Pāli hair order, Sarvāstivāda cluster-order counter-control, and Sanskrit Lokottaravāda pn8 shared-bed cue. Peking and manuscript checks open. Next child D 68a2 / C 231a24–26.

- [uddana-ksudrakavastu-second-door-fourth-group-20270102.json](uddana-ksudrakavastu-second-door-fourth-group-20270102.json): fourth child, D 6 tha 74a5–100a2 / T 1451 234a9–244a21. Paired main headings, embedded MN 89-related discourse, C-only internal recap at 238b27–29, physical division offset, two four-truths attainment formulas, final adornment prohibition compared. Partial source-level checkpoint: remaining continuous D prose, independent verse and other Vinaya controls, Peking and manuscript checks open. Fifth-child boundary anchored at D 100a2 / C 244a22.

- [uddana-ksudrakavastu-fourth-child-verse-parallels-20270102.json](uddana-ksudrakavastu-fourth-child-verse-parallels-20270102.json): direct four-verse comparison, including Gāndhārī 203–206, Patna 3–4, Uv 28.34–38, partial Subaši Uvs 28.34, Tibetan Udānavarga, Chinese T210 9.17–20, T211 9.3–6, T212 29.32–35, T213 28.31–33 and D/C Vinaya. T211 shares positive-pair-before-negative-pair order within a related narrative; Gāndhārī recombines Pāli lines. Corrects prior Dhammapada negative claims. These are teaching verses, not added formal mnemonic candidates. Remaining continuous D alignment, discipline comparisons and manuscript/print checks open.

- [uddana-ksudrakavastu-fourth-child-adornment-rules-20270102.json](uddana-ksudrakavastu-fourth-child-adornment-rules-20270102.json): cross-recension adornment rule and cue comparison. Kd 15.2.1/37.1.15–18; T 1428 946b3–12; T 1435 267c13–268a19; T 1425 494a25–494b14/495b14–16 and Sanskrit Lokottaravāda pn11 #105–107; Mahīśāsaka related but different acts. Eight Pāli cues versus narrower Sanskrit/Chinese sequence; separate legal act, narrative, list, and placement. No new formal Derge hit. Bounded electronic review; remaining continuous D prose, Peking and manuscript checks open.
