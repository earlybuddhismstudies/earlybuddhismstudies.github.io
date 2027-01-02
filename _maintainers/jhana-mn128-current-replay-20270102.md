# MN128 reader reintegration — current-main checkpoint, 2027-01-02

Base main: 86f539a8bb961f0605c477c4dda6a28e0174dc66. Previous isolated reader validation branch: 10ded54c35f3ea2b67d74de93166b16027c4bc94; first replay commit 2de3a24fe0ef2bac964563f957e27e1c3495f9b5. Source dossier: [MN128 original-language comparison](jhana/parallel-inventory-20261227/review-mn128-20270102.md), verified blob 2fbaec504fbbe41e42fbe0630fb740c5718689ab. Crosswalk remains 755 review, 370 bounded, 59 unresolved and 35 mixed; the two MN128 printed-edition gaps remain mixed.

Only MN128 scientific paragraph additions, associated headings/sections and matching Swedish dictionary entries were reapplied to the pinned latest main version; unrelated old reader changes and existing current content were preserved. 26 text files, 26 locale dictionaries. No replacement of complete historical articles, no weakening of tests, no change to hypothesis assessment or evidence grade. The comparison showed that the old JH-01, JH-02 and JH-13 profile syncs are already on main; NI-06 published card is byte-identical to the earlier validated card, but JH-12 and CO-10 cards have further changes and need fresh source-based audit before their fingerprints can be changed. Do not copy stale profile fingerprints or source-register repairs. Current branch must pass all required checks before integration and deployment.

## Scope of replay

- `_page_requests/from-contemplation-to-meditation-technique/practice-and-object.fragment`: technique-mn128-20270102 (base blob `77399c8189f550213c2a4d4ba30acfc5475bd1a9`).
- `ethical-purification-in-early-buddhism-research.html`: ethical-mn128-20270102 (base blob `5b1cffbb6ccf2abec5be37caa1976e0923fe88c4`).
- `ethical-purification-in-early-buddhism.html`: ethical-mn128-reader-20270102 (base blob `40b48b05409ba46bf40d588ce650ba8144bfede5`).
- `ethical-purification-to-jhana-research.html`: epj-mn128-evidence-20270102 (base blob `90cad5de47aa5ffd4f80385eed38ef11a8078433`).
- `ethical-purification-to-jhana.html`: epj-mn128-reader-20270102 (base blob `05a087f5f381858732930db44dbedce90a0d1eba`).
- `from-the-gross-to-the-subtle.html`: gross-mn128-20270102 (base blob `93aca85d8f318fa3c0cb2168f4e4d162a3b401e2`).
- `speech-in-early-buddhism.html`: speech-mn128-verse-20270102 (base blob `532b34728aba0df6d26d0ca7cd8dde2a827a1f5e`).
- `study/citta/index.html`: citta-mn128-20270102 (base blob `3a0062c5624ea79fdbdc6a9c876067ae0d37468f`).
- `study/jhana/index.html`: jh-mn128-practice-20270102, jh-mn128-20270102, jh-mn128-witness-scope-20270102 (base blob `0b11647b87fc72820006e7c63e1b927e6b0f22e4`).
- `study/manasikara/index.html`: mana-mn128-20270102 (base blob `5b6db6aff001e6b33b15dd435e157864f8dd4ecd`).
- `study/nimitta/index.html`: nimitta-mn128-20270102 (base blob `70de7c858e8923715325b60cd85201479f03d62c`).
- `study/nivarana/index.html`: niv-mn128-20270102 (base blob `046e1bb3c5b68569937f2335f5448b6e8745578f`).
- `study/piti/index.html`: piti-mn128-20270102 (base blob `1b96806a250630d662b64d887c58ef9a6c1bc8f8`).
- `study/samadhi/index.html`: samadhi-mn128-20270102 (base blob `9d2fc9bfcab9f3f86518e719c0aa90c30f7861e5`).
- `study/sammavayama/index.html`: sva-mn128-20270102 (base blob `6f1a050f41159cc61a6fee9e96f19c61f7dbb1d8`).
- `study/sanna/index.html`: sanna-mn128-20270102 (base blob `bdbdfe51479883d6d720d2627eccfb579185a22a`).
- `study/sati/index.html`: sati-mn128-20270102 (base blob `4585a61715b32ef4d4926530ea8c3a9caf07f5e5`).
- `study/sila/index.html`: sila-mn128-20270102 (base blob `761ccc0b71fb8325bbbfbccea71188c1ed759592`).
- `study/sukha/index.html`: sukha-mn128-20270102 (base blob `5d73ecbd9e47b5a1fee7d48576351b0e2a53756a`).
- `study/upekkha/index.html`: upekkha-mn128-20270102 (base blob `3aba8c1d60750092dc4cf0559e9de4607563fef6`).
- `study/vicara/index.html`: vicara-mn128-20270102 (base blob `2e44d5ec69a8b5f9794d931b943f5d649be72a74`).
- `study/viriya/index.html`: vir-mn128-adaptive-20270102 (base blob `1d16976c53e226f9679233d539923c6468a58ce7`).
- `study/vitakka-vicara/index.html`: vvc-mn128-20270102 (base blob `ed57bab0d8d1284d475b7d395dcde429cde0f90e`).
- `study/vitakka/index.html`: vitakka-mn128-20270102 (base blob `41154e997ff423453a1b9f533a2a8f3231dd9cb0`).
- `study/viveka/index.html`: viveka-mn128-20270102 (base blob `c9179a431990c0397b101f5ad030b4b835eb2c8f`).
- `vinaya-ethical-purification.html`: vinaya-mn128-20270102 (base blob `7d86dd858f2979f2042712897d674c42f376a9e2`).
- `_page_requests/from-contemplation-to-meditation-technique/sv.json`: 3 new text keys (base blob `bd8cfd03eb34501988865b18d37044f732ec2e6d`).
- `assets/language/sv/an662-study-sukha-index.json`: 2 new text keys (base blob `c1ec8593dc068dd046c5314edfc4eb6b2d51d5df`).
- `assets/language/sv/citta.json`: 2 new text keys (base blob `902cb4cb0ab2e9be21bfa2b26ae8dc9d54abaca5`).
- `assets/language/sv/ethical-purification-in-early-buddhism-research.json`: 1 new text keys (base blob `ae6a8b58a62e46f7b5e0f462677e0c74f15c84d2`).
- `assets/language/sv/ethical-purification-in-early-buddhism.json`: 2 new text keys (base blob `c0e97aa25ce78de8b7ea97445feaf4bded478a9c`).
- `assets/language/sv/ethical-purification-to-jhana-research.json`: 1 new text keys (base blob `6def6978605a462a3e15624ef89dcbc7a44b3f8e`).
- `assets/language/sv/ethical-purification-to-jhana.json`: 2 new text keys (base blob `4768f143db4b5201e69065ec6251e051f9ad11b5`).
- `assets/language/sv/jhana.json`: 5 new text keys (base blob `da6062281aab2148d7b01a8104ea792362455b92`).
- `assets/language/sv/mn1-study-sanna-index.json`: 2 new text keys (base blob `69fcdd80b307767d98ee024b40ce5ed4434e7d47`).
- `assets/language/sv/mn2-from-the-gross-to-the-subtle.json`: 2 new text keys (base blob `28a60c01e5f9a92082706e3de3b5aee1b31afabf`).
- `assets/language/sv/mn2-study-manasikara-index.json`: 2 new text keys (base blob `c1948d0af4b7682b36c47648847a414de1a68d08`).
- `assets/language/sv/nivarana.json`: 2 new text keys (base blob `65e6cf23cdae062617c7b75aa37720e5c419f524`).
- `assets/language/sv/piti.json`: 2 new text keys (base blob `1ef93d5cc4096e7a18d388a79bac2eda0688651a`).
- `assets/language/sv/sammavayama.json`: 2 new text keys (base blob `1e828887b87382ba1d9a2797ccfefb2318cdff96`).
- `assets/language/sv/sati.json`: 2 new text keys (base blob `bb8b6d0a8bf76ecf5dab78ca2cb83e00dde699c7`).
- `assets/language/sv/sila.json`: 2 new text keys (base blob `0a4b64ad924d368e98fc61011d1033ebf361e548`).
- `assets/language/sv/speech-in-early-buddhism.json`: 2 new text keys (base blob `1439d1a7b74eb356285361b4501112e2cf1ceee4`).
- `assets/language/sv/study-nimitta.json`: 2 new text keys (base blob `a89beacca2a6e55d558ae7486a04c06f715178a5`).
- `assets/language/sv/study-samadhi.json`: 2 new text keys (base blob `1a8effe57c8b5cb2a69ae2192f88b55ca3407da1`).
- `assets/language/sv/upekkha.json`: 2 new text keys (base blob `176bc770295586932ffa16d513235750b7bbb488`).
- `assets/language/sv/vicara.json`: 2 new text keys (base blob `6c79bcbd5d77bbd8a903fd552b00967a5893b34a`).
- `assets/language/sv/vinaya-ethical-purification.json`: 2 new text keys (base blob `3c76771b917ddbaeb85356ab1e2fef0d3b5ab3a5`).
- `assets/language/sv/viriya.json`: 3 new text keys (base blob `0fd6a57e09209df41adc92c3c581e11b7574b59c`).
- `assets/language/sv/vitakka-vicara.json`: 2 new text keys (base blob `fea4680eca4586ec88dbca87928c626709f97e9d`).
- `assets/language/sv/vitakka.json`: 2 new text keys (base blob `7d2dd3747db10c232500dd59c230050fef12ce22`).
- `assets/language/sv/viveka.json`: 3 new text keys (base blob `de101389efceed9d32d2af6b4e1b6b935ae17cbd`).

No live publication verified by this branch. SHT1583 and Pischel 1904a pp807–827 remain unresolved; the latter's [full-volume scan](https://commons.wikimedia.org/wiki/File:Sitzungsberichte_der_K%C3%B6niglich_Preussischen_Akademie_der_Wissenschaften_zu_Berlin_(IA_sitzungsberichte1904deutsch).pdf) is catalogued but original PDF not accessible through current tool; BBAW edoc challenges automated access. No new source-reading credit.
