# Word-form search in the four Nikāyas

The reader combines the existing MN index with DN, SN and AN. The source
is the [SuttaCentral Bilara published Pāli](https://github.com/suttacentral/bilara-data/tree/published/root/pli/ms/sutta)
with [Bhikkhu Sujato’s English titles and translations](https://github.com/suttacentral/bilara-data/tree/published/translation/en/sujato/sutta).
Source texts are CC0. The search indexes the Mahāsaṅgīti edition as
supplied, without expanding abbreviated repetitions.

| Collection | Source files | Grouped files | Numbered segments with words | Word occurrences |
|---|---:|---:|---:|---:|
| DN | 34 | 0 | 16,326 | 143,278 |
| MN | 152 | 0 | 26,890 | 246,391 |
| SN | 1,819 | 134 | 38,007 | 261,383 |
| AN | 1,408 | 95 | 37,211 | 298,760 |

The combined index contains 53,093 normalized spellings and 949,812
occurrences. Files are not a count of individual discourses. AN 4.106
contains only parentheses in its body and adds no words. Initial metadata
segments (:0.*) and the abbreviation pe are excluded. In-text subheadings
and colophons are retained. The search treats ṁ and ṃ alike and ignores
case. It does not infer a lemma or transfer learning credit.

Open a range to see its source segment IDs. For example, searching
[SN 45.144](https://suttacentral.net/sn45.144/pli/ms) resolves the file
SN 45.141–145. Where a single segment covers a range, the reader retains
the collective ID instead of inventing separate attestations.
The catalog and one of 64 supplemental shards are fetched on demand
alongside one MN shard. Only expanding a result loads the full source.

Run with a local checkout of the published branch.

```sh
node scripts/build-mn-forms.mjs /path/to/bilara-data
node scripts/build-nikaya-forms.mjs /path/to/bilara-data
node scripts/test-mn-forms.mjs /path/to/bilara-data
node scripts/test-nikaya-forms.mjs /path/to/bilara-data
```
