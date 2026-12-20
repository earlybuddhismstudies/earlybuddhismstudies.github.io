# Majjhima Nikāya form search

The spelling index covers the 152 [Mahāsaṅgīti Pāli discourses](https://suttacentral.net/mn)
from the [published Bilara data](https://github.com/suttacentral/bilara-data/tree/published/root/pli/ms/sutta/mn).
English titles and the optional translations are by Bhikkhu Sujato.
The data is CC0. The reader retrieves the current passage only when the
discourse is expanded. The spelling index does not establish a lemma,
a contextual interpretation or learner mastery.

This build uses 26,890 numbered segments, 246,391 word occurrences and
21,503 normalized spellings. Headings and the omission marker pe are
excluded. Final sequence labels remain where present in numbered text.
Token boundaries follow the reader, including joined forms. Search ignores
case, normalizes NFC and treats ṁ and ṃ alike. Each index entry stores
alternating discourse numbers and counts. Lookups load one of 16 shards
and the short catalog. Exact word positions are resolved against the
loaded passage, avoiding stale offsets if the source changes.

Run from the repository root with a local published Bilara checkout.

```sh
node scripts/build-mn-forms.mjs /path/to/bilara-data
node scripts/test-mn-forms.mjs /path/to/bilara-data
```

The test also runs without an argument for index integrity alone.
