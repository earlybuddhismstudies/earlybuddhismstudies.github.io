# Concept Studies — encyclopedic reader template

Status: required for every Concept Study being created or worked on (standing instruction, 26 December 2026). The former Ānāpānasati-only migration limit is superseded. Ānāpānasati is the current editorial reference; later approved style decisions take precedence as they are recorded.

## Apply during every concept task

Check the whole reader article at the start of work and bring it into the latest approved editorial and visual style during the same task, including when the immediate work concerns new research. This standing authorization does not require another migration approval. Apply it to the concepts actually being worked on, reusing existing reviewed research and supported shared components. Record the editorial check before reporting the update as finished. A matching stylesheet, template version or passing automated check alone does not establish compliance with the textbook composition. Retain partial research status wherever warranted; neither incomplete coverage nor a new finding is a reason to postpone the reader's current presentation standard.

## Editorial standard

The main concept page is a substantial, systematic, English-language encyclopedia/textbook entry, not an essay or a list of research results. It should work both as a continuous learning experience and as a browsable reference. Use informative headings, natural transitions, clear definitions, original-text quotations with attributed working renderings, and tables, lists, diagrams and existing Lotus illustrations where these explain the subject. Preserve the existing visual shell and responsive contents/research rail.

Keep short, accessible, evocative quotations, verses and similes that enrich the reading experience directly visible in the main article, preferably as a source-attributed quotation integrated into the narrative. Do not put these in a disclosure or label them as research evidence merely because they come from a primary text. Reserve optional disclosures for the full passages supporting summarized definitions, detailed parallel alignments, original-language material, specialist commentary and raw research data. The substantive teaching, conclusions and necessary explanations remain visible; preserve all source credits and links. Apply this distinction editorially rather than automatically unfolding all source disclosures (approved 30 December 2026).

## Structure (adapt to the concept; do not invent irrelevant sections)

1. Introduction: concise definition, importance, scope and central textual evidence.
2. Meaning and terminology: Pāli and attested equivalent forms, with contextual meaning and lexical register link.
3. Definitions in early Buddhist texts: mandatory synthesis of **all identified definition and usage families** across Nikāyas, Āgamas and other relevant early witnesses; use four primary evidence groups in order: Explicit Definitions, Classifications, Functions and Supporting Conditions, Extended and Contextual Uses. Mark alternative, extended and parallel formulations or related lexical uses separately; they may belong to any evidence group. Omit empty groups; where no explicit definition is recorded, qualify the absence to the current reviewed catalogue rather than inventing one. Include a compact comparative table or list with citations and catalogue links; do not imply completeness beyond reviewed coverage.
4. Context and supporting conditions.
5. Main teaching or practice: systematic explanation, sequence or categories, original wording and source-linked meanings, with diagrams where useful.
6. Functions and effects, including relevant textual similes.
7. Relationships with other concepts and the wider path.
8. Differences across textual traditions and unresolved questions, proportionately presented.
9. Practical understanding grounded in the early texts, distinguished from inference.
10. Summary and related concepts.
11. Explore the research: deep links to the detailed analysis, definitions, original passages, occurrence register, textual comparisons, coverage limits and relevant essay, also available in the right rail and mobile disclosure.

For Ānāpānasati the more detailed chapter plan is: Introduction; Meaning and terminology; Definitions; Preparation; Sixteen steps; Functions; Jhāna; Satipaṭṭhāna; Awakening factors and liberation; Textual traditions; Practical understanding; Summary and related concepts. This is a subject-specific example, not a mandatory list for every term.

## Semantic template

```html
<article class="ana-main-article ana-magazine" id="ana-main-article">
  <section id="overview" class="ana-chapter ts-section study-part">
    <h2>Introduction</h2>
    <div class="ana-opening ana-prose-illustrated">
      <!-- source-linked existing Lotus illustration -->
      <p class="lead ana-chapter-lead"><!-- definition, scope, primary citations --></p>
      <!-- connected explanation -->
    </div>
  </section>
  <section id="terminology" class="ana-chapter ts-section study-part">
    <h2>Meaning and terminology</h2>
    <!-- plain-language lexical explanation -->
  </section>
  <section id="definitions" class="ana-chapter ts-section study-part">
    <h2>Definitions in the early Buddhist texts</h2>
    <!-- all reviewed families; each links to its stable catalogue record. Shared definition-groups component displays the nonempty evidence roles. -->
  </section>
  <!-- subject-specific systematic chapters with explanatory prose and selective visual aids -->
  <section id="summary" class="ana-chapter ts-section study-part">
    <h2>Summary and related concepts</h2>
  </section>
  <section id="explore-research" class="ana-chapter ts-section study-part">
    <h2>Explore the research</h2>
    <!-- consistent precise links also in desktop and mobile rail -->
  </section>
</article>
```

The example classes are from the Ānāpānasati pilot; use shared magazine components for other concepts rather than blindly copying dedicated styles. Keep the canonical archive, audit inputs, all stable source IDs, counterexamples and coverage notes unchanged unless new verified research requires amendment. Generate research and source views deterministically from the archive, never maintain duplicate research by hand. Preserve incoming fragment links and canonical source-search indexing. Use EBS-first verified evidence; no new recurring AI tasks.

For sequence diagrams, use the shared `assets/sequence-diagrams.css` through the common editorial theme: `figure.ebs-flow-figure.ebs-model`, a semantic `ol.ebs-flow-list[role="list"]`, and `li.ebs-flow-step`, with optional `ebs-flow-label`/`ebs-flow-term`. Short simple chains of at most four steps may add `ebs-flow-short` to the owning figure; independent comparisons use `ebs-flow-compare > .ebs-flow-lane`. The shared `ebs-flow-compare--2`/`ebs-flow-compare--3` modifiers serve two or three step rows without an extra heading row; the headed seven-stage example uses the shared defaults and `ebs-flow-list--six` for its shorter lane. Use the shared count defaults and responsive rules, not copied pilot CSS or inline styling. Filled `ebs-flow-related` nodes require reviewed correspondence and an explicit nonidentity legend. Preserve all source and fragment links, labels, qualifications and after-notes; do not recast questions, classifications, branching or reciprocal figures, or tables as chains. Follow the [shared analytical figure standard](../../_maintainers/project-handbook.md#analytical-figures) and reuse existing generators and checks.

## Essays

Essays are a separate family at `/essays/`, following a specific question, scene or argument in sustained English prose. They are complementary, not replacements for the encyclopedic entry. Preserve source citations and research links; link reciprocally to the relevant Concept Study. The earlier magazine-style article is preserved as the first essay at `/essays/from-a-single-breath-to-liberation.html`.

## Acceptance checks

- The main article teaches the subject systematically and each chapter is intelligible; transitions explain the relationships, not just additional findings.
- All definition families are represented; source references and qualifications are retained; direct evidence, proposed interpretation and coverage limits remain distinguishable.
- Original research archive, registers, stable fragments and generated-view checks remain intact. Check all internal links and source scope; run the existing deterministic split script and source quality audits.
- Check responsive desktop/mobile reading, tables, diagrams, illustrations, contents and research links; test essay access and reciprocal navigation. Do not describe a technical test as independent scholarship.
- Every concept worked on follows the latest approved style at the end of the task. Reuse existing research, automation and illustrations; avoid generating redundant research or creating new AI schedules. Keep the editorial result, technical verification and remaining research gaps distinct.

## Shared presentation ownership

The approved concept magazine, article layout, White Lotus shell and common editorial styles own the presentation across all indexed concepts, including the separately authored Ānāpānasati reader. Change a shared visual rule once in its owning asset. Register a new shared presentation dependency in the manifest and bounded synchronizer if required, and let the existing GitHub template workflow version the recognized links, regenerate the pilot's presentation connections and verify the rollout. Do not copy styles or navigation markup into individual concept pages to distribute a visual change. The text, definition families, subject chapters, citations, stable IDs and original research must remain independently authored and preserved. New editorial or research requirements cannot be satisfied by a stylesheet or a template marker.
