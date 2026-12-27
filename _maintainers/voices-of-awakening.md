# Voices of Awakening — editorial and source checkpoint

Initial selection: 27 December 2026. **14 passages, 8 themes, 209 passages in the underlying quotation bank.** The anthology's curated metadata is in `assets/voices-of-awakening.js` and uses stable `figure[id]`, `data-first` and `data-last` from `quotations.html`. The English text and citation are loaded directly from that bank on both the anthology and homepage. No model calls, new workflows, tracking or additional content database. Favourites are browser-local.

## Evidence and retrieval

EBS-first: the current quotation bank, EBS MN 86 and MN 56 studies, and `_research-memory/primary-sources.json` were consulted. A compatible local Research Gateway archive was not available via the connector checkout, so exact source gaps (Pāli and segment-aligned English for the selected passages; Chinese parallel wording for SN 8.11, SN 9.11, MN 56 and MN 92) were checked via the pinned upstream datasets:

- [Bilara data, pinned revision](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c): Mahāsaṅgīti originals and Bhikkhu Sujato's CC0 translation. Full original/translation files retrieved for the selected discourses; exact selected English segment ranges were checked against the bank and five missing quotations added. Editorial display removes surrounding quotation marks and annotations. Existing pronoun-capitalization convention retained for reused quotations.
- [SC-data parallel catalogue, pinned revision](https://github.com/suttacentral/sc-data/blob/9bb38e61575182ffecc36158a3a49655cdc4a6c5/relationship/parallels.json): queried for all selected discourse IDs. Catalogue relations are not a full-text verification.
- Full Chinese source texts checked at the same sc-data revision: SĀ 1208 (T II 329a24–b7), SĀ² 224 (T II 456b25–c9), SĀ 1334 (T II 368b10–21), SĀ² 354 (T II 490a25–b2), MĀ 133 (T I 632c11–16 garland simile), EĀ 49.6 (T II 799c2–800a29 Sela episode). The Chinese originals are not republished here; only editorial summaries and source links are published. The Pāli parallels Thag 16.8 and Snp 3.7 were checked directly. For MN 86, reuse the existing EBS comparison of five Chinese discourse versions. Other fragmentary Sanskrit, Tibetan and parallel verse leads are not claimed to have been independently collated. No later commentarial source is used.
- The anthology is intentionally selective, not a fully assessed chronological corpus. No exact early-date claim is implied for every verse. Unchecked witnesses are labelled as such.

## Extending the collection

1. Check original, English segment alignment, speaker, context and relevant parallels. Separate checked witnesses from catalogue leads.
2. Reuse an existing quotation-bank ID if available. Otherwise append a stable figure with exact segment range and attribution to the appropriate bank section; update its count and regenerate the existing source-reference index. Do not copy English into the curated metadata.
3. Add entry to anthology metadata with title, category, speaker, original lines, contexts, parallel notes, line word counts and existing EBS study link if applicable.
4. Verify the page and start-page preview, filtering, next, favourites, details and no-script fallback. Keep the approved homepage hero unchanged. Use shared lotus styling and existing symbolic art; never depict the Buddha.

## Expansion checkpoint — 27 December 2026

Second selection: **25 passages across 8 themes; 216 quotations in the underlying bank.** Sela’s opening praise (MN 92:16.9–12) and his closing praise after liberation (MN 92:28.6–13) are now the first two featured readings. Added 11 entries, four reused and seven newly entered in the quotation bank. Retrieval was EBS-first through the current bank, pinned source records and the existing checkpoint. The local gateway archive was not available via the connector; exact missing Pāli and segment-aligned English were retrieved from pinned Bilara files. The SC-data pinned parallel catalogue was checked for the new entries. Independently compared Snp 3.7:40–41, Thag 16.6:22–23, Snp 1.8:7–8/Kp 9:7–8, and the complete Chinese SĀ 1219, T II 332b2–c7 (raincloud at 332b17–18). The EĀ 49.6 Sela narrative comparison is reused from the initial review. Catalogued Udānavarga parallels to Ud 1.10 are not represented as checked. No independent early parallel is claimed for the selected verses of Ubbirī, Sumaṅgala’s mother, Paṭācārā, or Kassapa, or for Bhaddiya’s specific personal exclamation. No commentary or reconstructed words were added.
