# Hearing the Dhamma and Entering the Stream — research and review record

Date: 20 December 2026.

Study: [Hearing the Dhamma and Entering the Stream](../hearing-dhamma-stream-entry.html).
Public full-context record: [source-context audit](../study/source-context-audit.html#hearing-stream-entry-dec20).

## Scope

This is a selected thematic investigation of preparation, hearing, collectedness and insight. The research pass read six complete available Pāli discourses and one Chinese parallel. It is not a complete corpus search, a register of every stream-entry narrative, an inventory of every Dhamma-eye formula, or a review of every parallel to the selected discourses.

The following activities are distinct: full-discourse contextual reading; independent reading of the Chinese parallel; deterministic candidate screening of six selected Pāli files; checking cited segment locations; and final editorial review. A successful retrieval, pattern match or anchor check does not establish a doctrinal interpretation.

## Seven full-context witnesses

The six Pāli discourses were read in segmented Pāli with primary English translations, including the transmitted abbreviations. MN 56 was read with Bhikkhu Sujato's translation through the complete dispute, instruction and narrative ending. English translations are aids to the reading, not additional independent witnesses. Translator introductions and notes are distinguished from discourse evidence.

| Witness | Full-context reading and role |
| --- | --- |
| [MN 56](https://suttacentral.net/mn56/pli/ms) | Complete Pāli and English: the debate over action, Upāli's declarations of confidence, preliminary teaching, readiness, Dhamma-eye and concluding exchange. |
| [MĀ 133](https://suttacentral.net/ma133/lzh/taisho) | Complete Chinese independently read in SAT: T 26, T I 628a18–632c20. The arguments, commitment, eight readiness descriptions, four-truths encounter and later conversation with the former teacher were included. |
| [SN 55.5](https://suttacentral.net/sn55.5/pli/ms) | Complete Pāli and primary English translation: factors for entry, the stream as the noble eightfold path, and the person endowed with that path. |
| [SN 25.1](https://suttacentral.net/sn25.1/pli/ms) | Complete Pāli and primary English translation: the impermanence of the six faculties, faith- and Dhamma-followers, their assured standing, and the stream-enterer who understands and sees. |
| [AN 5.26](https://suttacentral.net/an5.26/pli/ms) | Complete Pāli and primary English translation: five opportunities for liberation and the repeated development from appreciating meaning and Dhamma through gladness to collectedness. |
| [AN 5.151](https://suttacentral.net/an5.151/pli/ms) | Complete Pāli and primary English translation: the negative and positive conditions for being capable of entering the right course while hearing the true Dhamma. |
| [MN 95](https://suttacentral.net/mn95/pli/ms) | Complete Pāli and primary English translation: preserving truth, examining a teacher, hearing and examining the teaching, awakening to truth, and further cultivation toward attainment of truth. |

## Pāli source provenance

The staged source manifest is `/workspace/scratch/423e508fe2a9/hearing-sources/source-manifest.json`. It records the repository `suttacentral/bilara-data` and the API-resolved source revision:

```text
8105c9fa86e604e7aa7399fc3b2453faceac9686
```

All six input files belong to that revision. The following paths are relative to the Bilara repository; the identifiers are the file `sha` values returned in the manifest, not independently calculated content digests.

| Source path | Segments | Manifest file SHA |
| --- | ---: | --- |
| `root/pli/ms/sutta/mn/mn56_root-pli-ms.json` | 382 | `5cffea070a8c71a1b9080f403beec130b9106c06` |
| `root/pli/ms/sutta/mn/mn95_root-pli-ms.json` | 305 | `4d5d8f0ca60ccea46d464d3b684bfaf7b02e7b74` |
| `root/pli/ms/sutta/sn/sn55/sn55.5_root-pli-ms.json` | 22 | `7ce48fee3a1e6543ad55ac4f681da2ec4b1dfe59` |
| `root/pli/ms/sutta/sn/sn25/sn25.1_root-pli-ms.json` | 18 | `da59ae22d31a85dc1f2d28abe5afeacd46cb28a4` |
| `root/pli/ms/sutta/an/an5/an5.26_root-pli-ms.json` | 49 | `300d8893e147da60a769b675c3265695e2120abd` |
| `root/pli/ms/sutta/an/an5/an5.151_root-pli-ms.json` | 12 | `cc11b206abba5d1ea35bef0d20bd43d8efe8c110` |
| **Total** | **788** | |

These are JSON segment counts, including headings and other transmitted segments. They are not counts of doctrinal statements, separate formulations or independently reviewed translations. The source files can be located under the [pinned Bilara revision](https://github.com/suttacentral/bilara-data/tree/8105c9fa86e604e7aa7399fc3b2453faceac9686/root/pli/ms/sutta).

The staging directory has no `.git` metadata, so the local replay's `commit` value is `null`. This does not indicate an unknown source revision: source-version provenance comes from the API manifest above. It must not be described as a successful local Git revision check.

## Chinese source locations and secondary comparison

MĀ 133 was read as a complete Chinese witness at T 26, T I 628a18–632c20, using the [SAT Taishō text](https://21dzk.l.u-tokyo.ac.jp/SAT/ddb-sat2.php?kaeri=&mode=detail&nonum=&useid=0026_,01,0628). Key passages were checked against the [Buddhason transcription](https://agama.buddhason.org/MA/MA133.htm). The [SuttaCentral witness page](https://suttacentral.net/ma133/lzh/taisho) provides a further public source locator. These presentations of the Chinese text are not counted as separate witnesses.

The important coordinates are:

- T I 630b28–c16: commitment, preliminary teaching, readiness, seeing the four truths, the ensuing attainment and independence formula, and the following refuge declaration.
- T I 630c4–6: the eight readiness descriptions, including `一向心`.
- T I 632c16–17: the later explicit Dharma-eye notice, after Upāli's praise-verses and garland comparison. See the [SAT ending page](https://21dzk.l.u-tokyo.ac.jp/SAT/ddb-sat2.php?kaeri=&mode=detail&nonum=&useid=0026_,01,0632).

Bhikkhu Anālayo, *A Comparative Study of the Majjhima-nikāya*, vol. 1, pp. 327–328, supplies secondary discussion of the different insight formulas. The uploaded volume was used as comparative background; it does not replace independent primary-witness reading or settle the relation of the two Chinese notices.

## Bounded deterministic replay

Profile: [`hearing-dhamma-selected-six-v1`](corpus-profiles/hearing-dhamma.json).

The profile was replayed against only the six Pāli files listed above. Its pattern groups concern hearing, readiness, the Dhamma-eye, collectedness, following and seeing, and arising and cessation. The staged candidate output is `/workspace/scratch/423e508fe2a9/hearing-sources/selected-candidates.json`.

Recorded result:

- Six input files.
- 788 input segments, including headings.
- 52 matching segments.
- All eight required sentinel segments found.

The sentinels are `mn56:18.3`, `mn56:18.6`, `mn56:18.7`, `sn55.5:1.4`, `sn25.1:2.4`, `an5.26:2.8`, `an5.151:2.3` and `mn95:20.2`.

Matching segments are retrieval candidates, not 52 confirmed doctrinal findings. A segment can match more than one pattern group. The result does not establish completeness beyond the selected inputs, find every semantically related passage, or screen Chinese, Sanskrit or Tibetan material. The full-discourse readings and contextual interpretation are recorded separately above.

## Editorial findings and reservations

1. **Keep the different terms and outcomes distinct.** MN 56 describes Upāli's Dhamma-eye and realization; it does not explicitly designate him `sotāpanna` in that episode. Reading the episode as stream-entry is a wider textual interpretation. SN 55.5 separately describes factors for entry, the stream and the entrant. See [MN 56:18.1–8](https://suttacentral.net/mn56/pli/ms#18.1) and [SN 55.5](https://suttacentral.net/sn55.5/pli/ms).

2. **Preserve each Upāli narrative's sequence.** The new comparison independently rechecks a difference already recorded in the EBS MN 56 study and Sotāpatti register. MĀ 133 narrates seeing the four truths and attainment in the instruction scene, then gives an explicit Dharma-eye notice near the end. The relation is unresolved: the text does not establish two separate breakthroughs or unambiguously locate the first breakthrough in Upāli's own recitation. The Chinese `一向心` is provisionally rendered “single-directed”, without assigning a technical Pāli equivalent or a numbered absorption.

3. **AN 5.26 has its own stated scope.** It frames the five situations in terms of liberation, the ending of influxes and unsurpassed security from bondage. It does not explicitly name stream-entry or the Dhamma-eye. Its relevance to this study is comparative; the account of the mind becoming collected does not by itself identify a numbered jhāna. See [AN 5.26:1.1](https://suttacentral.net/an5.26/pli/ms#1.1), [2.2–9](https://suttacentral.net/an5.26/pli/ms#2.2) and [7.1](https://suttacentral.net/an5.26/pli/ms#7.1).

4. **AN 5.151 states capability.** Its positive listening conditions include an undistracted, collected mind and appropriate attention. `Bhabbo` does not guarantee breakthrough on every occasion, and the passage names no numbered jhāna. The descriptions of attention should not be turned into a six-factor list when the discourse enumerates five qualities. See [AN 5.151:2.1–4](https://suttacentral.net/an5.151/pli/ms#2.1).

5. **SN 25.1's followers have an assured standing.** They have entered the right course and passed beyond the ordinary person's domain; they cannot die before realizing the fruit of stream-entry. They are not examples of merely tentative intellectual assent. The discourse nevertheless distinguishes them from the person who understands and sees, and supplies neither a duration nor a sequence of mental moments. See [SN 25.1:1.8–2.4](https://suttacentral.net/sn25.1/pli/ms#1.8).

6. **Do not assign unexpressed attainment labels to MN 95.** Its distinctions between preserving, awakening to and attaining truth remain in their own context. Equating each term with a named attainment requires additional evidence. See [MN 95:20.2–21.5](https://suttacentral.net/mn95/pli/ms#20.2).

7. **Absence of a numbered-jhāna statement is not absence of earlier meditation.** Upāli's previous meditative history remains unspecified. The complete MN 56 includes praise of the Buddha's meditation, so the narrow observation concerns Upāli's preparation rather than the absence of meditation language throughout the discourse. Neither the readiness formula nor collected listening alone resolves universal prerequisites for the Dhamma-eye. See [MN 56:18.3](https://suttacentral.net/mn56/pli/ms#18.3) and [29.45](https://suttacentral.net/mn56/pli/ms#29.45).

Other Āgama parallels, Sanskrit and Tibetan witnesses were not newly collated for this article. Agreement does not by itself establish historical independence or priority. The practice suggestions are labelled EBS applications, not canonical quotations or tests of attainment. Existing Research Findings IDs, statuses and totals remain unchanged; ST-02 receives the AN 5.151 evidence supplement and ST-04 a cross-link.

## Independent final editorial check

A separate final reading checked the complete new article against the project instructions and the research findings, with targeted checks of the local Pāli sources. It approved the article within this bounded content-review scope, including the distinction between Dhamma-eye and explicit sotāpatti terminology, AN 5.26's stated goal, the followers' assured standing, the Chinese comparison and the labels on practical applications.

The accompanying structural check verified 44 source-link occurrences containing Pāli segment anchors against the local primary-data files. This is a count of checked link occurrences, not 44 unique passages or full-discourse readings. No missing cited Pāli segment anchors, missing local fragment targets or duplicate IDs were found. `#connections` was the last substantive section.

This final content and anchor check is separate from the original full-witness readings and does not constitute another independent fulltext collation of all seven witnesses. This memorandum records research and editorial checks only.

## Site integration checks

The article was rendered in a local browser with the site's actual shared styles, fonts, illustration and JavaScript. At viewport widths of 1440, 390 and 320 pixels, document width did not exceed viewport width. The title and subtitle remained left aligned; the illustration appeared in the desktop resource rail and the mobile introduction. The Thematic Studies navigation state and contents-link fragment were checked. The Pāli explanation for `jhāna` opened with the existing dictionary data and closed with Escape. This is a focused integration check, not a validation of every dictionary entry. The final render reported no JavaScript page errors or missing requested assets.

The existing feedback-coverage checker passed on the staged site snapshot: 601 covered pages, zero missing, one redirect and two non-site documents. The search-reference builder indexed 2,607 source IDs after incorporating the new article and the concurrent main-branch HTML updates. The new article's local destinations and fragment targets were checked, with no missing targets or duplicate IDs.

Research Findings retains all 53 thesis IDs and their statuses: 26 strong, 20 qualified, four open and three revised. The integration was reconciled with main revision `ffcd0add00f3089d4cc3b210d8320e4b5d196686`, preserving the concurrently added JH-12 evaluation and revision entry. These are working-tree checks; publication and deployment are separate operations.
