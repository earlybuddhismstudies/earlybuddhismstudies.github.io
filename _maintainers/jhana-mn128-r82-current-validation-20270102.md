# MN128 current-base reader replay r82 — 2027-01-02

Pinned main base b4b691bc0984ef3bb864f349f0abf6d896029005. Earlier isolated candidate a11e6515388b7e610e95a7216bb57d6fbd2b1f98; original-language [source dossier](jhana/parallel-inventory-20261227/review-mn128-20270102.md). No source classification, crosswalk count, grades, baseline allowances or fingerprints changed. Earlier validation failed translations, source argument fingerprints, Nīvaraṇa passage review, stale generated Uddāna guide and Uposatha split article, and global template generation. These failures have not been attributed automatically to the insertion: the previous translation job compared against the pre-existing translation baseline rather than just the candidate diff. Current branch must pass actual quality checks before any integration.

Reapplied only the 30 exact MN128 content anchors, in 26 source HTML/fragment files and 56 new translation entries in 26 existing localizations; all prior text (including concurrent changes) preserved. For each HTML file, removal of just the inserted text restored the exact pinned-base file. For each localization, existing dictionary entries remained unchanged, new keys were prepended rather than introducing a comma to any pre-existing line. All 30 new anchors occur exactly once and corresponding paragraph or heading has matching Swedish key. In four concurrent edits the unchanged suffix or named section was used, not the historical complete line. No automated full quality or deployment claimed. The two MN128 access gaps remain mixed; 78 total frozen gap-bearing rows at pinned base. No source fingerprint updates without fresh source audit.

## Target checks

- _page_requests/from-contemplation-to-meditation-technique/practice-and-object.fragment: technique-mn128-20270102-title, technique-mn128-20270102; unique preceding unchanged context
- ethical-purification-in-early-buddhism-research.html: ethical-mn128-20270102; exact split of original content
- ethical-purification-in-early-buddhism.html: ethical-mn128-reader-20270102; unique unchanged suffix (concurrent prefix preserved)
- ethical-purification-to-jhana-research.html: epj-mn128-evidence-20270102; adjacent unchanged context
- ethical-purification-to-jhana.html: epj-mn128-reader-20270102; adjacent unchanged context
- from-the-gross-to-the-subtle.html: gross-mn128-20270102; unique current section gross-mn26-20270102
- speech-in-early-buddhism.html: speech-mn128-verse-20270102; exact split of original content
- study/citta/index.html: citta-mn128-20270102; adjacent unchanged context
- study/jhana/index.html: jh-mn128-practice-20270102; exact split of original content
- study/jhana/index.html: jh-mn128-20270102, jh-mn128-witness-scope-20270102; adjacent unchanged context
- study/manasikara/index.html: mana-mn128-20270102; adjacent unchanged context
- study/nimitta/index.html: nimitta-mn128-20270102; exact split of original content
- study/nivarana/index.html: niv-mn128-20270102; unique current section reader-section-1
- study/piti/index.html: piti-mn128-20270102; unique preceding unchanged context
- study/samadhi/index.html: samadhi-mn128-20270102; adjacent unchanged context
- study/sammavayama/index.html: sva-mn128-20270102; unique unchanged suffix (concurrent prefix preserved)
- study/sanna/index.html: sanna-mn128-20270102; adjacent unchanged context
- study/sati/index.html: sati-mn128-20270102; exact split of original content
- study/sila/index.html: sila-mn128-20270102; exact split of original content
- study/sukha/index.html: sukha-mn128-20270102; exact split of original content
- study/upekkha/index.html: upekkha-mn128-20270102; adjacent unchanged context
- study/vicara/index.html: vicara-mn128-20270102; exact split of original content
- study/viriya/index.html: vir-mn128-adaptive-20270102; adjacent unchanged context
- study/vitakka-vicara/index.html: vvc-mn128-20270102; adjacent unchanged context
- study/vitakka/index.html: vitakka-mn128-20270102; exact split of original content
- study/viveka/index.html: viveka-mn128-20270102; adjacent unchanged context
- vinaya-ethical-purification.html: vinaya-mn128-20270102-title, vinaya-mn128-20270102; adjacent unchanged context
- _page_requests/from-contemplation-to-meditation-technique/sv.json: 3 new keys; prepend preserving existing raw lines
- assets/language/sv/an662-study-sukha-index.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/citta.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/ethical-purification-in-early-buddhism-research.json: 1 new keys; prepend preserving existing raw lines
- assets/language/sv/ethical-purification-in-early-buddhism.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/ethical-purification-to-jhana-research.json: 1 new keys; prepend preserving existing raw lines
- assets/language/sv/ethical-purification-to-jhana.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/jhana.json: 5 new keys; prepend preserving existing raw lines
- assets/language/sv/mn1-study-sanna-index.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/mn2-from-the-gross-to-the-subtle.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/mn2-study-manasikara-index.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/nivarana.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/piti.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/sammavayama.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/sati.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/sila.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/speech-in-early-buddhism.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/study-nimitta.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/study-samadhi.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/upekkha.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/vicara.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/vinaya-ethical-purification.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/viriya.json: 3 new keys; prepend preserving existing raw lines
- assets/language/sv/vitakka-vicara.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/vitakka.json: 2 new keys; prepend preserving existing raw lines
- assets/language/sv/viveka.json: 3 new keys; prepend preserving existing raw lines
