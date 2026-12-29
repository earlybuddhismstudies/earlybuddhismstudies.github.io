# History of Early Buddhism

The public reading route is `/history/`. The opening instalment contains the
overview, Sources and Historical Method, The World of the Buddha, and The Buddha
in the Early Texts. The six remaining chapters in the manifest are a plan only.

Edit `manifest.json` and the final editorial fragments in `content/`. These are
source material for the renderer, not research drafts or an automatic source
review. Keep full drafts and temporary reports outside the repository. Run:

```sh
python3 scripts/build-history.py
python3 scripts/build-history.py --check
python3 scripts/build-search-references.py
python3 scripts/check_feedback_coverage.py
```

The renderer supplies the shared shell, reading order, local contents, source
links, illustration placement and the four-entry history search index. It does
not call a model. CI checks the committed output in read-only mode. It is not a
scholarly review or an automatic publication pipeline.

Preserve the distinction between textual testimony, attributed comparative
findings and historical reconstruction. Cite primary passages and printed pages.
Do not silently harmonize versions, infer dates from agreement alone or present
an independently unread witness as reviewed. Keep the fourfold community visible
as the history grows. The two chronological horizons are the early community and
the later preservation of early material, not the whole later history of Buddhism. The Traces of Early Buddhism in Later Literature research area in Sources and Historical Method follows passage-level evidence roles A–D and bounded questions; later carriers are not reclassified as EBT.

The Buddha's World remains the thematic textual atlas. Link to it instead of
duplicating its detailed portraits and reference entries. The Early Buddhist Path
retains its role as the emerging source-linked synthesis of practice.

Use the common White Lotus layout and the original illustrations under
`assets/lotus/history/`. Their original PNG bytes are retained and displayed at
responsive sizes. Captions distinguish a symbolic image or artistic scene from
historical evidence. Do not copy private source PDFs, Library links or personal
chat history into the public site.
