# Observed Pāli forms

This reverse index connects the [four Nikāya spelling counts](nikaya-form-index.md)
with the existing EBS vocabulary and inflection tables. Open the
[viharati entry](https://earlybuddhismstudies.github.io/pali/study/?word=viharati#words)
and expand **Forms of viharati in the Nikāyas**. The spelling *viharanti*
occurs 45 times in DN, 94 in MN, 126 in SN and 126 in AN. The form exercise
uses the existing present third-person plural record for card 16.

## Coverage of the current data

| Match to the frequency deck | Spellings | Occurrences |
|---|---:|---:|
| One candidate | 17,518 | 799,554 |
| Multiple candidates | 238 | 41,436 |
| No matching card | 35,337 | 108,822 |
| Total | 53,093 | 949,812 |

Of 6,000 cards, 5,994 have a spelling in the corpus and 4,407 have more
than one. Of 17,756 matched spellings, 3,429 also match inflection tables,
representing 6,627 distinct course slots. Even a single candidate is not
proof of the sense or the grammatical role in a given passage. Counts
include all uses of each spelling. Adding totals across cards would double
count ambiguous matches. Looking up a form does not establish mastery.

The course merges source tables with the same rank and tag, retaining
all spellings and the existing skill key. Of 14,829 distinct rank/tag
pairs, 873 had repeated entries. The index is fetched by groups of 500
headwords only when a panel opens. Counts are stored in DN, MN, SN, AN order.

Run from the repository root after changing either the frequency deck,
the inflection tables or the four Nikāya indexes.

```sh
node scripts/build-observed-forms.mjs
node scripts/test-observed-forms.mjs
```

See the [data licence](../assets/observed-forms/DATA-LICENSE.txt).
