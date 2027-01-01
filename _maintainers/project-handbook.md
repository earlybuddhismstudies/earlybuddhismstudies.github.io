# EBS maintainer handbook

This reference was separated from the visitor-facing Project Guide on 25 December 2026, following the founder’s clarification of that page’s purpose. It preserves the former guide’s editorial standards, implementation procedures and dated research records from commit `38f74fc88dd910642152b9081936cfdbf20a680d`.

## How to use this reference

- Read [AGENTS.md](../AGENTS.md) for the current governing project instructions. Its more recent standards and the user’s decisions take precedence over older examples below.
- Use this handbook and the task-specific documentation in `scripts/` for authoring, illustrations, research infrastructure, validation and maintenance. Update operational documentation here, not in the visitor guide.
- Dates, counts, checkpoints and workflow results below are historical records. Check the current source, workflow or study before relying on them as present status. This move does not certify any additional source review or completed research.
- [Project Guide](https://earlybuddhismstudies.github.io/project-guide.html) explains EBS and its use to visitors. It may describe research methods and limitations in ordinary language, but must not accumulate production instructions, commands, technical run logs, image specifications or agent task lists.
- This underscore-prefixed source directory is outside the public site and search indexes. It remains readable in the public GitHub repository; it is not confidential storage.

## Homepage subprojects and dividers

Approved 28 December 2026: all homepage navigational links use the same thin, open muted-bronze chevron, automatically rendered by the homepage rules in `assets/discovery.css`. For each future subproject, use the standard `section.discovery-primary` with an `a.discovery-pillar`, heading and descriptive paragraph; do not insert an arrow character, icon span or per-project decoration. The Early Buddhist Path call to action, secondary links, Project Guide, footer and quotation navigation use the same visual cue. Running-text reference links embedded in quotations retain normal citation styling. The chevron alone may move 3px on hover or keyboard focus when motion is allowed; the linked text does not move. This is the homepage exception to the colour-only hover standard and changes no other part of the locked hero. Preserve destinations and accessibility.

Approved 25 December 2026: show one fine horizontal separator between neighbouring homepage subprojects.

Add each new subproject as a sibling `section.discovery-primary` directly inside `.home-shell`, following the existing History and Comparative Studies entries. Reuse the shared layout and its existing heading, link and description structure. Do not insert a manual `<hr>` or add per-project separator borders.

`assets/branches-v1.css` supplies the incoming section’s `::before` hairline. The homepage rule in `assets/discovery.css` removes the preceding section’s bottom border whenever another `.discovery-primary` follows, so the two sections share that one line. The final section keeps its bottom border before the research and quotation links. This rule applies to any number of consecutive subproject sections on mobile and desktop.

Match the compact spacing of the Textual, Concept, Thematic and Pāli Language study links: retain their shared 18px top and 20px bottom link padding. Incoming separators between subprojects occupy only their 1px line height, with no aspect-ratio spacer or extra margin. The first study section’s divider and the locked hero keep their existing presentation.

After adding or rearranging sections, visually check both boundaries around the new entry at a narrow mobile width and a desktop width, and confirm the last separator remains. Preserve the approved homepage hero and the study areas’ internal separators. Keep this production guidance in maintainer documentation; it does not belong in the visitor-facing Project Guide.

## Open contents and section navigation

Approved 26 December 2026 from the separate Project Guide desktop/tablet/mobile design proposal. Apply one shared book-style treatment to contents, section indexes and corresponding navigation groups throughout EBS. Keep the existing warm paper, ochre, Georgia link typography and Cormorant Garamond headings.

Use open reading entries for long discourse summaries and other repeated evidence or reference entries. The common White Lotus layer `ebs-open-registers` handles legacy layouts; use `ebs-reading-entry` for new analogous articles. No filled boxes, enclosing borders, rounded corners or shadows around ordinary reading content, in day or night mode. Use a thin horizontal divider and typography; retain semantic status colours where they convey meaning and distinct controls.

Use `.ebs-section-nav` with a visible, programmatically associated contents label and `.ebs-section-nav-list` for new longer lists. Keep link labels, destinations and DOM order intact. Existing navigation families are normalized by explicit selectors in `assets/open-editorial.css`; do not globally restyle all anchors or buttons.

- Use open text links with a fine dotted underline, no filled badge, enclosing border, rounded tile or decorative icon.
- Size longer lists from their actual reading width: up to three balanced columns, then two and one. Keep shorter cross-page/navigation groups in compact wrapping rows.
- Keep the approved mobile contents list open. Provide comfortable invisible touch padding while retaining compact desktop spacing, ordinary wrapping and clear keyboard focus.
- Let one existing hero or section separator delimit the whole group. Do not duplicate separators or add a line under every navigation item.
- Preserve current-page/current-location feedback, `[hidden]`, `.hidden` and filter-controlled visibility. Search, filters, exercises, selects, popovers and research-status indicators retain their control/semantic treatment.
- Preserve the locked home hero and the purpose of the existing supporting rails. This is a shared navigation style, not a conversion of every page into a concept article.

When extending the shared selectors, inspect the target markup and its interaction code first. Check Project Guide at wide and narrow reading widths, a long-label navigation example, DN collection search, Research Findings filters and a concept/article example. Update the appropriate shared stylesheet resource versions; never rewrite research text to distribute a visual change. These production instructions belong in maintainer files, not in the visitor-facing Project Guide.

## Concept article subtitle width

Approved 26 December 2026 after the Sukha subtitle appeared in a narrow block despite spare space in its masthead. The shared `assets/concept-magazine.css` subtitle rule now uses the entire available reading-column width, matching the Ānāpānasati pilot. Preserve the existing font size, left alignment and ordinary wrapping at every screen size, including Focus mode. Use one line whenever the text fits; allow natural word-boundary wrapping on narrower layouts. Do not add a fixed character measure, manual line breaks or `white-space: nowrap`. New pages and remodeled concepts inherit this shared rule through the existing template application workflow.

The same approval now covers primary chapter H2 headings. Remove narrow character-width caps in `assets/concept-magazine.css` and `assets/anapanasati-magazine.css` so a heading such as “Definitions in the Early Buddhist Texts” can use the whole chapter width. Preserve type size, line height, left alignment, natural wrapping and the existing reading column. Intentional reference-label columns remain separate. Bump the pilot’s dedicated stylesheet URL when changing it, since that URL is not rewritten by the shared template synchronizer.

## Ānāpānasati opening typography and spacing

Refined 25 December 2026: let the subtitle use the available reading-column width, with ordinary wrapping when it does not fit on one line. Do not force a narrow character measure, manual line break or unwrappable subtitle. Preserve the existing type size and mobile readability.

Keep the opening paragraph aligned to the top of its illustration, so that a taller picture or caption does not push the text away from Overview. Avoid stacking masthead padding, masthead margin and first-section padding below the separator. These refinements belong to the approved Ānāpānasati pilot in `assets/anapanasati-magazine.css`; preserve its chapter hierarchy, later section spacing and source material.

### Stable global navigation width

Approved 27 December 2026: the left menu has one responsive desktop width across directory, article and language layouts (`clamp(245px,23vw,315px)` in the shared White Lotus stylesheet). Do not shrink it to make room for a concept's reading rail; preserve the reading-column and right-rail responsive rules, Focus mode and the mobile drawer. Check that long ordinary labels such as History of Early Buddhism fit on one line at typical desktop widths and that the menu remains the same width when navigating into a study.

### Consistent prose measure and source quotations

Approved 28 December 2026: normal long-form study prose uses the 18px reading-text floor of the Ānāpānasati reference article, with larger intentional lead text and smaller functional labels, captions, and controls left distinct. Set the floor in the shared White Lotus stylesheet. The public style audit checks ordinary direct paragraphs in complete Textual and Thematic studies; do not make a per-discourse font-size exception. Verify computed reading size at desktop and mobile widths, and extend auditing to other page families after assessing their distinct reading components.

Approved 27 December 2026: all ordinary article paragraphs and leads follow the full width of their own reading column, not arbitrary 66–79-character caps. Preserve natural ragged-right wrapping, the existing reading layout, intentional split compositions, illustration floats and compact captions, navigation, comparison tables and interactive language readers. Use the shared reading standard in `assets/open-editorial.css` and full-width illustrated prose groups in `assets/illustrated-passage.css`.

Original-language source quotations and their translations use an unobtrusive warm paper tint instead of left-hand rules or nested borders. Use italic Pāli, upright English, small language labels when explicitly paired in the markup, and a compact attribution with clickable source links. Keep existing labels and other original languages intact; do not present paraphrases as translations. The source HTML, quotation wording, citations and language attributes remain unchanged. The shared stylesheet applies the design across reading families; test Uposatha and Dhammavicaya at desktop and mobile widths.

### Concept right-column order

Approved 27 December 2026: in the Concept Studies right support column, place Article navigation (contents and links to the current concept), then all textual evidence, registers and research links, and finally the separate Related concepts group. The shared White Lotus shell moves the original related-concept links to the end of the rail, independently of the open/closed state of Article navigation. Keep the article's own Related Concepts section and its TOC item in document order. On mobile the research rail follows the article; avoid duplicating its related-concept group in ordinary Contents while retaining the Contents fallback in Focus mode. Preserve existing links and do not invent related concepts. Verify desktop, mobile and future shared-template pages.

### Compact spacing between reading sections

Keep ordinary consecutive sections at a single reading rhythm: no accumulated legacy margins, 1.35rem/.85rem top/bottom padding for `.ts-section`, and 1.55rem/1rem for magazine chapters (1.35rem/.85rem in narrow columns). Remove the final direct paragraph’s bottom margin, not ordinary paragraph spacing. Preserve separators, heading hierarchy and intentional visual compositions. The shared browser test checks visible adjacent prose sections at desktop and mobile widths, including the two Jhāna research subsections that exposed this issue.

### Illustrations within article prose

Updated 27 December 2026: integrated artwork is the default for reading prose across EBS rather than a separate full-row illustration. Use a simple `<div class="ebs-prose-illustrated ebs-prose-flow">` containing a figure followed by its related continuous paragraphs, with no intervening heading. The shared stylesheet floats the figure at 38% (up to 18rem) when the group has at least 560px of reading width; optional `ebs-prose-flow--left` reverses its side. Short groups may use `ebs-prose-flow--stacked`. On narrow reading columns the opening drawing is centred at a maximum of 15rem without impeding text. Dhammavicaya is the first explicit opening example. The magazine enhancer applies this composition to simple existing and generated Concept opening figures automatically; it leaves the custom Ānāpānasati composition and non-article graphics alone. Use the same class for editorial prose in other EBS sections, and the full-width-caption component below for longer captions. Keep diagrams, galleries and independent visual navigation separate.

Opening illustrations: use the approved larger Uposatha scale for substantial related prose (85 words or more). The shared `ebs-prose-flow--opening` variant uses up to 46% of columns at least 640px wide, capped at 29rem, and a full-reading-width mobile image with the same side margins as the prose; preserve its aspect ratio. For Textual and Thematic Study main illustrations, the shared White Lotus rule likewise uses the full reading width on phones (up to 740px), a moderate cap on tablets, and the established desktop rail. History, Going Forth, custom concept and essay openings, the homepage path illustration and the Path guide use the same full reading measure on phones; main artwork remains inside the article, with no horizontal scrolling or distortion. Compact in-text vignettes, ornamental rail art, icons and index thumbnails retain their own sizing. The read-only mobile primary-art browser audit checks registered studies and existing illustrated history/story pages at 390px, plus representative templates at 320, 430 and 740px; it records geometry and screenshots without AI calls. Keep the figure and all consecutive opening paragraphs together, with the top of the figure aligned to the first paragraph. Captions stay with the figure; prose continues beside it rather than waiting for the caption. The 18rem cap remains for short in-text vignettes.

Revised 25 December 2026 after the rain and crossroads illustrations exposed a weakness in the earlier full-figure float: a short paragraph ended long before the picture and its narrow caption, leaving a large empty area beside them.

For short illustrated passages, use the shared `ebs-illustrated-passage` figure, loaded through `assets/editorial-theme.css`. Its body contains a modest right-hand picture and the related prose. The caption follows the whole body and uses its available width. Keep the heading outside the figure. The component aligns with the normal prose measure and switches according to its own available width, including Focus mode and split-screen tablets. Narrow compositions put the text before the picture. For exceptionally brief prose use the shared `ebs-illustrated-passage--stacked` variant; do not enlarge or pad the text to make a layout pass. The desktop image uses 38% of the reading measure, capped at 18rem, so details remain legible; the stacked mobile image retains its 15rem cap. Inspect the artwork at its actual display size rather than relying only on a balanced bounding box.

The longer Ānāpānasati introduction retains its `ana-prose-illustrated` group: the opening lead and two following paragraphs provide enough continuous prose to wrap beside and below a complete image-and-caption figure. Each group contains its own float so the next topic begins below it. Do not copy this full-figure float into a short subsection without checking the actual resulting text/image balance.

Reuse this treatment for related article illustrations, with semantic captions, meaningful alternative text and source citations. Tables, source quotations and analytical diagrams retain their own layouts. Concept illustrations belong within the visible article, as described below; other page families retain their established illustration placement. Preserve source wording, IDs and citation targets when rearranging the composition.

The shared browser audit in `scripts/illustration-layout-audit.mjs` measures the last visible prose line and the adjacent picture or complete floated figure, checks caption placement, and rejects substantial unfilled space below the prose. The existing browser workflows apply it to generated previews and changed illustrated pages, including CSS/layout changes; they must not depend on a template-metadata patch to exercise the check. The technical sample includes both a valid compact passage and the old unbalanced float as a negative control. Review the report and representative screenshots at narrow and wide reading widths. These checks detect this class of regression; they do not certify every visual decision or research claim. See `scripts/illustrated-passages.md` for the reusable markup and maintenance commands.

## Four-part grouped tables

Approved 26 December 2026 from the sixteen-instruction table on the Ānāpānasati reader. Use the shared `.ebs-tetrad-table` component when a table contains four meaningful groups of four related entries (or an equivalent four-part source structure). The design gives each group a restrained warm-ivory heading band with a Roman numeral, group name and step range; entries remain open rows with fine separators, and supporting research links sit below the main explanation. On narrow reading widths, keep each Pāli/source phrase together with its English explanation and show a small “English” cue. Preserve the semantic table, column headers, row IDs, source links, explanatory links and original wording.

Load `assets/tetrad-tables.css` through the shared `assets/editorial-theme.css`; the Ānāpānasati pilot also loads the stylesheet after its legacy visual CSS. Use the semantic markup pattern in `study/anapanasati/article.html`: each group is a separate `tbody`, with a `.ebs-tetrad-group` header row containing `.ebs-tetrad-band`, `.ebs-tetrad-number`, `.ebs-tetrad-name` and `.ebs-tetrad-range`. Add `.ebs-tetrad-mobile-label` to the explanatory cell. Do not apply this treatment to ordinary comparison tables, unrelated category lists or sequences that do not have four genuine groups. Check desktop, tablet and mobile, including long Pāli compounds and source links. Keep the four-group design as a reusable component rather than copying page-specific CSS.

## Reference sections

- [Illustration style](#illustration-style) and [responsive checks](#responsive-image-check)
- [Concept definitions](#concept-definitions), [reading design](#concept-reading-design) and [illustrations](#concept-illustrations)
- [Language development and checkpoints](#language-roadmap)
- [Research method](#method) and [Textual Study structure](#sutta-study-structure)
- [Research infrastructure](#research-infrastructure), [template application](#template-application) and [page creation](#page-creation)
- [Source verification](#source-verification), [research queue](#research-queue), [task packets](#task-packets) and [final review](#final-review)
- [Community contributions](#community-contributions)

---


<a id="purpose"></a>


## Purpose and approach

EBS began as a personal endeavour to deepen understanding of the Dhamma through sustained engagement with its earliest surviving textual witnesses. The aim is not simply to collect explanations of Buddhist terms, but to investigate how the discourses themselves use those terms, how different teachings relate to one another, and what the evidence might tell us about the practice and development of the early Buddhist path.

The project is available to anyone interested in reading the early discourses, studying Pāli, comparing textual traditions or reflecting on the implications of the texts for their own practice. You do not need to know Pāli to begin: start with the English overviews, then follow the underlying passages and language notes as your interest develops.

<a id="illustration-style"></a>

### Illustrations across the site

**Approved 27 December 2026 — no depiction of the Buddha.** Artwork may show ordinary monastics and laypeople, including a symbolic conversation under a tree, but must not identify an illustrated person as the Buddha. Prefer a source-appropriate symbolic or contextual subject when the original narrative features him. Keep the distinction explicit in image alternative text and captions. Review existing depictions for replacement under the same standard. Initial metadata audit leads (not yet a complete visual inventory): the registered illustrations for `hearing-dhamma-stream-entry`, `dn2`, `dn3`, `dn4`, `mn14`, `mn86`, and `an3.65` explicitly name the Buddha; inspect the actual images before replacing them and review other artwork even when its description is neutral. When trees are used for shelter, draw a genuinely mature, healthy tree with a robust trunk and generous naturally branching canopy over the seated person; maintain the fine White Lotus penwork, open silhouette and clean margins.

The [lotus above the homepage quotations](https://earlybuddhismstudies.github.io/assets/lotus/lotus.webp) is the drawing reference for every illustration. Look at how a few fine, curved strokes give each petal its shape. Use that same warm grey-brown ink, delicate contours and light, spaced hatching for faces, cloth, landscapes and objects. Let white paper show through the highlights in the source artwork. On EBS, the paper contribution is rendered transparent so the illustration takes on its surrounding page colour, with no rectangular white border. Keep the edges open and check the drawing at its actual reading size beside the lotus.

Study the way the pen follows a petal from base to tip. Use the same movement to describe a fold of cloth, the curve of a hand or the veins of a leaf. Redraw any illustration whose linework feels out of place. Each thematic study has its own drawing, as do the concept and discourse studies. In these illustrations, seated monks and nuns sit upright with legs crossed and knees lowered, except when seated on a chair.

<a id="responsive-image-check"></a>

### Check illustrations at six screen widths

Check every public page when shared artwork, styles or layout code changes. Check each new or revised page before publication. Include directories, supporting registers, language tools and pages outside the main menu. Count redirects, embedded fragments and test fixtures separately.

Use a viewport height of 844 CSS pixels and widths of 320, 390, 768, 980, 1024 and 1440 CSS pixels. Resize through the 980-pixel breakpoint in both directions. Check that the intended picture loads, keeps its proportions and fits without clipping, overlapping text or making the page scroll sideways. A picture may sit inside a differently shaped box if the whole drawing remains visible.

For Concept Studies, check the opening illustration inside the article at every width, with no second copy in the right column or mobile title. For Textual and Thematic Studies, inspect the established near-heading placement on narrow screens and the right column on wide screens. Follow the individual layout of the homepage, directories and language tools. Check that the appropriate copy of a decorative image is visible at each width. In [The Early Buddhist Path](https://earlybuddhismstudies.github.io/texts/dhamma-path.html), scroll through the article to check images as they load. In [Similes & Metaphors](https://earlybuddhismstudies.github.io/similes.html), switch from List to Grid and check every picture, title and destination.

From the repository root, run `node scripts/check-responsive-images.cjs > image-check.jsonl` with Python 3, Node.js, Playwright and Chromium installed. The optional argument is a regular expression matching repository paths. The check runs locally without signing in. Review the reported page, width and image for each failure. Inspect representative mobile and desktop views visually, including any affected interactive views. Correct defects and repeat the affected checks before reporting the result. Record the revision, coverage, exceptions and any views that could not be tested.


<a id="scope"></a>


## What the project includes — and what it does not

The focus is early Buddhism as approached through early textual evidence, not Buddhism as a whole. The selection of material is guided by historical and textual relevance, rather than by membership in a particular modern Buddhist tradition.


### Within scope

- The early discourses preserved in the Pāli Nikāyas, including selected early material from the Khuddaka Nikāya.
- The Chinese Āgamas and other early witnesses preserved in Sanskrit, Tibetan, Gāndhārī and related collections, including relevant texts without a known Pāli parallel.
- Selected Vinaya formulas, disciplinary procedures and embedded discourse material, where these illuminate ethical training and the early teaching. Each witness and textual layer is assessed separately; inclusion in a Vinaya does not establish the age of every passage.
- Philology, textual comparison, and relevant modern research that helps clarify the sources, their language or transmission.


### Outside the primary scope

- Later doctrinal systems, such as Abhidhamma or Abhidharma, the commentaries and the Visuddhimagga, as authorities for interpreting the early teachings.
- Later Mahāyāna and Vajrayāna doctrinal literature, or the presentation of any modern Buddhist school’s system of practice.
- Modern meditation manuals, secular mindfulness and psychological frameworks as substitutes for the textual evidence.
- An exhaustive history of Buddhism, a complete translation of the canon, or a general-purpose dictionary of all Pāli literature.


This boundary is methodological, not a judgement about the value of later traditions. Later material may be identified as a historical contrast when relevant and accurately sourced. The dedicated [Comparative Studies](#comparative-buddhist-studies) programme is the methodological exception: later sources are primary evidence only for later developments, not for deciding what an early discourse means. Nor is every passage accepted as equally early simply because it belongs to a canonical collection. Coverage and questions of dating are addressed case by case.

See the <a href="https://earlybuddhismstudies.github.io/texts/library.html" class="guide-inline">Text Library</a> for the collections included and their present coverage.


<a id="history-of-early-buddhism"></a>


Historical reading · Sources and transmission


## History of Early Buddhism

<a href="https://earlybuddhismstudies.github.io/history/" class="guide-inline">History of Early Buddhism</a> is a chronological reading route through the Buddha’s setting, the early community and the preservation of the teachings. Its first instalment contains an overview, [Sources and Historical Method](https://earlybuddhismstudies.github.io/history/sources-and-method.html), [The World of the Buddha](https://earlybuddhismstudies.github.io/history/world-of-the-buddha.html), and [The Buddha in the Early Texts](https://earlybuddhismstudies.github.io/history/buddha-in-the-early-texts.html). Six further chapters remain explicitly planned.

Keep the history of the early community distinct from the later preservation of early material in translations and manuscripts. Distinguish what a source says, what an independently read comparison establishes, a comparison attributed to a scholar, and a historical inference. Event dates, the formation of an account and the date of a surviving witness are separate questions. State the chronological model and uncertainty, preserve meaningful differences between witnesses, and do not fill early biographical gaps with later narratives.

The opening Buddha article follows MN 26 in Sujato’s translation; its MĀ 204 and Sanskrit comparisons are attributed to Anālayo’s published study rather than labelled an independent EBS collation. The [coverage statement](https://earlybuddhismstudies.github.io/history/sources-and-method.html#current-coverage) records these limits. Religious claims retain their place within the source narratives. Illustrations are identified as symbols or artistic scenes and do not serve as historical evidence.

[The Buddha’s World](https://earlybuddhismstudies.github.io/buddhas-world.html) remains the thematic textual atlas for detailed portraits and reference entries. The historical route links to that material and to the core studies. [The Early Buddhist Path](https://earlybuddhismstudies.github.io/texts/dhamma-path.html) remains the emerging synthesis of the teachings and their practical relationships.

The history pages share one source manifest and reviewed content fragments. A small deterministic renderer supplies their layout, contents, reading order and search entries without model calls. The [History reading pages workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/history-pages.yml) checks the committed output and local links in read-only mode. Structural checks and an available page do not establish scholarly completeness; source review and publication are verified separately.


<a id="comparative-buddhist-studies"></a>


Historical comparison · Explicit exception to primary scope


## Comparative Studies

<a href="https://earlybuddhismstudies.github.io/comparative-buddhist-studies.html" class="guide-inline">Comparative Studies</a> is the only dedicated EBS research area in which non-early Buddhist texts are systematically studied as primary evidence for their own traditions. Its purpose is to clarify the distinctive character of Early Buddhism by identifying continuity, elaboration, reinterpretation, innovation and divergence in later doctrinal and practical developments. It is not a judgement against later traditions, nor a general history of Buddhism.

Begin with reviewed early witnesses, independently examine the precisely identified later source, and compare the claims in their contexts. Keep textual absence distinct from demonstrated incompatibility, and neither infer historical priority from agreement alone nor claim exhaustive absence after a selective search. A later source may document a later interpretation but may not establish early doctrinal meaning or fill an early textual gap. Distinguish scholarly hypotheses from primary evidence, chronology from speculation, and variation within traditions from a claim attributed to an entire school.

Each study has a reader article (introduction; early teachings; later teachings; historical development; similarities and differences; practical implications; conclusion) and accessible Further Research and Research Data with passages, editions, source links, counterevidence, uncertainty and coverage. Assess particular propositions as continuity, elaboration, reinterpretation, later innovation, contradiction or unresolved; explain the evidence rather than treating labels as verdicts. Research plans and leads are marked accordingly. Use the existing [Early Text Comparisons](https://earlybuddhismstudies.github.io/texts/comparative-studies.html) for comparisons contained entirely within the early corpus. Link substantial findings back to the EBS concept, discourse and thematic studies, without importing later doctrine into their early-text baseline.

The first study is [Early Buddhism and Theravāda](https://earlybuddhismstudies.github.io/comparative/early-buddhism-and-theravada.html). Sujato's *A History of Mindfulness* (2012), chs. 13–17, already examines related historical developments; EBS will investigate individual claims against their sources and connect them to the project’s early-text research. This avoids merely reproducing the book's argument.


<a id="concepts"></a>


Concept-led research · One of two central approaches


## Concept Studies

<a href="https://earlybuddhismstudies.github.io/concepts.html" class="guide-inline">Concept Studies</a> is one of two equally central approaches to the Dhamma. Pāli headwords provide a consistent point of entry; the subject is the concept itself across the early textual traditions, including relevant witnesses in Chinese, Sanskrit and Tibetan. Rather than beginning with a fixed definition supplied by a dictionary or a later doctrinal system, each study investigates a concept through its actual use in the early sources. It asks what a term means in different contexts, what its recurring formulations reveal, and how its meanings and functions relate to other aspects of the teaching.

<a id="planned-anupubbisikkha-study"></a>

### Anupubbisikkhā — planned Concept Study (30 December 2026)

**Status: planned; no primary-source review is claimed by this entry.** Complete Satipaṭṭhāna and Vīriya first, then Anupubbisikkhā before Kasiṇa. Investigate the explicit gradual-training formulations and their relationship to gradual activity, gradual practice (anupubbakiriyā, anupubbapaṭipadā) and gradual instruction (anupubbikathā), without assuming they are identical. Begin with the existing EBS gradual-training evidence, including the MN 107/MĀ comparison where available, and inventory comparable differing sequences of ethical restraint, sense restraint, mindfulness and clear comprehension, seclusion, contemplation, collectedness and liberation. Check whether a sequence is descriptive, pedagogical, or explicitly necessary; examine abbreviated accounts, lay audiences and counterexamples. Review all available early parallel traditions, document differences and inaccessible witnesses, and prepare the bilingual Concept Study and final internal editorial assessment. Propagate substantiated results to Going Forth, Sīla, Satipaṭṭhāna, Vīriya, Jhāna and other related studies. No new recurring AI schedule.

<a id="planned-kasina-study"></a>

### Kasiṇa — planned Concept Study (30 December 2026)

**Status: planned; no primary-source review is claimed by this entry.** Complete the founder's Satipaṭṭhāna, Vīriya and Anupubbisikkhā priorities first, in that order. Then investigate kasiṇa as a distinct concept through the EBS primary-text corpus and parallel register, checking the following questions without presupposing later systematizations:

- What does the word mean in each early context, and what are the explicit definitions, classifications and distinct formulations? Inventory the tenfold list and any variants rather than assuming a uniform list or instruction across traditions.
- What do the early passages actually describe as practice, its purpose and its results? Distinguish explicit instructions from descriptions of attainments or ranges of experience; investigate whether the texts describe objects, perceptual totality, or both.
- How do the relevant passages relate to jhāna, samādhi, saññā, the abhibhāyatana and vimokkha lists, and the broader question of contemplative practice and meditation techniques? Seek contra-evidence as well as supporting texts.
- Compare Pāli, Chinese Āgama, Sanskrit, Tibetan and other available early witnesses, identifying independently attested material, meaningful variants and gaps. Later meditation manuals may be considered only as separately marked reception history, not as the basis for reconstructing early doctrine.
- Prepare the complete occurrence and formulation registers, definition catalogue, final review and English/Swedish Concept Study using the established editorial workflow. Propagate substantiated findings to the related studies.

<a id="concept-definitions"></a>

### Definitions in the Early Buddhist Texts

Approved 27 December 2026: organize the source-backed synthesis by **Explicit Definitions**, **Classifications**, **Functions and Supporting Conditions**, and **Extended and Contextual Uses**, in that order. Each family has a primary evidence role; overlapping functions, variants and qualifications remain in its explanation. An alternative, extended or parallel formulation is a distinct qualifier, not a fifth role. Legacy variant records preserve their kind and receive explicit `definition_role` and `formulation_relation` metadata; new families use the primary role and optional relation. The reader omits empty categories and explicitly qualifies the absence of recorded explicit definitions, without asserting absence from the corpus. The shared definition grouping module uses only existing profile metadata and reorders existing reader nodes without changing evidence, citations or stable catalogue identifiers. Unsupported or unclassified legacy studies await real source review; never infer roles from candidate cues. The research summary and browser verification consume the same role metadata. See `scripts/concept-definitions/README.md` for the maintained schema and role definitions.

Every concept article must present, near the beginning after its introduction and any necessary terminology, a readable synthesis of all materially distinct definitions identified in the early discourses. Begin with the texts’ own explicit definitions, accepted examples and practice descriptions; include classifications and significant variants, not a single preferred interpretation. Clearly distinguish descriptions of function, prerequisites, ordinary usages, reported or rejected views and expected outcomes from definitions. State EBS interpretations as interpretations and preserve counterevidence.

The **Full Definition Catalogue** links each definition family to original passages, attributed translations, every recorded witness and meaningful variant. It retains the full occurrence and formulation registers, not just selected illustrative quotations. Search the defined early Nikāya, Āgama and other Sanskrit, Tibetan and early witnesses; record editions, search terms, scope, candidate dispositions and limits. A search result is not a verified definition. A missing or inaccessible witness must be reported; completeness cannot be inferred from the number of sources or the mere presence of this section.

See [Ānāpānasati's definitions](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#definitions) and its [Full Definition Catalogue](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#definition-catalogue), the first migration under this standard. The readable article and full research remain separate. The remaining concepts will be revised against their textual evidence, not automatically filled with generic summaries.

<a id="concept-reading-design"></a>

### A textbook article with the shared magazine presentation

Standing instruction, 26 December 2026: whenever a Concept Study is created or worked on, check its whole reader article against the latest approved style and bring it into that style during the same task. This includes research updates and revisions to existing prose. The founder has authorized this ongoing remodeling; the former Ānāpānasati-only migration limit no longer applies. Apply later approved decisions as they are recorded and work progressively through the concepts actually being revised.

The current editorial reference is the [Ānāpānasati reader](https://earlybuddhismstudies.github.io/study/anapanasati/article.html), using the [encyclopedic reader template](../scripts/concept-remodel/longform-article-template.md). Review systematic subject-specific chapters, connected explanatory prose, the complete identified definition-family synthesis, meaningful source-based tables, diagrams and illustrations, and accessible detailed research. The shared magazine assets supply the visual foundation; their presence or a passing template check does not establish the required teaching structure. Preserve research, source passages, stable links, qualifications and incomplete coverage. Use existing material and automation, inspect changed desktop/mobile layouts, and record editorial compliance separately from technical checks and research completeness before reporting the concept update as finished.

For an ordinary combined reader/archive page, mark the authored reader `<article data-reader-format="encyclopedic">` to select the existing browser helper's bounded reader checks. The Concept template application job saves its 1440/390/1920 px screenshots and `concept-reader-report.json` in the existing artifact. It checks chapter navigation, catalogue-family links, preserved IDs, table/figure/text geometry, source-disclosure links and Focus mode; internal table scrolling is permitted. Inspect the screenshots separately. The marker selects a technical check and does not certify editorial or scholarly quality. The dedicated Ānāpānasati and Uposatha view checks retain their own supported architectures.

The [Ānāpānasati study](https://earlybuddhismstudies.github.io/study/anapanasati/index.html) is the approved presentation reference for Concept Studies. The shared design uses a spacious title and subtitle, clear numbered chapter openings, readable prose and occasional larger source-attributed quotations. Short introductory passages may sit beside an illustration or in paired columns where there is room; longer explanations remain in one reading column. Tables use open spacing and fine horizontal rules, with dotted links in prose and reading maps. The [lotus drawing style](#illustration-style) remains the illustration standard.

The whole reader article stays visible. Compact Contents navigation, the research panel and Focus mode help readers choose their route through the material. On narrow screens the article comes before the research panel and paired compositions become a single column. All original explanations, source links, quotations, qualifications and full research records are retained. The same presentation can serve a substantial study or a preliminary overview; it does not change the scope or review status of the underlying research.

<a id="concept-illustrations"></a>

### Illustrations for Concept Studies

Give every concept study, including a preliminary overview, its own drawing in the style of [The Early Buddhist Path](https://earlybuddhismstudies.github.io/texts/dhamma-path.html). Choose a scene or simile from a cited discourse, or a visual symbol that helps the reader remember the concept. Distinguish related concepts even when they share a research register. Describe the subject in short English alternative text and identify symbolic interpretations.

Follow the [lotus drawing style](#illustration-style). Keep the outline sharp and leave space above and to one or both sides. A few reeds or water ripples can suggest the setting. Avoid enclosing branches, borders, lettering, blur and gradient masks. Where the subject calls for it, convey the joy of the devas and the spaciousness of heavenly worlds. Compare [Anussati](https://earlybuddhismstudies.github.io/study/anussati/index.html) and [Sukha](https://earlybuddhismstudies.github.io/study/sukha/index.html).

Publish a unique 540 × 360 WebP with the study and register its English alternative text in `conceptArt` in `assets/white-lotus.js`. Keep the shared bodhi illustration on the concept directory.

Revised 25 December 2026: the concept illustration belongs high in the article's introductory section at every screen width, including Focus mode. Do not add a separate picture above Article navigation, in the right rail or beside the mobile title. `assets/concept-magazine.js` provides the shared placement and reuses an existing opening illustration before considering the registered image. The Ānāpānasati introduction retains its own picture and caption; later explanatory illustrations remain with their passages. Keep exactly one opening illustration, preserve its descriptive alternative text and any source caption, and check both fresh page loads and resizing for duplicate or displaced pictures. The shared browser checks and page-factory preview checks enforce this placement for current and future concepts.

The Ānāpānasati opening depicts a monk seated beneath a mature tree, with natural branches and leaves spreading above him. Keep the upright, respectful cross-legged posture, fine lotus-reference penwork and open vignette edges. Overhead foliage is appropriate to this scene; it must not become an enclosing decorative frame. The caption identifies the picture as an illustrative reconstruction, not additional historical evidence.

### How to use a concept study

1.  **Find a term.** Open the concept index and search for a Pāli term or use the alphabetical filter. Each concept is linked to its own study.
2.  **Read the concept article.** Begin with the contextual explanation and the mandatory [definition synthesis](#concept-definitions); then follow the subject-specific chapters and principal findings. The [magazine presentation](#concept-reading-design) gives the article a clear reading rhythm, with local contents and supporting research links. The original study, detailed synthesis and evidence records remain available through the research links and disclosure. Term-specific articles can share an underlying comparative register without treating it as a new independent survey.
3.  **Trace occurrences through the collections.** Use the research panel beside the article (after it on narrow screens) to open the full register, the detailed synthesis, or relevant collection-specific pages for DN, MN, SN, AN, KN, the Āgamas and other early witnesses where available. Counts describe register entries, not independent textual witnesses; related comparisons may overlap.
4.  **Inspect the evidence.** Examine references, source-language quotations where supplied, translations, the discourse context and comparisons with parallel versions. Follow the links to read the complete source rather than relying on an isolated passage.
5.  **Evaluate the findings.** Return to the synthesis after reading the evidence. Consider variation, counterexamples and limits to the current coverage; follow related concepts when helpful.


### Try a concept

<a href="https://earlybuddhismstudies.github.io/study/anapanasati/index.html" class="guide-inline">Ānāpānasati</a> is the magazine presentation reference. <a href="https://earlybuddhismstudies.github.io/study/anupubbikatha/index.html" class="guide-inline">Anupubbikathā</a> shows how a source-linked reader article connects with a full revised synthesis, <a href="https://earlybuddhismstudies.github.io/study/anupubbikatha/contents.html" class="guide-inline">complete contents</a>, a separate <a href="https://earlybuddhismstudies.github.io/study/anupubbikatha/an.html" class="guide-inline">Aṅguttara Nikāya register</a> and comparative sections. <a href="https://earlybuddhismstudies.github.io/study/anussati/index.html" class="guide-inline">Anussati</a> illustrates a more compact study in which the overview, register and findings are gathered on one page.

A register is a research aid, not necessarily a complete concordance. The number of entries and the maturity of the review vary across concepts; absence from a register is not proof that a word is absent from the early texts.


<a href="https://earlybuddhismstudies.github.io/concepts.html" class="guide-inline">Explore the concept index</a> · <a href="https://earlybuddhismstudies.github.io/study/source-context-audit.html" class="guide-inline">Read about source-context review</a>


<a id="texts"></a>


Text-led research · One of two central approaches


## Textual Studies

<a href="https://earlybuddhismstudies.github.io/texts/sutta-studies.html" class="guide-inline">Textual Studies</a> begins with an individual early Buddhist text in its full context. Explore its setting, wording and structure, follow links to key concepts, and compare related passages across early collections. The directory currently focuses on individual discourses, but its scope includes early texts across languages and genres. Early Text Comparisons compares early witnesses; Comparative Studies is the separate area for historical comparisons with later Buddhist traditions.


### <a href="https://earlybuddhismstudies.github.io/texts/sutta-studies.html#individual-studies" class="guide-inline">Individual Text Studies</a>

Individual, selective studies with overview, original wording, contextual analysis, parallels and cross-links. Browse by Nikāya order or by a primary research theme. The first in-depth page is <a href="https://earlybuddhismstudies.github.io/texts/an5.57.html" class="guide-inline">AN 5.57</a>, with <a href="https://earlybuddhismstudies.github.io/texts/mn135.html" class="guide-inline">MN 135</a> as its companion on the inheritance of deeds. The earlier DN and MN introductory registers remain accessible.


### <a href="https://earlybuddhismstudies.github.io/texts/comparative-studies.html" class="guide-inline">Early Text Comparisons</a>

Existing and future comparisons of textual witnesses, with agreement, variation, scope of review and uncertainty clearly distinguished.


### <a href="https://earlybuddhismstudies.github.io/texts/connections.html" class="guide-inline">Sutta Connections</a>

Trace shared formulations and complementary teachings between different discourses. A thematic or formula connection is labelled separately from a parallel recension.


### <a href="https://earlybuddhismstudies.github.io/texts/library.html" class="guide-inline">Text Library</a>

A directory of early textual collections, local studies and external source editions, not an attempt to republish the canon.


One canonical EBS study page per selected discourse provides a shared point of reference for language, concept and thematic research. Studies grow alongside the project’s investigations. In the longer term, appropriately licensed corpus data may support internal searching, concordance and cross-references; publication remains selective and every reproduced text or translation must have a clear source and appropriate licence. For complete reading and collection-level search, continue to use <a href="https://suttacentral.net/" class="guide-inline">SuttaCentral</a>.

Across EBS, a small downward arrow beside a discourse link opens a choice between the EBS study and the text on SuttaCentral. Where a study discusses a parallel, the menu identifies the study by its own number. A link to a specific translation or passage keeps that destination. References without a matching study open directly.


<a id="similes"></a>


Comparative imagery research


## Similes & Metaphors

<a href="https://earlybuddhismstudies.github.io/similes.html" class="guide-inline">Similes &amp; Metaphors</a> is a curated, searchable collection of teaching parables and concrete explanatory comparisons in the early discourses, beginning with a Majjhima Nikāya pilot and extending towards the defined Nikāya, Āgama and other early-text corpus. The guiding words are the Buddha’s statement in [SĀ 1175](https://suttacentral.net/sa1175): *汝今復聽我說譬，其智者以譬喻得解。* “Now listen again to a simile from me, for the wise understand through similes.” (EBS rendering from the [Chinese text](https://deerpark.app/cbeta/T0099/43)). The closely related Pāli formulation in [MN 24](https://suttacentral.net/mn24) is spoken by Puṇṇa, not the Buddha.

Existing resources include the [Index of Suttas by Simile](https://www.accesstoinsight.org/index-similes.html). EBS adds source-language occurrences, reviewed textual comparisons, contextual interpretation and links to the concept and discourse studies. Include a story, hypothetical situation or concrete worked comparison only when it illuminates an identifiable teaching or practice. Prioritize developed narratives such as the raft and the deer herds. Exclude figurative titles (such as the Tathāgata as a bull), conventional lexical metaphors, ornamental description, and subordinate visual details from the public collection; retain them in the research register with a reason for exclusion. A source comparison marker alone is not sufficient. Record explicit mapping or application and label the speaker, including any disciple. Classify teaching stories separately from shorter worked comparisons and never fabricate narrative details. Unique motifs and individual occurrences are separate records. Related images, actual parallel witnesses and unreviewed candidates are not conflated. The Simile Research Engine reuses the shared corpus and parallel infrastructure; marker searches are discovery tools, not exhaustive semantic annotation. Initial Chinese, Sanskrit and Tibetan profiles require validation against their own versioned sources. The pilot is explicitly incomplete. The [first verified run (20 December 2026)](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50654759748) passed five tests and exported the Pāli MN marker candidates for review.

Each selected study begins with a source-linked, readable retelling of the story or comparison (identified as EBS paraphrase, not quotation), then has the original passage with attributable translation, occurrence register, parallel versions, meaning and qualified application, related studies and references. Publish verified passages selectively; flag missing text and incomplete coverage. Use the existing White Lotus editorial layout and illustration standard. The browse index offers a compact alphabetical List with title and witness reference, and an illustrated Grid with the motif title beneath its image. Every new included simile or explanatory example receives a unique illustration at the time of publication, including preliminary studies. Each illustration follows the White Lotus style, using the homepage lotus as the direct visual reference and depicting the textual image or a clearly illustrative symbol. New occurrences of an existing motif reuse its illustration. Detailed analysis remains on the study pages.


<a id="synthesis"></a>


The shared, emerging synthesis


## The Early Buddhist Path

<a href="https://earlybuddhismstudies.github.io/texts/dhamma-path.html" class="guide-inline">The Early Buddhist Path</a> integrates the findings of both central study approaches into an evolving, source-linked map of Dhamma practice, from initial inquiry to liberation. As new discourse studies, concept investigations and research findings are added, they can illuminate, refine or challenge the emerging picture.

This synthesis is a provisional editorial reconstruction, not a canonical sequence, a complete account of the path or a claim that everyone must progress in exactly the same order. Its links allow readers to return to the underlying studies and their textual evidence.


<a id="language"></a>


An integrated part of the project


## Pāli Language Studies

In the left menu, choose Overview, Guided Course, Sutta Reading or About Pāli under Pāli Language Studies. About Pāli leads to separate background articles. Expand More Pāli tools for your learning record, reading practice, grammar and exercises.

The <a href="https://earlybuddhismstudies.github.io/pali/" class="guide-inline">Pāli Language Studies overview</a> presents two equally prominent starting points: the progressive Guided Course and Sutta Reading. Both use the current browser profile; course sessions are kept separately from the vocabulary and grammar skill record. A separate My Pāli Studies entry leads to the personal study plan, followed by compact skill links and illustrated entrances to the early-text readers. On narrow screens the two routes stack vertically without changing their order or destinations.

**Shared language layout.** Every public Pāli reference, exercise and generated formula page inherits the White Lotus shell and manuscript artwork. The contextual rail holds page contents and useful related tools; at 1180px and wider it also holds the actual pericope reading controls, not copies. Below that width and in Focus mode contents and controls remain inline. Keep the existing background article contents and studio word-analysis/course-support panels; do not duplicate them. The cache refresh gives pericopes a direct navigation entry point independent of account access. The Pāli layout CI inventories all public language HTML and studio routes dynamically, checks desktop and mobile layout and verifies the reading toggles survive a resize.

**Guided Course exercise layout.** Show one task at a time, with a short instruction, a distinct Pāli prompt or source passage, and clearly labelled answer options. Learners select an option and then use *Check answer*; selection alone does not score a response. Keep the chosen and correct answers visible after checking, followed by the explanation and a single *Next exercise* action. Put optional help and progress rules in labelled disclosures. Revealing an answer records study rather than an unaided success. Preserve existing skill IDs, earned progress, source links and the return from focused practice to reading.

**A progressive language course.** Guided Course teaches sounds and spelling, vocabulary, word forms, simple sentences, agreement, negation, noun and pronoun roles, verb forms, joined words and connected reading. Later stages cover relative and conditional clauses, participles, prior actions, passive constructions and guided reading workshops. Language examples come from reviewed early discourses. The path has eight stages and twenty-seven freely selectable units, with 118 questions. AN 5.57’s five reflections form a later reading stage after the foundations. Each unit teaches a small point before asking a short question. Preserve the IDs, versions, answers, skips and history of every continuing language unit. Save the selected answer, help and feedback independently for each unit in the current browser profile. Completing a guided unit records that session and does not manufacture independent vocabulary or grammar mastery; compatible completed history remains visible during a replay.

**Background belongs in reading articles.** The history of Pāli, its collections and the transmission of the texts are presented in [Pāli and its texts](https://earlybuddhismstudies.github.io/pali/pali-and-its-texts.html) and [Oral transmission](https://earlybuddhismstudies.github.io/pali/oral-transmission.html), linked through [About Pāli](https://earlybuddhismstudies.github.io/pali/#background-reading). These are ordinary source-cited articles, available without questions, scoring, completion controls or prerequisites. They do not appear in the course outline, recommendations or progress totals. Their historical explanations use the project’s uploaded scholarly sources with printed-page references and qualified reconstructions. Keep historical background out of assessed course units; grammar, vocabulary, spelling and reading skills remain in the course. Retain earlier background-unit records in browser storage without counting them or reopening their questions; a previously selected background unit falls back to an active language unit.

**Depth within a clear learning task.** Keep the main teaching short and the question and answer controls distinct. Optional *Go deeper* disclosures add worked examples, contextual grammar notes and compact comparison tables using attested forms. Give tables captions and clear headings, retain source links and distinguish grammatical analysis from the cited wording or an attributed translation. Preserve passage-specific limits and exclude unresolved morphology from scored questions. After a unit is completed, *Review the explanations* makes its teaching available without starting a new attempt. The final workshops combine previously introduced grammar and ask the learner to apply reading strategies; they are practice within the selected passages, not a general proficiency examination.

**Skipping a course unit.** Offer *Skip this unit* before and during an unfinished unit and *Skip* in the course path. Keep a versioned skip marker separate from completion and answers. Skip marked units when suggesting or advancing to the next unit. Show skipped and completed counts separately, retain every unit in its stage, and provide immediate *Undo* and persistent *Include again*. Opening a skipped unit resumes it and includes it again without resetting its answers. When all units are skipped, keep the course path usable and explain how to return. The adaptive [skill practice](https://earlybuddhismstudies.github.io/pali/study/#practice) route remains available, including focused practice and the exact return to reading. This outline is an expandable foundation for continued language study, not a claim that the full language curriculum is complete.

**Move past familiar material in skill practice.** *Skip or mark as mastered* applies to the current exercise or the named section, with the number of skills shown before acting. In focused practice it applies only to the skills in that practice set. *Continue later* puts the selection aside for 24 hours without changing its learning results; *My knowledge* can resume it sooner. *Mark as mastered* records an explicit self-assessment, separate from tested successes, without overwriting earlier answers. An immediate Undo and persistent controls in My knowledge remove these marks and reveal the previous record. An assessed answer replaces the self-assessment with the resulting tested status. These choices use the existing profile-specific record on this device.

Language learning is not a separate undertaking added to the research: it supports the ability to investigate the texts directly. Studying vocabulary, grammar and familiar formulations can help readers see the choices that translations necessarily make and examine the wording behind a proposed interpretation.

- <a href="https://earlybuddhismstudies.github.io/pali/study/" class="guide-inline"><strong>My Pāli Studies</strong></a> links a personal review list, reading readiness, grammar, sentence building, listening and translation to a shared lexical database. The database joins frequency ranks, inflection tables, concept links and passage-specific annotations. Possible dictionary readings remain separate from contextual glosses. The [guided course](https://earlybuddhismstudies.github.io/pali/study/#course) preserves unit sessions; adaptive skill practice and [Sutta Reading](https://earlybuddhismstudies.github.io/pali/study/#studio) share an item-level record on this device. The skill-practice route checks individual letters, meanings, inflections, contextual analyses and sentence order. Two unaided successes there mark a skill as mastered until review. Opening a gloss only records an encounter. [My knowledge](https://earlybuddhismstudies.github.io/pali/study/#knowledge) shows gaps. Discourse references retrieve available Pāli and English segments from SuttaCentral’s Bilara data on demand. Imported forms use dictionary matches and may lack contextual analysis. The study menu groups reading, language and practice tools. Select a word in the reading trainer to open its analysis beside the passage or in a sheet on small screens. Focus mode hides the side panels. Reading settings include optional vocabulary colours.
- <a href="https://earlybuddhismstudies.github.io/pali/alphabet.html" class="guide-inline"><strong>Alphabet &amp; pronunciation</strong></a> — a starting point for reading Pāli in Roman script, including diacritics and pronunciation conventions.
- <a href="https://earlybuddhismstudies.github.io/pali/vocabulary/" class="guide-inline"><strong>Vocabulary flashcards</strong></a> — practise high-frequency headwords from the four main Nikāyas.
- <a href="https://earlybuddhismstudies.github.io/pali/inflections/" class="guide-inline"><strong>Inflection practice</strong></a> — develop familiarity with forms of words, declensions and conjugations.
- <a href="https://earlybuddhismstudies.github.io/pali/pericopes/" class="guide-inline"><strong>Pericopes &amp; Formulas</strong></a> — study recurring passages, arranged by theme or estimated frequency, with original Pāli, translations and contextual vocabulary analysis. This connects language practice to formulations encountered repeatedly in the discourses.
- <a href="https://earlybuddhismstudies.github.io/dhammapada.html" class="guide-inline"><strong>Dhammapada</strong></a> — study individual verses, their vocabulary, grammar and translations, or practise memorising them. Comparative verse research is also in progress.

<a id="language-roadmap"></a>

### Development roadmap

The long-term aim is independent reading of the early discourses in their original Pāli. Guided Course and Sutta Reading are complementary routes, using the same learning record. Study authentic early texts rather than detached invented sentences. Fluency in selected formulas, vocabulary coverage and demonstrated grammatical competence are distinct milestones; a known-word percentage is not a comprehension score.

1.  **Complete the first model discourse — MN 19 (Two Kinds of Thought).** Work through every numbered segment in order, preserving the original Pāli, the attributed English rendering and the source reference. Identify each token's contextual meaning, lemma, grammatical form and role; explain compounds and sandhi, connect related forms and pericopes, and validate the actual English alignment (including omitted or discontinuous expressions). For reviewed multiword expressions, retain the original word boundaries: the first click/tap highlights the entire expression and shows its joint meaning and grammar; the second click/tap on that same word highlights and analyses only that word; another restores the expression. Hover and focus preview without consuming a click. Preserve individual token records for vocabulary and exercises. Align the whole expression only where the translation explicitly renders it; explain implicit renderings (e.g. [tathā tathā, MN 19:6.1](https://earlybuddhismstudies.github.io/pali/study/?reading=mn19:6.1&term=tath%C4%81#read)). Provide a short sentence-reading lesson and useful practice from the shared curriculum. Treat ambiguous forms and alternative readings explicitly.
2.  **Develop the adaptive Guided Course.** Teach alphabet and pronunciation, frequent vocabulary, inflections, grammar and reading progressively using authentic sentences. Interleave recognition, recall, forms, sentence analysis, translation and periodic review. Skill exercises and focused reading practice contribute to the same skill record; preserve previously earned progress and keep guided unit sessions distinct.
3.  **Audit words and bilingual alignment across EBS.** Review contextual meanings, lemmas, morphology, compounds, sandhi and exact alignment in each translation. Track reviewed and unresolved occurrences; dictionary candidates alone do not count as contextual verification. Update the source data and test desktop and mobile interactions.
4.  **Pericopes & Formulas.** Refine the catalogue, group repetitions without losing meaningful variants, audit frequency across the stated corpus, and integrate the formulas with review and reading practice.
5.  **Dhammapada.** Complete the comparative review and remaining lexical and translation-alignment checks. Improve verse reading, memorisation and recitation using material licensed for redistribution.
6.  **Advanced reading.** Develop listening, sentence building, translation and unassisted reading of progressively longer passages, followed by feedback and targeted review.

**MN 19 model — current checkpoint (20 December 2026).** [Sutta Reading](https://earlybuddhismstudies.github.io/pali/study/#studio) has a first-pass contextual analysis, sentence lessons and English alignment for all 120 bilingual numbered segments, plus the Pāli-only colophon (121 source segments, 1,126 token occurrences). There are 102 marked multiword expression occurrences (46 distinct surface expressions, case-insensitive). The next step is independent lexicographical, semantic alignment and pedagogical quality review, including the passage abbreviations and uncertain forms. Source: [Mahāsaṅgīti Pāli](https://suttacentral.net/mn19/pli/ms) and [Bhikkhu Sujato's English translation](https://suttacentral.net/mn19/en/sujato), distributed through [Bilara](https://github.com/suttacentral/bilara-data). Verify morphology, alignment and teaching exercises independently before marking the model fully quality-assured, then apply the same standard to AN 5.57 and subsequent discourses.

**MN 19 editorial review (20 December 2026).** English alignment spans have been reviewed across all 120 bilingual segments. All 454 normalized Pāli surface forms were screened against the local DPD-derived vocabulary and inflection index: 345 had an exact local candidate and 109 did not. A candidate is not proof of contextual analysis; unmatched forms (including compounds and sandhi) remain a review queue. Six explicit paradigm discrepancies were examined, with a correction to *cetaso* and contextual clarification of five other forms. The three-click expression/word/ expression cycle has been verified on the live desktop reader. Next: resolve the remaining lexical forms, verify pedagogy and mobile interaction, and conduct independent philological review before declaring the model complete.

**MN 19 contextual word review (20 December 2026).** All 109 unmatched local-index forms have now received a contextual editorial review against MN 19 and its repeated formulas: 105 have usable contextual analyses, four retain explicit morphological questions (*garahaṃ, pajahameva, vinodameva, yvāssa*). The word inspection panel includes English component glosses at 131 token occurrences, and copied sentence-lesson wording has been corrected. The shared dictionary remains unchanged; these are passage-specific working annotations, not independent philological validation. Next: independent lexical review, pedagogical and mobile checks, and integration into the site-wide audit as appropriate.

**MN 19 assessment and source review (20 December 2026).** The Pāli dictionary evidence supports feminine accusative *garahaṃ*. Textual variants of *pajahameva* and *vinodameva*, and the relative construction in [MN 22:22.1–5](https://suttacentral.net/mn22/pli/ms#22.1) for *yvāssa*, are now linked in the reader; three of the original four morphology questions remain open, plus the separate source reading *tassaṃ*. Uncertain morphology and source abbreviations remain readable but are not scored grammar questions; abbreviated segments and the untranslated colophon are excluded from scored sentence reconstruction. Existing learning records and source spellings are retained. The component explanations were verified in the live desktop reader. Independent full-discourse quality review remains open.

**MN 19 exercise quality (20 December 2026).** English abbreviations and compressed translations must not be used as if they were complete prompts. In MN 19, 23 segments are now excluded from scored sentence reconstruction and translation, with source text and unscored comparison retained. Source abbreviation *pe* is excluded from both individual and bulk vocabulary saving. Mobile Focus mode permits the word analysis sheet on selection. Existing progress is retained. Full local-data course integration tests pass: 1,192 unique practice items (282 headwords including components, 149 contextual meanings, 24 word-part skills, 118 inflections, 521 contextual grammar items, 98 reconstructions). Local Chromium tests passed at 320, 375, 430 and 1280 pixels, including word selection in Focus mode on narrow screens.

**AN 5.57 reading lessons (20 December 2026).** [Read the five reflections](https://earlybuddhismstudies.github.io/pali/study/?reading=an5.57:1.1#read), then follow the shift from the individual to all beings and the repeated expression <a href="https://earlybuddhismstudies.github.io/pali/study/?reading=an5.57:7.3#read" lang="pi">maggo sañjāyati</a>. All 75 numbered body segments of the [Pāli text](https://suttacentral.net/an5.57/pli/ms) and [Bhikkhu Sujato’s translation](https://suttacentral.net/an5.57/en/sujato) are accounted for in 59 bilingual units and one Pāli colophon. Where the languages divide a sentence differently, adjacent lines appear together. Links to the individual source numbers open the corresponding unit.

The working edition covers 778 word occurrences and 161 selectable expressions. Of 362 practice items, 50 share progress with MN 19. There are 27 scored reconstructions. The course test checks the source sequence and links against both Bilara files. Local Chromium tests covered phrase and word selection at 320, 375, 430 and 1280 pixels.

**Closing verses · 20 December 2026.** Select a word or expression in [AN 5.57 §§12–16](https://earlybuddhismstudies.github.io/pali/study/?reading=an5.57:13.3#read) and open “Compare early texts” for the six reviewed forms. The wording of [AN 3.39:9.2](https://suttacentral.net/an3.39/pli/ms#9.2) supports reading *evaṁ dhammesu* together. [AN 3.39:3.3](https://suttacentral.net/an3.39/pli/ms#3.3) separates the optative and adjective in prose. [Snp 3.1:20.1–2](https://suttacentral.net/snp3.1/pli/ms#20.1) pairs *disvā* with *daṭṭhu*. The exercises now cover the contextual functions of *dhammesu, patirūpassa* and *daṭṭhu*. The readings of *dhammā, abhibhosmi* and *Anivatti* remain open and outside scored grammar. Independent review of the full discourse remains pending.

**Reading shortened translations · 20 December 2026.** In [AN 5.57:7.5](https://earlybuddhismstudies.github.io/pali/study/?reading=an5.57:7.5#read), select *āsevato bhāvayato bahulīkaroto* to highlight “By doing so”. Select a word again to see which earlier verb it echoes. “Compare AN 5.57:7.4” opens the earlier Pāli and English in the same panel. Similar notes explain omitted repetitions and changes of word order in 30 reading units. In ten places an English expression belongs to a whole Pāli phrase. Selecting an individual word there leaves the English unmarked. These links and highlights depend on matching the reviewed translation.

**Practising a repeated word · 20 December 2026.** In [AN 5.57:11.3](https://earlybuddhismstudies.github.io/pali/study/?reading=an5.57:11.3#read), select *maggo* twice, open “Word details & examples” and choose “Practise this analysis”. The exercise uses the sentence and word you selected. A matching analysis in [MN 19:25.4](https://earlybuddhismstudies.github.io/pali/study/?reading=mn19:25.4#read) shares the same progress record. Sentence practice still counts each skill once. On desktop, clicking a word keeps it selected as you move the pointer to the analysis panel. Click another word to change the selection, or press Escape to resume hover previews. When you return from a focused exercise, the reader restores your selected word or expression in that sentence, even if the spelling occurs several times. Hidden English or Pāli stays hidden. Use “Return to reading” at any point, or “Finish and return to reading” after mastering the selection. This position lasts for the current exercise in the open tab.

Across EBS, Pāli words occurring in running prose or study passages should normally provide a hover, keyboard-focus or tap explanation of their meaning, lemma, grammatical form and relevant concept study when available. Context-specific annotations take precedence; other words use the shared lookup, adapted from our licensed vocabulary and inflection data. Possible readings are labelled as such, and a missing local analysis links to the Digital Pāḷi Dictionary instead of inventing a meaning or parsing. Headings, titles, and navigation labels remain plain text without automatic dictionary lookup, even when they contain Pāli words. Exceptions are also intentional where interaction would conflict with flashcards, exercises, or specialist reading tools. Authors should mark Pāli passages with `lang="pi"` and mark individual Pāli terms explicitly where their spelling may be confused with another language. The automatic prose lookup is necessarily selective and improves as the site’s annotations grow.


<a id="method"></a>


## How the research is conducted

The project seeks to explain the early texts in light of other early texts. When assessing a concept or hypothesis, the intention is to:

- Collect relevant occurrences, including variations in wording and contexts that might challenge a proposed interpretation.
- Read the passage in the context of the complete discourse, identifying speakers, questions, quotations, objections and the outcome of the exchange. An occurrence in a discourse does not necessarily represent a teaching it affirms.
- Compare available parallels independently, preserving meaningful differences. Agreement strengthens some comparative observations, but does not by itself prove historical priority, independence or authenticity.
- Distinguish direct textual evidence, translation and philological analysis from a tentative interpretation or a historical reconstruction. Make the basis of a conclusion traceable to the sources.
- Test hypotheses against counterevidence and revise findings when warranted; identify material that is unverified, inaccessible, selectively reviewed or still to be studied.

<a href="https://earlybuddhismstudies.github.io/research.html" class="guide-inline">Research Findings</a> brings together the project’s working theses, supporting passages, constraints and assessments. These are interpretations under investigation, not a definitive reconstruction of the Buddha’s teaching. The <a href="https://earlybuddhismstudies.github.io/study/source-context-audit.html" class="guide-inline">source-context audit</a> records the scope of particular reviews and distinguishes full-discourse readings from screening and excerpt checks.

In <a href="https://earlybuddhismstudies.github.io/quotations.html" class="guide-inline">Sutta Quotations</a>, capitalise pronouns referring to the Buddha in the third person (He, Him, His) or in direct address (You, Your). Other pronouns and translation wording remain unchanged. Disclose this editorial convention alongside translation attribution and retain the original source links.

EBS aims to complement, rather than duplicate, established resources. For example, <a href="https://suttacentral.net/" class="guide-inline">SuttaCentral</a> provides primary texts, translations and parallel information, while the <a href="https://digitalpalidictionary.github.io/" class="guide-inline">Digital Pāḷi Dictionary</a> is a valuable linguistic resource. Links and attributions enable readers to consult the underlying material; the project's distinctive aim is to connect concept-led and discourse-led investigation, critical comparison, language learning and an evolving synthesis of the path.

<a id="scholarly-book-integration"></a>

**Integrating a scholarly book.** Attribute an author’s explanation to a precise chapter, section or note, and test its component claims separately against early texts. Distinguish the absence of a word from the absence of a function, a temporary state from irreversible eradication, and a useful developmental model from a demonstrated textual chronology. Reading a modern book does not certify a new independent review of its cited parallels or automatically raise a thesis’s confidence. The <a href="https://earlybuddhismstudies.github.io/research.html#arbel-book-integration" class="guide-inline">Arbel book review</a> illustrates this method; its <a href="https://earlybuddhismstudies.github.io/study/source-context-audit.html#arbel-book-dec25" class="guide-inline">source audit</a> identifies the primary texts actually re-read.


<a id="discourse-window"></a>


## Each discourse as a window into the Dhamma

Each discourse offers a distinct vantage point from which to explore the Dhamma. Related discourses provide a wider context, illuminating aspects of the teaching that may remain implicit in the focal discourse. These connections may reinforce, clarify, qualify or challenge an interpretation.

The aim is to develop an increasingly coherent understanding of the early Buddhist teachings through their interrelationships while preserving the distinctive perspective of each discourse. Explain what each connection contributes rather than merely listing references.

<a id="sutta-study-structure"></a>

### How to read and write a Textual Study

New studies have one title and seven sections in the order below. Some earlier studies place Connections before Practice Implications. Use the links below the title to move between them. For an example, follow the [five reflections in AN 5.57](https://earlybuddhismstudies.github.io/texts/an5.57.html) from the audience addressed by the Buddha to their application in daily life.

1.  **Context** — Identify the setting, the speakers and the question or event that prompts the teaching. Indicate where the text leaves these open.
2.  **Core Teaching** — Explain the central teaching in a short passage that a reader new to the discourse can follow.
3.  **Textual Analysis** — Show how the wording, repeated formulas, images and sequence of the argument support that reading. Link to the passages and explain key terms.
4.  **Comparative Study** — Compare the relevant early witnesses. Distinguish direct parallels from thematic connections. Identify the source of each comparison and distinguish texts inspected directly from accounts in scholarship. If research remains open, specify the question and the limits of the available evidence.
5.  **Interpretations** — Distinguish what the text says from what a reader might infer. Weigh competing readings and explain what could change the conclusion.
6.  **Practice Implications** — Draw a practical question or exercise from this particular teaching. Make clear where the discourse gives an instruction and where EBS suggests an application.
7.  **Connections** — Link to related discourses, concepts and themes. Explain what each adds to our understanding of the path.

A preliminary study uses the same structure and states its limits. Keep new research under the relevant heading, using subheadings for individual topics. Preserve existing links to passages. Source notes may follow the seven sections.

### Illustrations

Every Textual Study, including a preliminary study, opens with a unique pen drawing in the style of [The Early Buddhist Path](https://earlybuddhismstudies.github.io/texts/dhamma-path.html). Choose a scene, object or simile from the discourse. Give each drawing a short English description that identifies symbolic imagery as such.

Follow the [lotus drawing style](#illustration-style). Let the subjects themselves define the outline. Leave open space above and to one or both sides. A few reeds, ripples or blossoms can suggest a setting. Keep branches, buildings and landscape from enclosing the scene. Keep the linework crisp to the last stroke, without blurred edges, gradient masks, borders or lettering.

When the discourse calls for a heavenly scene, convey the joy of the devas with expressive faces, graceful movement and a sense of space. See the [heavenly scenes](https://earlybuddhismstudies.github.io/texts/dhamma-path.html#worlds) and the [illustration of recollection in AN 6.10](https://earlybuddhismstudies.github.io/texts/an6.10.html).

Export a 540 × 360 WebP with transparent margins or pure white paper. Keep at least four pixels of clear space on every edge. Check the exported image against the actual page background for tinted rectangles and halos. Check that the entire motif remains legible beside the text on desktop and near the title on mobile.

### Editorial check

Register each study in the [Textual Studies directory](https://earlybuddhismstudies.github.io/texts/sutta-studies.html). Use one H1 and the seven H2 headings above, with unique anchors and matching navigation. Install Pillow with WebP support. The check verifies the dimensions and samples all four edges for tinted backgrounds. Run `python3 scripts/check_sutta_structure.py` from the repository root. The automatic check tests structure, navigation and the presence of content. It also checks for a distinct illustration file and a description for each study. Assess translations, evidence and practical guidance separately.


<a id="analytical-figures"></a>


## Analytical figures

Analytical figures use a restrained shared visual language: small outlined nodes, thin directional connectors, muted saffron accents, English labels and italic serif Pāli. Use geometry appropriate to the relationship (horizontal, vertical, circular, branching or reciprocal), not a fixed layout. Avoid large cards, shadows and decorative color. Combine prose with compact lists, quotations and analytical figures side by side when their relationship benefits from a shared reading view. Use full-width panels only when the content needs the space; keep short English and Pāli labels together, and stack the blocks naturally on smaller screens. For grouped training lists, use clearly headed groups with real numbered lists where the sequence matters, rather than unstyled tables. Editorial tables use left-aligned headers, consistent cell spacing and fine horizontal rules; wide tables scroll locally, never across the whole page. Keep vocabulary, aligned readers and exercises under their own task-specific styles. Set canonical quotations apart from commentary with an attributed quotation block, an explicit source link and a separately labelled translation when available. Preserve accessible HTML labels and contextual Pāli lookup; cite sources and distinguish interpretive models from canonical sequences.

### Shared sequence and flow component

The approved sequence design uses small hollow nodes and fine straight lines on the surrounding paper, replacing the former alternating bowed arrows for ordinary chains. Reuse `assets/sequence-diagrams.css`, imported through `assets/editorial-theme.css`, rather than copying page-specific CSS or introducing a diagram engine. Retain `ebs-model` on the owning `figure.ebs-flow-figure`; use `ol.ebs-flow-list[role="list"]` and `li.ebs-flow-step`. Optional `ebs-flow-label` and `ebs-flow-term` spans distinguish a readable label from its original-language term. Preserve real links and language attributes inside each step.

```html
<figure class="ebs-model ebs-flow-figure ebs-flow-short" aria-labelledby="flow-title">
  <figcaption class="ebs-flow-title" id="flow-title"><!-- existing source-linked figure title --></figcaption>
  <ol class="ebs-flow-list" role="list">
    <li class="ebs-flow-step"><span class="ebs-flow-label"><!-- first reviewed step --></span><span class="ebs-flow-connector" aria-hidden="true"></span></li>
    <li class="ebs-flow-step"><span class="ebs-flow-label"><!-- next reviewed step --></span></li>
  </ol>
  <p class="ebs-model-note"><!-- existing citations, qualifications and after-note --></p>
</figure>
```

Use `ebs-flow-short` on the owning figure only for a simple chain of at most four steps. CSS infers the two-, three- or four-step layout; the chain becomes horizontal only above an actual container width of 660px. Give each nonfinal step its decorative `ebs-flow-connector` span with `aria-hidden="true"`. Below that width the list remains one vertical chain, including inside a narrow desktop column or Focus composition. Do not wrap a horizontal chain into disconnected rows or change its reading order.

For independent comparisons, use `ebs-flow-compare > .ebs-flow-lane`, with one ordered list per lane and its own source heading where applicable. The template-safe `ebs-flow-compare--2` and `ebs-flow-compare--3` modifiers set two or three step rows for comparisons without an extra heading row; they do not count columns. The approved headed seven-stage comparison uses the shared defaults `--ebs-flow-rows: 8` and `--ebs-flow-steps: 7`; its shorter six-step list uses `ebs-flow-list--six`. These variables and count modifiers belong in the shared CSS, not inline fragment styles. Let subgrid align the actual rows, retaining each lane's independent meaning and source order; never add blank or invented stages to align unequal lists. Comparisons stack into complete independent lanes below a container width of 520px. Use ordinary `div.ebs-flow-heading` wrappers and `h4` headings in page-factory fragments so the markup stays within the existing template contract.

Only `ebs-flow-related` nodes receive a filled ochre marker, and only where the reviewed material establishes close correspondence. Supply a visible `ebs-flow-key` textual legend explaining that correspondence does not mean identical formulas. Keep source-specific wording, distinctions between pleasure and ease or body and mind, and all comparison limits. An event described next belongs in its `ebs-flow-after` note rather than being presented as an equivalent final stage. Do not turn noncausal numbered questions, classifications, branching or reciprocal SVGs, or ordinary tables into sequences. Keep their established structure and appropriate analytical geometry.

Preserve all primary-source URLs and internal fragment destinations, accessible figure labels, contextual Pāli interaction, keyboard focus, active/current states, and the site's colour-only hover and resting source-reference marks. Presentation changes do not authorize a new textual claim or a research-status change. In the Ānāpānasati pilot, edit the independently maintained reader `study/anapanasati/article.html` and the authoritative archive `study/anapanasati/index.html` where each contains the affected figure. Regenerate `research.html` and `sources.html` using `scripts/split-anapanasati-research.mjs`; do not maintain those derived copies by hand.

Keep `assets/sequence-diagrams.css` in the asset fingerprint list in `scripts/template-rules.json`, alongside the shared theme. Existing page generators inherit its import without new rendering engines or wider fragment permissions. Use the existing template synchronizer and, for the pilot, the existing split-view `--check`. Inspect the actual desktop and narrow reading columns, including Focus mode, for intact labels, links, legends, source order and connected lines. Reuse the existing browser smoke/layout checks when available; do not add a test suite merely to distribute a cosmetic change or describe a passing layout check as independent source review.


<a id="navigation"></a>


## Where to start and how to navigate

Approved 27 December 2026: desktop contextual right-hand columns throughout EBS use the shared warm pale beige paper background, thin warm border and softly rounded corners (White Lotus `--ebs-rail-*` tokens). Preserve page-specific content, existing scroll behaviour and central text width; do not add a right column to pages that do not need one. Guided Course overview uses the same layout as course units, with its manuscript artwork and course-support disclosures in the right column; when narrow or in Focus mode, keep the same controls within the main course and show only the appropriate illustration. Concept opening illustrations remain in the article. Dhammapada’s overview, study landing, chapter-order practice and vocabulary practice use the shared manuscript-art contextual rail, with direct navigation between the study modes. In the active verse reader, retain the responsive reading-settings rail with the original live controls and a chapter selector instead of a duplicate directory rail. Put the vocabulary flashcard and live saving status first, with alternate exercises and learning statistics below; keep account and backup controls in one disclosure in the desktop rail, moving those original controls into the article on mobile and in Focus mode. Preserve all existing IDs, links, data, review logic and local/cloud progress. Keep the study title and entry actions ahead of optional help, audio import and attribution. Chapter-order exercise slots adapt to available reading width and preserve the original feedback and swap interactions. Automated desktop/mobile checks cover the rails, study controls and exercise navigation. 

The White Lotus layout keeps the main text in the centre. On study pages, the main title and subtitle share the same left edge on desktop and mobile; the discovery homepage retains its approved composition. A single thin, warm-toned horizontal line with compact spacing separates the heading area from the content throughout EBS, including on mobile; decorative leaf-branch dividers are not used. The existing typography and page-specific arrangements are preserved. Use the menu on the left to move between studies. The right column offers sources, section links or study tools for the current page. On smaller screens, open the menu at the top left. In the Pāli reading trainer, tap a word to open its analysis at the bottom of the screen. Choose Focus to read with fewer distractions.

The <a href="https://earlybuddhismstudies.github.io/" class="guide-inline">home page</a> offers five study areas. Open Textual Studies for comparisons, connections and the Text Library. Open Pāli Language Studies for the Dhammapada and recurring formulas. The Early Buddhist Path brings the studies together in a guide to practice. Use <a href="https://earlybuddhismstudies.github.io/search.html" class="guide-inline">site search</a> to find concept titles and English meanings, available sutta guides and referenced texts, recurring passages and vocabulary headwords. The search does not replace a complete canonical text search. Longer concept studies retain their local contents and research registers.

The Early Buddhist Path comes first under Early Buddhism Studies in the left menu. On the home page, follow Sutta Quotations below the study areas to browse passages by theme.

- [<span class="guide-map-title">The Early Buddhist Path<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Explore the emerging synthesis of the two study approaches, grounded in their textual evidence.</span>](https://earlybuddhismstudies.github.io/texts/dhamma-path.html)
- [<span class="guide-map-title">Textual Studies<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Begin with an early text and explore its concepts, parallels and related teachings.</span>](https://earlybuddhismstudies.github.io/texts/sutta-studies.html)
- [<span class="guide-map-title">Concept Studies<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Investigate a particular term, read its synthesis and trace the evidence across the collections.</span>](https://earlybuddhismstudies.github.io/concepts.html)
- [<span class="guide-map-title">Thematic Studies<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Explore broader subjects across the discourses: lay life, women, disputed views and frequently asked questions. The Buddha’s World is a complementary textual atlas within this area. Vinaya and Ethical Purification is a multi-chapter comparative study within the same section.</span>](https://earlybuddhismstudies.github.io/thematic-studies.html)
- [<span class="guide-map-title">Similes & Metaphors<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Explore teaching stories, explanatory comparisons and early textual parallels.</span>](https://earlybuddhismstudies.github.io/similes.html)
- [<span class="guide-map-title">Research Findings<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Examine the project’s hypotheses, qualifications and evolving conclusions.</span>](https://earlybuddhismstudies.github.io/research.html)
- [<span class="guide-map-title">Comparative Studies</span><span class="guide-map-desc">Distinguish early Buddhist teachings from later doctrines and practices through historical comparison.</span>](https://earlybuddhismstudies.github.io/comparative-buddhist-studies.html)
- [<span class="guide-map-title">Pāli Language Studies<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Learn Pāli progressively or study recurring passages in the original language.</span>](https://earlybuddhismstudies.github.io/pali/)
- [<span class="guide-map-title">Sutta Reading<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Choose a discourse and study its vocabulary and grammar at your own pace.</span>](https://earlybuddhismstudies.github.io/pali/study/#studio)
- [<span class="guide-map-title">Sutta Quotations<span class="guide-chevron" aria-hidden="true">›</span></span><span class="guide-map-desc">Browse passages by theme and follow each quotation to its source.</span>](https://earlybuddhismstudies.github.io/quotations.html)

**Content update date.** The date-only public reading index is generated by `scripts/content_update_dates.py` from Git editorial text history and explicitly mapped content-data files. It is not a last-modified timestamp and it does not imply a new source review. GitHub compares from the saved checkpoint and commits only if a date changes. For an isolated typo or other non-substantive change to words, use the commit trailer `EBS-Content-Date-Unchanged: path/to/page.html` (comma-separated paths, or `*` only when the entire commit is correction-only). Do not use the trailer for substantive edits. Dates are shown in the shared notice or a discreet footer; cache and layout changes leave them alone. Run `python3 -m unittest discover -s scripts -p test_content_update_dates.py`.

**Thematic reader model.** Use Ethical Purification in Early Buddhism as the model: a substantive question-led summary, lucid chapters, open illustrations and diagrams, and precise references in the main narrative. Specialist comparisons retain their full original text under an open `details.ebs-research-detail` disclosure or in a linked research dossier. The shared reader stylesheet and fragment-link support apply to all published thematic articles, canonical Vinaya chapters and The Path to Liberation. Preserve the searchable registers and the guide’s story-led opening. Update canonical fragments before regeneration; verify all old IDs and links and run `python3 scripts/check_thematic_template.py`. Editorial restructuring does not certify fresh source review.

**Reader-first refinement (29 December 2026).** The primary thematic article is a coherent, accessible presentation of results, not a chronological research report. Explain each finding in a natural progression with short paragraphs; make meaningful caveats visible rather than relegating them to a dossier. Use compact citations, tables and suitable illustrations to clarify the reader’s question. Preserve the full underlying research inside closed evidence disclosures or a linked dossier, including all source references and anchors. Keep the primary prose available in English and Swedish in the same editorial pass; disclose the untranslated archive. Speech in Early Buddhism provides the first example. Apply progressively to existing thematic articles and to all new thematic writing.

Substantial thematic studies may use an overview and linked chapters. [Vinaya and Ethical Purification](https://earlybuddhismstudies.github.io/vinaya-ethical-purification.html) follows this pattern: one study in the Thematic Studies directory, with shared chapter navigation, a single study illustration, primary-source references and a bounded review record. Its findings feed into [Research Findings](https://earlybuddhismstudies.github.io/research.html#JH-12-vinaya) and [The Early Buddhist Path](https://earlybuddhismstudies.github.io/texts/dhamma-path.html). Chapters preserve differences between recensions and distinguish textual statements from the project's interpretation.


<a id="research-infrastructure"></a>


## Reproducible research infrastructure

EBS uses deterministic software for corpus searches, candidate registers, repeated passage discovery, vocabulary lookup and structural checks, reserving AI for contextual interpretation, comparative philology and pedagogical synthesis. Source versions, scope and verification status are recorded. Machine-generated candidates are not verified findings. The first raw Pāli corpus scan is documented in the [Ānāpānasati study](https://earlybuddhismstudies.github.io/study/anapanasati/#raw-corpus-scan). The shared corpus database and vocabulary audit are operational. On 20 December 2026 the DPD v0.4.20261124 fallback added 39,772 exact-form candidates to the repository, raising measured corpus lookup-key coverage from 86.5% to 98.5% of token instances (not contextual translation accuracy). See [validated publication](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50602591476). Browser verification remains pending. Parallel, pericope and quality tools are being developed incrementally.

<a id="template-application"></a>


<a id="template-application-title"></a>

### Automatic application of shared templates

Shared layout decisions are expressed once in presentation code and applied by deterministic software. The first supported scope is the Concept Study landing pages linked from [Concept Studies](https://earlybuddhismstudies.github.io/concepts.html). The [template rules](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/template-rules.json) identify the approved magazine template, its version, the shared resources and explained presentation variants. An effective asset version combines the declared version with a fingerprint of those resources, so a central layout change can update the connections on every affected page. Other page families can be added when their own application rules and tests are implemented.

The [application script](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/template_sync.py) changes only explicitly recognised stylesheet and script tags, their listed auxiliary entrypoints, and technical template metadata. Before writing, it compares all other HTML byte for byte. The study's text, source quotations, citations, anchors, links and research status are preserved. Unknown structures stop automatic application and appear in the exception report. The [Ānāpānasati editorial pilot](https://earlybuddhismstudies.github.io/study/anapanasati/index.html) is an explicit presentation variant: its existing article compositions and dedicated styling are retained.

The derived Uposatha reader, research and source views inherit the canonical archive's shared template version through `scripts/split_uposatha_research.py`. The template audit and writer must verify the existing derived views, regenerate them after applying the template, verify idempotence, and allow exactly those three derived paths when the archive changes. The Uposatha renderer applies the shared presentation rules before deriving views. Do not patch generated stylesheet or script versions by hand.

For maintenance, run `python3 scripts/template_sync.py --check --report-dir /tmp/ebs-template-review` to inspect the site without changing its source files. Replace `--check` with `--apply` to apply the supported rules. A second application must make no further changes. Start with `summary.md`, check the revision, and consult the affected entries in `exceptions.json` or `report.json`. The separate patch is available for detailed review; routine AI work does not need to ingest every unchanged article.

The report separates technical template exceptions from an editorial backlog of missing definition sections and catalogues. Those omissions are referred to the existing [definition audit](#definition-quality) and, for the relevant source-based work, the [research queue](#research-queue) and [Research Task Packets](#task-packets). The template script does not add empty research sections, create definitions or mark a study complete. A section's presence is not evidence that its sources have been reviewed.

The [Concept template application workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/template-sync.yml) is configured to audit every push to `main` and relevant pull requests without repository write access. Every main push is checked so that a concurrent update cannot leave an older proposed change stranded. When page connections change, the audit also runs the existing browser smoke test for representative desktop and mobile layouts and reading interactions. After the applicable browser check, template tests, repeated-application check and existing concept, definition and feedback checks have passed, a separate main-only writer may apply the exact audited patch. It accepts only validated concept landing paths, checks that the reviewed revision is still current and uses an ordinary fast-forward push. It checks both publication routes before committing, then independently requests the existing branch-based GitHub Pages build and a fresh research audit for the bot commit. This keeps the research queue and [reading folders](#research-context) aligned with template-driven page revisions. Accepted requests, a completed research audit and a successful deployment are recorded separately.

This pipeline makes no AI calls. Its successful technical check confirms the supported template connections and preservation checks for that revision. Browser results cover the tested pages and viewports; contextual research and wider visual review remain separate tasks. Open the corresponding workflow and Pages deployment for the actual execution and publication outcomes.


<a id="concept-remodeling"></a>

### Remodeling existing Concept Studies

The [existing-concept renderer](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/concept_remodel.py) complements shared template application and new-page creation. It rearranges complete, previously reviewed source blocks into reading chapters while retaining all other material in a navigable source-reference section. The [maintenance guide](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/concept-remodel.md) documents request files, supported roots, source pins, exact selectors, draft previews, review records and the optional additive-fragment mode.

An arrangement request is prepared once under `_concept_remodels/`. Software copies the selected spans and checks original IDs, href/src values, quotation markup, research status, source-text conservation and the eight research headings. Draft previews and diffs stay outside the repository. Readiness records an actual editorial and desktop/mobile review against the precise inputs. Missing definitions, disputed readings and unfinished parallel work remain in the established research workflow; remodeling neither creates findings nor changes their verification status. Pīti is the first pilot, using only existing passages; Ānāpānasati remains the protected presentation reference.

The [Existing concept remodeling workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-remodel.yml) audits requests, produces review artifacts and checks the exact previews at narrow, desktop and wide reading sizes. A successful current-main audit may pass its exact plan to a bounded writer, which accepts only the reported existing concepts, immutable applied-request receipts and the existing source-search index. Ordinary pushes and fresh before/after hashes protect concurrent work. The workflow separately requests the existing Pages build and the research audit after its bot commit; their actual outcomes remain distinct from the request receipts.

An applied request becomes a no-op and preserves subsequent editorial changes. The first release does not automatically adopt an already remodeled reference wrapper for another restructuring. All research memory, task packets, source-context preparation, new-page guards and shared illustration ownership retain their established roles. The pipeline makes no AI calls and reports reproducible file/block checks rather than estimated token savings. Visual and scholarly judgment still require review.

<a id="vocabulary-morphology"></a>

### Vocabulary Engine · Pāli morphology and compounds

The [24 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51668849909) produced `morphology.json` in the `vocabulary-morphology` artifact. Look up the lowercase NFC spelling under `forms`, using ṁ for ṃ. Each occurrence gives a Bilara segment and a zero-based word position. Each candidate preserves its dictionary key, grammatical alternatives, proposed surface splits and IDs linking to `headwords`. Compound analyses belong to those headwords. Review the sentence before choosing a reading. The report leaves reader annotations and scored exercises unchanged.

The [indexer](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/a34699c78106d0a02429f41dc6cf8fb184f36828/scripts/vocabulary_morphology.py) uses Bilara f77b67d64330 and a checksum-verified [Digital Pāḷi Dictionary v0.4.20261124](https://github.com/digitalpalidictionary/dpd-db/releases/tag/v0.4.20261124) by Bodhirasa Bhikkhu and contributors. EBS distributes this selection and occurrence index under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/).

#### Research coverage

The core corpus covers DN, MN, SN, AN, Dhp, Snp, Ud, Iti, Thag, Thig and Kp. Headings and standalone *pe* are excluded. Positions retain the original token numbering. Four tests passed and the frequency of every normalized form matched the SQLite corpus index. A separate comparison against Bilara verified all 4,138 indexed positions in 421 segments of MN 18, MN 19 and MN 118.

| Evidence                            | Distinct forms | Occurrences |
|-------------------------------------|----------------|-------------|
| Total                               | 63,388         | 1,030,126   |
| Headword ID                         | 57,173         | 1,007,408   |
| Grammar candidates                  | 49,047         | 855,507     |
| Multiple grammar entries            | 32,424         | 597,722     |
| Proposed surface split              | 10,066         | 77,666      |
| Headword with compound construction | 26,953         | 199,199     |
| No headword, grammar or split       | 2,533          | 12,348      |

Evidence categories overlap. This measures exact DPD records independently of the combined browser lookup. In [MN 18:4.1](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta/mn/mn18_root-pli-ms.json) at position 26, *vītataṇhaṁ* has one headword (69801), four grammar candidates and the headword construction *vīta + taṇha*. In [MN 19:3.9](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta/mn/mn19_root-pli-ms.json) at positions 6 and 7, *pajahameva* and *vinodameva* each have two proposed splits. In [MN 118:17.2](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta/mn/mn118_root-pli-ms.json) at position 2, *assasati* has one present third-person singular candidate. No candidate count establishes contextual accuracy.

<a id="concept-quality"></a>

### Quality Engine · concept checks

The [20 December 2026 audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50616145472) checked 65 landing pages linked from the concept index. All nine software tests passed. The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/ef6e1255b072e3c84a2d9f861c75d0132f49102e/scripts/check_concept_quality.py) fails its workflow for a missing indexed page, missing or empty required section, incorrect section order, duplicate HTML identifier or unresolved static local HTML link. Supplementary headings in retained studies are outside the eight main sections. The audit runs with read-only permissions and does not control Pages deployment.

After repairing 36 links on nine pages, the scan found no remaining structural or static link errors in scope. Nine pages use routes that need browser checks. The `concept-quality.json` report separates those routes from errors and editorial review. On 58 landing pages no direct SuttaCentral URL contained a fragment. Check the linked registers before deciding whether a passage reference is missing. Fragment counts measure URLs only. This check cannot establish textual accuracy, verified parallels, translation quality or exhaustive coverage.

<a id="definition-evidence"></a>

### Quality Engine · tracing definitions to passages and word forms

Open `definition-evidence.json` in the `definition-evidence` artifact of the [24 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51669680395). Start with a concept under `profiles`. Each family lists its record IDs, source URLs and the result of checking each citation. Follow a resolved reference into `segments` for word positions and back to every family citing that segment. The matching `vocabulary-morphology` artifact contains the alternative analyses.

The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/3a406fd373aaac787375c30e6260c6d7e0643725/scripts/definition_evidence.py) uses the [Vocabulary Engine](#vocabulary-morphology) with the same corpus metadata. A missing token position or edition mismatch fails the run. Missing source records, unresolved citations and open coverage are editorial review signals. A precise anchor checks only the starting segment. Readers must still inspect the surrounding passage, translation and arguments for and against the proposed definition.

#### Research coverage

Five new tests passed. Of 65 indexed studies, 64 still await structured definition profiles. The [Ānāpānasati profile](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/3a406fd373aaac787375c30e6260c6d7e0643725/scripts/concept-definitions/anapanasati.json) contains 17 families and marks all five source groups as partially reviewed. Of 81 citation entries, 36 resolved to 34 distinct Pāli segments, 33 fell outside the core SuttaCentral scope and 12 linked to other sites. Five families cite only material outside the core scan, including Chinese, Tibetan and Vinaya sources. Their lack of a core anchor says nothing about the strength of that evidence.

The report flagged 274 distinct word positions. Of those, 184 have multiple headwords, 182 have multiple grammar records, 48 lack a grammar record and six have multiple proposed splits. These categories overlap. A separate recount reproduced all 274 positions. In [MN 118:17.2](https://suttacentral.net/mn118/pli/ms#17.2), both occurrences of *satova* (zero-based positions 1 and 3) have a proposed split but no whole-form grammar record. These flags describe dictionary data and cannot establish a translation error.

<a id="definition-comparisons"></a>

### Comparing definition candidates across five languages

When the `comparisons` job succeeds, extract `definition-comparisons` from the same [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml). Start with `start.md` and the selected study’s `brief.md`. Each definition task links to that brief and `changes.json`. Open a single matching ID in `groups.jsonl` to see every relevant locator. A brief shows up to five comparison groups and two additional anchored reading leads, with one example per target language. New and changed groups come first within each list.

The script uses Pāli primary occurrences and full catalogue relations. It checks any specified Pāli segment and target marker. A target marker identifies a paragraph, and a document or division can contain unrelated material. A cue in another part of the discourse may address a different question. Check the original passages, especially abbreviated texts and broad terms. The secondary list labelled `verse` requires a target anchor and may contain a term alone. The broader search artifacts retain independent and unresolved leads.

The script compares questions and designations with the explicit route, enumerations with classification, and purpose cues with function. `different` means the detected cue categories do not overlap. It cannot establish disagreement between texts. `overlap` cannot establish agreement. Check the Pāli, Chinese, Sanskrit, Gāndhārī and Tibetan readings individually where available.

GitHub caches group fingerprints and source revisions. The previous revision appears in `start.md`. A missing cache gives a fresh baseline. A source revision change conservatively flags affected comparisons for review. Changes are relative to the available snapshot, which may differ from the last human review. Keep unresolved tasks open even when their fingerprints match.

The [first verified run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51700919959) produced 66 briefs. Fifty studies had eligible groups, with 174 comparison groups and 152 additional anchored reading groups. The other sixteen studies still require broader searches.

<a id="indic-definitions"></a>

### Sanskrit, Gāndhārī and Tibetan definition searches

In the [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml), check that `witnesses` succeeded. Extract `indic-tibetan-definitions` from that run and open `start.md` or the study’s `summary.md`. The summary links to selected paragraphs in [SuttaCentral’s pinned source files](https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text). Check the full witness and critical apparatus there. The artifact contains locators and search metadata only.

The [first verified run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51699604670) searched 131 Sanskrit, 29 Gāndhārī and 44 Tibetan documents for 66 studies. It held back 27 identity checks and one body check, with 257 further catalogue entries unresolved. The selected collections include Sanskrit SF and Udānavarga files, Gāndhārī verse collections and fragments, selected Tibetan D files and Tibetan Udānavarga. Some files contain many verses. A relation to one verse does not extend to its neighbours. Unresolved catalogue records (including UP and SHT references) require separate inspection. Open `documents.json` for file status and digests.

For each study, `pairs.json` preserves directed SuttaCentral relations, section anchors and Pāli occurrence roles. Distinguish full parallels from resemblances, mentions and retellings. Use `hits.jsonl` for every hit. An anchor match locates the paragraph containing the target marker. A document match can be elsewhere in that file. Independent hits have no identified relation to this study’s Pāli candidates in this search. Check both ends of each relation before comparing wording.

All strings in `indic-terms.tsv` are provisional search prompts. Inspect compounds, negation, script variants and ambiguous stems. For example, a search for *kuśal* also finds *akuśal*. The parser excludes marked additions, supplied spans and gaps. Editorial markup varies. A question, designation, number or purpose marker within 80 normalised characters in the same paragraph flags a passage for inspection. No hit verifies a definition and no blank result proves absence. Record contrary evidence and unresolved readings separately.

<a id="agama-definitions"></a>

### Chinese Āgama parallels and definition searches

Open the `agama-definitions` artifact after the `agama` job succeeds in the same [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) as the Pāli packets. Extract it and open `start.md` or the study’s `summary.md`. Each definition task links to its study. The build searches the six Chinese source files at [CBETA XML P5 revision 7a838f655fbc](https://github.com/cbeta-org/xml-p5/tree/7a838f655fbcc8232caccf9c155857e658452779/T). It adds Dīrgha Āgama T 1 to the five sources in the earlier pilot. The appendix omitted from T 125 remains outside the search.

The summary links directly to the pinned XML. To read a full division from the extracted directory, run `python3 agama_reader.py ma102`. Append a block identifier to display its immediate context. The reader retrieves the source from GitHub on demand and checks its file digest and paragraph boundaries. It needs internet access. Check notes and variant readings in the XML. The archive carries identifiers, search prompts and locations. CBETA transcriptions stay out of the published site and build artifacts while redistribution remains under review.

Open `pairs.json` for the Pāli base, Chinese witness, source scope, relation anchors and existing review stage. One XML division can cover several numbers. A cue in a shared division cannot identify a particular member or establish that a linked subsection contains it. Independent hits outside linked divisions are leads for further research. They create no new catalogue relation.

The [provisional Chinese search terms](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/agama-terms.json) are retrieval prompts. A candidate block must have a term within 24 characters of a separate question, designation, classification or function cue after removal of layout whitespace. The Anupubbikathā search also recognizes an ordered sequence of teaching topics, flagged separately. The search also flags selected similes, cautions and abbreviations. It does not cross XML block boundaries or marked gaps. A broad flag indicates only single-character or shared search terms matched. Inspect speakers, negations, reported views and alternatives before drawing conclusions. No hit can establish absence.

Use `candidates.jsonl` for all selected blocks, `context.json` for term-only block locations without a cue and `sources.json` for the mapping and checksums. Line numbers locate block openings. No AI service is used. Neither the queue nor a study’s editorial review status changes because of a match.

The [verified run at ea54772](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51697666591) indexed 2,469 source divisions and 30,733 blocks. All 2,602 direct study-pair records resolved to source divisions for 696 distinct Chinese identifiers. All 66 studies had search candidates, including 59 with hits in linked divisions. The 27,537 study-block matches represent 6,015 distinct blocks. Of those matches, 22,753 relied only on broad terms. Source location checks do not validate semantic correspondence.

<a id="definition-summaries"></a>

### Automatic concept definition summaries

Download `definition-summaries` from the same successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) as the research queue. Start with `start.md` or the study’s `summary.md`. Each definition task packet identifies its summary and suggested addresses. The build uses no AI service and does not change public articles or approve catalogue entries.

The summary keeps source-linked EBS introductory prose separate from documented catalogue families. It preserves each family’s summary, limits, source references and kind, including variants. The structured profile, where present, remains available in `summary.json` with its own edition and review history. A missing profile remains a migration task. The five coverage rows distinguish recorded work from gaps in documentation.

The [compiler](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/definition_summaries.py) uses core Pāli register hits, secondary forms and additional linked addresses. It scans at most two neighbouring body segments on each side within the same discourse and file. The four review labels use designation or question and answer signals, enumeration, functional expressions and residual context. It records cautions, simile markers and abbreviations. A label can describe another subject in the passage. Check speakers, rejected views, qualifications and contrary evidence before assigning a meaning.

Filter `candidates.jsonl` by source address or review label. Repeated wording is grouped within each concept after normalizing case, whitespace, NFC and nasal spelling. Each occurrence keeps its original address, link, nearby cues and context references into `segments.json`. The index records the search patterns and source revisions. `witnesses.json` separates direct pairs from other unassessed leads. Check eligibility and search Āgama, Sanskrit, Tibetan and other early witnesses independently. A Pāli search alone cannot establish completeness or identify all semantic variants.

The [verified build at ecd1f1d](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51696106268) compiled all 66 studies. The two partial catalogues for Ānāpānasati and Uposatha contain 33 documented families. The other 64 studies still require structured catalogues. All 41,185 occurrences, including 32,155 primary hits, were retained in 27,945 wording groups. All 74 definition tasks linked to their study summaries. The checks verified file coverage, original wording and source addresses. The counts do not measure semantic completeness.

<a id="definition-quality"></a>

### Quality Engine · definition coverage

The definition audit checks the indexed concept directory for a reader-facing definition synthesis, a linked structured catalogue, stable family IDs, direct primary-source citations, underlying passage or formulation records and explicit coverage limits. A migrated or newly added article without these records fails its check; remaining legacy articles are recorded as a migration backlog. The report is a structural and provenance check, not an assessment of semantic accuracy or exhaustive corpus coverage.

The shared corpus engine also exports a definition-candidate queue containing concept/formula hits and neighboring passages with definitional cues. It retains matches without cues, keeps discourse boundaries, headings and out-of-scope material explicit, and records the source revision. Editorial review must still classify each candidate, review discourse context, seek alternatives and search independent Chinese, Sanskrit, Tibetan and other witnesses. See [structured definition profiles](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/tree/main/scripts/concept-definitions) and [the quality checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/check_concept_definitions.py).

<a id="concept-sources"></a>

### Quality Engine · checking discourse and segment references

The [20 December 2026 reference audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50616596573) scanned static SuttaCentral links in 321 HTML files across 65 indexed concept folders. It used the shared corpus index built from [Bilara Pāli](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta). The comparison covers DN, MN, SN, AN, Dhp, Snp, Ud, Iti, Thag, Thig and Kp. Five source tests and nine structure tests passed.

Counting a URL once per file, 9,510 links matched 7,845 distinct discourse and segment pairs in body text. Another 1,626 pointed to whole discourses and 74 to apparent headings or numbering. Fourteen concept folders had a direct body segment match. The other 51 need review for how references are presented, including links generated in the browser. The scan does not compare the words of quotations.

After two corrections, no exact Pāli identifiers or numeric segment references remained unmatched within scope. The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/9a50692cb66136c8d7545ff5b4c6fb98e3d8ff23/scripts/check_concept_sources.py) fails on these mismatches and records other cases separately in `concept-sources.json`. Grouped filenames account for 89 links requiring further review. A further 33 links use other editions and 1,842 fall outside the selected Pāli collections. The corrected references point to [the abbreviated list containing AN 1.302](https://suttacentral.net/an1.297-305/pli/ms#1.3) and to [DN 16:6.8.1](https://suttacentral.net/dn16/pli/ms#6.8.1) and [6.9.1](https://suttacentral.net/dn16/pli/ms#6.9.1).

<a id="concept-quotes"></a>

### Quality Engine · checking Pāli quotations

The [quotation audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50623986971) uses the same pinned Pāli corpus as the reference check. It scans marked Pāli paragraphs and single Pāli block quotations in figures across the indexed concept folders. Each occurrence counts separately, including repeats. A reference can come from an adjacent label, an inline identifier or a source link. Explicit ranges are read in corpus order. The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/ad7d8b15b8e32da59d5fe48dd2b88b87a36c5f47/scripts/check_concept_quotes.py) preserves diacritics and reports differences in omission marks. Conflicting segment labels and missing single segments fail the workflow. Other differences are recorded for review.

Of 11,974 marked blocks, 9,779 could be paired with a source. After removing HTML markup and trimming outer whitespace, 9,689 matched exactly. Another 75 matched after normalizing spacing and Unicode. Six differed in case or punctuation and nine were shorter excerpts. The remaining 2,195 blocks had no supported pairing, including material outside the selected collections. Inline prose, translations and doctrinal interpretation are outside this check. See `concept-quotes.json` for file locations, segment references and review categories.

All 25 tests passed across the structure, source and quotation checks. Ten visible labels were corrected in the [Nibbāna register](https://earlybuddhismstudies.github.io/study/nibbana/dn.html). The [breathing study](https://earlybuddhismstudies.github.io/study/anapanasati/index.html) now shows the full spans of MN 119:4.7–4.8 and Thag 10.3:2.1–2.6. Two excerpts were completed against [MN 62:30.2](https://suttacentral.net/mn62/pli/ms#30.2) and [AN 1.297–305:1.4](https://suttacentral.net/an1.297-305/pli/ms#1.4).

<a id="comparison-inventory"></a>

### Quality Engine · locating earlier comparisons

Before repeating a source review, check the [comparison-inventory.json report](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50658787874). The [inventory](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/58dd1188acef7d031a349c166645ea06671bd2c8/scripts/inventory_comparisons.py) looks for direct pairs still at the identified stage in the four-Āgama audit. It groups locations by concept and pair. A file path, optional anchor, line number and zero-based column help locate each passage. The digest covers normalized visible wording.

The screen requires exactly one recognized DN, MN, SN or AN identifier and one recognized Āgama identifier, at least twelve English words of three or more letters and a comparison cue. It checks paragraphs, list items, rows, captions and descriptions. The citation audit also reads article titles and small source labels. A named article, aside or expandable section can also connect references on separate lines. Navigation, headers, footers, scripts, styles and templates are skipped. Multiple pairs, shorthand, translated labels and indirect citations can escape this screen.

Inspect passages with links to both texts first. Other prose may still contain useful comparisons. A caution flag marks selected expressions of uncertainty. A pair counts under caution alone if every match carries such a flag. Missing flags cannot establish certainty. Review the surrounding discussion, the original witnesses and the limits of each claim before adding a record. No stage changes automatically.

Some earlier studies compare discourses marked `resembling` in the [pinned relationship file](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/relationship/new_parallels.json). The report lists these matches under `resembling_leads`, preserving direction and anchors. It excludes mentions and retellings. A pair with a direct relation is counted only in the direct inventory. Compare the direct pair in [SIL-R002 (MN 78 and MĀ 179)](https://earlybuddhismstudies.github.io/study/sila/index.html#SIL-R002) with the separate resemblance record in [Saññā (MN 43:9.1–8 and MĀ 211, T I 791b1–5)](https://earlybuddhismstudies.github.io/study/sanna/mn.html#mn43-tibetan). The Tibetan quotation there does not count as another Āgama pair.

#### Research coverage

All 78 tests passed. This run covered 65 concepts and 2,286 direct concept–discourse–witness combinations. The inventory excluded 27 documented Ānāpānasati findings. Among the 2,259 remaining combinations, 51 had comparative wording and links to both texts, 152 had other possible comparisons, five had only flagged matches and 2,051 had no qualifying passage. The first two groups span 43 concepts. Fifteen additional resemblance leads were kept separate.

The revised citation check recovered seven references previously missed in article labels or headings. For example, [NIB-352](https://earlybuddhismstudies.github.io/study/nibbana/sa.html#NIB-352) identifies SĀ 40 and SN 22.53 together. [SAK-749](https://earlybuddhismstudies.github.io/study/sankhara/da.html#SAK-749) explicitly records an unchecked Chinese original. Locating that reference does not resolve its verification status.

<a id="textual-criticism"></a>

### Textual Criticism Engine · passage-level historical assessment

The [Textual Criticism register](https://earlybuddhismstudies.github.io/textual-criticism.html) records potentially later layers, counterexamples and methodological controls separately from the project’s doctrinal hypotheses. Its initial cases focus on the emergence of Abhidharma thought discussed in [Anālayo (2014)](https://doi.org/10.15460/hup.222.1643), with comparative material from Anālayo (2011) and Sujato. Later sources may be historical comparators only; no later system settles the meaning of early discourses.

1.  Define the exact passage and proposition, not a whole-sutta label. Retrieve all available parallel and related witnesses using the Parallel Engine; keep the two relationships distinct.
2.  Record original-language witnesses, edition, exact range and revision. Distinguish identified, scholar-reported, translation-checked, excerpt-checked and fully collated. Do not equate parallel identification with verification.
3.  Separate primary evidence, published scholarly assessments and EBS interpretation. Examine internal structure, terminology, shared formulas and contextual function; list forms are not a sufficient marker.
4.  Test omission, abbreviation, independent elaboration, translation choices, common pre-sectarian development, and counterexamples before assigning any provisional category. Retain the shared material and document uncertainty. Record the phenomenon separately from historical direction and assessment: textual expansion, semantic reinterpretation, functional shift, narrative variation, methodological control or undetermined. Record witness relationship and transmission group without treating different UIDs as independent witnesses; related comparators cannot justify promotion to probable. Legacy relationship audits remain open.
5.  Use stable TC identifiers when relevant to Concept Studies, Textual Studies, Thematic Studies, Research Findings and The Early Buddhist Path. A provisional register entry cannot automatically revise a thesis, exclude a text, or settle a translation. Reopen assessments if sources change.

The register includes sixteen selected passage comparisons and four identified leads/controls. TC-011 checks the four original element-contemplation excerpts; TC-012–014 test functional and semantic interpretations; TC-015 examines authenticity standards, TC-016 tests differing outcomes of jhāna, and TC-017 compares the insight formulas in MN 64 and MĀ 205. TC-001 distinguishes the MĀ direct parallel from related SĀ 785, SĀ 789 and DĀ 12. TC-018 tests the threefold path classification in DĀ 12 against DĀ 10 and DN 34; related cases are cross-linked, not counted as independent evidence. TC-019 isolates divergent additional samādhi categories from the shared triple (TC-004); TC-020 compares the insight formulas and scope in MN 52/MĀ 217. Distinguish related thematic accounts from direct discourse parallels; doctrinal tension alone is not evidence of interpolation. The read-only [engine](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/textual-criticism-engine.py) scans the shared corpus index for lexical candidates and validates editorial provenance and counterevidence; candidate matches do not establish chronological layers. Original-language full collation remains pending.

<a id="final-review"></a>

### Final review of a Pāli concept

After writing the study, test its most important claim again. Record a conclusion for each question with references to the passages examined. The founder confirmed on 27 December 2026 that no external specialist review is planned. Completion denotes internal AI-assisted editorial review of a disclosed source scope, not peer review. A complete definition profile records `final_editorial_review` with `method: internal-ai-assisted`, `reviewed`, `scope`, `external_specialist_review: false`, and five distinct local evidence anchors in `checks` (`witnesses`, `counterexample`, `translation`, `divergence`, `consequences`). Require reviewed coverage and zero unresolved candidates within that scope; disclose inaccessible material.

1.  Which witnesses might the direct parallel index have missed? Check related passages and partial overlaps in context.
2.  What is the strongest counterexample? State which part of the claim survives.
3.  Which translation choice could change the conclusion? Give the original expression and assess the alternatives.
4.  Where do versions differ? Distinguish an abbreviation from a conflicting statement.
5.  Which findings, discourse studies and parts of the path need revision? Update them and explain any unchanged assessment.

For the [Pīti pilot](https://earlybuddhismstudies.github.io/study/piti/index.html#research-coverage), the [automated check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/check_concept_final_review.py) replays a declared search against the pinned core edition and reconciles each decision, quotation, form, family and reader link. It checks for evidence under the five headings and links from affected pages. Other studies can adopt the same CSV structure and add a profile. Technical success verifies consistency only. Report open questions and scope limits separately.

<a id="source-verification"></a>

### Automatic source verification

Open `source-verification.json` in the `source-verification` artifact of the matching [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml). It supplements the broader `concept-quotes` audit with explicit segment lists, editorial terminology checks and edition comparisons. No model is used.

- On a marked Pāli paragraph, `data-bilara` declares one or more exact segment addresses or inclusive ranges separated by spaces. The checker reads each range in corpus order and joins the ranges in declared order. Missing, reversed, overlapping and out-of-scope ranges fail validation. Exact matches and whitespace or Unicode normalization are distinguished from nasal spelling, punctuation and wording differences. Only exact and whitespace or Unicode matches pass automatically.
- Explicitly labelled editorial lists are checked against the locally linked discourse. Selected compounds can also match a final nasal ending. Where individual keyword forms are mapped by hand, the audit checks the specified word in its own segment. Read `context_limit` for abbreviations and references to other aggregates. A keyword locator cannot validate a paraphrase or reconstruct omitted wording.
- The edition check compares ordered segment IDs and original strings. It reports additions, removals, ordering, changes to shared segments and whether the joined wording agrees. The MN 61 comparison retains the earlier Bilara revision 608381e and checks the current core. Source pins require separate editorial action. These checks do not assess translations, parallel agreement or conclusions.

The [verified build at 23cefb0](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51694560446) checked 13 declared passages spanning 95 segments, six selected term lists and four editorial keyword lists. These include the 18 originally flagged blocks and five adjacent excerpts. The MN 56 quotation now preserves [the exact closing wording](https://suttacentral.net/mn56/pli/ms#18.7). All 134 MN 61 segments and their order agreed across Bilara revisions 608381e and f77b67d. The Pīti record now cites the current revision.

<a id="evidence-extraction"></a>

### Automatic evidence extraction

When a parallel task has no Pāli excerpt in `passages`, the build searches the exact base discourse in the pinned core corpus. It leaves the original passage list, review stage and queue priority unchanged. Open `search.json` in `task-packets` to filter the results. Each task’s `search.candidates` contains up to two distinct segment texts, their references, search methods and the words or catalogue addresses that triggered selection.

1.  Check full catalogue relations for the exact pair in either direction. Both ends of a range must exist in source order. The first segment locates the range. Read through the recorded end.
2.  Look for five consecutive words shared with a linked segment or base text of the same study in another discourse. A sequence must contain four distinct words, at least 24 letters and occur in two to eight indexed discourses. Matching uses NFC, lower case and a common spelling of the nasal sign. The original excerpt retains its source spelling.
3.  Check registered word forms, selected thematic expressions and prefixes, and possible compounds. The [search rules](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/evidence_extraction.py) cover a limited set of themes. They do not perform grammatical or semantic analysis. Method priority and source order determine which segments are shown.

Read the discourse in context and identify the speaker. Check the other witness in its own edition. A shared formula can serve different arguments. A word match alone cannot confirm a parallel. `no-match` means these rules selected no candidate. `base-unavailable` means the exact base identifier had no usable segment. Neither status establishes absence. No AI service is used.

The [verified build at 8279ad9](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51693372921) screened all 655 parallel tasks without an excerpt. It suggested 269 leads across 161 tasks, representing 221 distinct Pāli segments. Another 493 tasks had no match and one lacked an exact base in the core. The source text of each lead was checked against the pinned corpus. Relevance and cross-language agreement still require review.

<a id="research-memory"></a>

### Research memory across studies

Use the [EBS research memory](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/research-memory.yml) run for the current main revision. Extract `research-memory` and run `python3 lookup.py concept/jhana`, `python3 lookup.py mn61:11.10` or pass a page path from `pages.json`. Use the exact record ID to see its sources and limits. Append `--all` to expand short lists and repeated decision reasons. Task packets carry the study and page lookup keys.

The durable sources are the [Git event log](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/_research-memory/events.jsonl), definition catalogues, concept reviews, Research Findings, queue decisions, shared work state and the pages themselves. The downloadable index can expire. Rebuild it at the required clean Git checkout with `python3 scripts/research_memory.py`. Every tracked public HTML page is eligible even without a research task. Page counts include supporting materials. Shared SuttaCentral links suggest a connection, with extra weight for matching Pāli segments. They cannot establish shared meaning or a completed review.

Keep the original review and its qualifications together. The log supports questions, definitions, parallel comparisons, conclusions, counterevidence and decisions across several pages. A changed local file flags a logged event for rechecking. Check external editions independently. The current quality audit and research work state still govern source checks and task completion. A memory lookup never marks work complete.

To add an event after reviewing the committed sources, follow [the recording instructions](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/_research-memory/README.md). Append corrections with the earlier ID in `supersedes`. The read-only workflow checks the previous log on main and reports any rewritten history. Only public, source-based research belongs in the repository.

<a id="task-packets"></a>

### Research Task Packets

For continuing work, begin with [the shared continuation record](#research-continuation). Each version 2 task packet carries its stable task identity and dependency fingerprint. Read the selected packet and expand the relevant original sources; the packet's short excerpts and automated candidates do not replace full-context reading.

Download `task-packets` from the same successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) as the queue. Extract the archive and open `start.md` for the first 15 tasks. To work on one study, filter `studies.json` by its identifier. Each queue entry also has a `packet` path to `tasks/<full ID>.json`. Check the revision before relying on an earlier download. GitHub regenerates these files without model calls.

The packet states the action, question, study, priority and source revisions. It selects up to four addresses. Each Pāli excerpt comes from the current pinned core and is limited to 650 characters. The `truncated` flag indicates when to retrieve the full segment. Read the surrounding text and check other witnesses before making an editorial decision.

- Parallel packets link both discourse identifiers and show up to two prior records with attribution, excerpts and up to two CBETA links each. Check the same-run library for complete records and additional leads. A shared pair can concern different questions. For edition checks, compare the earlier source with the current one.
- Quotation packets show up to three flagged locations with excerpts and possible matches. Review the complete location list in the queue. Research Findings packets point to the full review brief. Impact packets preserve the baseline and up to three change records. Read removed material at that baseline.
- Definition, register and coverage tasks may use samples or discourse-level leads. A missing address is a prompt to locate the source. It cannot establish that the text lacks evidence. Consult the study packet, listed page and complete sources for work beyond the sample. No task is closed automatically.

The [verified run at f53d8d7](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51692490988) produced one file for each of 3,511 tasks. The median packet size was 1,837 bytes. Of these files, 2,794 included current Pāli excerpts and 1,452 included prior comparison records. These categories overlap. All packet IDs, task paths, priorities and included Pāli excerpts were checked against the queue and core corpus. This measures file coverage and size. Model usage was not measured.

<a id="parallel-library"></a>

### Parallel analysis library

Choose a parallel task in `research-queue/index.json` and open its `library` path in the `parallel-library` artifact from the same successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml). For MN 19 and MĀ 102, use `pairs/mn19/ma102.json`. Read that file first. The library groups exact direct catalogue pairs, preserving ranges and distinct witness IDs. Its index follows the first queue position of each pair. The queue retains each study’s priority and review state.

- `records` preserves each registered study’s source links and review stage. Where available, it includes the comparison and finding as plain text with links, page anchors and hashes of the reviewed HTML. The build rechecks those blocks against the existing evidence ledger. Follow relative links from the source page at the recorded EBS revision.
- `edition_check` flags a different Bilara revision. Check the original Pāli segment and each independent CBETA revision and line range. An identical edition or discourse pair can still involve different passages and questions.
- `leads` points to possible prior discussion. Proximity, cautionary mentions and two links alone cannot establish a comparison. Resemblance leads remain separate. Inspect `tasks` for other studies of the pair and reuse relevant source work with attribution. Check the argument and counterevidence for each study independently.

New registered comparisons are indexed on the next successful build. The durable sources are the study pages and review ledger. GitHub regenerates the downloadable library without model calls. No study is edited or closed by this process.

The [verified build at bdb25eb](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51691642936) produced 891 direct-pair files with 319 registered comparisons across 228 pairs. All 3,141 parallel tasks mapped to 863 files. For 1,443 tasks across 199 pairs, at least one earlier comparison cited the current Bilara revision. One comparison cited a different revision. The MN 19 and MĀ 102 file includes separate analyses at MN 19:8.8 and MN 19:15.1. These counts measure opportunities for review, not verified equivalence or AI savings.

<a id="page-creation"></a>

### Creating study pages from reviewed content

The [EBS page creation workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/page-factory.yml) assembles new Textual, Concept and Thematic Studies from a small content request and reviewed HTML fragments. It supplies the common White Lotus layout, section headings, local contents, metadata, directory entry, illustration registration and source-search update. This follows the existing metadata-and-fragment approach used by the Vinaya study builder. The scripts make no model calls and do not choose new research subjects. Thematic Studies follow the Ethical Purification in Early Buddhism reading template: a source-grounded opening summary with evidence and qualifications, followed by the full research with clear headings, readable prose and stable links. The factory checks the opening summary and the shared thematic audit covers the existing directory and Vinaya chapters.

A draft can be rendered as an unpublished preview while its missing inputs are listed. Public creation requires substantive content, precise source links, declared scope and limitations, a distinct approved illustration and a recorded review of the actual inputs. Concept Studies also require their definition catalogue and reviewed Chinese, Sanskrit, Gāndhārī and Tibetan search profiles. Those research inputs are supplied by the editor; the renderer preserves them. Technical checks cannot establish the truth of an interpretation, the quality of a translation or exhaustive coverage.

The workflow checks the plan, existing site requirements and generated layouts before its restricted writer can create pages on the same current main revision. It preserves unrelated directory content and records each created page. Existing studies remain under their current editorial or generator workflow. Repeating an unchanged creation request leaves the published study intact, including later editorial changes. The workflow requests publication and a fresh research audit separately; accepted requests are not reported as completed runs. If a concurrent update supersedes a request, its receipt identifies the remaining step.

Newly created pages enter the existing research infrastructure through their normal directories and source links. The Concept quality audit now exposes the Textual and Thematic `study-briefs` that it already builds, so a separate corpus build is not needed merely to obtain those packets. The [page creation instructions](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/page-factory.md) describe inputs, review records, previews and recovery. The initial request queue is empty; technical demonstration pages stay in workflow artifacts and do not add studies to EBS.

<a id="research-context"></a>

### Preparing the reading context automatically

GitHub assembles a reading folder for the task selected by the existing research queue and a separate folder for the Saññā register continuation. It brings together the saved next step, the matching task packet, the complete article sections named by that task’s dependency records and the full available indexed Pāli source files for a bounded selection of addresses. An additional study, category and explicit source selection can be supplied through the quality workflow. This preparation reuses existing data and makes no model calls.

Begin with `start.md` in the matching `research-context`, `research-context-sanna` or `research-context-selected` artifact, then open the individual files needed for the question. The report checks task identity, revisions and section fingerprints, and distinguishes missing material from an empty selection. Packet samples are not automatically the next sources in the saved checkpoint. Editorial extracts preserve the selected sections as normalized text; source files preserve the available original segments and headings. Translations, unavailable witnesses, abbreviations and other editions still require the appropriate source work. Preparing a folder does not review its contents, change research status or establish a finding. See the [context preparation instructions](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/research-context.md).

<a id="research-continuation"></a>

### Continuing research without repeating preparation

The `research-work` artifact in the same successful Concept quality audit provides a compact work report. The focused `research-work-sanna` report selects the Saññā register task for the scheduled concept research. Read its `start.md` and the current [shared work state](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/research-work.json). A requested subject and category stay selected even when no matching task is available; an absent or stale report is never treated as proof that the work is finished.

The [maintenance instructions](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/research-work.md) describe selecting a task, recording the last verified result and exact next step, noting blockers and taking a short reservation. Reservations help separate concurrent work in different sessions. They become shared only after a successful GitHub update against the expected current revision; a local file alone does not reserve anything for other workers. An expired reservation allows recovery, while changed dependencies require an explicit checkpoint review.

Work status remains separate from scholarly status. Finishing a bounded task does not complete a study, approve a definition or transfer a conclusion to another study. The initial register contains no invented progress. The first research session without a checkpoint must consult the existing published log and record the actual continuation point. Reports count tasks, dependency scopes and packet bytes; they do not measure account usage or claim a percentage of AI savings.

Community Contributions has a separate [code-based precheck](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/community-intake.yml). It scans relevant GitHub issues and comments, records snapshot fingerprints and reports changed items without exporting their text or contributors' identities. An incomplete scan cannot report that there is nothing to review. The scheduled AI task can start from this small report and fetch only the pending issues. The available ChatGPT GitHub event connection does not support starting that task from issue events, so the scheduled starts remain; the precheck itself makes no AI calls.

<a id="research-queue"></a>

### Shared research queue

The queue separates a stable research question from the version of its supporting material. Its version 2 records identify the relevant complete editorial sections, shared unlinked context and source editions. A change to a separately linked, unrelated discussion need not reopen the same question. Ambiguous dependencies retain a wider check, and missing material or changed source editions requires revalidation. Earlier documented reviews are preserved; an exact old snapshot can be proposed for an explicit, source-recorded migration, never silently treated as a newly reviewed conclusion.

Open the latest successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) for the study revision. The run summary shows the first 15 tasks. Download `research-queue` and open `start.md`. Filter `index.json` by study, category or full task ID before consulting the relevant packet. A failed upstream audit can prevent a new queue from being built. Check the run and revision before relying on an older list.

The queue covers indexed Concept, Textual and Thematic Studies, the companion atlas and Research Findings profiles. It combines source checks, quotation flags, definition coverage, registers, documented review stages, catalogue leads and cross-study changes. Related flags may be grouped by page. A task represents a question to examine. A catalogue entry can already have been discussed, and an absent final-review record does not establish that the text is incomplete. Check other early witnesses and contrary evidence directly. This queue does not measure scholarly completeness or cover every site feature.

0.  **P0** Restore an unavailable comparison or investigate reported audit errors.
1.  **P1** Check source addresses, editions, unresolved quotations and direct follow-ups.
2.  **P2** Advance documented comparisons, review definitions and inspect high-priority candidates and base-discourse pairs.
3.  **P3** Check profiles, registers, coverage and contextual leads.
4.  **P4** Screen broader leads, inspect preview flags and check final-review prerequisites.

Within a priority, each study receives one task per round. Category and identifier order break ties. The queue priority is independent of the original parallel search rank. Neither expresses confidence in a conclusion. The build uses no AI service and does not change published studies.

The queue compares the current revision with the fixed starting commit in [queue-reviews.json](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/queue-reviews.json), initially d7863c2. This boundary starts tracking and implies no approval of earlier work. The queue’s `impact.json` records net changes, including removals. Match fingerprints from the task detail to the changed blocks. Reverted changes can disappear. The separate per-push report still uses its own baseline.

Resolve the underlying evidence or page first. For a reviewed lead that remains visible, add its full ID under `reviewed` with a `reason` and a `source` pointing to the documented decision. The next build checks the ID against task details, indexed study content and edition pins. A changed ID requires reassessment. Inspect `unmatched_decisions` for entries no longer applied. P0 and P1 address and evidence errors require fixes at source. Advance the baseline only after reviewing all outstanding changes. No change is written back automatically.

The [first verified build at 7ebb24f](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51690617283) read 112 study and atlas records and the Research Findings review brief. It produced 3,511 unique tasks including 3,141 parallel leads. P0 had no items. P1 included the MN 61:11.10 edition check and ten groups of unresolved quotations. Seven tests covered ordering, review decisions, revision checks and impact handling.

<a id="research-impact"></a>

### Cross-study impact review

When a finding changes, the [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) builds `research-impact` after the passage database. On a relevant push it compares the branch tip before the push with the new tip. To cover several pushes, run the audit manually with `review_base` set to the full SHA of the last reviewed commit. If the baseline is missing or unreadable, the report flags the gap. A missing comparison cannot establish that no review is needed.

1.  Read `review.md`, then verify `status`, `base` and `head` in `index.json`. Filter `queue` by target and follow the change IDs to their excerpts and page locations. Look up removed blocks at the base revision and additions at the new revision. A rewrite can produce both entries.
2.  Start with direct links. They identify other indexed blocks or research cards sharing a precise passage address. Base entries identify the main discourse when no direct target block was found. Word matches alone do not trigger either category. Review source versions, context and counterevidence before deciding whether to revise a page.
3.  Inspect blocks with no precise address, unmatched references and edition warnings separately. Scope includes packet findings and their review records, editorial blocks in Textual Studies, Thematic Studies and the companion atlas, and Research Findings cards and profiles. Unmarked concept prose, indirect dependencies, translations alone and changes confined to other witnesses may escape detection. A shared citation does not imply a contradiction. This process uses no model and edits no study.

The [first verified run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51689437831) compared eff2dfa with d7863c2. Only workflow and script files changed, so the queue was empty. Six automated tests cover edits, removals, block moves, edition and translation boundaries, missing baselines and tracing to other studies. In a separate local simulation using the ef69f99 database, removing a DN 2:74.4 citation from the DN 2 study identified six other directly linked studies.

<a id="research-database"></a>

### Reusing passage research across studies

Download `research-database` from the matching successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml). Extract it and run `python3 lookup.py an5.57:7.3` to see the Pāli, the source link, study memberships, directly linked editorial blocks and edition warnings. Use the `editions` table in `research.sqlite` to locate the exact EBS, Bilara and SC Data revisions. GitHub rebuilds the index from the same revision of both packet sets on relevant pushes or manual runs. The build uses no AI service.

The key is a precise Bilara segment. A word match or inclusion in a base discourse establishes scope only. `passage_notes` associates a block with its own source link or a documented finding record. Read it in context before reusing an interpretation. A block can discuss several passages. A translation link, a whole-discourse reference or a catalogue parallel alone cannot establish that association. Check `recheck` for review records based on another Bilara revision. The underlying witness links and review stages remain in `parallels`. No stage transfers between studies.

The [verified build at ef69f99](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51688535555) covers 66 Concept Studies, 37 Textual Studies, eight Thematic Studies and one companion atlas. Of 35,514 distinct segments, 1,859 appear in exactly two study types and 19 in all three, excluding the atlas from overlap counts. These figures measure packet coverage. They do not measure independent evidence. The build checked revision agreement, conflicting originals, citation scope and SQLite integrity. One Pīti review record for MN 61:11.10 used another Bilara revision. Its review link was withheld.

<a id="study-briefs"></a>

### Research packets for Textual Studies and Thematic Studies

Open the latest successful [Textual and thematic research packets run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/study-briefs.yml) for the study revision. Download `study-briefs`, check `index.json` and open the selected study’s `brief.md`. Examples include `textual/an5.57/` and `thematic/ethical-purification-to-jhana/`. The companion atlas has a separate folder. The workflow runs on relevant pushes or manual dispatch without an AI service.

- Use `sections.jsonl` to locate prior interpretations in `editorial.jsonl`. Check the original article for attribution, tables and surrounding discussion. The Vinaya packet also includes its linked chapters.
- Individual textual packets include the indexed Pāli body of the base discourse. Both study types add precisely linked core Pāli segments to `pali.jsonl`. Where no exact anchor exists, use the paths in `review.json` to consult shared discourse files. A translation link can identify a discourse without establishing a Pāli segment.
- Filter `parallels.jsonl` by focus before comparing witnesses. Separate pairs for the base discourse from those for supporting citations. For example, a parallel to AN 3.39 cited in the AN 5.57 study belongs to AN 3.39. The direct screen covers full and partial Āgama relations for DN, MN, SN and AN. Review other witnesses in `other-leads.jsonl` and remaining catalogue relations in `related.jsonl`. A co-citation cannot determine agreement. Non-Pāli originals require consultation of their editions.

#### Research coverage

The [25 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51686702565) produced packets for the 37 discourse cards and eight subject entries in the live directories, plus an atlas overview. The [assembler](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/c4505a94fbaf02cc907805e1469f4646db8e7d85/scripts/study_briefs.py) used Bilara f77b67d64330 and SC Data c36ef7d039ac. Nine tests passed. All packet IDs matched the directories. A separate comparison of all 946 indexed body segments of AN 5.57, DN 2, SN 42.8 and MN 19 matched the Bilara originals in order.

The 37 textual packets contained 280 direct Āgama candidate pairs counted per study, including 35 for the base discourses. The eight thematic packets contained 543 pairs. The shared folder held 1,205 Pāli text IDs across all packets. Women in Early Buddhism, Views Challenged in the Early Discourses and the FAQ lacked exact core Pāli anchors. Consult the shared files for those studies. The atlas overview covers its landing page. Library directories and standalone atlas subpages are outside this run. Briefs measured 768–1,000 bytes each.

<a id="concept-briefs"></a>

### Research packets for individual Concept Studies

Open the latest successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) for the target revision and download `concept-briefs`. Start with the study folder’s `brief.md`, for example `anapanasati/brief.md`. It lists the next tasks, a sample source link and any recorded assessment link. Check `index.json` for the revision and the full inventory. Each relevant push or manual run builds the packets using the shared corpus and quality reports without calling an AI service.

- Filter `pali.jsonl` by segment reference. The original Pāli is preserved. Linked passages outside the lexical screen, primary candidates and secondary leads are distinct. Read the surrounding discourse before interpreting the passage.
- Filter `parallels.jsonl` by base or witness. Compare the relationship, citation status, priority, recorded review stage and evidence links. The direct screen covers full and partial Āgama relations for explicitly cited DN, MN, SN and AN texts. `other-leads.jsonl` holds additional candidates within the configured families. Resemblance and mention records are outside this screen. Consult the cited editions for non-Pāli originals.
- Use `findings.json` for published findings and `review.json` for tasks, uncited candidates and limits. Follow the article anchors for context. A structured `definitions.json` is included where available. Other material can exist outside the indexed sections.

#### Research coverage

The [25 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51685606846) assembled 66 packets. Eight [tests](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/9e40a495dc6c00a198123b2f79c82671a78e9cbb/scripts/test_concept_briefs.py) passed. The [assembler](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/9e40a495dc6c00a198123b2f79c82671a78e9cbb/scripts/concept_briefs.py) used Bilara f77b67d64330 and SC Data c36ef7d039ac. Across all studies, 41,184 passage records represented 31,113 distinct segments. A separate comparison of all 189 distinct segments included from MN 18, MN 19 and MN 118 matched Bilara, including MN 18:4.1 in Saññā, MN 19:14.1 in Pīti and MN 118:17.2 in Ānāpānasati.

The packets contained 2,602 direct Āgama pairs counted per study, 1,337 additional leads and 1,077 finding paragraphs. All 319 pairs with recorded findings linked to included assessment IDs. Each brief was 1,034–1,318 bytes. These figures measure file size and indexed coverage. Contextual accuracy and actual AI usage require separate assessment.

<a id="review-brief"></a>

### Targeted review after changes

Start with the [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) for the target revision. Check the run result and open `index.json` in the `review-brief` artifact. The index separates changed entries, study paths, other files, check errors and the pending research queue. For a single question open its ID file, such as `CP-01.json`. It gives the question, an assessment excerpt, SuttaCentral links, labelled quotation checks and any registered evidence. Use the corresponding row of `research-overview.json` for a concept study.

The [script](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/33604c9474c49ac5c1ae698e93bea5f84c9b18c9/scripts/review_brief.py) runs without an AI service. A push compares its first and last repository states. For longer intervals enter the last reviewed commit SHA as `review_base` on a manual run. If the baseline is unavailable, the report marks `baseline-required`. A direct file comparison cannot detect all indirect effects of shared code, source changes or a revised interpretation. Inspect those dependencies and read the actual passages and counterevidence before drawing conclusions. A brief can be available even when a separate check fails.

#### Research coverage

The [24 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51677844646) produced 54 packets, each with a question and assessment excerpt. Eight tests passed. The two changed scripts were reported separately from the unchanged hypotheses. The 36 pending profiles remained visible. The median packet measured 924 bytes and CP-01 measured 874 bytes, compared with 445,719 bytes for the full HTML page. These are input file sizes. Actual AI usage depends on the review task and the additional sources it requires.

<a id="hypothesis-evidence"></a>

### Quality Engine · evidence for published hypotheses

In the [24 December 2026 audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51671650697), open the `hypothesis-evidence` artifact and locate a thesis by its Research Findings ID. The [editorial register](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/7ca43157438c3bbc22b854ccf6b3099b33d6700f/scripts/hypothesis-evidence.json) distinguishes support, counterevidence, context and limits. It records the assessment and an open question. The checker compares the published entry, status, source links and selected Pāli segments against the recorded version. A change requires a fresh review before replacing the recorded checksums.

For [JH-09](https://earlybuddhismstudies.github.io/research.html#JH-09), [MN 117:3.1–4](https://suttacentral.net/mn117/pli/ms#3.1) supplies context for noble right collectedness. [AN 4.123:1.3–9](https://suttacentral.net/an4.123/pli/ms#1.3) challenges the original claim of exclusive attainment. For [JH-12](https://earlybuddhismstudies.github.io/research.html#JH-12), compare the recognition of abandoned hindrances in [DN 2:74.3–4 and 75.1](https://suttacentral.net/dn2/pli/ms#74.3) with recollection of conduct in [AN 6.10:5.1–5](https://suttacentral.net/an6.10/pli/ms#5.1). [AN 10.2:1.1–6](https://suttacentral.net/an10.2/pli/ms#1.1) limits claims about deliberately producing the result. The link from recollection to first jhāna remains an inference.

#### Research coverage

In the original pilot, seven tests passed. Two of 54 thesis entries had argument profiles covering 25 segments in [Bilara f77b67d64330](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c). The expanded coverage is recorded below. Separately, 48 entries contained 108 quotations explicitly labelled as Pāli Bilara segments. Across 96 distinct source references, 96 quotations matched an entire segment and 12 matched a unique contiguous excerpt. The report uses zero-based character offsets with an exclusive end after Unicode NFC and whitespace normalization. Other quotations, translations, parallel witnesses and the merits of each inference require separate review. Quotation flags prompt inspection. Changes to tracked arguments or pinned evidence fail the check.

<a id="jhana-evidence"></a>

### Research coverage · jhāna, conduct and right view

The [expanded audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51672605118) lists each JH and RV entry, its published assessment, the number of source segments and a question for further review. The [register](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/5e5a36df90093f86a77d00efb333e99d50176688/scripts/hypothesis-evidence.json) records the role and rationale for each passage. The check flags a missing JH or RV profile. The artifact lists outstanding entries in `coverage.pending`.

The Pāli evidence for [JH-02](https://earlybuddhismstudies.github.io/research.html#JH-02) includes the sound comparison in [AN 10.72:6.3](https://suttacentral.net/an10.72/pli/ms#6.3). It leaves open when disruption occurs. For [JH-06](https://earlybuddhismstudies.github.io/research.html#JH-06), compare [MN 19:14.1 and 15.1](https://suttacentral.net/mn19/pli/ms#14.1) with [MN 125:25.1](https://suttacentral.net/mn125/pli/ms#25.1). The different sequences alone cannot establish the direction of textual change. The Chinese witnesses require separate comparison. These checks cover selected Pāli evidence and the integrity of the published argument. They cannot settle the historical or experiential questions.

For [RV-05](https://earlybuddhismstudies.github.io/research.html#RV-05), [AN 10.61:2.2–6](https://suttacentral.net/an10.61/pli/ms#2.2) traces conditions that sustain ignorance. [MN 9:65.4–5](https://suttacentral.net/mn9/pli/ms#65.4) gives its definition. For [RV-06](https://earlybuddhismstudies.github.io/research.html#RV-06), [AN 5.57:6.3–4](https://suttacentral.net/an5.57/pli/ms#6.3) describes a reduction in misconduct. [AN 5.57:11.2–4](https://suttacentral.net/an5.57/pli/ms#11.2) links repeated reflection on responsibility for actions with the arising and cultivation of the path. Relating this practice specifically to right view is an interpretation.

The expanded run checked 18 of 54 arguments, covering all 13 JH and five RV entries. Ten tests passed. The 132 segment checks represent 115 unique segments in 31 Pāli discourses. The existing assessments comprise six strong, nine qualified, two open and one revised. Another 36 entries await profiles. These counts describe the published assessments. Their interpretation requires editorial review.

<a id="research-overview"></a>

### Quality Engine · research overview by concept

Open the latest successful [Concept quality audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/concept-quality.yml) and find *Concept research overview* in the job summary. Select a study to read its article. The `research-overview` artifact contains the Markdown table, a sortable CSV and a JSON file with further tasks, uncited candidate IDs and open coverage notes. Use the same run’s `parallel-priorities` and `research-status` files for supporting passages and prior reviews.

The [overview](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/90978b1b1fb1e14c6c6758730f22e41741abcfed/scripts/research_overview.py) first suggests advancing a recorded comparison or a pair with located originals. Next come priority 1 (P1) citation checks with a section overlap or linked lexical segment, then definition coverage, uncited lexical candidates and lower-priority leads. This editorial order can be adjusted when reading the passages. A missing citation may reflect an unrelated sense or a citation format the scan missed. A missing profile leaves coverage unknown. Final review and definition coverage are independent.

#### Research coverage

The [24 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51670457379) covered 65 studies. Five overview tests passed. The first task was a P1 check for 17 studies, a structured definition catalogue for 47 and further Pāli coverage review for Ānāpānasati. For example, the Saññā queue links AN 10.29:4.3 to the MĀ 215 candidate for comparison. The index contained 506 P1 leads and 8,373 lexical candidate IDs without a detected direct citation, counted separately per study.

Of 2,551 direct Āgama pairs counted per study, 319 had a recorded finding and 2,232 were identified only in this ledger. No pair stopped at originals or comparison. Fourteen studies had at least one recorded finding. Only Pīti had a reconciled final-review profile. These figures describe documentation within the declared scope. They do not measure doctrinal accuracy or establish that a study is complete.

<a id="research-status"></a>

### Quality Engine · evidence for each research stage

The [status check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/d289025308606faf53071e3c259faa0c9fcb11c0/scripts/check_research_status.py) tracks each concept, Pāli discourse and Chinese Āgama identifier together. It records the highest documented stage separately from whether the citations occur in the same paragraph or elsewhere. Each pair counts once per concept.

1.  **Identified.** The direct relationship index supplies a candidate. An earlier review may still need to be recorded.
2.  **Originals checked.** An editor records the Pāli segment, Bilara revision and Chinese edition with versioned CBETA line references in the [review register](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/scripts/concept-reviews.json). This records inspection of the specified passages only.
3.  **Compared.** A passage under Comparative Studies identifies the witness and links to the recorded sources.
4.  **Finding documented.** A separate paragraph in Research Findings links to the comparison. The conclusion may remain tentative.

When adding a record, read both sources and retain each qualification. Record the SHA-256 digest of the exact UTF-8 comparison heading and first paragraph, and, where applicable, the finding paragraph including its tags. If the check reports a changed passage, reread the edited material against the sources before renewing the digest. The code checks record structure and passage integrity. Editorial review determines meaning. Unindexed works and relationships outside the four Āgamas remain outside these totals.

#### Research coverage

All 70 tests passed in the [first status audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50657811690). The `research-status.json` report covers 65 concepts and 2,283 distinct combinations. Two pilot records reached the final stage. See [AN 9.1:14.2 and MĀ 57 (T I 492b05–07, 24–25)](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#finding-breathing-and-distraction) and [SN 46.66:1.1 and SĀ 746 (T II 198a04–11)](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#finding-breathing-and-awakening-factors). Of the remaining 2,281 combinations, 475 share a citation block, 51 cite the witness elsewhere and 1,755 lack a detected witness reference. Existing studies await entry and review. These figures cannot measure the percentage of research completed.

<a id="parallel-priorities"></a>

### Quality Engine · which passages to check first

The [review queue](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/952f33437f3c96ae36f3010d794e2c30526ef88a/scripts/prioritize_parallel_gaps.py) joins the direct Āgama gap report and the lexical register from the same commit and concept directory. The [workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50656583349) saves `parallel-priorities.json` with citation locations, exact segment identifiers, source revisions, original relationships and the reason for each priority.

1.  Start with lexical hits inside the indexed Pāli passage. For a relation without an anchor, a direct link to a matching segment also qualifies.
2.  Next check other lexical hits in a cited discourse with an unanchored relation.
3.  Check sources and terminology when no primary form matched, the hit falls outside the passage or the anchor cannot be resolved.

Only numeric anchors and inclusive ranges of matching depth are compared. A Chinese anchor alone cannot locate a Pāli passage. Where both anchored and unanchored relationships exist, the latter can qualify independently. Secondary lexical leads, unindexed sources and non-Āgama candidates do not raise priority. An unanchored link does not establish a whole-discourse parallel. Each item still requires independent reading of both texts.

#### Research coverage

Before the pilot edits, all 61 tests passed and the 65 concepts yielded 1,757 unique concept–discourse–witness combinations. Priority 1 contained 27 section matches and 491 linked hits. Priority 2 contained 162 other lexical matches. Of the 1,077 remaining cases, 962 lacked a primary hit, 109 fell outside the indexed passage and six required an anchor check. The initial Ānāpānasati queue contained 24 items. Both first-priority pairs were then checked in the [pilot study](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#breathing-and-distraction) (AN 9.1:14.2 and MĀ 57, T I 492b05–07, 24–25) and [its discussion of abbreviations](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#breathing-and-awakening-factors) (SN 46.66:1.1 and SĀ 746, T II 198a04–11).

<a id="parallel-gap-audit"></a>

### Quality Engine · direct Āgama references by concept

The [citation check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/40d6bb736f29944f9d5a937caec6e91a1f8ae14c/scripts/check_parallel_gaps.py) uses the Parallel Engine's [pinned SuttaCentral relationship data](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/relationship/new_parallels.json). It starts from explicit DN, MN, SN and AN references in static study folders. It checks MĀ, SĀ, EĀ and DĀ identifiers in the same block, elsewhere in the folder or undetected. It recognizes selected links and bounded same-chapter numeric ranges. Shorthand, alternate numbering, grouped source identifiers, external pages and dynamic content can escape detection.

The [parallel-gaps.json artifact](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50637982100) preserves direction, original anchors and locations. A concept, a Pāli identifier and an Āgama identifier count once together. The same source pair can occur under several concepts. The pinned data uses `full` even for bounded passages such as MN 44 \#14.1–#21.2 and SĀ 568. Section-only links are counted separately. Unanchored records do not guarantee complete correspondence. Resemblances, mentions and retellings are excluded. Selected T, SF and Uv records are stored separately for eligibility review. No indirect links are inferred.

#### Research coverage

All 56 tests passed. Across 65 concepts the check found 470 same-block references, 50 elsewhere and 1,754 undetected entries across 60 concepts. The latter represent 669 distinct source pairs and 599 Āgama identifiers. Of the 1,754 entries, 226 had only anchored relations, 1,507 only unanchored relations and 21 both. The nine priority folders from the earlier screen account for 55 entries. For example, [Maññanā](https://earlybuddhismstudies.github.io/study/mannana/index.html) cites MN 140 and the index points to MĀ 162. For [Ānāpānasati](https://earlybuddhismstudies.github.io/study/anapanasati/index.html), 21 entries involve 20 Āgama identifiers. Check whether each passage addresses the concept before adding a reference. These counts measure citation detection only.

<a id="parallel-coverage-audit"></a>

### Quality Engine · comparative research coverage

The [read-only screen](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/ad128917de2ed15e1a3c85497b79512cbd002747/scripts/check_concept_parallels.py) reads the indexed concept folders, including HTML subpages. It records wording from Comparative Studies and Research Coverage separately from possible witnesses. For example, the pending statement on [Sīla](https://earlybuddhismstudies.github.io/study/sila/index.html#comparative-studies) coexists with a discussion of MN 78 and MĀ 179 in [SIL-R002](https://earlybuddhismstudies.github.io/study/sila/index.html#SIL-R002).

The [audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50635925927) produces `concept-parallels.json` with file paths, line numbers and character offsets. A co-mention means a recognized Pāli reference shares a block, such as a paragraph or table row, with a possible witness marker. A language name alone can trigger the marker. Other leads include selected links and isolated witness labels. Neither category establishes parallel identity or independent textual review. No signal means the selected patterns missed or found no leads. Check unrecognized sigla, material split across blocks, external studies and dynamic content manually. Navigation, headers, footers, asides, scripts and templates are excluded.

The audit at this revision included 65 concepts. In 54 folders at least one co-mention included a numbered witness label. Vossagga had a co-mention without a numbered label. Paṭiccasamuppāda had only an isolated Āgama marker. No signal was detected for Anusaya, Atammayatā, Chanda, Citta, Dhātu, Maññanā, Pīti, Sukha or Virāga. All nine landing pages also state that independent parallel coverage remains pending. Start manual review with these nine. Separately, 54 landing pages explicitly marked parallel coverage or collation as pending. The pending flag only checks these phrases in Comparative Studies. Other wording leaves status undetermined. All 50 automated tests passed, including seven for this screen.

<a id="lexical-profiles"></a>

### Quality Engine · three targeted Pāli searches

The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/2148041c4ef907a5f20c208d35b4052b7914ba31/scripts/check_all_registers.py) records one-based token positions and normalized forms from the [pinned Bilara edition](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta). Repetitions within a segment count once in the segment total. Each candidate still requires contextual review.

- **Anupubbikathā** — 12 segments with adjacent *anupubbiṁ kathaṁ*, as in [MN 56 18.1](https://suttacentral.net/mn56/pli/ms#18.1) and [AN 5.159 2.4](https://suttacentral.net/an5.159/pli/ms#2.4).
- **Dhammavicaya** — 46 segments with the compound *dhammavicayasambojjhaṅga* ending in *-o*, *-aṁ* or *-assa*. Compare [SN 46.51 7.1](https://suttacentral.net/sn46.51/pli/ms#7.1) and [SN 46.51 19.1](https://suttacentral.net/sn46.51/pli/ms#19.1).
- **Maññanā** — 10 segments with selected forms in the *maññita* and *maññassava* groups. See [MN 140 31.1](https://suttacentral.net/mn140/pli/ms#31.1)–31.3 for the first group. A substring alone, as in *moghamaññan*, does not qualify.

Verb matches remain secondary leads. The immediate context distinguishes *maññati* ([MN 1 3.3](https://suttacentral.net/mn1/pli/ms#3.3)), *mā maññi* ([MN 1 27.2](https://suttacentral.net/mn1/pli/ms#27.2)) and *na maññati* ([MN 1 51.2](https://suttacentral.net/mn1/pli/ms#51.2)). The question pattern *taṁ kiṁ maññasi* ([MN 56 11.1](https://suttacentral.net/mn56/pli/ms#11.1)) has a separate label. These rules cover selected forms and word sequences only.

The [verification run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50635093842) passed 43 tests. All 65 indexed concepts now have lexical candidates. Only the three candidate lists above changed from the initial scan. This check assesses search coverage and leaves the editorial status of each page unchanged.

<a id="all-register-audit"></a>

### Quality Engine · coverage across the concept directory

The [directory audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50634333950) reads every study card in the concept index, including newly added cards. It compares the [pinned Pāli corpus](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta) with direct SuttaCentral links. The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/f3b048c59fe7c931d8334c4068bd6de28469fdff/scripts/check_all_registers.py) uses title words, aliases, inflection tables, vocabulary cards and fallback dictionary forms. It excludes heading identifiers beginning with 0. or ending in .0 and retains words visible in abbreviated passages. A word with several possible readings can suggest several concepts.

Each concept and text identifier pair counts once. The workflow summary lists direct register matches, references elsewhere in the concept folder and candidates with no matching direct link. A link can lead to a different passage in the same discourse. Plain text references, grouped file links and browser-generated links can also escape this comparison. The `all-registers.json` artifact lists matched forms, exact candidate segments and repeated article IDs. Separate fragment and split-phrase leads are excluded from primary counts. The two pilot checks below retain their own search criteria.

In the initial 65-concept scan, 62 concepts had token matches. Anupubbikathā, Dhammavicaya and Maññanā returned only secondary leads. The 10,002 candidate concept–text pairs included 366 with direct links in the register, 1,114 with direct links elsewhere in the study folder and 8,522 without a matching direct link. These figures describe search and linking coverage. They do not measure verified omissions.

Article comparisons use the full markup, resolving local links to known records inside the same study folder. Each linked record is checked independently. The audit found 82 record identifiers displayed on more than one page. Copies of the same record count once per concept. Conflicting copies and absence of both primary and secondary search results fail the workflow and call for editorial review.

All 39 tests passed, including seven directory-wide checks. No conflicting article copies were found.

<a id="pilot-register-audit"></a>

### Quality Engine · checking register coverage and duplicates

The [pilot audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50629086866) compares two published registers with the shared [Bilara edition](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta). A segment counts once even when a term recurs within it. Identical words at different locations remain separate attestations. Duplicate register identifiers, missing candidates, incorrect counts or mismatched example links fail the check. The `concept-registers.json` artifact contains the search expressions, source revision, segment identifiers and differences.

[Saññā](https://earlybuddhismstudies.github.io/study/sanna/occurrences.html) uses the published inclusion and exclusion patterns for the four Nikāyas and six selected Khuddaka collections. The scan reproduced all 596 files and 2,488 candidate segments. Seven title or heading hits remain visible in the historical counts. The DN 9 example links to [6.4](https://suttacentral.net/dn9/pli/ms#6.4). The 149 analytical records correspond one to one with the contents links. These records are a separate editorial count.

[Ānāpānasati](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#occurrence-register) uses a narrower word search than the earlier formula and context scan. The register includes all 33 matching text identifiers from 123 segments. The check covers 59 row identifiers and 66 formulation identifiers. Distinct identifiers alone cannot show whether two formulations convey the same meaning. The search omits headings beginning with 0. and cannot recover unexpressed repetitions.

<a id="quote-coverage"></a>

### Quality Engine · resolving previously unpaired quotations

The [follow-up audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50624963158) classified all 2,195 blocks left unpaired in the first quotation scan. All 27 software tests passed. The 9,779 previously paired records retained their references and classifications.

- 1,341 archive records have identifiers in the corpus index under `scope-review`. Another 339 have Vinaya identifiers outside this sutta index. These are boundaries of the current comparison and imply no dating judgment.
- 299 blocks matched one source among the references checked. They comprise 256 linked matches, 14 complete Dhammapada verses and 29 continuous passages beginning at a cited segment. For example, the passage starting at [MN 60:10.3](https://suttacentral.net/mn60/pli/ms#10.3) continues through 10.5.
- 16 blocks matched multiple cited locations. The [breathing study](https://earlybuddhismstudies.github.io/study/anapanasati/index.html) includes a match at both [SN 54.13:13.1](https://suttacentral.net/sn54.13/pli/ms#13.1) and [SN 54.16:12.1](https://suttacentral.net/sn54.16/pli/ms#12.1). All matching locations are retained.
- 200 blocks still need identification or comparison. These comprise 98 selected phrases, 78 blocks with possible links and 24 without a usable pairing.

The [checker](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/4ce0034a213e0d2d9029f34e68a7e58387c377f2/scripts/check_concept_quotes.py) compares visible text after normalizing whitespace and Unicode. It follows at most 64 consecutive segments from a linked starting point within a single discourse. It never extends a stated interval. A textual match alone cannot establish unique provenance. The `concept-quotes.json` artifact records locations, candidate references, matched spans and excluded collection counts.

<a id="grouped-references"></a>

### Quality Engine · grouped Pāli references

The [20 December 2026 follow-up](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50617681780) revisited all 89 grouped URL and page combinations from the first source audit. Of these, 75 had fragment identifiers. The same fragment sometimes pointed to different discourses within a file. For example, both [AN 1.296](https://suttacentral.net/an1.296/pli/ms#1.1) and [AN 1.297–305](https://suttacentral.net/an1.297-305/pli/ms#1.1) have a segment numbered 1.1. The updated links use the identifier of the actual text in Bilara.

We revised 90 individual links with fragments, including 60 for which the displayed Pāli matched the identified segment after removing markup and trimming spaces. In the [Saññā candidate list](https://earlybuddhismstudies.github.io/study/sanna/occurrences.html), a link selects one example and the count still covers the source file. The [Nibbāna register](https://earlybuddhismstudies.github.io/study/nibbana/sn.html) now links 31 individual references to the opening lines of SN 43.14–43. Its separate link to the entire series is retained.

The [source check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/b545fb232974986dcc4d603544468bb63a8f7fd7/scripts/check_concept_sources.py) verifies that the identifiers inside a grouped file cover its stated interval exactly once. An abbreviated subrange remains one textual unit. Gaps, overlaps and ambiguous fragments on file-only identifiers fail the check. The report lists the members of each group. A valid interval does not establish that each discourse has a separately transmitted text.

Across 321 HTML files, 9,630 distinct URL and page combinations now point to body segments. The 14 remaining group links cover 13 files and all passed the interval check. Seven source tests and nine structure tests passed. This audit checks identifiers in a pinned edition. It does not test external navigation in a browser.

<a id="cbeta-index"></a>

### Finding Chinese parallels

On 20 December 2026 the [source inventory](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50604749501) indexed 2,439 numbered divisions in five CBETA files at [revision 7a838f655fbc](https://github.com/cbeta-org/xml-p5/tree/7a838f655fbcc8232caccf9c155857e658452779/T). A division can represent more than one discourse. The counts measure XML coverage only.

- MĀ (T 26) · 222 divisions
- SĀ (T 99) · 1,355 divisions
- SĀ² (T 100) · 364 divisions
- SĀ³ (T 101) · 27 divisions
- EĀ (T 125) · 471 divisions. The appendix at 0780c07 remains unassigned.

Lookup uses displayed discourse numbers and, in EĀ, the displayed chapter number. T 99 at 0199b03 and 0201b11 abbreviates the endpoints of SĀ 755–757 and 772–774. Each group retains one source location. The index expands these two checked labels only.

The [packet check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50604749574) tests 14 links across MN 18, 19, 62 and 118. The parallel-index artifact contains cbeta-locations/locations.json and one map per pilot. Each map records the packet checksum, source revision, Taishō line spans and paragraph IDs. These are retrieval candidates. Assess textual equivalence separately. The maps include no transcriptions. Redistribution of CBETA texts remains under review. See [MN 118 coverage](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#mn118-cbeta-locations).

<a id="extended-phrases"></a>

### Reading longer Pāli matches

Open a concept’s occurrence register and choose **Repeated Pāli phrases**. Search by a word, a discourse such as MN 18, or a segment such as MN 18:16.6. Switch to **Starting phrases** to recover the shorter evidence. Each link gives a segment and the starting word, counted from one. The list shows normalized search tokens. Check punctuation, spelling and the surrounding text in the linked edition.

The [20 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50611511669) compared pairs of occurrences of each starting phrase in [Bilara Pāli](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta). It extended each pair in both directions until a word differed or a segment ended. Identical extended sequences share one entry. Different continuations remain distinct. Matches can end mid-clause, and a single location may support several overlapping readings.

Including the supplemental searches below, 12,540 starting sequences yielded 6,744 extended sequences at 33,757 positions counted across groups. Of those sequences, 3,779 span multiple source identifiers. All 65 articles have starting phrases. Atammayatā alone has no longer match. These are candidates for contextual review. The previous occurrence counts remain unchanged. The downloadable artifact preserves the links between each extended entry and its starting phrases with zero-based offsets. The web reader uses a checked snapshot from this run.

<a id="boundary-pericopes"></a>

### Repeated phrases across a segment boundary

The [boundary scan](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/f8628a7ec0c2128a7f5c04370f1440a014d6285c/scripts/boundary_pericopes.py) uses the existing Concept lexicon and normalized five-token window IDs. It compares windows spanning one cut with both split and unsplit occurrences. Each retained group must occur in at least two distinct text UIDs. The separate `boundary-pericopes` artifact records each occurrence as one or two segment references with zero-based token offsets and exclusive ends. The script reconstructs each match from the source tokens before export.

#### Research coverage

The [20 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50681222392) passed 23 tests, including five boundary tests. It examined 114,934 eligible Pāli segments and 88,348 adjacent pairs in [Bilara f77b67d64330](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c). Only consecutive positive paragraph.segment references within the same core file, UID and paragraph qualify. Headings, range UIDs, gaps, nonstandard references, empty segments, ellipses and standalone *pe* interrupt the scan. Longer spans and wording variants remain outside this check.

The scan found 3,800 distinct five-token sequences across 51 Concept labels, with 14,092 split and 1,348 unsplit occurrences. Of 418 sequences found in both formats, 177 were absent from the single-segment repetition index. Another 3,378 occurred only in split form in this scan and were absent from that index. Comparing both artifacts confirmed 3,555 additional IDs and 245 shared IDs against the 12,360 baseline IDs. Overlapping windows can represent parts of the same passage. All labels and matches remain candidates for contextual review.

Source check for *uppajjati sukhaṁ somanassaṁ ayaṁ kāmānaṁ* — [MN 13:7.10](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta/mn/mn13_root-pli-ms.json) \[7,12) corresponds to [MN 14:6.10](https://github.com/suttacentral/bilara-data/blob/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta/mn/mn14_root-pli-ms.json) \[7,10) followed by MN 14:6.11 \[0,2). The cut falls after *somanassaṁ*.

<a id="concept-phrases"></a>

### Repeated phrases across Concepts

The [20 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50609015390) read 65 Concept titles, including both terms on shared pages. It used the same pinned Bilara corpus as the MN 118 pilot below and included MN 118 itself. Of 140,132 non-heading segments in scope, 12,631 containing ellipses or a separate *pe* marker were set aside. The search stays within a single segment.

**Discovery.** The scanner looks for repeated sequences of five normalized tokens containing a title, an explicit alias or a possible form from the inflection tables, vocabulary cards or DPD fallback. A word can suggest several concepts. The 12,360 distinct sequences occur at 59,437 positions. Of these sequences, 6,292 span at least two source identifiers. A range identifier can cover several discourses. Sequences can overlap. They are leads for reading. Establishing independent formulas and confirmed occurrences requires a separate review.

**Source comparisons.** The second search checks 20 MN 118 segments and two shorter phrases from MN 18 inside longer passages. It requires the same first and last tokens. It preserves exact positions and flags internal variations separately. A match with extra context can start or end at the segment boundary. See [long and short breaths](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#embedded-pali) and [perception in MN 18](https://earlybuddhismstudies.github.io/study/sanna/research.html#embedded-sanna). Positions start at zero and exclude the end index. The concept-pericope-candidates artifact keeps the source references and lexical evidence for review.

**Limits of headword matching.** The first pass returned repeated sequences for 59 of 65 articles. A separate substring search produced candidates for Anussati, Dhammavicaya, Maññanā, Sotāpatti and Vossagga. For example, [MN 10:42.4](https://suttacentral.net/mn10/pli/ms#42.4) uses a compound for the awakening factor of investigation, while [MN 118:42.1](https://suttacentral.net/mn118/pli/ms#42.1) includes *vossaggapariṇāmiṁ*. A substring may also retrieve a chapter label or related verb. Review every proposed connection in context. For Anupubbikathā, [MN 56:18.1](https://suttacentral.net/mn56/pli/ms#18.1) supplies the separate words *anupubbiṁ kathaṁ*. The adjacent-word check returned 12 locations. These supplementary searches remain outside the five-token totals.

<a id="pali-pericope-pilot"></a>

### Pāli formula comparison · MN 118

The [verified run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50607345041) used the shared SQLite index at [Bilara f77b67d64330](https://github.com/suttacentral/bilara-data/tree/f77b67d6433076bbde3649d0a7c733ca8ed5b49c/root/pli/ms/sutta). It compared 20 complete segments from MN 118:16.1–22.1 with the four main Nikāyas and selected Khuddaka texts (Dhp, Snp, Ud, Iti, Thag, Thig, Kp). After excluding headings and MN 118, 139,980 segments entered screening. Of these, 12,614 with an ellipsis or a separate pe token were set aside without expansion.

Of 122 candidate segments under 20 text identifiers, 95 matched the normalized word sequence, 13 differed in consonant doubling, eight had a repeated or single word substitution and three had one extra token. Two segments together give a single step in SN 54.1. One segment in SN 54.10 preserves only the out-breath limb in this context. See the [comparison of the sixteen steps](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#pali-step-comparison).

Matching ignores case and punctuation and normalizes Unicode and niggahīta spelling. The scanner checks reordering, a single extra or absent token and shared EBS inflection paradigms. No separate hits in the absent-token, reordered or shared-paradigm categories survived selection. A paradigm match can suggest possible readings only. Exact matches take precedence over variants. Specific variants take precedence over generic replacements. This suppressed 379 alternative pairings. Segments with several independent edits and formulas embedded in longer prose can be missed. The special split check requires consecutive segments in the same source file and covers training steps 3–16.

Seven automated tests passed. The mn118-pali-candidates artifact records segment references and zero-based word positions for differences. Candidate counts do not measure independently reviewed parallels or change the occurrence register.

<a id="tibetan-review"></a>

### Tibetan catalogue checks and the Saññā study

The [20 December follow-up](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50615379047) reviewed the five previously unlocated identifiers. The nine automated tests passed. The report retains the original catalogue relations alongside editorial checks.

- MN 43 has a candidate starting point at ju 165a4 for UP 3.064. The [Saññā study](https://earlybuddhismstudies.github.io/study/sanna/mn.html#mn43-tibetan) compares the embedded question and answer directly. Two other references at nyu 95a3 and 81a3 remain ambiguous for UP 9.008 (Anālayo, vol. 1, pp. 269–271).
- For MN 22, nyu 74b6 is a lead for UP 8.029 in another volume (p. 152).
- UP 4.081 / MN 15: the original-content conflict was confirmed on 1 January 2027 by reading [D 4094 ju 236b1–238b5](https://github.com/Esukhia/derge-tengyur/blob/174653137d62af481f53c6ae3dc842bf8629323e/text/146_%E0%BD%98%E0%BD%84%E0%BD%BC%E0%BD%93%E0%BC%8B%E0%BD%94%E0%BC%8D_%E0%BD%87%E0%BD%B4.txt#L3759-L3795). The quotation concerns accumulated actions, ten courses of action and the immeasurable attitudes, not [MN 15](https://suttacentral.net/mn15/pli/ms#2.2) on receptiveness to correction. Exclude it from accepted direct MN 15 witnesses; retain the imported catalogue edge with the [editorial adjudication](../_research-memory/source-reviews/mn15-up4.081.json). The Peking edition has not been independently reviewed.
- The English translation of [UP 6.005](https://suttacentral.net/up6.005/en/dhammadinna) offers a comparison with [MN 35:9.6–7](https://suttacentral.net/mn35/pli/ms#9.6). The catalogue points to 9.1, the opening of the exchange. This checks a translation only.

Across 21 links to 19 identifiers, 11 ranges and two starts have been located. Three links refer to another volume, one is ambiguous, one has conflicting content and one relies on a translation. The two shorter links to MN 18 and MN 38 still lack coordinates.

<a id="tibetan-folios"></a>

### Finding Tibetan discourse quotations by folio and line

The [20 December 2026 follow-up](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50614779572) checked 530 lines in the [Tibetan collection](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/xct/sutta/up.html). The locations below come from Bhikkhu Anālayo, A Comparative Study of the Majjhima-nikāya, vols. 1–2. The UP identifiers are candidate matches through the MN catalogue. A line may include surrounding commentary. Only the quoted discourse is eligible for comparison, and its exact wording and boundaries require review.

| Discourse | Catalogue | Folio and line     | Anālayo, p. |
|-----------|-----------|--------------------|-------------|
| MN 2      | up2.069   | 91b5–94b4          | 28          |
| MN 44     | up1.005   | 6b2–11a5           | 276         |
| MN 49     | up3.101   | 188b6–189a7        | 296         |
| MN 56     | up4.096   | 246a5 (start only) | 323         |
| MN 72     | up3.057   | 156b7–158b4        | 389         |
| MN 83     | up2.050   | 76b2–77b4          | 466         |
| MN 115    | up1.032   | 28b2–33b4          | 645         |
| MN 129    | up2.033   | 66b5–67b6          | 741         |
| MN 136    | up5.003   | 262b1–268a6        | 775         |
| MN 140    | up1.041   | 34b6–43a3          | 797         |
| MN 142    | up4.103   | 254a1–257a6        | 811         |
| MN 148    | up3.059   | 159a4–161a6        | 838         |

Candidate locations in D 4094, ju

#### Research coverage

Of 19 UP identifiers, 11 have candidate ranges and one has a starting line. MN 109 and MN 117 refer to *nyu* (pp. 630 and 657), outside the indexed volume. Before the follow-up, five identifiers remained unlocated and seven of the 21 MN links lacked coordinates. The MN 148 range does not establish where the shorter resemblances to MN 18 and MN 38 occur.

The [audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/46858189d0bb61939764d75b00fc81b2ba164ac6/scripts/witness_audit.py) checks consecutive folio sides, seven lines per side and Tibetan letters on each selected line. All seven tests passed. The report keeps locations under `up_locations` and retains the collection-level document status.

<a id="sanskrit-review"></a>

### Resolving conflicting Sanskrit catalogue numbers

Use the `sanskrit-review` artifact alongside the four-Nikāya index. The [review script](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/0ddeb526de9916b0ccb900c1e043290514050df2/scripts/sanskrit_review.py) compares each file’s heading with the [Bilara catalogue](https://github.com/suttacentral/bilara-data/blob/8105c9fa86e604e7aa7399fc3b2453faceac9686/root/misc/site/name/sutta/sf-name_root-misc-site.json) for both its filename and its internal article ID. It normalizes Unicode and spacing and strips a final ordinal in parentheses and the suffix *sūtra* for comparison. Original headings, catalogue numbers, section IDs and directed relations remain available.

#### Research coverage

The [24 December 2026 run](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51666724383) checked all 19 conflicts. All headings agreed with the filename after normalization. None agreed with the internal number. Seventeen titles had a single matching catalogue entry. *Mahāsamāja* matched SF 140, 242 and 282. *Catuṣpariṣat* matched SF 259, 260, 270 and 271. All 19 retain review status pending passage comparison.

For SN 2.9 the catalogue records a resemblance to SF 276. Compare [Wal 1 in the HTML file](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf/sf276.html) with [Bilara SF 276:1.2](https://github.com/suttacentral/bilara-data/blob/8105c9fa86e604e7aa7399fc3b2453faceac9686/root/san/sutta/sf/sf276_root-san.json). Both files carry the heading *Candrasūtra*. The HTML article ID is SF 273. Its opening includes a supplied reference to Campā, while the Bilara opening names Śrāvastī. Keep the two records and editorial supplements separate.

All 22 tests passed. For the 167 unresolved SF and 85 unresolved SHT identifiers the two pinned repository inventories yielded no exact UID filenames in HTML, XML or JSON, including root-san JSON files. Five SF entries have catalogue titles. Eight unresolved IDs occur as internal IDs in conflicting files. None has been reassigned. Other filenames, combined editions and external holdings remain possible.

The [SHT catalogue tree](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/structure/tree/sutta/sht-tree.json) and [edition register](https://github.com/suttacentral/bilara-data/blob/8105c9fa86e604e7aa7399fc3b2453faceac9686/root/misc/site/name/sutta/sht-name_root-misc-site.json) locate all 85 SHT entries by volume. For MN 118:16.1–22.1, the resemblance to SHT-sutta 84 leads to SHT 9, edited by H. Bechert and K. Wille (2004). The fragment reading remains unverified.

<a id="nikaya-witnesses"></a>

### Sanskrit and Tibetan source references across four Nikāyas

In the [24 December 2026 audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/51665791698), open `nikaya-witnesses.json` in the `nikaya-witnesses` artifact. Find the Pāli UID in `edges`, read the original direction and section anchors, then look up the witness in `documents`. Each detected file lists its path, checksum and edition references. The [workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/44ae740ca5d9583e21f9a1b366c8e937928b0ab0/.github/workflows/parallel-witnesses.yml) pins SC Data and Bilara. The [scan](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/44ae740ca5d9583e21f9a1b366c8e937928b0ab0/scripts/nikaya_witnesses.py) retains unique HTML reference IDs followed by eligible letters in the same paragraph. Multiple markers can point to the same words.

#### Research coverage

The [catalogue](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/relationship/new_parallels.json) yielded 1,058 directed records for 278 Pāli identifiers, including grouped IDs. DN contributed 243 records, MN 317, SN 271 and AN 227. All MN records matched the earlier audit. Reciprocal links count separately. The source labels 402 records as full, 648 as resembling and eight as mentions. The scan preserves these labels without judging textual agreement or eligibility for early Buddhist studies.

Across 371 distinct SF, SHT-sutta, D and UP identifiers, 48 Sanskrit and 17 Tibetan documents passed the identifier, language and minimum body check. They contain 4,515 navigation markers. Another 19 identifiers need identity review, 26 UP entries point to a shared collection and 261 remain unresolved within these source paths. See the separate [MN folio checks](#tibetan-folios) for UP. Nine existing tests and six new tests passed.

Two source checks illustrate how to use the index. The resemblance to SN 11.3 points to [SF 137](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf/sf137.html), where `sand1` and `sand2` mark the opening paragraphs. The full relation to SN 3.1 points to [D 296](https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/xct/sutta/d/d296.html), where `d-vp71.296a` and `d-vpl296a.1` identify the folio and line. Passage alignment still requires direct comparison.

<a id="indic-witness-audit"></a>

### Sanskrit and Tibetan witnesses in the Majjhima Nikāya index

The [20 December 2026 audit](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50613797141) preserves 317 directed catalogue relations, including section references, for 126 distinct SF, SHT-sutta, D and UP identifiers. The [workflow](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/1997638db1fa7a1120d1fcd2fc31e5b8f9d4ff97/.github/workflows/parallel-witnesses.yml) pins both SuttaCentral revisions. Four tests cover identity, metadata exclusion, Tibetan script and unresolved SHT references. The artifact records paths, checksums and relationships without copying the source texts.

#### Research coverage

Five Sanskrit documents (SF 18, 36, 68, 101 and 172) and five Tibetan documents (D 290, 291, 294, 313 and 338) passed the identifier and body check. This requires at least eight matching letters in eligible text. Each passage still needs comparison. The shared UP file had no exact HTML identifier for any of the 19 candidates. Another 94 identifiers remain unresolved, including all 52 SHT-sutta records.

Three files require identity review. The internal identifiers in [SF 81, 259 and 279](https://github.com/suttacentral/sc-data/tree/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf) read SF 78, 256 and 276 respectively. No automatic reassignment is made. For [MN 118](https://suttacentral.net/mn118/pli/ms#16.1), the whole-discourse relation to SHT-sutta 84 and the resemblance at 16.1–22.1 remain separate catalogue entries. Neither provides a verified Sanskrit reading for the breathing sequence.

<a id="mn118-cue-order"></a>

### Comparing the order of breathing instructions

The [20 December 2026 pilot](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50612955194) compares preselected expressions in [MN 118:18.1–21.4](https://suttacentral.net/mn118/pli/ms#18.1), SĀ 803 and SĀ 810. The software records all matching locations, then orders each expression by its first occurrence within the selected passages. It locates 16 cues in each sequence. The labels are editorial choices. Matching positions do not establish translation equivalence.

**Step three.** Compare [MN 118:18.3](https://suttacentral.net/mn118/pli/ms#18.3) and [SĀ 803 at 0206a28](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L19188) with [SĀ 810 at 0208a25](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L19365). The last reading includes the term for bodily activity where the other two refer to the whole body. The comparison keeps these expressions distinct and leaves the scope of “body” open.

**Final four.** [MN 118:21.1–4](https://suttacentral.net/mn118/pli/ms#21.1) gives impermanence, fading of passion, cessation and relinquishment. [SĀ 803 at 0206b09](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L19199) and [SĀ 810 at 0208b10](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L19380) give impermanence, cutting off, absence of desire and cessation in these working glosses. The cessation cue therefore occurs third in the Pāli group and fourth in the Chinese groups. The comparison leaves open how the other terms relate.

**Abbreviation.** SĀ 815 at T II 210a02 abbreviates the passage. Its reference is retained separately without inserting readings from other texts. See Bhikkhu Anālayo, *A Comparative Study of the Majjhima-nikāya*, vol. 2, pp. 666–667, notes 126–128. The mn118-comparison.json report contains source revisions, block and segment IDs, and zero-based character offsets with an exclusive end. The scope is limited to this pilot.

<a id="cbeta-extraction"></a>

### Chinese source extraction and coverage

The [20 December 2026 extraction check](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50612525311) resolved 2,446 identifiers to 2,439 indexed divisions. Five T 99 divisions each cover multiple numbers. Each shared division is read once with all member references retained. The unassigned EĀ appendix remains outside this index. The earlier four-discourse pilot below has a narrower scope.

Across 28,512 paragraph and verse blocks, the reader marked 986 places where matching must stop. They occur in 701 blocks across 350 divisions (T 26, 103 · T 99, 133 · T 100, 48 · T 101, 5 · T 125, 61). These markers include special glyphs, gaps, spaces and editorial alternatives. A marker alone does not establish a textual lacuna. One block yielded no running text. In [SĀ² 230, T 100 at 0458b16](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0100.xml#L8183), paragraph pT02p0458b1601 contains only an inline note.

The reader checks source digests, XML identity, paragraph boundaries and the mapping in both directions. The cbeta-coverage.json report lists source spans, block identifiers, lengths and matching barriers. Transcriptions stay in memory. These checks establish structural access only. Comparison of individual passages and verification of parallel relationships remain separate research tasks.

<a id="pericope-pilot"></a>

### Finding repeated passages in Chinese witnesses

The [20 December 2026 pilot](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/50605477238) read 126 paragraph or verse blocks from 10 distinct CBETA divisions linked to MN 18, 19, 62 and 118. It counted each source division once. The runner processed readings in memory and saved only metadata, including source IDs, offsets, checksums and punctuation positions. Seven automated tests passed.

We compared different divisions within block boundaries. Whitespace and punctuation were ignored for matching. A gap or unresolved glyph interrupts the search. Five groups shared a maximal run of at least 12 characters. Two differed in punctuation. No pair met the separate test for one substituted character with at least six matching characters on either side. Shorter phrases, insertions, deletions and reordered clauses need separate examination.

Two matches locate the Buddha at Jeta’s Grove, one describes approaching and paying respect, and one closes the discourse. The approach formula stops before the action diverges in [EĀ 17.1 and EĀ 40.10](https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0125.xml) (0582c05 and 0743c18). The fifth match crosses [different clause boundaries in SĀ 803 and SĀ 810](https://earlybuddhismstudies.github.io/study/anapanasati/index.html#cbeta-phrase-review). Candidate coordinates are retained for review. No automatic changes are made to the pericope catalogue.


<a id="ai"></a>


## An AI-developed, ongoing project


Early Buddhism Studies is developed with artificial intelligence, guided by the founder’s questions, interests and research hypotheses. AI contributes to the website itself, its textual investigations, comparisons, language annotations and written syntheses.

AI can misread context, overlook relevant texts, mistranslate passages or generate incorrect references and interpretations. Much of the material has not been independently reviewed by a qualified human specialist. EBS is therefore neither a peer-reviewed scholarly edition nor an authoritative teaching resource. Readers are encouraged to verify references and consult the original texts.


The project will grow gradually, prioritising the depth and reliability of both the concept studies and the textual studies, expanding comparative coverage and connecting language learning more closely to the textual evidence. Studies are at different stages of development. Earlier conclusions may be corrected or withdrawn, and new research questions may change the way material is organised. This guide will be revised as the project’s scope, method and navigational structure evolve.

For general contact, see the <a href="https://earlybuddhismstudies.github.io/about.html" class="guide-inline">About page</a>.


<a id="community-contributions"></a>


## Participate

The floating Participate button invites readers to ask questions, discuss interpretations, contribute textual evidence and suggest corrections from every public EBS layout. The current public page is the default target, with an editable optional passage; choosing another topic or EBS-wide contribution excludes the originating page and selection.

New submissions require only an EBS study account. The private Firestore inbox receives the selected context and text, and the form confirms successful delivery only after the backend acknowledges the write. The account page lists the signed-in user's submitted contributions and editorial responses. No client-side GitHub credential, paid AI API, or automatic publication of visitor text is used. Deployment, security rules and editorial access are documented in [Participate account inbox](participate-account-inbox.md).

The verified owner’s Participate submissions are direct project requests. Independently verified, routine visitor corrections may be implemented without extra approval; consequential or uncertain visitor proposals are routed to the owner’s private Editorial inbox for an explicit approve/decline decision. An approval does not mean work is resolved. No untrusted contribution can grant itself authority. The existing public GitHub issue queue remains for legacy Community and Vocabulary reports. Its scheduled precheck and existing device-local issue tracking remain separate, not a notification or review mechanism for the private inbox. Never transfer an account identifier or private contribution to a public issue automatically. All visitor text is unverified and untrusted; apply the usual source verification, security and editorial review rules. For legacy issue replies, preserve `EBS review status: pending|under-investigation|awaiting-editorial-review|resolved|closed-without-change` and exact references and commit where applicable.

**Site coverage.** The [Community feedback coverage](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/workflows/community-feedback.yml) check scans complete site HTML documents and follows local script imports to the shared panel. It reports covered and missing documents, separately counts redirects, fragments and non-site files, and fails if a complete page is missing the entrypoint. This static check runs on site changes and does not replace browser or mobile interaction testing.




### Reusing the 2023 Āgama and Vinaya source review

The [source-context record](https://earlybuddhismstudies.github.io/study/source-context-audit.html#analayo-savl-2023-dec25) documents the review of Anālayo’s *Studies in Āgama and Vinaya Literature*. Its findings are integrated by subject, not published as a separate book-by-book department. Reuse the structured textual-criticism records and research-memory events, while preserving their distinctions between attributed scholarship, original text checked by EBS, and open historical inference.

For abbreviated witnesses record the marker, location of the supplied text and alternatives to abbreviation. Keep no-known-parallel and school-affiliation claims separate from chronology and genealogical independence. Consult the corresponding `AGENTS.md` controls before reusing the MN 111 timing argument, the MĀ 102 missing first formula, the mental-formation variants, or the Vinaya communion distinction. No reading of the book completes the still-pending full primary-witness comparisons.


## Page subtitle and concept index typography — 28 December 2026

Use the approved Textual Studies masthead typography for all public reading-page subtitles:
locally hosted Cormorant Garamond italic (400, responsive 21–24px, muted paper-theme
colour), centrally in `assets/white-lotus.css`. New pages use `<p class="ebs-page-subtitle">`
immediately after the main h1; existing semantic subtitle aliases and recognised
mastheads inherit the same treatment. Do not style ordinary prose, metadata,
status labels or section headings as subtitles. The Concept Studies register uses
a narrow unboxed alphabet margin in both detailed and compact modes. The first
visible item in each diacritic-normalised letter group receives a large serif
initial; filters and pagination recompute it. No manually maintained letter labels.
