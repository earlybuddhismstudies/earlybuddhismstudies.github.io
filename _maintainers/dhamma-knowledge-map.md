# The Dhamma Knowledge Map — development checkpoint

The roadmap proposed an interactive network of concepts, definitions, textual evidence and documented relationships. The first increment is a visitor-facing exploration tool: `/dhamma-knowledge-map.html`. It reuses existing Concept Studies, Textual Studies and thematic research rather than duplicating their source registers or replacing the evolving Path to Liberation.

## Data and review

- `assets/dhamma-knowledge-map.json` is the small, versioned editorial projection. Stable concept IDs use existing Concept Study slugs. Every concept has a definition summary, representative references and links to the full article and definition catalogue.
- Relationships have a stable ID, two endpoints, an explicit type, a statement, a qualification and one or more source records. Types distinguish explicit conditional formulation, condensed relation (intervening details omitted), reciprocal relation and textual continuation (not necessarily causation). A formulation lists only an ordered path explicitly supported by the linked source; a reciprocal link is not a timeline.
- Source records preserve direct primary-text locators and local study/context links. Where a passage is included, reuse an already checked EBS rendering with its original and attribution. Do not copy external translations or invent missing witnesses.
- Initial cluster: AN 10.2/MĀ 43, DN 2, AN 6.10/SĀ 931/SĀ² 156, DN 4/DĀ 22, and the DN 13 continuation contrasted with DN 2. Source and limitation text is projected from the existing EBS studies consulted 28 December 2026; this is not a new independent full-text review.
- This editorial graph is distinct from the Research Propagation Engine's computed mention/citation graph. A mention, shared reference, hyperlink or candidate impact is not a doctrinal relation. Use the existing engine to find candidate additions and source-dependency changes, but never promote candidate edges automatically. Update this projection after reviewing changed findings and their supporting passages.
- `python3 scripts/check_dhamma_knowledge_map.py` validates IDs, relationship/source links, definition anchors and source-backed route paths. It is a mechanical check, not a scholarly review.
- The implementation is static, local, no external AI/API or recurring schedule.

## Next increments

1. Strengthen source-level granularity: add individually reviewed evidence records for alternative formulations, including exact passage IDs and source-context/parallel limitations; make definitions individually selectable.
2. Expand around right view, skillful/unskillful intention, right effort, mindfulness, the awakening factors and dependent arising. Keep the conditions and direction of each selected formulation intact; do not make a single linear “canonical” path.
3. Link from relevant Concept Studies to their focused map URL (`?concept=slug`), and integrate deterministic candidate/update reports with the existing research propagation pipeline. Preserve source evidence and separate interpretations from explicit text.
4. Expand search and evidence filters as the number of mapped concepts grows. A small contextual graph should remain readable on mobile and keyboard accessible.
