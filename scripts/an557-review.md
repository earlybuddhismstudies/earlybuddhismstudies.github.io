# AN 5.57 guided reading

The first editorial pass now covers [all of AN 5.57](https://suttacentral.net/an5.57/pli/ms)
and [Bhikkhu Sujato’s translation](https://suttacentral.net/an5.57/en/sujato).
The 75 source segments form 74 reading units because the existing lesson
combines 1.8 and 1.9. The 778 Pāli token occurrences include the closing
ordinal at 16.5. This is a working analysis pending independent linguistic review.

## Practice coverage

The guided set contains 350 distinct skills. The 101 frequency cards,
43 contextual meanings, four contextual word parts, 11 inflection items,
167 grammar items and 24 sentence reconstructions use the existing course
record. There are 46 skills in common with MN 19, including 34 frequency
cards. The five occurrences of *maggo sañjāyati* in 7.3, 8.2, 9.2, 10.2
and 11.3 share the same two vocabulary cards. In 14.1 *viharanto* leads
to *viharati*. Studying this text gives no credit for *gacchati*.

## Translation and review

The English sometimes compresses or reorders clauses. Compare 6.5–6.7,
11.1–11.2 and 14.3–15.1 across adjacent lines. Unmatched spans remain
empty. The verse lines are available for reading without scored translation
or reconstruction. The analyses of dhammā (12.3), patirūpassa (13.3),
abhibhosmi (15.1), daṭṭhu (15.2) and anivatti (16.3) need further review
and are excluded from scored grammar. The reading of mattā in 2.2, 3.2 and
4.2 is kept apart from the deck entry for measure or amount.

Run `node scripts/test-an557-guided.mjs` with optional paths to the Bilara
Pāli and English JSON files and `node scripts/test-an557-shared.mjs`.
The checks compare all units with source segments and test token coverage,
alignment bounds, shared IDs and assessment exclusions. Desktop and mobile
viewport tests (1440 and 390 CSS pixels) covered phrase selection in all
five path passages, the final ordinal, a shifted verse and the untranslated
6.7. They do not independently verify every English gloss or analysis.
