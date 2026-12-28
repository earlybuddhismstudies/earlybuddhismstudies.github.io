# The Dhamma Knowledge Map — development checkpoint

The roadmap proposed an interactive network of concepts, definitions, textual evidence and documented relationships. The first increment is a visitor-facing exploration tool: `/dhamma-knowledge-map.html`. It reuses existing Concept Studies, Textual Studies and thematic research rather than duplicating their source registers or replacing the evolving Path to Liberation.

## Data and review

- `assets/dhamma-knowledge-map.json` is the small, versioned editorial projection. Stable concept IDs use existing Concept Study slugs. Every concept has a definition summary, representative references and links to the full article and definition catalogue.
- Relationships have a stable ID, two endpoints, an explicit type, a statement, a qualification and one or more source records. Types distinguish explicit conditional formulation, condensed relation (intervening details omitted), reciprocal relation and textual continuation (not necessarily causation). A formulation may specify an ordered path explicitly supported by its source, or a connected network (`kind: network`, explicit `edges` list) where no temporal ordering is asserted. Reciprocal purification, practice, discernment, path support and definition have distinct relation types; none is silently converted to causation. The selected formulation filters to its own edge IDs.
- Source records preserve direct primary-text locators and local study/context links. Where a passage is included, reuse an already checked EBS rendering with its original and attribution. Do not copy external translations or invent missing witnesses.
- Initial cluster: AN 10.2/MĀ 43, DN 2, AN 6.10/SĀ 931/SĀ² 156, DN 4/DĀ 22, and the DN 13 continuation contrasted with DN 2. Source and limitation text is projected from the existing EBS studies consulted 28 December 2026; this is not a new independent full-text review.
- This editorial graph is distinct from the Research Propagation Engine's computed mention/citation graph. A mention, shared reference, hyperlink or candidate impact is not a doctrinal relation. Use the existing engine to find candidate additions and source-dependency changes, but never promote candidate edges automatically. Update this projection after reviewing changed findings and their supporting passages.
- `python3 scripts/check_dhamma_knowledge_map.py` validates IDs, relationship/source links, definition anchors and source-backed route paths. It is a mechanical check, not a scholarly review.
- The implementation is static, local, no external AI/API or recurring schedule.

## Second increment — ethical direction and awakening factors

- 21 concepts, 26 relationships and 12 source-specific views. Includes the four tasks of right effort (SN 45.8/AN 4.13), discerning the skillful/unskillful (MN 9), redirection (MN 20/MĀ 101), beneficial thinking and settling (MN 19/MĀ 102), three of the seven supports (MN 117/MĀ 189/SN 45.28), the four-jhāna definition of right collectedness (SN 45.8/MĀ 189), and the seven awakening factors (MN 118; related SN 46.3 and SĀ 810 sequence).
- Reused the current EBS Textual and Concept Studies; the map does not assert a fresh independent primary-text or parallel collation. Some concepts remain partial in EBS. In particular SĀ 810 is not presented as a whole-discourse parallel to MN 118; the remaining four MN 117 supports are named but not yet mapped individually.
- Added branch/network validation and browser regression coverage; preserve the distinction between practice directed at abandonment and causation.

## Next increments

1. Strengthen source-level granularity: add individually reviewed evidence records for alternative formulations, including exact passage IDs and source-context/parallel limitations; make definitions individually selectable.
2. Expand the remaining path supports, skillful/unskillful intentions, adaptive awakening-factor relations, and dependent arising. Keep the conditions and direction of each selected formulation intact; do not make a single linear “canonical” path.
3. Link from relevant Concept Studies to their focused map URL (`?concept=slug`), and integrate deterministic candidate/update reports with the existing research propagation pipeline. Preserve source evidence and separate interpretations from explicit text.
4. Expand search and evidence filters as the number of mapped concepts grows. A small contextual graph should remain readable on mobile and keyboard accessible.
