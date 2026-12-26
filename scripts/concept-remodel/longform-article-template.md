# Concept Studies — long-form editorial template

Status: pilot approved for Ānāpānasati; review the actual reading experience before wider migration.

## Reader article (authored; not an automated summary)

- **Title:** Pāli concept; **subtitle:** one specific, inviting question or proposition.
- **Opening:** an early-text scene, surprising observation or interpretive problem; link its source. State the question that will carry the reader from beginning to end. Place the existing source-linked illustration in the opening prose.
- **Meaning and context:** explain the term in natural English and synthesize the principal reviewed definition families. Link the detailed definition synthesis and complete catalogue, including coverage limits. Do not bury the explanation behind technical categories.
- **Development:** choose the order that answers the opening question. Each section starts from what the reader already knows, introduces a new insight and prepares the next one. Use source narratives, similes and examples when they genuinely illuminate the argument. Integrate evidence into the prose instead of stacking quotations, findings, or tables.
- **Comparative evidence:** explain one or more significant similarities or disagreements and why they matter. Give separate primary citations; never infer historical priority merely from agreement. Explain uncertainty where it matters.
- **Conclusion:** return to the opening question; distinguish supported conclusions from unresolved hypotheses. No invented narrative beyond explicitly identified illustrations or reconstructions.
- **Explore the research:** link to research synthesis, lexical/definition catalogue, occurrence register, textual parallels, research coverage, findings/open questions and relevant related concepts. Include the same destinations in the responsive right rail and give selective specific inline links.

## Semantic content template

```html
<article class="ana-main-article ana-magazine" id="ana-main-article">
  <section id="overview" class="ana-chapter ts-section study-part">
    <h2><!-- concept-specific opening heading --></h2>
    <div class="ana-opening ana-prose-illustrated">
      <!-- existing source-linked illustration, descriptive alt text -->
      <p class="lead ana-chapter-lead"><!-- opening, question, primary reference --></p>
      <!-- sustained narrative prose -->
    </div>
  </section>
  <section id="definitions" class="ana-chapter ts-section study-part">
    <h2><!-- natural explanatory heading --></h2>
    <!-- plain-language definition synthesis with qualified primary citations and catalogue link -->
  </section>
  <!-- concept-specific chapters; no mandatory repeated research headings -->
  <section id="explore-research" class="ana-chapter ts-section study-part">
    <h2>Explore the research</h2>
    <!-- link specific stable research destinations; include same destinations in right rail -->
  </section>
</article>
```

The pilot is prebuilt with existing Concept magazine and Anapanasati CSS; do not use its dedicated classes blindly for all concepts. Reuse shared magazine components for future concepts. The canonical research archive is the audit input and reference source. Keep every earlier stable ID, original source, counterexample, coverage note and register record there. Generated deep views are deterministic extracts and redirect cross-page fragment links, not new copies of research to maintain by hand. Preserve earlier incoming fragment URLs. The source-search index continues to index the canonical archive, not duplicate views. Where a new source is introduced in the reading article, first record it in the canonical research. Use existing research reuse, verification and propagation machinery; no AI schedule is added.

## Acceptance checks

1. Read the article continuously. Each chapter should deepen the central question; remove abrupt jumps, repeated summaries, generic headings and unnecessary technical detail.
2. Check each substantive claim against the actual early discourses or approved early-text studies. Preserve disagreement and uncertainty. Record the pinned edition and precise reference; translations must be attributed or labelled working renderings.
3. Compare authoritative archive before and after: all source IDs and research material survive. Check every fragment in the reader, detailed research and sources pages. Check mobile right-rail access, source links, image placement, title width and Focus mode.
4. Check existing definition, source and register audits against authoritative source. Run the deterministic generated-view check after archive edits. Review the rendered desktop and mobile layouts; a static check is not a visual or scholarly review.
5. Publish only the pilot before applying this architecture elsewhere. Do not automate writing or append isolated research findings to an already coherent article.
