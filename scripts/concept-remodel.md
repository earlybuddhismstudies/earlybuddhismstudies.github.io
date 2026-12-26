# Remodeling an existing Concept Study

This workflow rearranges reviewed material in an existing Concept Study without model or network calls. It extends the existing template and page-creation tools. The shared magazine assets still own presentation; the research memory, task packets and source-context tools still own research preparation.

Every concept being worked on must also satisfy the latest approved [encyclopedic reader standard](concept-remodel/longform-article-template.md), under the standing instruction of 26 December 2026. Check and update the reader's pedagogical composition during the same task. This renderer is a preservation and arrangement tool; successful rendering alone does not establish textbook compliance. Its technical exclusions and source-preservation checks remain in force.

Use the tools for different kinds of work:

| Work | Existing owner |
| --- | --- |
| Change shared appearance or resource versions | `template_sync.py` and the shared presentation assets |
| Create a new study | `page_factory.py` and `_page_requests/` |
| Rearrange an existing concept's reviewed passages into reading chapters | `concept_remodel.py` and `_concept_remodels/` |
| Interpret sources, supply a missing definition catalogue, resolve contradictory witnesses | The established research workflow and an actual editorial review |

The new-page factory continues to refuse existing-page adoption or overwrite. A remodeling request does not complete outstanding canonical research or migrate a legacy concept into the definitions programme.

## Supported scope

The target must already exist, be tracked in a real checkout and be indexed by `concepts.html` as `study/<slug>/index.html`. The approved Ānāpānasati pilot is excluded. The renderer accepts one unambiguous content root:

- An `article` directly inside `.reader-article-source`.
- A `.ts-section` directly inside `main.text-studies-shell`.
- An `article` directly inside `.article-flow`.

Unsupported or ambiguous structures are reported as blockers. The first release also stops if the page already contains the generated `reader-research` or `reader-research-materials` wrappers. A later substantial restructuring of an already remodeled page requires a deliberate editorial change or an explicitly implemented and tested wrapper-reuse extension. An already-applied request always remains a no-op, preserving later page edits.

Use a bounded batch of at most 30 preview pages for the shared browser driver. Keep the existing research section order: Overview; Lexical Analysis; Unique Formulations; Complete Occurrence Register; Comparative Studies; Research Findings; Research Coverage; Related Concepts. Subject chapters may appear between these sections, but the original research headings and their order must survive.

## Prepare one draft request

Create `_concept_remodels/<request-id>.json`. A distinct request ID records one reviewed arrangement. The checked-in Pīti draft is the first concrete example.

```json
{
  "schema_version": 1,
  "id": "example-magazine-v1",
  "page": "study/example/index.html",
  "source_sha256": "<normalized-source-sha256>",
  "publication": "draft",
  "mode": "reorganize",
  "front": [{"id": "concept-overview"}],
  "chapters": [
    {
      "id": "example-reader-first-topic",
      "blocks": [{"heading_id": "existing-topic", "within": "research-findings"}]
    }
  ],
  "back": [{"id": "related-concepts"}]
}
```

Replace the example paths and identifiers with actual observed source structure. Never guess a selector. Compute the source fingerprint with the same helper used by planning:

```python
from pathlib import Path
import sys
sys.path.insert(0, 'scripts')
from concept_remodel import source_digest

path = 'study/example/index.html'
print(source_digest(Path(path).read_text(encoding='utf-8'), path))
```

`source_digest()` excludes only the recognized template-managed asset and metadata tags through `template_sync.preserved_html`. A normal template-version update therefore does not invalidate editorial inputs. Any other source change requires a fresh review. Exact full-file hashes independently protect publication against concurrent edits.

### Selecting complete existing blocks

`front` and `back` accept whole nodes identified by an existing `id`. A chapter accepts existing heading blocks:

- `heading_id`: an existing unique heading ID, optionally checked against its direct `within` parent.
- `heading_text` plus `within`: exact unique visible heading text inside the specified direct parent.
- Optional `until_id`, `until_heading_text` or `until_summary_text`: one explicit direct-sibling boundary, excluded from the selected block.

Without a boundary, a heading block ends at the next direct sibling heading of equal or higher rank. A details-summary boundary refers to the exact summary of a direct sibling disclosure. Do not select only part of a quotation, figure, research-coverage statement, disclosure or control. Ambiguous boundaries, overlapping selections and unbalanced markup stop the plan.

The renderer copies exact source spans. The first heading in each chapter is promoted from `h3` to `h2`, retaining its text, attributes and existing ID. The new outer section has a separate ID and a `data-concept-remodel-chapter` marker. Existing blocks keep their internal order and markup. Every unselected byte remains in the source-reference section. Related Concepts can remain after that section to preserve the established research heading order.

The output contains the requested front sections, reading chapters, **Sources and research records**, and the requested back sections. The reference material is a disclosure with stable `reader-research` and `reader-research-materials` anchors. Existing shared navigation opens disclosures for old fragment links. The original source register and research status stay available.

### Optional reviewed additions

Use `mode: "compose"` only for separately source-reviewed additions. A block can then specify a request-local `.fragment` file under `_concept_remodels/<request-id>/`. The existing `page_factory.Fragment` validator checks safe article markup. A fragment that starts a chapter must begin with `h3`.

This mode is additive. It does not remove or replace existing claims, quotations, source records or research status. It requires the presentation checks below plus actual `sources`, `full-context` and `parallel-status` review, with explicit `approval.primary_sources` HTTPS URLs cited by the fragments. Machine validation of those fields does not perform the underlying scholarship.

## Preview and review

Run from a complete repository checkout, keeping every report outside it:

```bash
python3 scripts/concept_remodel.py plan --report-dir /tmp/ebs-concept-remodel/plan
python3 scripts/concept_remodel.py digest --report-dir /tmp/ebs-concept-remodel/digest
```

Start with `summary.md`. Consult the relevant request row in `report.json`, its preservation counts and `changes.patch`. Draft pages appear at their canonical relative paths under the external `previews/` directory. They are never added to public directories or search indexes. A draft can have readiness requirements without being structurally blocked; it still cannot be applied.

The input hash covers the recipe, normalized source pin and any added fragment hashes. Publication status and the approval record are excluded, so completing a real review does not itself change the reviewed inputs. The derived global source-search index is not part of this editorial digest.

Before readiness, inspect the complete selected blocks and their new context. Check preserved qualifications, attribution, local links and source destinations. Inspect actual desktop and mobile screenshots and the shared opening artwork, line lengths, chapter hierarchy and disclosures. The shared CI browser driver can overlay the exact previews on repository assets without putting drafts in the public site:

```bash
node scripts/test_page_factory_browser.mjs "$PWD" \
  /tmp/ebs-concept-remodel/plan/previews /path/to/chrome \
  /tmp/ebs-concept-remodel/browser --concept-remodel
```

The browser run covers 390, 1280 and 1920 CSS pixels, original IDs, generated contents, opening-art placement, dotted prose links, old research anchors, Focus mode and illustration layout. Its screenshots still need visual inspection. Passing geometry checks is not an aesthetic or scholarly certification.

Record the actual completed review in `_maintainers/reviews/`. For a rearrangement, change publication to `ready` only with these exact checks and the observed input digest:

```json
"approval": {
  "input_sha256": "<reviewed-input-sha256>",
  "reviewed": "YYYY-MM-DD",
  "reference": "_maintainers/reviews/example-magazine-v1.md",
  "checks": ["anchors", "arrangement", "citations", "desktop-mobile", "preservation"]
}
```

Use an existing same-repository record or a public HTTPS review URL. Do not fabricate a review or request permission again for ordinary work already authorized by the user. An arrangement review confirms preservation and reading context; it does not refresh the original canonical verification date or certify completeness.

## Apply, repeat and publish

```bash
python3 scripts/concept_remodel.py apply --report-dir /tmp/ebs-concept-remodel/applied
python3 scripts/concept_remodel.py verify --report-dir /tmp/ebs-concept-remodel/replayed
```

Only ready requests with the exact source pin and recorded review can change files. Any batch error blocks all writes. Before applying, the engine rechecks the input snapshot and reproduces the plan. It writes the pages and immutable applied-request receipts, and regenerates source search through the existing `page_factory.source_index()` and `build-search-references.py` code. Use a full checkout: a partial materialization is suitable for draft inspection, never for publishing the global search index.

The checked-in receipt registry is `scripts/concept-remodel/applied.json`. Repeating an unchanged applied request preserves the page, including later editorial changes. Changing that applied request's identity or approval record is an error. Preserve its receipt and create a separately reviewed revision when a supported further change is needed. A receipt records what was applied; it does not lock the article against normal editorial improvements.

The **Existing concept remodeling** workflow runs a read-only audit first. It exercises preservation and publication tests, renders drafts, applies ready requests only in its temporary checkout, checks repeated application and the existing research structures, and runs relevant browser checks. Reports, diffs and screenshots are retained as bounded workflow artifacts for seven days.

A separate main-only writer can then reproduce the exact audited plan on the same current revision. `concept_remodel_publish.py` requires an empty staging index, tracked unchanged inputs, exact before/after hashes and no unexpected dirty, new or ignored files. Its allowlist is limited to the reported existing indexed concept pages, the applied-request registry and the derived source-search index. It stages only that patch; it cannot change requests, scripts, workflows or other articles. The workflow uses an ordinary fast-forward push and stops if main has advanced.

After the bot commit, the workflow independently requests the existing Pages build and a fresh Concept quality audit through the established helpers. Verify their actual revisions and outcomes separately. A request receipt is not a successful deployment or a completed research run.

## What remains editorial work

Software handles repeated copying, preservation checks, preview rendering, source-search regeneration and guarded publication. An editor still chooses meaningful chapter groupings, inspects the result and resolves content that has not yet been researched or written. Use the existing research memory and scoped task packets for that work. Do not rerun an entire corpus or rebuild research preparation merely because the page arrangement changes.

No model calls occur in this workflow. Its reports describe exact files, blocks and checks; they do not measure account usage or claim a percentage reduction in AI resources.
