# Vinaya and Ethical Purification

The eight study pages are generated from `study.json` and the editable
HTML fragments in `content/`. These files are the canonical content and metadata.
Edit them rather than the generated pages, then run from the repository root:

```sh
python3 scripts/build-vinaya-study.py
python3 scripts/build-vinaya-study.py --check
```

The generator uses only the Python standard library. The first command rebuilds
the overview and seven chapters and checks local targets, local fragments, unique
IDs, page headings, and table-header scopes. The second checks that the committed
pages match the generator without writing files. During a coordinated integration,
`--skip-links` can temporarily build before related pages receive their new
anchors; the final check should always run without this flag.

## Content and navigation

- `content/overview.html` contains the overview and its source-coverage and
  Connections sections. Keep its `<!-- VINAYA_CHAPTERS -->` marker: the generator
  inserts the visible chapter directory there.
- The seven chapter fragments contain their complete articles, with explicit,
  stable heading IDs. Their final Sources and scope and Connections sections are
  supplied by `study.json`.
- The manifest controls page titles, descriptions, leads, reading order, summaries,
  publication and underlying-review dates, scope notes, and onward links.
- The local contents uses every `h2` anchor. Preserve IDs when revising a heading.
  Chapter navigation uses native `details` and works without JavaScript.
- Each full page loads the existing shared EBS styles and entry points and declares
  `data-theme-study="/vinaya-ethical-purification.html"`. The shared White Lotus
  script owns the illustration and site navigation.
- Local additions in `assets/vinaya-study.css` are scoped to `.vinaya-study`.
  Comparison tables use `ebs-editorial-table`, scoped headers, and their own
  keyboard-focusable scrolling regions. No global table styles are changed.

## Initial import and editorial scope

The initial full Markdown chapters and overview were converted with the installed
`marked` package, resolved through `require.resolve` with
`NODE_PATH=$CODEX_PRIMARY_RUNTIME_NODE_MODULES`. Heading levels were normalized,
the page title was moved into metadata, and the resulting fragments were organized
as semantic sections. Actual Pāli and Chinese expressions have explicit language
attributes; English book titles are not marked as Pāli. The extra source notes on
Rāhula and Sujato/Brahmāli are retained in `content/sources.html`.

Rebuilding the published pages does **not** require Node, `marked`, the original
Markdown drafts, network access, or an external Python package. Subsequent content
revisions belong in the HTML fragments and manifest so that every rebuild retains
them.

Publication is dated 24 December 2026. The underlying comparative reports were
reviewed on 20 December 2026. This web reorganization does not claim a new exhaustive
corpus review. The live publication, shared navigation, illustration registry,
research findings, and source-context record are maintained separately.

## Community, guidance, and seclusion — 28 December 2026

The seventh chapter adds a bounded direct review of teacher duties, dependence,
forest exceptions, and their relation to non-forced collectedness. Its review
metadata is in `research/community-seclusion-review.json`. The new chapter has
its own publication/review dates and source-context anchor in `study.json`;
earlier chapters retain their original publication history. Chapter count and
navigation are derived from the manifest, with unique page keys and paths.
Neither a forest exception nor legal independence certifies jhāna or completed
purification. Earlier Chinese discourse comparisons are reused at their recorded
scope; the source audit distinguishes new reading from that reuse.

## Further guidance comparison — 28 December 2026

`research/guidance-comparison-review.json` records the subsequent selected
Mahīśāsaka and Sarvāstivāda original readings. Preserve the difference between
teacher eligibility, pupil release, and termination of one dependence arrangement.
The Mahīśāsaka favorable-place allowance expressly retains inward reliance and
respect; it neither names a forest nor establishes a mutually accepted formal
relationship. Sarvāstivāda’s post-admission exhortation includes meditation under
continuing guidance, without certifying a beginner’s attainment. Sanskrit witness
screening and unreviewed Chinese/Tibetan and Mahāsāṃghika leads are not full readings.
Apply findings to Going Forth according to its chapter-specific editorial checkpoint;
source-commentary updates do not by themselves require fictional narrative changes.

## Rāhula primary-text review, 24 December 2026

The subsequent bounded comparison is recorded in
`research/rahula-review.json` and the public source-context record
`/study/source-context-audit.html#rahula-vinaya-dec24`. It covers complete readings
of MN 61, MĀ 14, and the Chinese and Tibetan Vinayavibhaṅga episodes, plus the
extant SHT V 1117 edition with its notes, SHT IX corrections, and photographs of
1117 V/R. This is separate from the six initial reports and their publication.

Keep the five textual items distinct from a count of independent traditions.
The initial Tibetan reading used the pinned digital Degé edition. Its subsequent
printed-witness review is recorded in `research/rahula-tibetan-collation.json`
and `/study/source-context-audit.html#rahula-tibetan-collation-dec24`. It checks
all twelve LoC/Rockhill Degé images and all ten Peking/Otani episode images,
plus the following Peking narrative boundary on 204b, retaining local unreadable wording in the latter. The two
joy formulas and three positive mental conclusions are directly verified in both
prints. Keep this targeted comparison distinct from a new diplomatic edition
or a count of independent traditions. SHT V 1117 is a fragmentary Madhyamāgama discourse
parallel, and its full joy expression is a proposed editorial restoration from
Pāli. MĀ 14's Taishō wording and CBETA's modern corrections must remain distinct.
The expanded discussion is in `content/recognition-and-joy.html`, with coverage
and conclusions in the source, overview, and findings fragments.
