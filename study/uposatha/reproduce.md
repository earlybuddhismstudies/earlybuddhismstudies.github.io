# Reproducing the Uposatha discovery screen

## Scope and edition

The article uses the SuttaCentral Bilara Pāli original-text snapshot at commit `608381e63a2bfbcdaa81e2624ab7fa5fc39a8eb6`. The existing EBS corpus artifact supplied the SQLite index: repository `earlybuddhismstudies/earlybuddhismstudies.github.io`, workflow run `51657183939`, artifact `17796784710`, downloaded on 24 December 2026.

The shared index records 5,764 source files. Its early-discourse core comprises DN, MN, SN, AN, Dhammapada, Suttanipāta, Udāna, Itivuttaka, Theragāthā, Therīgāthā and Khuddakapāṭha: 4,050 files and 152,301 segments. Other Pāli files remain a separately labelled scope-review queue. Their inclusion in a discovery output does not adopt them as early doctrinal evidence.

The Pāli search does not cover Vinaya, Chinese, Sanskrit or Tibetan. Chinese witnesses were located and reviewed separately; their inspection is documented in `context-reviews.json` and `review-notes.md`.

The later [Mahāgovinda edition review](mahagovinda-review-2026-12-29.json) records focused T 8 and Sanskrit checks separately from this historical Pāli census. Its source checksums, exact passages, critical-edition pages and reuse of earlier complete-context readings do not change the screen or add numbered excerpts. / Den senare Mahāgovindagranskningen redovisar avgränsade T 8- och sanskritkontroller separat från denna historiska pāliinventering. Dess kontrollsummor, exakta passager, editionssidor och återanvändning av tidigare helhetsläsningar ändrar inte sökningen och tillför inga numrerade utdrag.

## Shared engine commands

Starting from a Bilara checkout at the exact recorded revision, create a fresh database and output directory. Commands below run from the EBS repository root; replace the example paths with local scratch paths.

```bash
python3 scripts/build-corpus-index.py /path/to/bilara /path/to/corpus.sqlite
python3 scripts/query-corpus-index.py /path/to/corpus.sqlite scripts/corpus-profiles/uposatha.json > /path/to/output/uposatha-candidates.json
python3 scripts/definition-candidates.py /path/to/corpus.sqlite scripts/corpus-profiles/uposatha.json > /path/to/output/uposatha-definition-candidates.json
python3 scripts/export_uposatha_candidates.py /path/to/corpus.sqlite scripts/corpus-profiles/uposatha.json /path/to/output
```

The exporter retains the exact source text, matching expressions, segment links, edition and explicit exclusions. Its proper-name and closing-summary decisions are editorial additions to the shared automated results. It does not declare any candidate a verified definition. When using a later corpus revision, review the differences and record the actual revision; do not overwrite the published snapshot’s interpretation automatically.

## What should reproduce

- 346 discovery rows across the two indexed scopes, of which 342 match the lexical expression.
- 214 core non-heading lexical segments across 54 source IDs.
- Eleven explicit proper-name exclusions: ten elephant-name segments and the paccekabuddha name in MN116:6.32.
- Six explicit closing-summary exclusions, including AN8.20:10.4 and AN3.70:41.4 after context review.
- 197 remaining core observance candidate segments across 49 source IDs.
- Two additional core related-form-only matches, kept distinct from lexical occurrences: DN19:47.24 remains a lead; AN10.23:5.4 is a reviewed household-person false positive.

The unmodified outputs of both shared discovery engines agree on the same 346 segment IDs and revision. Their bounded definitional cues are a review aid, not a classifier of doctrine or a completeness certificate.

## Editorial outputs and actual checks

`formulations.json` and `formulations.csv` preserve 81 selected source extracts with labelled EBS renderings and contextual qualifications: 55 Pāli, 22 Chinese and four Tibetan. The definition profile at `scripts/concept-definitions/uposatha.json` maps every extract to exactly one of sixteen semantic families. The article and source register distinguish these extracts from repeated lexical occurrences. The four Tibetan excerpts are UPO-T001–UPO-T004, added after the complete original-language Toh333 reading on 30 December 2026.

**Svenska:** `formulations.json` och `formulations.csv` bevarar 81 utvalda källutdrag med märkta EBS-översättningar och förbehåll utifrån sammanhanget: 55 på pāli, 22 på kinesiska och fyra på tibetanska. Definitionsprofilen i `scripts/concept-definitions/uposatha.json` placerar varje utdrag i exakt en av sexton betydelsefamiljer. Artikeln och källregistret skiljer dessa utdrag från upprepade lexikala förekomster. De fyra tibetanska utdragen är UPO-T001–UPO-T004, tillagda efter den fullständiga originalspråkliga läsningen av Toh333 den 30 december 2026.

`context-reviews.json` records 68 unique context identities, with actual reading language and scope retained. All 49 eligible core Pāli source IDs overlap this log; none remains in the context-reading queue for this pinned screen. The existing Toh333 record is now upgraded to a complete reading of the normalized digital Tibetan discourse and colophon, while its earlier English reading is preserved in `review_history`. This is not a new discourse identity, a full image collation or a comparison of all Tibetan editions. English reading with selected Pāli checks in other records is not silently promoted to full original-language philology.

**Svenska:** `context-reviews.json` redovisar 68 unika kontextidentiteter med bevarade uppgifter om faktiskt granskningsspråk och omfattning. Alla 49 relevanta pālikäll-ID:n ingår i denna logg; inget återstår i kontextläsningskön för denna versionsbundna inventering. Den befintliga Toh333-posten uppgraderas nu till en fullständig läsning av den normaliserade digitala tibetanska sūtran och kolofonen, medan dess tidigare engelska läsning bevaras i `review_history`. Detta är ingen ny sūtraidentitet, fullständig bildkollation eller jämförelse av samtliga tibetanska editioner. Engelsk läsning med utvalda pālikontroller i andra poster uppgraderas inte tyst till fullständig originalspråklig filologi.

The Pāli quotation check covers 54 full-segment extracts and UPO-P039, an explicitly selected exact substring of AN7.74:11.1. The original seventeen Chinese extracts, four 24 December Chinese excerpts and UPO-C022 added on 29 December have separately documented source checks. UPO-T001–UPO-T004 are documented against the pinned Tibetan transcription in `toh333-review-2026-12-30.json`; success of the Pāli quotation checker does not verify Tibetan text. Morphological verification, full bilingual token alignment, complete deduplication and multilingual corpus coverage remain open.

**Svenska:** Pālicitatkontrollen omfattar 54 utdrag med hela segment och UPO-P039, en uttryckligen utvald exakt delsträng av AN7.74:11.1. De ursprungliga sjutton kinesiska utdragen, fyra kinesiska utdrag från den 24 december och UPO-C022 från den 29 december har separat dokumenterade källkontroller. UPO-T001–UPO-T004 dokumenteras mot den versionsbundna tibetanska transkriptionen i `toh333-review-2026-12-30.json`; ett godkänt resultat i pālicitatkontrollen verifierar inte tibetansk text. Morfologisk verifiering, fullständig tvåspråkig tokenanpassning, fullständig avduplicering och flerspråkig korpustäckning förblir öppna.

Applicable repository checks include:

```bash
python3 scripts/check_concept_quality.py
python3 scripts/check_concept_definitions.py
python3 scripts/check_concept_sources.py /path/to/corpus.sqlite
python3 scripts/check_concept_quotes.py /path/to/corpus.sqlite
python3 scripts/check_feedback_coverage.py
python3 scripts/build-search-references.py
python3 -m unittest discover -s scripts -p test_definition_candidates.py
```

Passing these checks verifies the stated structural or data property, not the truth of every interpretation or completion of all available early witnesses. No all-corpus completion claim is made.

## Rendering the article

The reviewed source extracts in `formulations.json`, the separate `context-reviews.json`, and the preserved discovery CSV files are the inputs to `scripts/render_uposatha.py`. Its definition-family decisions are explicit and source-linked. The reader prose is maintained in `scripts/uposatha-reader.html`. Run `python3 scripts/render_uposatha.py` to regenerate the article, source register and definition profile. This rendering step does not translate or approve new candidates. Keep the directory card and shared review counts synchronized when the reviewed scope changes.

## Follow-up source provenance

`followup-provenance.json` records the new reading sources, pinned revisions and hashes. The newly read Chinese witnesses use official CBETA XML-P5, file revision `7a838f655fbcc8232caccf9c155857e658452779`. SĀ862–863 are retained as context-only exclusions, not observance attestations. No later doctrinal system supplies a missing early definition. See `review-notes.md` for the precise scope and editorial consequences.

`source-mappings.json` now maps all 54 indexed Pāli source IDs, with 232 exact rows (197 observance uses, eleven names, six summaries, seventeen headings and one unresolved related-form lead). Its separate discovery-only list retains the five heading-only sources and the AN10.23 related-form exclusion. Source-level and occurrence-level family assignments, direct quotations and contextual grouping are distinct fields. All 197 observance candidates across the 49 eligible IDs have bounded assignments; a complete deduplicated inventory across all languages, synonyms and editions remains open.

## 29 December mapping and original-witness supplement

The old raw discovery outputs and corpus pin are unchanged. `uposatha-screen.csv` is the classified editorial view and now correctly marks AN3.70:41.4 as a closing summary; the exporter contains the same explicit exclusion for reproduction from the old pinned archive. Do not reproduce an old-pin census from a newer corpus while retaining the old edition label. The current-pin check records exact equality of the added mapping sentences after the declared treatment of terminal whitespace; this does not retroactively convert earlier translation-level context reviews into full Pāli philological readings.

`semantic-review-2026-12-29.json` records the separately checked AN10.46/SĀ1121 original comparison and the AN10.23 exclusion. The Chinese witness was obtained through the EBS gateway at its recorded immutable sc-data revision. SĀ1121 contributes one selected passage and one unique context, while AN10.23 contributes only a context exclusion. AN10.46 was already in the context log and is not counted twice.

The modern reader prose is in `scripts/uposatha-reference.html`; the detailed research prose remains in `scripts/uposatha-reader.html`. The renderer calls the existing split script and shared template. English/Swedish text-node files are registered in `assets/language/manifest.json`; partial status is intentional for the older untranslated backlog.

## DN 19/DĀ 3 and DN 30/MĀ 59 lexical continuation

`lexical-review-2026-12-29.json` records complete received-original readings of DN 19 and DN 30 at Bilara `f77b67d6433076bbde3649d0a7c733ca8ed5b49c`, and DĀ 3/MĀ 59 at sc-data `9bb38e61575182ffecc36158a3a49655cdc4a6c5`. Their five stored Pāli occurrence strings agree with the older mapping after the stated outer-whitespace handling. This does not replace the old corpus census pin. The two existing Pāli context records preserve their earlier review history; only the two Chinese contexts are new identities in this log. Thus 68 contexts, 77 catalogue excerpts, 16 families and 197 counted observance occurrences are different measures. No new quotation or completed philological analysis is implied.

**Svenska:** Den strukturerade lexikala granskningen dokumenterar fullständiga läsningar av de bevarade originaltexterna DN 19 och DN 30 vid ovanstående Bilara-revision samt DĀ 3 och MĀ 59 vid angiven sc-data-revision. Deras fem lagrade pāliförekomster överensstämmer med den äldre kartläggningen efter redovisad hantering av yttre blanksteg. Det ersätter inte den gamla korpusinventeringens källrevision. De två befintliga pālikontexterna behåller sin tidigare granskningshistorik; endast de två kinesiska kontexterna är nya identiteter i detta register. Därför är 68 kontexter, 77 katalogutdrag, 16 familjer och 197 räknade observansförekomster olika mått. Inget nytt citat eller någon fullbordad filologisk analys följer av detta.


## Observance semantics and the Tibetan Reṇu reply

**Historical stage, 29 December / Historiskt skede, 29 december.** The Toh333 status and catalogue counts in this section describe that earlier review. The later Toh333 supplement below upgrades its reading scope and adds four numbered extracts. / Toh333-statusen och katalogantalen i detta avsnitt beskriver den tidigare granskningen. Det senare Toh333-tillägget nedan uppgraderar dess läsomfattning och tillför fyra numrerade utdrag.

`observance-semantics-2026-12-29.json` records selected Pāli rechecks at Bilara `f77b67d6433076bbde3649d0a7c733ca8ed5b49c` and the bounded Tibetan original at Esukhia `a582cf471b7c85a101035071078032f106a8e536`. The Tibetan SHA256 is explicitly the returned 121-line excerpt, not the entire volume; retrieved and actually read ranges are separate. A complete local dialogue is not a new complete-work context record. Toh333 remains English-only. The new source-mapping follow-up preserves every occurrence string, classification and family link, and does not change the original census pin, 197 observance count, 77 catalogue excerpts, 16 families or 68 context records.

**Svenska:** Den nya betydelsegranskningen redovisar utvalda pālikontroller och ett avgränsat tibetanskt original vid ovanstående versioner. Tibetskällans SHA256 avser det hämtade utdraget på 121 rader, inte hela volymen; hämtad och faktiskt läst omfattning hålls isär. Ett fullständigt lokalt samtal blir inte en ny helhetskontext för hela verket. Toh333 är fortsatt granskad enbart på engelska. Kartläggningens nya uppföljning bevarar alla förekomststrängar, klassificeringar och familjelänkar samt inventeringens tidigare källversion och antal.

## SHT 1161 edition retrieval, 30 December 2026

The public record `sht1161-review-2026-12-30.json` supplies the exact official SBB page-image URLs, SHA-256 fingerprints, printed loci and separate reading/inspection limits. Reuse those locators. The OCR layer was used for navigation; the actual text review used page images. The bounded reading does not rebuild or repin the historical Pāli census, alter the immutable parallel archive, or turn the catalogue group `sht-sutta55` into a complete surviving discourse. New reader prose is supplied in both English and Swedish; the pre-existing translation backlog remains labelled partial.

**Svenska:** Källposten anger beständiga sidbildslänkar, kontrollsummor, tryckta lokaler och skillnaden mellan textläsning och bildgranskning. OCR användes för att lokalisera posten; själva granskningen utgick från sidbilderna. Den historiska pāliinventeringen och det oföränderliga parallellarkivet behålls. Ny läsartext finns på både svenska och engelska; den äldre översättningsresten markeras fortsatt som partiell.

## Toh 333: complete digital witness, 30 December 2026

`toh333-review-2026-12-30.json` identifies the complete normalized Tibetan text, Degé sa 263b.6–268a.4, Esukhia/derge-kangyur `a582cf471b7c85a101035071078032f106a8e536`, `text/072_མདོ་སྡེ།_ས.txt`, repository lines 4198–4268. This is 71 physical file lines: 62 marked Tibetan text lines plus nine folio headers. The previous work ends at source line 4197; the next begins at 4269. The source record distinguishes the SHA-256 of the entire volume from that of the exact complete-work excerpt.

For UPO-T001–UPO-T004, remove only folio/line labels and join the selected consecutive text for display. Keep the Tibetan letters, meaningful punctuation and received scope; do not reconstruct abbreviated repetitions or silently apply digital correction alternatives. The selected excerpts avoid the edition’s curly-bracket correction apparatus. Their pinned source links, exact folio ranges, speaker, EBS translation attribution and separate English/Swedish renderings belong in `formulations.json`. Each record has one primary catalogue family; it does not become an extra Pāli row in `source-mappings.json`.

The complete digital discourse and colophon were read and separately reviewed. Only selected material on image folios 263b, 264a and 268a was visually checked. A complete image collation, other Tibetan editions, the opening name change, precise calendar vocabulary, flagged numerical readings and historical stratification remain open. The new source record resolves this specific original-language access and reading gap without marking wider coverage complete.

**Svenska:** `toh333-review-2026-12-30.json` identifierar hela den normaliserade tibetanska texten, Degé sa 263b.6–268a.4, vid ovanstående Esukhiarevision och källraderna 4198–4268. Detta motsvarar 71 fysiska filrader: 62 markerade tibetanska textrader och nio foliorubriker. Föregående text slutar på källrad 4197; nästa börjar på 4269. Källposten skiljer hela volymens SHA-256 från kontrollsumman för det exakta utdraget med hela sūtran.

För UPO-T001–UPO-T004 tas endast folio- och radmarkörer bort och sammanhängande utvald text sammanfogas för visning. De tibetanska bokstäverna, betydelsebärande skiljetecken och den bevarade omfattningen behålls; förkortade upprepningar rekonstrueras inte och digitala rättelsealternativ införs inte tyst. De utvalda utdragen undviker editionens rättelseapparat inom klammerparenteser. Deras versionsbundna källänkar, exakta foliointervall, talare, EBS-översättningsattribution och separata engelska och svenska återgivningar hör hemma i `formulations.json`. Varje post har en primär katalogfamilj; den blir ingen extra pālirad i `source-mappings.json`.

Hela den digitala sūtran och kolofonen har lästs och granskats separat. Endast utvalda delar på bildfolierna 263b, 264a och 268a har kontrollerats visuellt. Fullständig bildkollation, andra tibetanska editioner, inledningens namnbyte, precisa kalenderord, markerade sifferuppgifter och historisk skiktning förblir öppna. Den nya källposten löser denna särskilda lucka i originalspråklig åtkomst och läsning utan att markera den bredare täckningen som färdig.


## Toh333: selected Degé–Stok edition comparison, 30 December 2026

Reuse `toh333-editions-2026-12-30.json`. It records the already EBS-registered Stok volume URL, raw-OCR and complete-work byte-slice checksums, rKTs catalogue identity S206/K333, actual folio-to-image mapping and exact image-region hashes. The catalogue range is zha 375b.6–382a.5; the colophon extends to 382a.7. Preserve that distinction and all OCR errors. Image inspection is confined to the stated boundaries, calendar loci and four numerical sections. The two other Degé calculations are digital-text arithmetic controls, not additional Stok image checks. No full volume or source image is published. All 81 extracts, 68 context records, 16 families and the historical Pāli census remain unchanged.

**Svenska:** Återanvänd `toh333-editions-2026-12-30.json`. Där finns den redan EBS-registrerade Stokvolymens URL, kontrollsummor för rå OCR och det bytebevarade helhetsutdraget, rKTs katalogidentitet S206/K333, faktisk koppling mellan folio och bild samt exakta bildregionshashar. Katalogintervallet är zha 375b.6–382a.5; kolofonen fortsätter till 382a.7. Bevara denna skillnad och alla OCR-fel. Bildläsningen begränsas till angivna textgränser, kalenderställen och fyra sifferavsnitt. De två övriga Degéberäkningarna är aritmetiska kontroller av digitaltexten, inte ytterligare Stokbildgranskningar. Ingen hel volym eller källbild publiceras. Samtliga 81 utdrag, 68 kontextposter, 16 familjer och den historiska pāliinventeringen är oförändrade.

## Toh333: additional manuscript images, 30 December 2026

Reuse `toh333-further-editions-2026-12-30.json` for the catalogue identities, actual folio/image mappings, source checksums, selected readings, six Phukdrak numerical checks and the comparative-edition access record. Hemis I is He/MW4CZ45313, volume 78 ngi, image group I4CZ75335; Phukdrak F132 uses the reference set MW1KG13607, volume 65 na, image group I1KG14075. Preserve Hemis’s 54a.3–60b.1 boundary and Phukdrak’s 317b.8–323b.5 boundary including its colophon. The full-volume OCR remains uncorrected; Hemis’s extra 54a9–24 labels are not manuscript lines. No retrieved full volumes, source-image files or complete modern translations are added by this review. Preserve the existing formulation and Pāli census files byte-for-byte, and retain every historical context-review snapshot.

The comparative edition, volume 72 pp. 757–767, is identified through the checked bibliography, but its BDRC I1PD96855 manifest restricts the relevant middle images. Do not equate catalogue identification or 84000 notes with a direct apparatus reading. Further work needs authorized access to those pages and the printed sigla/notation key. Reproduce the reader/research views using `scripts/render_uposatha.py` and `scripts/split_uposatha_research.py --check`; retain paired English/Swedish wording and the partial status of older untranslated material.

**Svenska:** Återanvänd `toh333-further-editions-2026-12-30.json` för katalogidentiteter, faktiska kopplingar mellan folio och bild, källkontrollsummor, utvalda läsningar, sex sifferkontroller i Phukdrak och åtkomstredovisningen för den jämförande editionen. Hemis I är He/MW4CZ45313, volym 78 ngi, bildgrupp I4CZ75335; Phukdrak F132 använder referenssatsen MW1KG13607, volym 65 na, bildgrupp I1KG14075. Bevara Hemis gräns 54a.3–60b.1 och Phukdraks gräns 317b.8–323b.5 inklusive kolofon. Hela volymens OCR förblir orättad; Hemis extra etiketter 54a9–24 är inte manuskriptrader. Inga hämtade helvolymer, källbildsfiler eller fullständiga moderna översättningar tillförs genom denna granskning. Bevara befintliga formuleringar och pāliinventeringsfiler byte för byte och behåll varje historisk kontextgranskningsbild.

Den jämförande editionen, volym 72 s. 757–767, identifieras genom den kontrollerade bibliografin, men dess BDRC-manifest I1PD96855 begränsar de aktuella bilderna i mitten. Likställ inte katalogidentifiering eller 84000-noter med direkt apparatläsning. Fortsatt arbete kräver behörig åtkomst till dessa sidor och den tryckta sigla-/notationsnyckeln. Återskapa läsar-/forskningsvyerna med `scripts/render_uposatha.py` och `scripts/split_uposatha_research.py --check`; behåll parade engelska/svenska formuleringar och den partiella statusen för äldre oöversatt material.
