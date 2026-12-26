# EBS Primary Text Corpus

**Read-only research retrieval**, not a training dataset or a new interpretation engine. Begin with relevant EBS studies, research memory and evidence profiles; retrieve original wording and other witnesses here. Check the original file and surrounding context before citation; use the existing propagation and consistency review for new findings. No text is automatically dated, aligned, judged early, or promoted to reviewed evidence.

## Reuse the versioned archive

The existing Shared corpus profiles workflow builds the unchanged full Pāli SQLite index and adds a witness database. It publishes the `primary-text-corpus` Actions artifact (90 days) and a versioned GitHub release tagged `primary-corpus-v1-...` with `primary-corpus.tar.gz` and `manifest.json`. Release publication is tested only by a successful archive job: if no release exists yet, use an available artifact or rebuild on demand. The tag is determined by the source registry and builder content; a published release is never overwritten. No schedule or model call is added. Downloads from releases may require a client with access; the same pinned upstream Git checkouts are reproducible.

Unpack the archive into a fresh folder. Verify the SHA256 for `corpus.sqlite` and `witnesses.sqlite` against the manifest; check source revisions. Query from the current EBS checkout:

    python3 scripts/primary_text_corpus.py search primary-corpus --ref mn118:17.2
    python3 scripts/primary_text_corpus.py search primary-corpus --text vitakka --lang pli --limit 20
    python3 scripts/primary_text_corpus.py search primary-corpus --ref pli-tv-bu-vb-pj1 --lang pli
    python3 scripts/primary_text_corpus.py search primary-corpus --ref mn118 --collection sujato-sutta

The output supplies literal candidate wording, source path, source revision, language, kind, translator where applicable, scope, coverage, and a version-pinned source link. Segment references and broader discourse references are separate; a hit in another edition never establishes alignment. Inspect the full source for context. Text searches are literal NFC/casefold searches (with Pāli niggahīta equivalence), not semantic or exhaustive morphological searches. Continue using existing corpus profiles and definitions/regional comparison tools for systematic searches. Limits and truncation are explicit.

## Restricted or wider source material (local, on demand)

The persistent source registry `primary-sources.json` distinguishes release collections from local-only sources and notes missing coverage. The archive includes the existing Pāli sutta scope, Pāli Vinaya, the available Bilara Sanskrit and Prakrit original texts, and selected CC0 Bilara English translations (Sujato's suttas and Brahmāli's Vinaya). It excludes Abhidhamma and third-party translations. The original source collections are attributed to SuttaCentral and their editions/translators; see [SuttaCentral licensing](https://suttacentral.net/licensing) and [Bilara license](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/LICENSE.md). Do not use any of these materials as model training data.

For broader comparison, stage Chinese Bilara and selected Chinese, Sanskrit, Tibetan and Gāndhārī legacy HTML witnesses, along with six CBETA Āgama XML files (including DĀ), into an **unpublished local** index. Do not copy it to Pages, release assets, Actions artifacts or research-memory events. Respect CBETA's noncommercial conditions and preserve its original XML headers and source revision; confirm per-edition and translation rights before any redistribution. The raw original sources remain in pinned upstream Git repositories. Local indexes are for retrieval, not new critical editions.

    python3 scripts/primary_text_corpus.py stage /tmp/ebs-sources --local
    mkdir -p /tmp/ebs-local-corpus
    python3 scripts/build-corpus-index.py /tmp/ebs-sources/bilara /tmp/ebs-local-corpus/corpus.sqlite
    python3 scripts/primary_text_corpus.py build --local --bilara /tmp/ebs-sources/bilara --sc-data /tmp/ebs-sources/sc-data --cbeta /tmp/ebs-sources/cbeta --output /tmp/ebs-local-corpus
    python3 scripts/primary_text_corpus.py search /tmp/ebs-local-corpus --text 法 --lang lzh --limit 10

Legacy HTML visible text and CBETA XML paragraphs are location **candidates** only and can include editorial markup, notes and unreviewed content; consult the original file and existing `cbeta_corpus.py`, boundary/location index and parallel library. DĀ source-level retrieval does not mean individual discourse boundaries have been validated. Some collections may be absent upstream; actual coverage is reported as indexed, missing-or-empty or local-source-not-indexed. No claim is made of complete Tibetan, Sanskrit, Chinese, Vinaya, translation or variant coverage. For an unresolved witness, use the existing parallel relationship index before outside research.

## Dependency and propagation lookup

When a text bears on earlier EBS findings, extract the existing research propagation artifact from the latest matching successful run. Supply its folder (containing graph.json and stats.json) and actual EBS revision:

    python3 scripts/primary_text_corpus.py search primary-corpus --ref mn118:17.2 --graph research-memory/propagation --graph-revision EXPECTED_EBS_SHA

This reuses the established graph across EBS sections, distinguishes exact reference matches from broad discourse leads, and stops on a graph revision mismatch. Inspect the existing findings and propagation queue, including contrary evidence, before approving or editing any page; use the existing review ledger to record outcomes. No finding status, evidence grade, or page changes merely because a passage matches. This is a read-only link from sources to the existing research graph, not a second graph or another scheduled workload.

For direct parallel witness locations, apparatus and historical source-review leads, use [Parallel corpus](parallel-corpus.md). Its metadata archive is separate from the local-only raw sources; no restricted transcriptions are published.
