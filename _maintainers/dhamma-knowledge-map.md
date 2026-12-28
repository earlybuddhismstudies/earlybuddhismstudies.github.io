# The Dhamma Knowledge Map — development checkpoint

The roadmap proposed an interactive network of concepts, definitions, textual evidence and documented relationships. The first increment is a visitor-facing exploration tool: `/dhamma-knowledge-map.html`. It reuses existing Concept Studies, Textual Studies and thematic research rather than duplicating their source registers or replacing the evolving Path to Liberation.

## Data and review

- `assets/dhamma-knowledge-map.json` is the small, versioned editorial projection. Stable concept IDs use existing Concept Study slugs. Every concept has a definition summary and representative references. Dedicated Concept Studies link to their definition catalogues; where none exists, a clearly labelled source-based map entry links to related EBS research and the exact original definition passage.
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

## Third increment — dependent arising, cessation and intentional action

- 39 concepts, 65 relationships, 24 source-specific views. Twelvefold arising and cessation are separate routes with distinct relation types; the latter names cessation of each condition and is not the reverse of the former. SN 12.44 traces the sense-contact formulation, including cessation from craving, and SN 12.67 preserves mutual dependence of consciousness and name-and-form.
- AN 6.63 identifies intention as kamma, with contact as origin; AN 3.76 gives the field, seed and moisture network; SN 12.38 includes the countercase of underlying tendencies without present intention; SN 36.21 explicitly rejects attributing every feeling to past deeds. SN 56.11 and SN 38.1 connect the existing mapped path factors with cessation and Nibbāna; SN 12.68 distinguishes seeing cessation of existence from completed arahantship.
- Reused EBS Concept and Textual Studies and directly consulted the precise original Pāli files pinned in EBS's primary-sources registry (Bilara revision f77b67d6433076bbde3649d0a7c733ca8ed5b49c): SN 12.1, 12.2, 12.38, 12.44, 12.67, 12.68, 36.21, 38.1, 56.11; AN 3.76 and 6.63. Archive was not locally materialized; exact pinned source retrieval used instead of external search. No new independent comparison of all parallels. Source-only map entries are not full Concept Studies.
- Added relation kinds for conditional cessation, cessation description and path membership, with separate validation for cessation routes and evidence tests. No new corpus engine or scheduled job.

## Fourth increment — the continuation toward liberation

- 47 concepts, 78 relationships, 30 source-specific views. AN 10.2 combines disenchantment and dispassion in one refrain; AN 11.2 separates them. MĀ 43 additionally distinguishes release from knowing release. The combined entry preserves the textual formulation rather than treating the terms as synonyms. SN 12.23 traces a distinct 23-node sequence through suffering, confidence, gladness, collectedness, disenchantment, dispassion, liberation and knowledge of exhaustion; SN 22.5 and SN 22.59 contextualize knowing and seeing in relation to the five aggregates.
- Reused the existing EBS AN 10.2 Textual Study and Concept Studies; checked the exact original passages in AN 10.1, 10.2, 11.1, 11.2, SN 12.23, 22.5 and 22.59 (Bilara revision f77b67d6433076bbde3649d0a7c733ca8ed5b49c) and MĀ 43 (EBS registry's legacy sc-data revision 9bb38e61575182ffecc36158a3a49655cdc4a6c5; T I 485b22–485c18). This is not a new independent full collation of every parallel. SN 22.5 is related understanding-as-it-is wording, not the exact same Pāli compound. Source-only entries are not full Concept Studies.
- Added regression checks for the different formulations, exact evidence, and long-route viewport fit.

## Next increments

1. Strengthen source-level granularity: add individually reviewed evidence records for alternative formulations, including exact passage IDs and source-context/parallel limitations; make definitions individually selectable.
2. Expand the remaining path supports, skillful/unskillful intentions, adaptive awakening-factor relations, and the remaining liberation-path variants. Expand the dependent-arising alternatives and source-level comparisons. Keep the conditions and direction of each selected formulation intact; do not make a single linear “canonical” path.
3. Link from relevant Concept Studies to their focused map URL (`?concept=slug`), and integrate deterministic candidate/update reports with the existing research propagation pipeline. Preserve source evidence and separate interpretations from explicit text.
4. Expand search and evidence filters as the number of mapped concepts grows. A small contextual graph should remain readable on mobile and keyboard accessible.
