# English and Swedish EBS editions

Founder decision, 29 December 2026. Preserve the existing English URLs, source data, shared presentation, and application state. The global reader locale is selected in the masthead with the EBS-style Tudor rose (English) and Three Crowns (Svenska). The Sweden-specific rollout explanation lives at /project-guide.html#site-languages. Missing or partial Swedish material explicitly falls back to English; no visitor-facing machine-translation service is used.

## Editorial workflow

1. Research once, in the shared primary-source, witness, parallel and research-memory registers. Do not duplicate those registers or repeat already verified research for Swedish.
2. All newly authored and substantively revised public content must have both an English and a Swedish version. Preserve the same references, qualifications, source review status and uncertainty. Distinguish shared original-language text from reader-language renderings. Existing English-only material is a documented migration backlog.
3. Translate only new or changed passages; reuse verified Swedish translations and shared terminology. Swedish prose should be idiomatic and accessible, not literal English. For quoted EBT, use the actual pinned original-language witness according to the existing EBS translation policy, not a back-translation of a published English rendering. Never describe translation as independent scholarly review.
4. Register the localized content in assets/language/manifest.json using the unchanged canonical route and a per-page Swedish file. The initial renderer translates exact text nodes under an explicit reading scope, preserving the original markup, anchors, links and controls. For complex markup, data-driven lessons and interactive readers, add explicit locale fields to the established data/model and use the shared locale preference; do not blindly translate names, Pāli or source text. Preserve citation identifiers and learner progress. Do not mark a page complete unless all of its reader content is in Swedish or explicitly retained in its original language.
5. The migration is incremental: shared UI and home, Project Guide, Concept Studies, The Early Buddhist Path, Textual and Thematic Studies, and other collections and language-learning tools. The order can adapt to ongoing research. Translate newly edited content in the same pass instead of adding it to the old backlog.
6. Run `python3 scripts/check_bilingual_content.py` before publishing a translated page. Unknown English prose in an exact-text localized scope is treated as partial at runtime. The inventory reports old English-only routes separately. Use the same locale file for unchanged reusable strings and maintain the terminology register. No automatic AI schedules or external translation requests.

## Provisional terminology

Use the Pāli terms when precision requires them, with a contextual Swedish rendering. These are working language choices, not doctrinal definitions; refine against EBS Concept Studies and original passages. 

| Pāli | English | Svenska |
|---|---|---|
| Dhamma | Teaching | Läran / Dhamma |
| sīla | Ethical conduct | Etiskt handlande |
| samādhi | Collectedness | Samling |
| paññā | Wisdom | Visdom |
| kusala | Wholesome | Gynnsam |
| akusala | Unwholesome | Ogynnsam |
| anupassanā | Contemplation | Kontemplation |
| bodhi | Awakening | Uppvaknande |
| nibbāna | Nibbāna | Nibbāna |
| jhāna | Jhāna | Jhāna |

The initial phase covers the translated shared navigation and home reading directory, and a bilingual explanation in Project Guide; it is not the completed Swedish edition.
