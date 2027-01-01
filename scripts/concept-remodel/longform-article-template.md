# Concept Studies — encyclopedic reader template

Status: required for every Concept Study being created or worked on (standing instruction, 26 December 2026). The former Ānāpānasati-only migration limit is superseded. Ānāpānasati is the current editorial reference; later approved style decisions take precedence as they are recorded.

## Apply during every concept task

Check the whole reader article at the start of work and bring it into the latest approved editorial and visual style during the same task, including when the immediate work concerns new research. This standing authorization does not require another migration approval. Apply it to the concepts actually being worked on, reusing existing reviewed research and supported shared components. Record the editorial check before reporting the update as finished. A matching stylesheet, template version or passing automated check alone does not establish compliance with the textbook composition. Retain partial research status wherever warranted; neither incomplete coverage nor a new finding is a reason to postpone the reader's current presentation standard.

## Editorial standard

The main concept page is a substantial, systematic, English-language encyclopedia/textbook entry, not an essay or a list of research results. It should work both as a continuous learning experience and as a browsable reference. Use informative headings, natural transitions, clear definitions, original-text quotations with attributed working renderings, and tables, lists, diagrams and existing Lotus illustrations where these explain the subject. Preserve the existing visual shell and responsive contents/research rail.

Keep short, accessible, evocative quotations, verses and similes that enrich the reading experience directly visible in the main article, preferably as a source-attributed quotation integrated into the narrative. Do not put these in a disclosure or label them as research evidence merely because they come from a primary text. Reserve optional disclosures for the full passages supporting summarized definitions, detailed parallel alignments, original-language material, specialist commentary and raw research data. The substantive teaching, conclusions and necessary explanations remain visible; preserve all source credits and links. Apply this distinction editorially rather than automatically unfolding all source disclosures (approved 30 December 2026).

## Structure (practice-first reader order; adapt subject chapters)

The current reference is the actual reader at `study/anapanasati/article.html`, not the earlier archive-first chapter outline. The founder clarified the reference order on 1 January 2027. Begin with the three reader questions in this order; move the technical term and definition catalogue after the substantive teaching, where the reader already understands its meaning. This is an editorial order, not a canonical sequence of practice.

1. **What is [the concept]?** Concise definition, scope and central explanatory evidence, the source-linked opening illustration, and a short visible original-language quotation with its EBS rendering when suitable.
2. **Why is it cultivated?** Purpose, effects, and orientation towards release; distinguish immediate functions and ultimate results.
3. **What does the practice involve?** A concise source-based overview; link to detailed subject chapters. Do not invent a technique or sequence for concepts that are not practices; adapt the questions to the subject.
4. **Preparation and supporting conditions.** Context, ethical training and other conditions as actually evidenced.
5. **Subject-specific teaching and development.** Explain the main teaching or categories systematically; use original wording, source-linked explanations and appropriate shared visual aids.
6. **Relationships and the wider path.** Develop relevant relationships and liberation without imposing an identical number of subject chapters.
7. **Meaning and terminology.** Pāli and attested equivalent forms, contextual meaning and lexical register link.
8. **Definitions in the early Buddhist texts.** Mandatory synthesis of **all identified definition and usage families** across relevant early witnesses; use the four primary evidence groups in order: Explicit Definitions, Classifications, Functions and Supporting Conditions, Extended and Contextual Uses. Mark alternative, extended and parallel formulations or related lexical uses separately; they may belong to any evidence group. Omit empty groups; qualify any absence of explicit definitions to reviewed coverage. Keep the summaries visible and provide expandable representative source passages (original, attributed working translation, context and stable catalogue link) using supported shared components or an existing deterministic generator. Do not make a long technical catalogue the opening explanation.
9. **Differences between textual traditions.** Proportionate comparative synthesis; retain detailed evidence separately.
10. **Questions of interpretation.** Explicitly address real uncertainties or common interpretive confusions using source-based reasoning. Distinguish direct evidence and inference.
11. **Summary and related concepts**, where useful to the subject; do not force a redundant chapter when links and synthesis are already provided.
12. **Research documentation.** A compact final chapter with grouped, expandable research links to the detailed analysis, definitions, original passages, occurrence register, textual comparisons, coverage limits and relevant essay. The right rail and mobile navigation continue to provide full direct access.

The Ānāpānasati reader instantiates this architecture with the subject-specific chapters on preparation, sixteen instructions, development of the mind, jhāna and the path to liberation. It then places Meaning and terminology, Definitions, Differences between textual traditions, Questions of interpretation and Research documentation. Other concepts should follow the same pedagogical architecture with their own subject-specific chapters and stable anchors, not copy its breath-specific content or dedicated CSS.

## Semantic template

```html
<article class="ana-main-article ana-magazine" id="ana-main-article">
  <section id="overview" class="ana-chapter ts-section study-part">
    <h2>What is [the concept]?</h2>
    <div class="ana-opening ana-prose-illustrated">
      <!-- source-linked existing Lotus illustration -->
      <p class="lead ana-chapter-lead"><!-- definition, scope, primary citations --></p>
      <!-- connected explanation -->
    </div>
    <!-- visible, source-attributed original quotation and working translation where suitable -->
  </section>
  <section id="functions" class="ana-chapter ts-section study-part">
    <h2>Why is it cultivated?</h2>
  </section>
  <section id="practical" class="ana-chapter ts-section study-part">
    <h2>What does the practice involve?</h2>
  </section>
  <!-- preparation, subject-specific teaching, development and relationships to the path -->
  <section id="terminology" class="ana-chapter ts-section study-part">
    <h2>Meaning and terminology</h2>
  </section>
  <section id="definitions" class="ana-chapter ts-section study-part">
    <h2>Definitions in the early Buddhist texts</h2>
    <!-- all reviewed families; visible summaries, expandable representative evidence, stable catalogue links;
         shared definition-groups component displays the nonempty evidence roles -->
  </section>
  <section id="textual-traditions" class="ana-chapter ts-section study-part">
    <h2>Differences between textual traditions</h2>
  </section>
  <section id="questions-of-interpretation" class="ana-chapter ts-section study-part">
    <h2>Questions of interpretation</h2>
  </section>
  <!-- summary and related concepts where appropriate -->
  <section id="explore-research" class="ana-chapter ts-section study-part">
    <h2>Research documentation</h2>
    <!-- grouped expandable research links; direct destinations also in desktop and mobile rail -->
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
