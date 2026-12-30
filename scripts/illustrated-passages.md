# Illustrated passages in article prose

Use the shared `assets/illustrated-passage.css` component for short explanations
that accompany an editorial drawing. It is imported by `editorial-theme.css`;
the versioned Ānāpānasati pilot also imports it directly so an older cached
theme cannot hide its layout update.

## Continuous prose (site-wide default)

For an opening drawing without a long caption, put the existing figure before the related prose inside one contained group:

```html
<div class="ebs-prose-illustrated ebs-prose-flow">
  <figure><img src="/assets/lotus/approved-illustration.webp" alt="Description"></figure>
  <p>Existing reviewed prose and citations.</p>
  <p>Continuation of the same topic.</p>
</div>
```

This is the Dhammavicaya opening pattern. The concept magazine enhancer also uses it for simple existing and generated opening illustrations; retain authored custom compositions. The shared CSS floats the figure right at 560px of group width, at 38% up to 18rem. Add `ebs-prose-flow--left` on the group if a left-hand drawing serves the text. Narrow columns show a centred compact image (15rem maximum); use `ebs-prose-flow--stacked` for exceptionally short prose. Preserve real source links and original artwork; never insert filler. Use the captioned component below for longer captions and keep wide analytical figures and galleries independent.

## Reusable captioned structure

Keep the section heading and its existing anchor outside the figure. The image
comes before the related prose in the source so it can float right at a wide
reading measure. The responsive layout places the prose before the image when
stacked. Source links stay in their original paragraphs and caption.

```html
<h3 id="existing-topic-anchor">Existing topic heading</h3>
<figure class="ebs-illustrated-passage">
  <div class="ebs-illustrated-passage__body">
    <figure class="ebs-illustrated-passage__media">
      <img class="ebs-illustrated-passage__image"
           src="/assets/lotus/approved-illustration.webp"
           width="540" height="360"
           alt="Meaningful description of the supplied drawing."
           loading="lazy">
      <figcaption>Existing explanatory caption and source links.</figcaption>
    </figure>
    <p>Source-reviewed prose, with its existing citations.</p>
    <p class="ebs-illustrated-passage__continuation">Continuation after the illustration.</p>
  </div>
</figure>
```

This example shows structure only. Supply the actual approved artwork, its
intrinsic dimensions, meaningful alternative text, reviewed prose and real
source references. Do not publish the placeholder text or illustration path.
The new-page factory accepts this semantic structure in reviewed fragments.

## Layout rules

- The complete figure aligns with the ordinary 70ch prose measure. Paragraphs
  inside use its available width, so the picture meets the actual reading edge.
- At 560px of available figure width, the image floats right at 38% of the
  measure, capped at 18rem, with 1.25rem of separation. The body contains the
  float, and the next topic cannot rise alongside it.
- The caption stays immediately below its own image, aligned to the illustration width. Following prose uses the same float context; it need not clear the caption.
- Narrow columns stack the introductory prose, the image (up to 15rem), its caption, then the continuation. Add `ebs-illustrated-passage--stacked` to the figure when an unusually
  short explanation cannot balance even the compact image at a wide width.
- Preserve aspect ratio, source links, meaningful alt text and section IDs.
  Do not combine this component with legacy split-grid or full-figure float
  classes. Do not use manual heights, empty paragraphs, hidden captions,
  cropped artwork, or padding to conceal an imbalance.

A long continuous passage can still wrap around a complete image-and-caption
figure where the prose genuinely fills the space alongside it. The opening
of Ānāpānasati is one such composition. Do not copy it into a short subsection
without checking the rendered balance.

Keep tables, source quotations, analytical diagrams, gallery thumbnails and
navigation-rail illustrations in their established components. This pattern
is for a drawing and the prose that explains it; it does not replace those
other semantic structures.

## Verification and future changes

`scripts/illustration-layout-audit.mjs` is shared by the existing article and
new-page browser checks. It measures actual text lines and adjacent figures,
checks that captions stay immediately below their own image, and detects the unfilled area
that appeared in the former rain and crossroads layout. It also checks the
component's structure, image proportions and narrow-width fit. Its report
records rendered illustration width and height so changes to picture size can
be reviewed alongside the remaining space and caption placement.

The existing workflow integrations select changed illustrated articles and
shared layout changes as well as newly generated previews. A metadata-only
template change is not required to run the illustration checks. Keep the
negative control for the former unbalanced float: if the audit stops detecting
that case, the regression check itself must fail.

Inspect the browser report and representative screenshots before publishing.
Check mobile, tablet, desktop and Focus mode using the actual reading column.
Fix the composition or choose the stacked variant if it fails; never add or
shorten research text to satisfy the geometry check. Passing this check detects
a specific layout defect. It does not certify every visual decision, source
interpretation or device.

Keep authoring instructions here and in the maintainer handbook. The public
Project Guide remains an explanation for visitors.

For a focused local check, first serve the repository with `python3 -m
http.server 8765`. In another terminal, with an installed Chrome or Chromium
binary, run:

```bash
node scripts/test_back_to_top_browser.mjs http://127.0.0.1:8765 /path/to/chrome \
  --illustrations-only \
  --illustration-path=/study/anapanasati/index.html \
  --illustration-widths=390,768,1280,1920 --illustration-focus \
  --illustration-output=/tmp/ebs-illustration-review
```

Omit `--illustration-path` to use the changed-page selection. Without a usable
comparison revision it falls back to the bounded inventory of illustrated
articles. The same browser runner also checks affected concept openings through
`scripts/concept-art-audit.mjs`; shared presentation changes check the full
concept directory on desktop and mobile, including the return resize. These
checks require one opening illustration in the article and none in the rail or
title heading. The Community feedback workflow runs these checks in its existing
Chromium session and saves the screenshots and geometry report as workflow
artifacts, including when a check fails. The factory's explicit technical-demo
run inserts the same compact fixture in each of its three unpublished page
families; actual new-page previews are checked without inserting test content.

The sitewide inventory (`scripts/audit_illustrated_prose.py`) reads every tracked public HTML file, and the responsive audit checks illustration-bearing pages. Standalone history and narrative chapter art retains its approved image placement; its caption uses the same typographic treatment and direct alignment. Uncaptioned art is not given invented captions.
