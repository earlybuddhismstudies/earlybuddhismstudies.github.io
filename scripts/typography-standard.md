# EBS editorial typography — approved 30 December 2026

The shared implementation lives in `assets/editorial-theme.css` (layer
`ebs-typography`). Use semantic H1–H4 levels, not a local font-size to create
visual hierarchy. The relative units honor browser font scaling. Chapter
composition, cards, navigation, diagrams, exercises and research status colors
retain their own semantic styles. The reading text itself is uniform.

**Homepage exception (founder, 30 December 2026):** `body.discovery-home` preserves the previously approved homepage typography from `discovery.css` and the White Lotus shell, including its title, italic subtitle, small uppercase category headings, link titles and descriptions. The shared reading-type layer must not match the homepage. The English and Swedish localized homepage use the same exception in day/night and at every viewport. Shared navigation, layout, palette and functional controls are not exempt. Both browser typography audits explicitly check that the homepage retains its own typography.

| Role | Desktop (>1180 CSS px) | Tablet (761–1180) | Phone (≤760) |
|---|---:|---:|---:|
| H1 page title | 52 | 44 | 38 |
| H2 chapter | 34 | 31 | 28 |
| H3 topic | 26 | 24 | 23 |
| H4 subtopic | 21 | 20 | 20 |
| Running text | 19 | 18.5 | 18 |
| Table | 16 | 15.5 | 15 |
| Image caption | 14 | 14 | 14 |
| Source credit | 13 | 13 | 13 |

Sizes are equivalent CSS pixels at the default 16px root font. Headings use
the existing Lotus/Cormorant face, body text uses Georgia (including Pāli
diacritics), paragraph leading is 1.65, paragraph gap .7rem; multilingual
original-language quotations retain their script-appropriate face.

Day: reading ink #302d27, muted ink #75634e, link #85512c. The current warm
paper background remains. Night: reading ink #e9dfcc, muted #bdb29f, link
#e0bb7e. Headings and prose share the same reading ink. Accent color signals
links and disclosures, not heading level. Preserve meaning-bearing status
colors and accessibility.

The shared layer deliberately takes priority over legacy unlayered typography.
Do not add another per-page heading scale. For a specialized component, use
its existing class or a narrowly scoped `data-ebs-preserve-typography` wrapper
with a documented reason. The markup and research records stay unchanged.

`scripts/test_typography_live.mjs` checks representative page families in
Chromium, using the same real browser at desktop, phone and tablet widths in both
themes. The public style audit measures the computed typography of all visible elements covered by the approved semantic layer on every public document, including page titles outside the scope as an explicit failure. It checks all five desktop/tablet/phone widths (1440, 1024, 768, 390 and 320 CSS px) in day and night. The source inventory fails if a new standalone reading document has no common stylesheet or navigation entry.
