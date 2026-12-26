# Parallel corpus and historical evidence review

Use the version-pinned Primary Text Corpus and existing study memory first. The integrated job in the existing Sanskrit and Tibetan witness audit workflow reuses the established directed relationship index and CBETA division parser, and stages the exact original-text sources locally. No new schedule or AI call. Source registry: [primary-sources.json](primary-sources.json).

The `parallel-corpus-metadata` artifact and versioned `parallel-corpus-v1-*` release contain **metadata only**: catalog.json, variants.json, parallel-index.json and stats.json. Check the actual successful run/release and the recorded commits. They distinguish actual file candidates, verified source-level division locations, ambiguous identities, grouped/range leads, collection-only availability and unresolved entries. Do not equate exact filenames with aligned passages. The same UID may have multiple witnesses: retain all separately. All direct relationship types, directions and anchors are preserved; no transitive inference.

The separate Sanskrit/Tibetan witness-audit workflow also publishes a versioned `witness-audit-v1-*` metadata-only release containing `witness-audit.json`, `nikaya-witnesses.json` and `sanskrit-review.json`. It is durable gap-triage material, not a second parallel relation index: the reports preserve catalogue candidates, document identities, bibliographic conflicts and unresolved witnesses, but do not prove passage alignment or historical status. No raw restricted text is included.

The CBETA index covers the six pinned Āgama files, reuses the existing five-collection parser and uses DĀ's own numbered 經 markers for T01n0001. Shared divisions remain shared. Check skipped markers and missing or ambiguous locations; the separate CBETA corpus, pilot comparisons and edition checks remain authoritative for their reviewed scope. This is not a complete mirror of Chinese Vinayas or standalone sūtras. Legacy HTML identifies article IDs/languages; body detection is a navigation check, not critical-edition verification. UP individual quotations may require the existing folio audit. Missing SHT sources and identity conflicts require bibliographic review; see the existing Sanskrit and Tibetan audit artifacts (different pinned editions, so do not silently merge).

## Lookup

Unpack the metadata archive to a fresh folder and inspect stats.json.

    python3 scripts/parallel_corpus.py lookup parallel-corpus mn118:17.2
    python3 scripts/parallel_corpus.py lookup parallel-corpus da1

The result gives direct links, version-pinned source locations, exact-reference apparatus metadata, and unresolved witnesses. Retrieve only the relevant source using the pinned GitHub path or the local-only primary index. Chinese and legacy raw texts are not in the archive; follow the source terms, keep CBETA XML headers intact, and do not send the local raw index to Pages, release assets or Actions artifacts.

## Variants

Bilara Pāli sutta/Vinaya and Chinese sutta variant files are indexed by exact source segment and nonempty apparatus checksum. Empty entries are counted separately, not proof of no variant. CBETA inline and stand-off TEI app elements are indexed by collection, paragraph, line, source ordinal and recorded witness labels. Stand-off apparatus follows the actual from/to anchors in the body; ambiguous and missing anchors remain flagged. Counts per Chinese source division are related apparatus leads, not exact cross-language variant alignment. No reading is selected, merged or reclassified. Actual variant wording is retrieved from the pinned source file when needed.

    python3 scripts/primary_text_corpus.py stage /tmp/primary-sources --local
    git -C /tmp/primary-sources/bilara sparse-checkout add variant/pli/ms/sutta variant/pli/ms/vinaya variant/lzh/sct/sutta
    python3 scripts/parallel_corpus.py lookup parallel-corpus mn118:17.2 --local-sources /tmp/primary-sources

The optional local lookup verifies source revision and variant checksum before reading the apparatus. Do not publish this local output. Use the existing source verification and evidence profiles when deciding whether any reading changes a claim.

## Retroactive review

The integrated run generates `historical-source-review.json` against the current EBS propagation graph. Its finding entries preserve the original finding fingerprint, pages, exact evidence roles (support, counterevidence, limit, context) and source-unit references. Its page entries cover directly cited source leads across all graph sections, excluding navigational hubs. Related source units are grouped so the same text can be retrieved once. Unresolved and exact-variant flags guide prioritization; they are not doctrinal judgments. No grades, published prose, reviews or ledger entries are changed by the script.

To refresh against the current checkout without rebuilding the source corpus:

    python3 scripts/research_memory.py
    python3 scripts/research_propagation.py
    python3 scripts/parallel_corpus.py review parallel-corpus --graph research-memory/propagation --output historical-source-review.json

Check the EBS revision and source versions. Review high-impact exact apparatus and unresolved direct witnesses first, then broader leads. Use the existing propagation review ledger and research-memory procedures to record only actually examined conclusions, with conflicting evidence and limitations. A missing source, no candidate, or an empty apparatus is never evidence of absence. Do not mark historical reviews completed automatically.

### Bounded manual apparatus review (2026-12-26)

`variant-review-20261226.json` records 78 exact source references against 83 findings, with base/variant hashes, prior finding fingerprints and review dispositions. See [source-context audit](../study/source-context-audit.html#pali-apparatus-20261226). A matching source/finding fingerprint permits reuse of this assessment only at its recorded scope; changed fingerprints or unresolved edition readings require renewed review. Do not equate this register with fully reviewed catalogue parallels or change grades automatically.

### Unresolved candidate triage (2026-12-26)

`unresolved-triage-20261226.json` groups 319 findings into 465 distinct target IDs; 26 are priority-1 catalogue full relations on an evidence reference, 260 require full-relation context checks, 113 are resembling/identity leads and 66 are provisionally classified outside early-sutta evidence. The classification is mechanical triage, not a review result. Check witnesses with the existing corpus and task packets, verify fragment identity and passage overlap before using evidence, preserve mismatches and never substitute later Abhidhamma references for early sutta evidence. Recompute against the next graph snapshot; do not silently close outstanding tasks.

### Priority-1 manual witness review (2026-12-26)

`priority-parallel-review-20261226.json` records the first 26 target IDs from the previously frozen triage: seven bounded primary-passage readings, sixteen SHT bibliographic group/fragment locations, and three unretrieved original bodies. The public [review](../study/source-context-audit.html#priority-parallel-review-20261226) links exact source locations and affected theses. Retain all unresolved candidates until the precise evidence passage is read; bibliographic location is not scholastic completion. Reuse scoped findings only against checked source revisions, never a catalogue relation alone. No evidence grades or schedules changed.

### SHT printed-edition follow-up (2026-12-26)

`sht-original-review-20261226.json` holds two bounded OCR readings of published fragment editions, two institutionally confirmed catalogue entries and two still-unretrieved priority groups. The exact thesis-bearing passages remain open; the register corrects the description of MN 10:36 and prevents double-counting SHT X 3306 with SHT VI 1384. See [source-context audit](../study/source-context-audit.html#sht-fragments-20261226). Use the existing research memory and graph; no new scheduler, AI run or grade change.
