# EBS Research Gateway

**Default retrieval entry point for every Dhamma question, study, and comparison.** This is a read-only orchestration layer over EBS's existing corpus, direct-parallel catalogue, variant locations, research memory/reuse and propagation graph. It does not duplicate those engines, call a model, rank doctrinal positions, infer parallel alignment, or approve findings. No new schedule is required.

## One entry point

From a clean checkout of the current EBS revision:

```sh
python3 scripts/research_gateway.py prepare --refresh-memory
python3 scripts/research_gateway.py query --ref 'SN 46.54:12.2' --study study/anapanasati/index.html
python3 scripts/research_gateway.py query --text 'mettāsahagataṁ' --lang pli --limit 8
python3 scripts/research_gateway.py query --ref mn118:17.2 --ref ma98 --include-parallel-text
python3 scripts/research_gateway.py coverage
```

The first command prepares the **existing versioned releases**, not new corpora. It checks the input fingerprint used by both archive workflows, source pins, manifest SQLite hashes and parallel/variant revision and count consistency. It builds the existing current-revision research memory only if no matching cache or generated checkout artifact exists. The default cache is `~/.cache/ebs-research` (override with `EBS_RESEARCH_CACHE` or `--cache DIR` before the command). Use a persistent local cache outside the repository. New chats in the same environment reuse it; other environments can materialize the same immutable release without rebuilding. An unavailable download or older cache is explicitly reported, never passed off as complete.

For an offline import of already downloaded releases or extracted Actions artifacts:

```sh
python3 scripts/research_gateway.py prepare --offline --primary-archive /path/primary-corpus.tar.gz --parallel-archive /path/parallel-corpus.tar.gz --refresh-memory
```

If only one archive is available, use `prepare --only primary` or `--only parallel`. Existing verified caches are reused. Supply an extracted archive with `query --primary DIR --parallel DIR`; `--memory DIR` accepts a matching existing research-memory artifact, and `--core CORE.sqlite` is a limited exact-Pāli-reference fallback if the full primary archive is unavailable. The latter is not a full text search. If source pins change, the new archive tag is computed rather than reusing an older one. Do not repair a damaged cache by ignoring its hash; remove or move that cache explicitly, then reprepare.

**Query itself never uses the network.** It checks current memory first for explicit study and exact reference, then primary original/translation candidate segments, direct parallels and apparatus locations, and the matching graph. For a literal text search, it derives a bounded set of reference leads before consulting the memory. Use the existing profile engine for systematic morphological or formulation searches. Query includes per-layer gaps, source/edition references, candidate flags and limit/truncation information. Expand a particular source or exact record with the existing corpus, parallel or memory lookup when needed, rather than gulping all results. Exact and broad links remain distinct. An empty hit, missing resource, untranslated passage or candidate is never proof of absence. Do not treat retrieved wording, link or candidate as a confirmed interpretation, full-context review, early dating or status change.

If current EBS checkout and compatible data cannot be accessed, explicitly state the limitation. Retrieve the latest GitHub release or existing matching artifact before contemplating an external search. This also applies to ordinary conversations, not just commits to EBS.

## Chinese, Tibetan, Sanskrit and other local-only witnesses

The Sanskrit/Tibetan witness-audit workflow now also publishes a versioned **metadata-only** release (`witness-audit-v1-*`) containing the witness audit, Nikāya witness coverage and Sanskrit review reports. The archive contains no raw restricted text and does not convert a catalogue candidate into a verified parallel. It is an additional durable input for gap triage; the direct-parallel archive remains the source for exact relation and location metadata.

The versioned [source registry](primary-sources.json) and [parallel corpus](parallel-corpus.md) already cover exact file candidates, source revisions, direct relations, combined divisions and many apparatus locations; their coverage is incomplete. An exact UID can retrieve a source location without searching other websites. Use the following when raw material is not in the published Pāli/Indic corpus:

```sh
python3 scripts/research_gateway.py witness --ref sa743
python3 scripts/research_gateway.py witness --ref sa743 --source sc-data --fetch
python3 scripts/research_gateway.py witness --ref sa743 --source cbeta --source-tree /tmp/primary-sources
```

The first command locates but does not download. The second explicitly retrieves only the exact registry-pinned source file via the known original repository; the third imports a compatible file from the existing pinned local checkouts. All imported/fetched files must match the catalogue SHA-256. Cache paths are revision-keyed, and an existing verified file is reused rather than downloaded again. The gateway reports candidate identity and locator metadata, not raw restricted content. A subsequent query marks the cached witness and supplies its local file. Inspect its actual complete body and (for CBETA) the stated division, preserving XML headers and editorial context. An entire XML source file may contain more than the requested discourse; the locator specifies the candidate division, not an alignment.

For broader literal multilingual searches, use the existing `primary_text_corpus.py stage --local` and `build --local` exactly as described in [Primary Text Corpus](primary-text-corpus.md); give the resulting verified local index to the gateway with `query --local-primary DIR --text '法' --lang lzh --include-parallel-text`. Local-only indexes, raw CBETA and other legacy witnesses, their query outputs, and local cache files must stay outside the Git repository, Pages, releases, Actions artifacts and research-memory events. Verify editions, rights, context and historical scope before quotations or comparative conclusions. Do not indiscriminately ingest late material. Unlocated or ambiguous witnesses remain gaps; use existing prioritized parallel review records and do not invent missing translations, reconstructed text or witness identity.

## Gap logging and source control

The gateway automatically appends technical, UID-addressed gaps to `retrieval-gaps.jsonl` in the external cache (deduplicated); repeated literal or personal questions are **not** logged. The metadata describes an unavailable layer, unresolved witness or unindexed source, not a conclusion. A successful pinned raw-file materialization is distinguished from external discovery. Use `gaps` to group local and project records. No background task, outside search, or publication is triggered.

Before any actual external discovery or comparison not answerable by the available EBS source route, record the reason, then record the public, validated source route:

```sh
python3 scripts/research_gateway.py record-fallback --ref sa743 --reason edition-check --source cbeta
python3 scripts/research_gateway.py gaps
```

Choose the true reason (unavailability, missing source, unresolved identity, checking context, edition, or counterevidence). Use a neutral public `--topic-key` instead of `--ref` only if no UID is available. Do not describe a normal pinned source materialization as a new web discovery. After a substantive review, append only the public-safe technical record to the tracked `_research-memory/source-retrieval-gaps.jsonl` by supplying `--ledger _research-memory/source-retrieval-gaps.jsonl` to `record-fallback`, verify the append and commit it with the current main head. Never commit private question wording, raw local-only material, personal data or proprietary source text. Group recurring gaps to prioritize validated witness acquisition/indexing. Use the established research-memory/propagation review ledger for actual findings and evidence decisions; this is not a second research register.

The CLI cannot intercept browsing conducted outside it. All research agents must actually use the gateway or explicitly document why it is unavailable before general external search. Do not merely mention the policy while bypassing the corpus.

## GitHub on demand

The existing EBS research memory workflow runs a small gateway fixture test alongside its normal tests. Its optional manual `gateway_ref` input produces a bounded retrieval packet for a **public canonical reference** using the current memory and immutable EBS releases. Leave the input blank for ordinary memory builds. The query downloads nothing on ordinary pushes and uses only release-safe text and location metadata. Do not put personal questions or local-only raw sources in Actions. The resulting `research-gateway-query` artifact is not a public study or a reviewed finding. The manual retrieval does not trigger a new scheduled workflow or model call.

Regression case (26 December 2026): `sn46.54:12.2` returned the requested Pāli segment, current EBS citation/finding leads, the direct relationship to SĀ 743 and the precise T II 197b15–c14 location. The existing pinned SĀ 743 HTML source was verified against its catalogue hash and cached locally. This fixes the retrieval route that could previously cause an unnecessary general external search. It does not certify a doctrinal interpretation or complete Chinese coverage.
