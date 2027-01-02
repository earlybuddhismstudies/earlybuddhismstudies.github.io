# Guarded factory recovery — 2027-01-02

Audit [53224165253](https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/actions/runs/53224165253) blocked all new creation because three post-publication research edits changed immutable creation inputs. At the pinned HEAD b7c979be74b8db1c88d5a2aa4f297e4512143fbc each added paragraph was checked byte-for-byte in the canonical public HTML. Restore only the original creation-fragment blob from the receipt revision; no canonical page, translation, approval or receipt is rolled back. The added paragraphs remain in the canonical pages, translations and Git history.

| Fragment | Receipt revision | Original blob | Edited blob | Preservation check |
|---|---|---|---|---|
| _page_requests/one-path-many-perspectives/truths-and-conditions.fragment | 5e4eb140662c1370d2117abe11435a4a04982806 | 803375dc4c7a232dd48056297ccd7be09cede49c | 9fd4cdbaf94c9e13f6a146c80d9e2249028e6636 | one-path-many-perspectives.html: exact added paragraph(s) present |
| _page_requests/rethinking-the-threefold-training/tenfold-path.fragment | a1e8c5fd243ec666f6853b4ca4951e40ce894421 | 57c6abe0122ffac6b09a8d95bd7350a7a0dc6580 | 859d1bcb95b7a539753aadf157c0eb4f63e41099 | rethinking-the-threefold-training.html: exact added paragraph(s) present |
| _page_requests/speech-in-early-buddhism/talk-and-seclusion.fragment | 32cdaffa307415d3f555c844aca8f33df1e5e02f | 77ad473c5e31d10a790793e50769ac5dce0af306 | 34beafa3e89de1ebe42fa8281306417ac3711e04 | speech-in-early-buddhism.html: exact added paragraph(s) present |

The MN 24 approved request remains unchanged. This recovery does not waive any quality gate.
