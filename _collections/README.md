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
