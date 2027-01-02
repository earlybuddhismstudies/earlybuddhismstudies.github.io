"""Render the Uposatha study from reviewed records and reader prose.

Run from any directory. This does not discover, translate or classify new corpus
candidates; editorial source data and family decisions remain authoritative.
"""
from pathlib import Path
import json, csv, html, re, shutil
from collections import Counter

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'study/uposatha'
E=html.escape
data=json.loads((OUT/'formulations.json').read_text())
records=data['records']; by_id={r['id']:r for r in records}
manifest=json.loads((OUT/'uposatha-corpus-manifest.json').read_text())
counts=manifest['counts']
reviewed=json.loads((OUT/'context-reviews.json').read_text())['reviewed_witnesses']
assert len({r['uid'] for r in reviewed})==len(reviewed)
review_ids={r['uid'] for r in reviewed}
screen=list(csv.DictReader((OUT/'uposatha-screen.csv').open()))
discourse=list(csv.DictReader((OUT/'uposatha-discourse-candidates.csv').open()))
discourse_ids={r['discourse'] for r in discourse}
eligible={r['discourse'] for r in screen if r['scope']=='core' and r['record_type']=='lexical-candidate'}
checked_core=eligible & review_ids
pending_core=eligible-review_ids
core_segments=counts['remaining_core_lexical_candidate_segments']
core_sources=len(eligible)
extract_count=len(records)
mapping_data=json.loads((OUT/'source-mappings.json').read_text())
source_mappings={r['uid']:r for r in mapping_data['sources']}
mapped_rows=[r for source in source_mappings.values() for r in source['occurrences']]
mapped_observance=sum(r['classification']=='observance' for r in mapped_rows)
discovery_only=mapping_data.get('discovery_only',[])
discovery_rows=[r for source in discovery_only for r in source['occurrences']]
extract_languages=Counter(r['lang'] for r in records)
scanned={r['scope']:r for r in manifest['scope']['scanned']}

# The CSV and rendered quotations have one authoritative reviewed dataset.
with (OUT/'formulations.csv').open('w',encoding='utf-8',newline='') as f:
    fields=['id','title','uid','language','segments','source','original','EBS_translation','notes','edition']
    writer=csv.DictWriter(f,fieldnames=fields); writer.writeheader()
    for r in records:
        writer.writerow(dict(id=r['id'],title=r['title'],uid=r['uid'],language=r['lang'],
            segments='|'.join(r.get('refs') or r.get('source_refs',[])),source=r['url'],
            original=r['original'],EBS_translation=r['translation'],notes=r['notes'],edition=r['edition']))

def s(uid, label=None, segment=None):
    return {'label':label or uid.upper(), 'url':'https://suttacentral.net/'+uid+(('/pli/ms#'+segment) if segment else '')}
def a(src): return f'<a href="{src["url"]}">{E(src["label"])}</a>'
def pids(*nums):return [f'UPO-P{n:03}' for n in nums]
def cids(*nums):return [f'UPO-C{n:03}' for n in nums]
def tids(*nums):return [f'UPO-T{n:03}' for n in nums]
families=[]
def family(id,kind,title,summary,limits,ids,sources,details=None):
    assert all(x in by_id for x in ids),(id,ids)
    families.append({'id':id,'kind':kind,'title':title,'summary':summary,'limits':limits,'records':ids,'sources':sources,'details':details or []})
    # Preserve the shared distinction between a passage's evidence role and
    # its relation to another formulation when regenerating this catalogue.
    variant_roles = {
        'def-verse': ('explicit', 'alternative-formulation'),
        'def-nine': ('explicit', 'extended-formulation'),
        'def-always': ('context', 'extended-usage'),
        'def-ceremony': ('context', 'related-formulation'),
    }
    if kind == 'variant':
        role, relation = variant_roles[id]
        families[-1].update(definition_role=role, formulation_relation=relation)

family('def-types','classification','Three kinds, with two rejected models',
 'AN 3.70 distinguishes the cowherd’s, the Nigaṇṭha and the noble observance. The first is occupied by craving for food; the second is criticized for selective non-harming and inconsistent declarations. Only the noble form is developed as the recommended practice.',
 'These are the Buddha’s classifications in a Buddhist discourse. The reported Nigaṇṭha practice is not an endorsed instruction or a neutral independent description of historical Jain observance. MĀ 202 and T87 preserve related classifications with differences.',
 pids(1,2),[s('an3.70','AN 3.70:2–4','2.1'),s('ma202','MĀ 202'),s('t87','T87')])
family('def-purification','explicit','The noble observance as cleansing the mind',
 'The direct answer to “How is the noble observance practised?” begins with cleansing a defiled mind by a means of practice. Recollection, clarity, gladness and abandonment of defilements explain that answer; the discourse also includes eight factors.',
 'This operational description should not be reduced either to fasting alone or to mental recollection without the ethical undertaking. AN 3.70 gives recollections before the factors; MĀ 202 and T87 give the factors first. Literary order does not establish one universal sequence.',
 pids(3,4)+cids(1,7),[s('an3.70','AN 3.70:4–18','4.1'),s('ma202','MĀ 202'),s('t87','T87')],['order-of-practice'])
family('def-recollection','functional','Five named recollection observances',
 'AN 3.70 names brahma, Dhamma, Saṅgha, ethical-conduct and deity observances. They correspond here to recollecting the Buddha, Dhamma, Saṅgha, one’s own conduct and the devas. Each is associated with clarity, gladness and cleansing.',
 'The names are functional descriptions within the noble observance, not five extra precepts. Brahmuposatha here follows Buddha recollection. Generosity is one quality recalled with the devas, not a sixth separate recollection in this discourse. The five cleansing similes are not interchangeable definitions; T87 has a jewel where AN/MĀ have gold.',
 pids(5,6,7,8,9,10,11)+cids(2,8),[s('an3.70','AN 3.70:6–18','6.6'),s('ma202','MĀ 202'),s('t87','T87')],['recognizing-conduct'])
family('def-eight','explicit','Eight factors and the arahants’ example',
 'AN 8.41 describes eight undertakings: non-killing, non-stealing, celibacy, truthfulness, abstention from intoxicating drinks, food restraint, abstention from entertainment and adornment, and simple bedding. In each respect the observer follows the arahants for this day and night.',
 'Following their example is not a claim to have attained arahantship. Celibacy is stronger than avoidance of sexual misconduct. The final factors have different orders in Chinese witnesses; duration language varies. T87 adds wakefulness wording; T88 explicitly allows honey-water. Do not silently harmonize the variants.',
 pids(12,13,14,15,16,17,18,19,20)+cids(3,4,5,6,10,14)+tids(3),[s('an8.41','AN 8.41','2.1'),s('ma202','MĀ 202'),s('t87','T87'),s('t88','T88'),s('t89','T89')],['eight-factors','food-and-rest'])
family('def-verse','variant','The compact eightfold verse formulation',
 'Sn 2.14 explicitly calls its compact list the eightfold observance proclaimed by the Buddha. It names ethical restraint, celibacy, food restraint, avoidance of garlands and perfume, and simple bedding in verse.',
 'The verse is not a word-for-word copy of the expanded AN prose list: dancing and musical performances, for example, are not separately spelled out. Preserve the wording rather than importing prose expansion into the quotation.',
 pids(22),[s('snp2.14','Sn 2.14:26–27','26.1')])
family('def-nine','variant','Nine factors: adding boundless loving-kindness',
 'AN 9.18 explicitly describes a nine-factor observance. Its ninth factor is an expansive, immeasurable mind of loving-kindness directed everywhere, without hostility or ill will.',
 'The additional factor is cultivation, not a ninth prohibition. The first eight are abbreviated in the received edition; the present quotation does not reconstruct missing repeated wording. Compassion in AN 8.41’s first factor and the ninth factor here have related but distinct roles.',
 pids(21),[s('an9.18','AN 9.18:3','3.1')],['loving-kindness'])
family('def-always','variant','Ethical purity as an enduring observance',
 'MN 7 declares that for the pure it is always uposatha. In a response to ritual bathing, observance language is applied to clean action and safety towards beings. MĀ 93’s corresponding verse speaks of continually reciting the precepts.',
 'This ethical or figurative extension qualifies a calendar-only definition. It does not explicitly abolish special observance days or equate someone’s declaration of purity with actual purity. MĀ 93’s 說戒 wording is retained rather than made lexically identical to uposatha.',
 pids(32)+cids(17),[s('mn7','MN 7:20.12–23','20.12'),s('ma93','MĀ 93')],['always-uposatha'])
family('def-calendar','context','A recurring date and a day-and-night undertaking',
 'Sn 2.14 names the eighth, fourteenth and fifteenth of a fortnight; T88 gives six monthly dates. Royal narratives and divine assemblies also use the date. AN 3.37 joins observance with vigilance and wider good conduct. MN 146 uses the fourteenth and fifteenth inside moon similes.',
 'Pāṭihāriyapakkha remains unresolved; no single modern calendar is established. MN 79, MN 80 and MN 146 use comparison imagery, not an observance prescription or a date for the teaching itself. DN 18 says entry into the rains; DN 19 says pavāraṇā. Preserve these differences and the speakers reporting each divine assembly.',
 pids(23,40,42,43,44,47,50,51)+cids(9,16)+tids(2),[s('snp2.14','Sn 2.14:28','28.1'),s('t88','T88'),s('sa-2.46','SĀ²46'),s('mn83','MN 83','3.3'),s('dn26','DN 26','5.11'),s('an3.37','AN 3.37','1.5'),s('dn18','DN 18','12.1'),s('dn19','DN 19','2.1'),s('mn146','MN 146','15.2')],['lunar-dates','calendar-contexts'])
family('def-ceremony','variant','Receiving instruction and undertaking the observance',
 'EĀ 24.6 depicts asking the fourfold assembly for instruction, acknowledging wrongdoing and undertaking the eightfold observance. T89 supplies a named undertaking and includes not inducing another person to transgress.',
 'These are received procedural formulations, not proof that all valid observances require one identical ceremony or a monk alone. EĀ 24.6 includes expanded religious aspirations; the age of every distinctive feature is not established by its presence in an Āgama.',
 cids(12,13)+tids(1),[s('ea24.6','EĀ 24.6'),s('t89','T89')],['receiving-instruction'])
family('def-community','context','A monastic communal act',
 'MN 108 connects uposatha with assembling, reciting the Pātimokkha and addressing offences. AN 8.20, Ud 5.5 and their Chinese counterparts MĀ 37 and EĀ 48.2 assign recitation to the monks. EĀ specifies reciter competence. SN 8.7 describes the pavāraṇā invitation to criticism; AN 8.51 has a fortnightly bhikkhunī inquiry and instructional procedure.',
 'The invitation in SN 8.7 must not be silently identified with Pātimokkha recitation. Its assembly already consists of arahants. These institutional uses differ from the lay eight-factor undertaking. Ud 5.8’s separate observance is Devadatta’s schismatic announcement. Historical development and a full Vinaya comparison remain open.',
 pids(27,28,37,41,55),[s('mn108','MN 108:10','10.14'),s('an8.20','AN 8.20','6.2'),s('ud5.5','Ud 5.5:8','8.2'),s('ma37','MĀ 37'),s('ea48.2','EĀ 48.2'),s('ud5.8','Ud 5.8','2.3'),s('an8.51','AN 8.51:13','13.1'),s('sn8.7','SN 8.7','1.2')],['monastic-observance'])
family('def-teaching','context','An occasion for hearing and teaching Dhamma',
 'AN 7.52 explicitly invites lay followers to return on uposatha to hear teaching. MN 109, MN 118 and AN 10.67–68 use observance settings for substantial instruction and discussion.',
 'A narrative setting is not a definition imposing that particular teaching or meditation on every observer. MN 118 moves from a pavāraṇā gathering to the following month. Anālayo notes that MN 109’s SĀ58 parallel has an afternoon setting rather than its full-moon frame.',
 pids(29,30,38),[s('an7.52','AN 7.52','1.5'),s('mn109','MN 109','2.1'),s('mn118','MN 118','3.1'),s('an10.67','AN 10.67'),s('an10.68','AN 10.68')])
family('def-food-context','context','Food restraint and meal omission',
 'AN 7.74 mentions the observer not eating a meal within a reflection on life’s limited meals. This supplies descriptive fasting language alongside the more precise factors in AN 8.41.',
 'It is one item in a calculation of missed meals, not an independent prescription of a total twenty-four-hour fast. The more detailed food formulations and their Chinese variants are catalogued with the eight factors.',
 pids(39),[s('an7.74','AN 7.74:11.1','11.1')],['food-and-rest'])
family('def-fruit','functional','Stated results, aspirations and cumulative karmic contexts',
 'Sn 2.14 and T88 describe gladness and giving; AN 8.42 describes possible heavenly rebirth. Nāga narratives and Mittā’s verses preserve different aspirations. AN 3.37 and DN 30 include observance within larger clusters of good conduct, with divine, bodily or social consequences in their respective narratives.',
 'Results and motivations are not extra defining factors. DN 30 distinguishes firm personal undertaking from leading others, within its account of the marks of a great man. Its consequences belong to the whole action cluster, not observance alone. Heavenly rebirth and divine assemblies remain the texts’ explicit religious claims, with different speakers and contexts.',
 pids(24,25,35,36,45,46,48)+cids(11)+tids(4),[s('snp2.14','Sn 2.14:29–30','29.1'),s('t88','T88'),s('an8.42','AN 8.42','4.5'),s('sn29.3','SN 29.3–6'),s('thig2.7','Thig 2.7'),s('an3.37','AN 3.37','3.1'),s('dn30','DN 30','1.4.1')],['heavenly-results','cumulative-conduct'])
family('def-path','functional','The liberating path and its qualifications',
 'AN 10.46 connects diligent practice as instructed with noble attainments, including assured stream-entry. Its Chinese counterpart SĀ1121 describes higher fruits for a person who has already attained stream-entry. AN 3.37, AN 3.38 and SĀ1117 place the arahant’s freedom above Sakka’s still-conditioned status, with different explanations of what Sakka has not overcome.',
 'AN 10.46 specifies heedfulness, ardency, resolution and practice as instructed; SĀ1121 describes an upright disciple without guile or deceit. Neither gives an automatic eight-rule guarantee. The Chinese prior stream-entry applies to the person described, not every Sakyan listener, and is not supplied to the Pāli. MN 83’s limit concerns its whole former royal practice. These are relationships to the path, not a lexical definition of uposatha as stream-entry.',
 pids(26,31,49)+cids(15,22),[s('an10.46','AN 10.46','12.9'),s('sa1121','SĀ 1121'),s('an3.37','AN 3.37','6.1'),s('an3.38','AN 3.38'),s('sa1117','SĀ 1117'),s('mn83','MN 83:21','21.7')],['stream-entry','beyond-heaven'])
family('def-protection','functional','A protective claim tied to observance and conduct',
 'In SN 10.5, Sānu’s mother reports that yakkhas do not trouble those maintaining the eightfold observance and the celibate life, then laments that yakkhas are troubling her son. The reply reaffirms the claim and warns against evil action. SĀ 1325 and SĀ²324 preserve related narratives and make a preceding breach of the observance explicit.',
 'This is a reported and reaffirmed protective claim within a narrative, not a direct new sermon by the Buddha or an unconditional guarantee. The mother cites arahants in Pāli and SĀ²324, but the Buddha in SĀ1325. Only the Chinese versions explicitly narrate the breach, release and later attainment after ordination and renewed diligence. Do not add these details to SN 10.5.',
 pids(52,53,54)+cids(20,21),[s('sn10.5','SN 10.5','2.1'),s('sa1325','SĀ 1325'),s('sa-2.324','SĀ²324')],['protection-and-conduct'])
family('def-rite-context','context','Reported ritual and the Buddha’s distinct response',
 'AN 10.119 and AN 10.167 place Jāṇussoṇi’s fire rite on uposatha. The Buddha answers through abandoning wrong path factors in the former and unwholesome courses of action in the latter. SĀ 1040 has an unnamed brahmin’s observance with giving and merit, followed by an ethical response closer to AN 10.167.',
 'SĀ 1040 has no fire rite or refuge declaration. Observance vocabulary occurs in the reported practice; the term directly reinterpreted is paccorohaṇī in Pāli and 捨行 in Chinese. None of these texts defines a ten-factor lay uposatha. Retain the Chinese abbreviations and its differing sexual-conduct wording.',
 pids(33,34)+cids(18,19),[s('an10.119','AN 10.119'),s('an10.167','AN 10.167'),s('sa1040','SĀ 1040')],['ritual-and-purity'])

family_count=len(families)
assigned=Counter(rid for f in families for rid in f['records'])
assert set(assigned)==set(by_id) and all(n==1 for n in assigned.values()), 'Each reviewed extract needs one primary catalogue family'
# Bounded original-witness comparison; no new family or catalogue excerpt.
for family in families:
    if family['id'] == 'def-calendar':
        family['limits'] += ' ' + 'DĀ 3 places its fifteenth-day full moon in the inner retreat story; this is not the same narrative occasion as DN 19’s pavāraṇā council.'
        family['sources'].append({'label': 'DĀ 3, T I 32b17–21', 'url': 'https://suttacentral.net/da3/lzh/taisho#t0032b17'})
        family['details'].append('mahagovinda-lexical-comparison')
        family['limits'] += ' ' + 'T 8 expressly names the monks’ fifteenth-day poṣadha in the inner story. Mahāvastu’s critical edition also reads the fifteenth at full moon; its apparatus rejects Senart’s fourteenth-day reading. These dates do not establish an eight-factor undertaking by the brahmin.'
        family['sources'].extend([{'label': 'T 8, T I 211a9–15', 'url': 'https://suttacentral.net/t8/lzh/taisho#t0211a09'}, {'label': 'Mahāvastu, Marciniak 2019, p. 262 n. 14', 'url': 'https://iriab.soka.ac.jp/content/pdf/bppb/Vol.%20XIV%2C1.%20Katarzyna%20Marciniak%2C%20The%20Mah%C4%81vastu.%20A%20New%20Edition.%20Vol.%20III.%20%282019%29%20ISBN%20978-4-904234-18-1.pdf#page=298'}])
        family['details'].append('mahagovinda-editions')
    elif family['id'] == 'def-fruit':
        family['limits'] += ' ' + 'The received MĀ 59 shares the marks and ruler/Buddha alternatives, but not DN 30’s past-action explanations, observance clusters or the verse at 1.6.3.'
        family['sources'].append({'label': 'MĀ 59, T I 493a26–494b8', 'url': 'https://suttacentral.net/ma59/lzh/taisho#t0493a26'})
        family['details'].append('lakkhana-parallel-limit')

# Toh333 adds selected original-language evidence within existing families.
toh333_families = {
    'def-ceremony': ('UPO-T001', 'Toh333 describes a spoken undertaking before a monk, a brahmin or another knowledgeable person.'),
    'def-calendar': ('UPO-T002', 'Toh333 specifies an undertaking from the present time until sunrise the following morning.'),
    'def-eight': ('UPO-T003', 'Toh333 places food restraint eighth and then instructs a second and third recitation of the undertaking.'),
    'def-fruit': ('UPO-T004', 'Toh333 concludes by approving observance together with giving, after valuing observance above extensive gifts.'),
}
for family in families:
    if family['id'] in toh333_families:
        rid, statement = toh333_families[family['id']]
        family['summary'] += ' ' + statement
        family['sources'].append({'label': by_id[rid]['source_citation'], 'url': by_id[rid]['url']})
        family['details'].append('toh333-original')

# The independently reviewed Chinese witness is a contextual comparator, not a new numbered extract.
for f in families:
    if f['id'] in {'def-eight','def-calendar','def-ceremony','def-fruit'}:
        f['sources'].append(s('ea43.2','EĀ 43.2'))
        f['details'].append('ea43-2-aspirations' if f['id']=='def-fruit' else 'ea43-2-lay-parallel')

for f in families:
    if f['id'] == 'def-calendar':
        f['sources'] += [s('mn83','MN 83'),s('ma67','MĀ 67'),s('ea50.4','EĀ 50.4')]
        f['details'] += ['royal-observance', 'royal-tradition-witnesses']
family_by_id={f['id']:f for f in families}
assert set(source_mappings)<=discourse_ids
assert all(fid in family_by_id for r in source_mappings.values() for fid in r['family_ids'])
assert all(rid in by_id for r in source_mappings.values() for rid in r['formulation_ids'])

coverage=[
 {'tradition':'Pāli Nikāyas and early Khuddaka','edition':f'SuttaCentral Bilara root-pli-ms, 608381e63a2bfbcdaa81e2624ab7fa5fc39a8eb6; {len(checked_core)}/{core_sources} eligible source contexts read, with actual reading languages recorded','status':'partial','evidence':'#coverage-pali','gaps':'Every retained row in the bounded core register is mapped to a usage or exclusion. Complete semantic deduplication, independent original-language philology and all-witness coverage remain unfinished. The newer targeted original checks do not silently replace the older census edition or the recorded languages of earlier readings.'},
 {'tradition':'Chinese Āgamas','edition':'SuttaCentral/CBETA Taishō Chinese texts. Original readings include SĀ862, SĀ863, SĀ1040, SĀ1325 and SĀ²324, with official XML-P5 file revision 7a838f655fbcc8232caccf9c155857e658452779. SĀ1121, DĀ3, MĀ59, MĀ37, EĀ48.2, EĀ43.2, MĀ67, MĀ68, MĀ199 and EĀ50.4 are separately checked in sc-data revision 9bb38e61575182ffecc36158a3a49655cdc4a6c5','status':'partial','evidence':'#coverage-chinese','gaps':'The earlier leads and the AN10.46–SĀ1121 comparison are reviewed; SĀ862–863 supply only cosmological context. DĀ3 and MĀ59 have complete received-original context readings for two bounded lexical comparisons; neither adds a new counted Pāli observance occurrence. MĀ 37 and EĀ 48.2 add two independently read Chinese contexts for monastic recitation. EĀ 43.2 adds an independently read lay-observance context with distinct aspiration material. MĀ 67, MĀ 68, MĀ 199 and EĀ 50.4 add four complete original-context records for royal narratives, including contextual and negative evidence. EĀ 1.1 also supplies a bounded royal narrative in the collection introduction, without explicit observance. No collection-wide equivalent-term census or exhaustive independent parallel collation has been completed.'},
 {'tradition': 'Sanskrit', 'edition': 'Mahāvastu focal passages (Senart III 210 and 216; Marciniak 2019, pp. 262–263 and 270); SF 292 (Wille 2006, pp. 78–79); SHT 1161 (Sander and Waldschmidt 1985, pp. 158–160, V1–4/R1–4); Bhaiṣajyavastu royal passages (GRETIL, MSV I pp. 111–114)', 'status': 'partial', 'evidence': '#coverage-sanskrit', 'gaps': 'The focal Sanskrit editions and apparatus were read. SHT 1161 now has a printed-fragment review, with the reproduced plate inspected for identification and damage only. No independent manuscript collation or survey of later SHT supplements is claimed. Its observance word and verse are incomplete. SF 292 remains too damaged to resolve the different Mahāgovinda lexical question. The Bhaiṣajyavastu entries refer to the Mahādeva-sūtra and Nimi-sūtra; the local passages do not explicitly name observance. The second printed edition and manuscript have not been independently collated. Historical layers and broader corpus coverage remain open.'},
 {'tradition': 'Tibetan', 'edition': 'Toh333, complete received Tibetan text, Degé sa 263b.6–268a.4; D 1 Bhaiṣajyavastu retreat and Reṇu passages, Kha 269a.1–269b.5 and 270b.3–271a.2; royal narrative Kha 52b.7–56b.6; Esukhia a582cf471b7c85a101035071078032f106a8e536; Q 1030 ge 48b.5–52b.2 (OCR locator; selected folio images verified)', 'status': 'partial', 'evidence': '#coverage-tibetan', 'gaps': 'Toh333 has a complete reading of the normalized Degé digital text, four selected extracts and focused image comparisons with Stok S206, Hemis I He78.04 and Phukdrak F132 for selected boundaries, calendar expressions and numerical wording. Its earlier English reading remains history. Raw OCR is a locator, not a fully checked transcription. The comparative edition is bibliographically located, but its relevant pages are withheld in the inspected public manifest and its apparatus remains unread. Complete manuscript collation, exact calendar periods, historical strata and wider edition coverage remain open. The Bhaiṣajyavastu review remains limited to selected original passages and framing; the royal narrative explicitly attests shared observance without specifying days. Selected Peking folios (Q 1030 ge 50a.8, 50b.1–2 and 5, 51b.7, 52a.2 and 5–6, 52b.1–2) have now been image-checked against the prior Degé reading; full diplomatic collation and wider edition coverage remain open.'},
 {'tradition': 'Other early witnesses', 'edition': 'Independent Chinese sūtras T87, T88 and T89; a focused T 8 ritual and calendar review using sc-data 9bb38e61575182ffecc36158a3a49655cdc4a6c5', 'status': 'partial', 'evidence': '#coverage-other', 'gaps': 'The earlier complete T 8 review is reused; the new reading checks 210c20–211a21 and 212a2–212b13, not the entire source again. A whole sc-data/CBETA edition-equivalence check, exhaustive inventory and historical stratification remain open.'}
]
spec={'concept':'uposatha','reviewed':'2026-12-30','status':'partial',
      'scope':f'{family_count} source-based semantic families with {extract_count} numbered Pāli/Chinese/Tibetan extracts. The bounded register maps {len(mapped_rows)} rows across {len(source_mappings)} indexed source IDs, including {mapped_observance} observance rows across {core_sources} eligible sources. All {len(checked_core)} eligible core source contexts have a recorded reading. The {counts["all_candidates"]} automated discovery rows retain their historical provenance; complete semantic deduplication, original-language philology and non-Pāli corpus coverage remain unfinished.',
      'families':families,'coverage':coverage,'independent_review':'Bounded separate source reviews are documented in study/uposatha/review-notes.md; not a certification of complete available-corpus coverage.'}
(ROOT/'scripts/concept-definitions/uposatha.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n')

summary=['<section id="definitions"><h2>Definitions in the Early Buddhist Texts</h2><p>The sources do not offer just one interchangeable meaning. The following synthesis distinguishes direct descriptions, variants, classifications, functions and contexts. Each item links to its evidence in the <a href="#definition-catalogue">Full Definition Catalogue</a>; outcomes and settings are expressly labelled rather than treated as extra definitions.</p>']
for f in families:
    summary.append(f'<h3><a href="#{f["id"]}">{E(f["title"])}</a></h3><p><em>{f["kind"].capitalize()} description.</em> {E(f["summary"])} '+ '; '.join(a(x) for x in f['sources'])+'.</p>')
    if f["id"] == "def-always":
        summary.append((ROOT/"scripts/uposatha-mn7.fragment").read_text().strip())
summary.append('<p><a href="#definition-coverage">Scope, editions and unresolved candidates →</a></p></section>')

catalog=[f'<section id="definition-catalogue"><h2>Full Definition Catalogue</h2><p>These {family_count} families group the materially different meanings and functions identified in the reviewed scope. The {extract_count} numbered extracts below are evidence records, not {extract_count} independent definitions. Individual repeated lexical occurrences remain in the separate corpus screen. A complete deduplicated formulation inventory and complete parallel census are still pending.</p>']
for f in families:
    rs=' · '.join(f'<a href="#{rid}">{rid}</a>' for rid in f['records'])
    detail_labels={"ea43-2-lay-parallel":"EĀ 43.2: shared practice","ea43-2-aspirations":"EĀ 43.2: aspirations","royal-observance":"Royal observance and its limits","royal-tradition-witnesses":"A further Tibetan witness and two related narrative accounts"}
    ds=' · '.join(f'<a href="#{rid}">{E(detail_labels.get(rid,rid.replace("-"," ")))}</a>' for rid in f['details'])
    catalog.append(f'<article id="{f["id"]}" data-definition-kind="{f["kind"]}"><h3>{E(f["title"])}</h3><p><strong>{f["kind"].capitalize()}.</strong> {E(f["summary"])}</p><p><strong>Original-language evidence and EBS renderings:</strong> {rs}.</p><p><strong>Sources:</strong> '+ '; '.join(a(x) for x in f['sources'])+f'.</p><p><strong>Variants and limits:</strong> {E(f["limits"])}</p>'+ (f'<p>Reader discussion: {ds}.</p>' if ds else '')+'</article>')
catalog.append('</section>')

lexical='''<section id="lexical-analysis"><h2>Lexical Analysis</h2>
<p>“Observance” is the principal English rendering on this page because the attested uses include a day, an undertaking and a communal act. “Fasting” foregrounds food restraint but does not cover the whole semantic range. “Sabbath”, used by some translators, is a translation convention; this study does not infer a weekly cycle from it. Compare <a href="https://suttacentral.net/an7.74/pli/ms#11.1">AN 7.74</a>, <a href="https://suttacentral.net/mn108/pli/ms#10.15">MN 108</a> and <a href="https://suttacentral.net/mn7/pli/ms#20.13">MN 7</a>.</p>
<div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><caption>Attested forms and their contextual uses</caption><thead><tr><th scope="col">Form</th><th scope="col">Use in this context</th><th scope="col">Witness</th></tr></thead><tbody>
<tr><th scope="row" lang="pi">uposatho</th><td>The observance, as subject of the description.</td><td><a href="https://suttacentral.net/an8.41/pli/ms#2.1">AN 8.41:2.1</a></td></tr>
<tr><th scope="row" lang="pi">uposathaṁ upavasati</th><td>One observes the observance.</td><td><a href="https://suttacentral.net/mn83/pli/ms#3.3">MN 83:3.3</a></td></tr>
<tr><th scope="row" lang="pi">uposathaṁ karissāmi</th><td>I will perform uposatha: institutional usage in Devadatta’s announcement.</td><td><a href="https://suttacentral.net/ud5.8/pli/ms#2.3">Ud 5.8:2.3</a></td></tr>
<tr><th scope="row" lang="pi">tadahuposathe</th><td>On that observance day: narrative/calendar wording.</td><td><a href="https://suttacentral.net/mn109/pli/ms#2.1">MN 109:2.1</a></td></tr>
<tr><th scope="row" lang="pi">uposathika</th><td>A person observing; the inflected form depends on its sentence.</td><td><a href="https://suttacentral.net/dn26/pli/ms#5.11">DN 26:5.11</a>; <a href="https://suttacentral.net/an7.74/pli/ms#11.1">AN 7.74:11.1</a></td></tr>
<tr><th scope="row" lang="pi">ariyuposatha</th><td>Noble observance; contrasted with two criticized forms.</td><td><a href="https://suttacentral.net/an3.70/pli/ms#2.3">AN 3.70:2.3</a></td></tr>
<tr><th scope="row" lang="lzh">齋 · 齋戒 · 八支齋 · 八關齋</th><td>Chinese observance expressions in the reviewed witnesses; their shared characters do not prove identity of every practice.</td><td><a href="https://suttacentral.net/ma202">MĀ 202</a>; <a href="https://suttacentral.net/ea24.6">EĀ 24.6</a>; <a href="https://suttacentral.net/t89">T89</a></td></tr>
<tr><th scope="row" lang="lzh">說戒</th><td>Recitation of precepts in MĀ 93’s corresponding purity verse; retain this lexical difference.</td><td><a href="https://suttacentral.net/ma93">MĀ 93</a></td></tr>
</tbody></table></div>
<p>The discovery expression <code>[^\\W\\d_]*posath[^\\W\\d_]*</code> retains compounds, forms with long <span lang="pi">ū</span> and elided initial <span lang="pi">u</span>. A second expression searches forms beginning <span lang="pi">upavas-, upavās-</span> and <span lang="pi">upavutth-</span>. The broad search also catches proper names: the elephant Uposatha and a paccekabuddha named Uposatha are explicitly excluded from observance evidence. See the <a href="uposatha-corpus-manifest.json">edition, patterns and exclusion list</a>.</p>
<p>The complete DN 19/DĀ 3 comparison clarifies a sacrificial recollection without settling upavutthassa. The DN 30/MĀ 59 comparison establishes that the Chinese discourse has no counterpart to the difficult Pāli compound. A dictionary-supported interpretation of that compound remains provisional. <a href="#mahagovinda-lexical-comparison">DN 19 / DĀ 3</a>; <a href="#lakkhana-parallel-limit">DN 30 / MĀ 59</a>. <a href="lexical-review-2026-12-29.json">Original-witness review and source provenance</a>.</p>
<p>The subsequent Mahāgovinda review adds positive T 8 and Mahāvastu evidence, corrects the older Sanskrit calendar reading through the critical apparatus and documents the damage limit of SF 292. The DN 30 compound remains provisional after a bounded comparison of other ālaya uses. These focused checks do not change the Pāli census or duplicate complete-context records. <a href="#mahagovinda-editions">T 8, Mahāvastu and SF 292</a>; <a href="mahagovinda-review-2026-12-29.json">Source provenance and edition limits</a>.</p>
<p>SHT 1161 adds a surviving Sanskrit comparison for the correction of Sakka’s verse: both remaining defilements and unfreedom from birth and suffering appear in its damaged text. Its observance word is incomplete, and neither a full eight-factor formula nor the preceding kings’ inspection narrative survives. The previously missing edition and page locator are now supplied without changing the historical census or counting the fragment as a complete discourse. <a href="#sht1161-fragment">Sanskrit fragment comparison</a>; <a href="sht1161-review-2026-12-30.json">SHT 1161: source record and limits</a>.</p>
<p>A focused semantic comparison now distinguishes the attested observance verb from the separately stated food rules. The Tibetan Bhaiṣajyavastu reply to Reṇu has also been checked in the original: it describes compassion and seclusion without an explicit observance term in that reply. The precise DN 19 ritual remains open. <a href="#observance-verb-and-food">Pāli semantic comparison</a>; <a href="#mahagovinda-tibetan-reply">Tibetan original comparison</a>; <a href="observance-semantics-2026-12-29.json">Review and source provenance</a>.</p>
<p>These are contextual lexical observations. Full independent morphological verification and token-to-translation alignment remain open; the shared Pāli lookup is a study aid, not proof of those tasks’ completion.</p></section>'''

def source_passage(r):
    label = r.get('source_citation',r['uid'].upper())
    if r['refs']:
        label += ':' + r['refs'][0].split(':')[1]
        if len(r['refs'])>1: label += '–' + r['refs'][-1].split(':')[1]
    if r.get('excerpt'): label += ' (' + r.get('excerpt_label', 'selected phrase') + ')'
    mirror=f' · <a href="{r["mirror_url"]}">Chinese edition and reference</a>' if r.get('mirror_url') else ''
    provenance=''.join(f' data-{attr}="{E(r[key],quote=True)}"' for attr,key in [('first','source_first'),('last','source_last'),('source-revision','source_revision')] if r.get(key))
    translation_attrs=(' data-translation="ebs"'+provenance) if r.get('source_revision') else ''
    attribution=r['attribution'].rstrip('.')+'.'
    return f'<figure class="ebs-source-passage"><blockquote lang="{r["lang"]}"{provenance}>{E(r["original"])}</blockquote><blockquote lang="en"{translation_attrs}>{E(r["translation"])}</blockquote><figcaption>{E(attribution)} <a href="{r["url"]}">{E(label)}</a>{mirror}.</figcaption></figure>'

formulations=[f'<section id="unique-formulations"><h2>Unique Formulations</h2><p>The following {extract_count} numbered source extracts preserve the wording underlying the catalogue. They include definitions, functional descriptions, variants, results and contextual qualifications, with the role of each passage explained. This is a reviewed reader within a larger unfinished deduplication task; it is not a claim that every distinctive corpus formulation is already translated here.</p><p><a href="formulations.csv">Download formulations.csv</a> · <a href="formulations.json">Download formulations.json</a>. English renderings are labelled EBS translations. Pāli originals are taken from the pinned Bilara edition; Chinese extracts preserve the cited received text. The four Tibetan extracts preserve selected wording from the pinned Degé digital transcription. Selected passages and phrases are identified; omitted repetition is not reconstructed.</p>']
for r in records:
    refs=' · '.join(a(s(r['uid'],ref,ref.split(':')[1])) for ref in r['refs'])
    formulations.append(f'<details id="{r["id"]}" class="source-record"><summary>{r["id"]} · {E(r["title"])}</summary>'+source_passage(r)+ (f'<p class="source-segments">Exact segments: {refs}.</p>' if refs else '')+f'<p><strong>Context and limits:</strong> {E(r["notes"])}</p></details>')
formulations.append('</section>')

occurrence=f'''<section id="occurrence-register"><h2>Complete Occurrence Register</h2>
<p><strong>Bounded occurrence mapping complete; wider research remains open.</strong> The shared engine screened {scanned['core']['files']:,} core Pāli source files containing {scanned['core']['segments']:,} segments. Its broad lexical search found {counts['core_lexical_nonheading_segments']} non-heading core segments across {counts['core_lexical_nonheading_discourse_ids']} source IDs. The explicit exclusions include {counts['proper_name_excluded_segments']} proper-name segments and {counts['summary_excluded_segments']} closing summaries, leaving <strong>{core_segments} observance rows across {core_sources} eligible sources</strong>. Source IDs, segments, word tokens and independent formulations are different units.</p>
<p>The <a href="source-mappings.json">source-level register</a> maps all {len(mapped_rows)} retained rows across {len(source_mappings)} indexed sources, including headings, exclusions and one unresolved related form. All {mapped_observance} observance rows have a documented usage and family relationship. Direct quotation in an extract is distinguished from contextual grouping; repetition is preserved. This bounded mapping does not complete the wider deduplication or all-witness survey.</p>
<p>The separate review log contains {len(reviewed)} context-review records. All {len(checked_core)} eligible core Pāli source IDs have a documented complete-discourse context reading, with the actual reading languages retained. The log also includes Chinese comparisons, contextual sources, a separate exclusion review and Toh333, now read in the complete received Tibetan digital text. The earlier English-only Toh333 reading remains in its review history; this upgrade does not add a second context record. It does not claim that every indexed or excluded source received the same kind of full reading. SĀ861–863 remain cosmological context without observance wording.</p>
<p>The 29 December review identifies <a href="https://suttacentral.net/an3.70/pli/ms#41.4">AN 3.70:41.4</a> as a closing collection summary. Its exact wording remains in the discovery output and in the exclusion register. The separate <a href="https://suttacentral.net/an10.23/pli/ms#5.4">AN 10.23:5.4</a> match denotes a household dependent in its comparison and is excluded from observance evidence. <a href="https://suttacentral.net/dn19/pli/ms#47.24">DN 19:47.24</a> remains an unresolved related form in a retreat context.</p>
<p><a href="register.html">Open the source-by-source register →</a></p>
<ul><li><a href="uposatha-screen.csv">uposatha-screen.csv</a> — all {counts['all_candidates']} discovery rows, with exact text, segment links, scope and exclusions.</li><li><a href="uposatha-discourse-candidates.csv">uposatha-discourse-candidates.csv</a> — indexed source IDs and matching segments.</li><li><a href="context-reviews.json">context-reviews.json</a> — recorded reading languages, evidence and qualifications.</li><li><a href="uposatha-corpus-manifest.json">uposatha-corpus-manifest.json</a> — the census edition, search expressions, counts and limitations.</li></ul>
<p>Raw discovery fields still marked “pending” preserve the original automated export. They are historical provenance, not the current editorial review status; the context log and occurrence mappings supply that status separately. The {scanned['scope-review']['files']:,} Pāli files outside the declared early-discourse core remain a separate scope-review queue. No non-Pāli corpus was screened by this Pāli index, and the independently read Chinese witnesses do not constitute a complete Chinese lexical census.</p></section>'''

comparative='''<section id="comparative-studies"><h2>Comparative Studies</h2>
<p>Correspondence is recorded at the level actually supported by the texts. A close parallel, a shorter related teaching, a shared verse and a merely contextual association are different kinds of evidence.</p>
<div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><caption>Selected independently examined comparisons</caption><thead><tr><th scope="col">Witnesses</th><th scope="col">Shared material</th><th scope="col">Material difference or limit</th></tr></thead><tbody>
<tr><th scope="row"><a href="https://suttacentral.net/an3.70">AN 3.70</a> / <a href="https://suttacentral.net/ma202">MĀ 202</a></th><td>Three types, eight factors, five recollections, cleansing imagery and heavenly results.</td><td>Recollections precede factors in AN; MĀ gives factors first. MĀ varies lifelong/day-and-night wording and the order of the last factors.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/mn83">MN 83</a> / <a href="https://suttacentral.net/ma67">MĀ 67</a> / <a href="https://suttacentral.net/ea50.4">EĀ 50.4</a></th><td>Royal ethical traditions, generosity and recurring observance.</td><td>MN explicitly dates observance; MĀ dates giving, and EĀ names six days without listing dates. All distinguish former practice from liberation.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/dn17">DN 17</a> / <a href="https://suttacentral.net/ma68">MĀ 68</a>; <a href="https://suttacentral.net/mn129">MN 129</a> / <a href="https://suttacentral.net/ma199">MĀ 199</a></th><td>Royal treasures and a wheel-turning ruler.</td><td>The two Pāli texts explicitly date the wheel appearance to observance; MĀ 68 abbreviates by cross-reference and MĀ 199 compresses the comparison. The elephant’s name is not an observance occurrence.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an8.41">AN 8.41</a> / <a href="https://suttacentral.net/ea43.2">EĀ 43.2</a></th><td>Eight restraints and following the arahants’ example.</td><td>EĀ reverses the final factors, specifies calendar dates and a spoken undertaking, and adds a long aspiration and past-Buddha narrative not found in AN. <a href="#ea43-2-aspirations">Detailed comparison</a>.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t87">T87</a></th><td>A close independent observance teaching with eight factors and five recollections.</td><td>Buddha-Dhamma observance terminology; six monthly days; after-midday food restriction; added wakefulness wording; jewel simile.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t88">T88</a></th><td>Arahant emulation, eight factors and cleansing reflections.</td><td>Explicit six dates, household instruction, honey-water allowance, next-day joy and permission for more frequent observance. Not a verbatim five-recollection counterpart.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/ea24.6">EĀ 24.6</a></th><td>Observance days, ethical undertaking and guardian-kings material.</td><td>Instruction from the fourfold assembly, confession and expanded aspirations. Received features are not all automatically assigned to the earliest common layer.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t89">T89</a></th><td>A concise independent eight-factor undertaking.</td><td>Named participant and explicit avoidance of inducing some transgressions in others; an immeasurable-merit river comparison.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an10.46">AN 10.46</a> / <a href="https://suttacentral.net/sa1121">SĀ 1121</a></th><td>Irregular observance, a wealth comparison, progressively shorter training periods and noble attainments.</td><td>AN includes assured stream-entry; SĀ explains the higher two fruits by the described person’s previous stream-entry. Practice qualifications, meditative wording and time formulations differ. <a href="#stream-entry">Detailed comparison</a>.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an3.38">AN 3.38</a> / <a href="https://suttacentral.net/sa1117">SĀ 1117</a> / <a href="https://suttacentral.net/sa-2.46">SĀ²46</a></th><td>Calendar wording and the correction of Sakka’s verse.</td><td>These do not reproduce the whole Visākhā eight-factor/five-recollection discourse. They are partial or thematic correspondences.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/mn7">MN 7</a> / <a href="https://suttacentral.net/ma93">MĀ 93</a></th><td>Purity reframed through conduct rather than river bathing.</td><td>Always uposatha in Pāli; continual precept recitation in Chinese. The surrounding defilement list and narrative ending also differ.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/sa861">SĀ 861</a>, <a href="https://suttacentral.net/sa862">862</a>, <a href="https://suttacentral.net/sa863">863</a></th><td>Heavenly lifespans and the later destinations of ordinary and noble disciples.</td><td>All three are read as cosmological context. Their bodies contain no observance teaching or observance vocabulary; they are not counted as lexical attestations or complete parallels of AN 3.70.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an10.167">AN 10.167</a> / <a href="https://suttacentral.net/sa1040">SĀ 1040</a></th><td>A brahmin reports a rite; the Buddha distinguishes an ethical practice.</td><td>SĀ1040 has an unnamed brahmin, giving and merit, no fire rite and no refuge ending. Its action-based reply is closer to AN10.167 than to AN10.119’s wrong path factors.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/sn10.5">SN 10.5</a> / <a href="https://suttacentral.net/sa1325">SĀ 1325</a> / <a href="https://suttacentral.net/sa-2.324">SĀ²324</a></th><td>Eightfold observance, a mother’s protective claim and the spirit’s reaffirmation.</td><td>Different reported authorities. Both Chinese versions explicitly narrate a precept breach and a later renunciant path to arahantship; the received Pāli does not supply these episodes. <a href="#protection-and-conduct">Detailed comparison</a>.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an8.20">AN 8.20</a> / <a href="https://suttacentral.net/ud5.5">Ud 5.5</a></th><td>Impure assembly, expulsion, delegation of observance and Pātimokkha, ocean comparisons.</td><td>Clause order and wording differ. AN abbreviates its middle ocean comparisons; Ud has the fuller series and its own closing udāna. This is a close correspondence within Pāli, without a claim of independent transmission or historical priority.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/ma37">MĀ 37</a> / <a href="https://suttacentral.net/ea48.2">EĀ 48.2</a></th><td>Fifteenth-day assembly, refusal to recite in an impure assembly and transfer of recitation to the monks.</td><td>MĀ retains eight ocean analogies with different applications. EĀ specifies the reciter’s competence, then describes earlier Buddhas, rule formation and formal purity questions instead of the ocean analogies. <a href="#monastic-parallels">Detailed comparison</a>.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/sn8.7">SN 8.7</a> / <a href="https://suttacentral.net/snp3.12">Sn 3.12</a></th><td>An outdoor observance gathering at Migāra’s mother’s dwelling.</td><td>A related setting formula, not an established discourse parallel. SN8.7 has pavāraṇā and an already liberated assembly; Sn3.12 has paired contemplations and an attainment report during instruction.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/dn19">DN 19</a> / <a href="https://suttacentral.net/da3">DĀ 3</a></th><td>Mahāgovinda’s retreat, Brahmā encounter and renunciation.</td><td>The corresponding reply has sacrificial imagery in Pāli and quiet seclusion in Chinese. The full-moon notices occur at different narrative levels. Upavutthassa remains unresolved.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t8/lzh/taisho">T 8</a> / <a href="https://github.com/suttacentral/sc-data/blob/9bb38e61575182ffecc36158a3a49655cdc4a6c5/html_text/san/vinaya/san-lo-mvu/san-lo-mvu85.html">Mahāvastu</a> / <a href="https://iriab.soka.ac.jp/content/pdf/blsf/BackIssues-BLSF%20%28I-III%29A______BLSF%20vol.%201.pdf#page=83">SF 292</a></th><td>T 8 preserves the ritual and an explicit poṣadha date. Mahāvastu also has a related lexical form in the reply to Reṇu.</td><td>The critical Sanskrit edition corrects the calendar reading. SF 292 is damaged, not evidence of an original omission. Neither comparison supplies the eight factors or settles the word’s exact sense. <a href="#mahagovinda-editions">Focal edition review</a>.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/dn30">DN 30</a> / <a href="https://suttacentral.net/ma59">MĀ 59</a></th><td>Thirty-two marks and the ruler/Buddha alternatives.</td><td>MĀ 59 has no counterpart to the past-action explanations, uposatha conduct clusters or DN 30:1.6.3. The discourse-level relation does not settle that verse’s compound.</td></tr>
</tbody></table></div>
<h3 id="sht1161-source">SHT 1161: the located Sanskrit fragment</h3>
<p>The earlier manuscript lead is now located in Lore Sander and Ernst Waldschmidt, Sanskrithandschriften aus den Turfanfunden, Teil 5 (Stuttgart, 1985), catalogue 1161, pp. 158–160, Tafel 67. The catalogue gives the shelfmark Sg 814 (T II S 19ᵃ) and describes three joined pieces from the middle of one leaf, with four lines on each side. SHT Sutta 55 remains the distinct catalogue-group identifier. The reviewed unit is the complete printed remnant V1–4 and R1–4 with its notes, not a complete surviving discourse. <a href="https://content.staatsbibliothek-berlin.de/dc/187961670X-0170/full/full/0/default.jpg">SHT V, pp. 158–160</a>; <a href="https://content.staatsbibliothek-berlin.de/dc/187961670X-0171/full/full/0/default.jpg">SHT V, p. 159</a>; <a href="https://content.staatsbibliothek-berlin.de/dc/187961670X-0172/full/full/0/default.jpg">p. 160, R4</a>; <a href="sht1161-review-2026-12-30.json">SHT 1161: source record and limits</a>.</p>
<p>The edition’s own key distinguishes damaged or uncertain letters in square brackets from supplied text in round brackets. Plus signs mark lost, unrestored syllabic units; dots mark unreadable remains. V names the front and R the back. These conventions remain visible in the selected original forms. The separate manuscript images labelled 1161 V and 1161 R were inspected, but no independent palaeographic transcription or survey of later supplements is claimed. At the SHT1161 review stage, the Pāli census, 77 numbered extracts, 16 families and 68 context records were unchanged. The later Toh333 review below adds four extracts within the existing families. <a href="https://content.staatsbibliothek-berlin.de/dc/187961670X-0294/full/full/0/default.jpg">Transcription symbols, p. 282</a>; <a href="https://content.staatsbibliothek-berlin.de/dc/187961670X-0455/full/full/0/default.jpg">Tafel 67</a>; <a href="#sht1161-fragment">Read the passage comparison</a>.</p>
<h3 id="tibetan-comparison">Toh333: the Tibetan original and its limits</h3>
<p>The complete received Tibetan text of the Vasiṣṭha discourse has now been read in the pinned Esukhia transcription of the Degé Kangyur, volume 72, sa 263b.6–268a.4. This supersedes the earlier translation-only limitation while preserving that review in the context log. Four selected original passages and direct EBS translations are registered as UPO-T001–T004. <a href="https://github.com/Esukhia/derge-kangyur/blob/a582cf471b7c85a101035071078032f106a8e536/text/072_%E0%BD%98%E0%BD%91%E0%BD%BC%E0%BC%8B%E0%BD%A6%E0%BE%A1%E0%BD%BA%E0%BC%8D_%E0%BD%A6.txt#L4198-L4268">Toh333, complete Tibetan text</a>; <a href="#toh333-original">Teaching, conclusion and comparison</a>; <a href="toh333-review-2026-12-30.json">Toh333: source record and limits</a>.</p>
<p>The Degé electronic edition is normalized and annotated. Its four selected extracts retain the cited wording and avoid correction markers. A later focused review compares calendar expressions and numerical statements with selected Stok S206 images, distinguishes raw OCR from image readings, and records the exact title and colophon boundaries. It preserves the earlier complete Degé reading and does not add another complete-context record. Broader Tibetan edition coverage remains partial. <a href="#toh333-calendar-numerals">Calendar and numerical findings</a>; <a href="toh333-editions-2026-12-30.json">Edition comparison: evidence and remaining questions</a>; <a href="https://iiifpres.bdrc.io/vo:bdr:I3779/manifest">Stok volume 72 image manifest</a>.</p>
<p id="toh333-further-sources">A further selected-image review covers Hemis I He78.04, ngi 54a.3–60b.1, and Phukdrak F132, na 317b.8–323b.5 including its colophon. It records new numerical differences, qualified calendar readings and a Phukdrak title variant. Raw OCR and its duplicated Hemis line labels remain separate from image evidence. The comparative edition, volume 72, pp. 757–767, is bibliographically verified, but its relevant pages are withheld in the inspected public image manifest and its apparatus remains unread. No additional complete-context record is added. <a href="#toh333-further-editions">New manuscript findings</a>; <a href="toh333-further-editions-2026-12-30.json">Further edition review and access record</a>.</p>
<h3 id="tibetan-mahagovinda-comparison">Bhaiṣajyavastu: a bounded Tibetan original comparison</h3>
<p>The Mahāgovinda story’s retreat and complete local Reṇu exchange have been checked at Kha 269a.1–269b.5 and 270b.3–271a.2 in the pinned Tibetan original. The reply describes compassion and secluded meditation, without an explicit observance or fasting term or the sacrifice, fire and kusa sequence. Its narrative opening and closing identify the former-life frame. This source comparison is separate from Toh333 above and does not establish a date for the whole Vinaya narrative. <a href="https://github.com/Esukhia/derge-kangyur/blob/a582cf471b7c85a101035071078032f106a8e536/text/002_%E0%BD%A0%E0%BD%91%E0%BD%B4%E0%BD%A3%E0%BC%8B%E0%BD%96%E0%BC%8D_%E0%BD%81.txt#L4307-L4314">D 1, Kha 270b.3–271a.2</a>; <a href="#mahagovinda-tibetan-reply">Full comparison and limits</a>; <a href="observance-semantics-2026-12-29.json">Source record and limits</a>.</p>
<h3 id="secondary-comparisons">What the uploaded comparative study adds</h3>
<p>Anālayo’s <cite>A Comparative Study of the Majjhima-nikāya</cite>, volume II, pp. 625–626, compares MN 108 with MĀ145 and notes the role of common recitation and disciplinary accountability; the Chinese account also has Dhamma instruction producing joy and respect. On p. 630, note 214, he identifies the difference between MN 109’s full-moon setting and SĀ58’s afternoon setting. These are explicitly attributed secondary comparisons from the uploaded study. They are not added to the count of Chinese texts independently read in full for this page. <a href="https://suttacentral.net/mn108">MN 108</a>; <a href="https://suttacentral.net/ma145">MĀ 145</a>; <a href="https://suttacentral.net/mn109">MN 109</a>; <a href="https://suttacentral.net/sa58">SĀ 58</a>.</p>
<p>Volume II, p. 835, note 82, also cautions that MN 146’s fourteenth- and fifteenth-day moon comparisons do not necessarily date the instruction to those observance days. This agrees with the direct contextual reading above. The parallels identified on p. 831 remain bibliographic leads in this study; a scholarly description is not counted as a new independent reading of those witnesses. <a href="https://suttacentral.net/mn146/pli/ms#15.2">MN 146:15–16</a>; <a href="https://suttacentral.net/mn146/pli/ms#27.2">27.2–5</a>.</p>
</section>'''

findings='''<section id="research-findings"><h2>Research Findings</h2>
<h3 id="ethics-and-gladness">Restraint and gladness belong together</h3>
<p><strong>Explicit evidence:</strong> AN 3.70 and MĀ202 join ethical restraint, recollection and the calming or clearing of the mind with gladness. Recollection of one’s own conduct is explicit. <strong>EBS synthesis:</strong> uposatha provides a concentrated occasion for the ethical and affective dimensions of the path to support each other. This supports the wider investigation of <a href="/study/sila/index.html">sīla</a>, <a href="/study/anussati/index.html">anussati</a> and <a href="/study/piti/index.html">pīti</a>, without making these terms synonymous. <a href="https://suttacentral.net/an3.70/pli/ms#13.3">AN 3.70:13–15</a>; <a href="https://suttacentral.net/ma202">MĀ 202</a>.</p>
<h3 id="necessary-and-sufficient">Conditions are not automatic guarantees</h3>
<p>AN 10.46 makes a strong attainment claim with explicit qualifications. AN 8.42 instead emphasizes heavenly possibilities, and Thig 2.7 distinguishes a previous heavenly aspiration from a later renunciant perspective. These passages support examining the observer’s orientation and practice; they do not license a single guaranteed outcome from the calendar date or an external checklist. <a href="https://suttacentral.net/an10.46">AN 10.46</a>; <a href="https://suttacentral.net/an8.42">AN 8.42</a>; <a href="https://suttacentral.net/thig2.7">Thig 2.7</a>.</p>
<h3 id="ritual-and-purity">A rite’s setting is not the Buddha’s prescription</h3>
<p>AN 10.119 and AN 10.167 report Jāṇussoṇi’s fire ceremony on uposatha. The Buddha’s reply reinterprets “descent” through abandonment: ten wrong path factors in the former, ten unwholesome courses in the latter. The ceremony belongs to the brahmin’s report. Neither text should be catalogued as the Buddha prescribing fire worship or defining a ten-factor lay uposatha. <a href="https://suttacentral.net/an10.119/pli/ms#4.1">AN 10.119:4–15</a>; <a href="https://suttacentral.net/an10.167/pli/ms#4.1">AN 10.167:4–15</a>.</p>
<p>SĀ 1040 strengthens the need for this distinction. Its <span lang="lzh">齋法 / 法齋</span> belongs to the narrator’s and the unnamed brahmin’s account. The Buddha’s different <span lang="lzh">捨行</span> is explained through ethical relinquishment. The Chinese rite includes giving and making merit, without a fire ceremony; its received abbreviations and sexual-conduct wording remain distinct. <a href="https://suttacentral.net/sa1040/lzh/taisho">SĀ 1040, T02.99.272a10–b07</a>; <a href="#UPO-C018">reported observance</a>; <a href="#UPO-C019">the Buddha’s response</a>.</p>
<h3 id="calendar-is-not-definition">A lexical occurrence can be only a date</h3>
<p>In MN 79 and MN 80, uposatha supplies the date of the full moon within an argument about incomparable brightness. The word is present, but the passage does not define the observance or prescribe its factors. Similarly, royal, monastic, contemplative and schismatic settings need their own context labels. This is why the occurrence register and definition catalogue are separate outputs. <a href="https://suttacentral.net/mn79/pli/ms#16.2">MN 79:16–17</a>; <a href="https://suttacentral.net/mn80/pli/ms#9.2">MN 80:9–10</a>; <a href="https://suttacentral.net/ud5.8">Ud 5.8</a>.</p>
<h3 id="editorial-review">Critical review and consequences for EBS</h3>
<p>A separate source review corrected several tempting overstatements: there is no identical order of practice across the Visākhā witnesses; AN 3.70 has five recollections, not six; T87 qualifies any blanket statement about sleep; the nāga texts and Mittā’s verses prevent an attainment-exclusive or human-only definition; MN 7 broadens a calendar-only definition; and AN 10.119 must not be confused with AN 10.167. Full references and actual reading scope are recorded in <a href="review-notes.md">review-notes.md</a> and <a href="context-reviews.json">context-reviews.json</a>.</p>
<p>The bounded occurrence register now records every retained core row, including repetition, direct extract links, contextual grouping and explicit exclusions. The AN10.46–SĀ1121 comparison adds a variant within the existing path family. Earlier distinctions remain: MN146’s similes, DN30’s cumulative action clusters, AN3.37’s correction of Sakka and the different Chinese endings to the Sānu story. The newer targeted checks retain their own source pins and do not overwrite the older census. <a href="semantic-review-2026-12-29.json">29 December semantic review</a>; <a href="followup-provenance.json">earlier follow-up provenance</a>.</p>
<p>The relevant EBS discussions of ethical conduct, recollection, joy and the path are cross-linked with these qualifications. The study is published as a substantive, revisable concept article. It is not marked as a completed all-witness survey: the remaining candidates, philological checks and Sanskrit/Tibetan gaps are explicit below.</p>
</section>'''

cov=[f'<section id="research-coverage"><h2>Research Coverage</h2><div id="definition-coverage"><h3>Definition catalogue: scope and remaining work</h3><p>Reviewed 30 December 2026. {family_count} semantic families and {extract_count} source extracts are catalogued: {extract_languages["pi"]} Pāli, {extract_languages["lzh"]} Chinese and {extract_languages["bo"]} Tibetan. The bounded occurrence mapping is complete for the declared index. “All identified” refers to meanings and functions established within this reviewed scope, not to every surviving early witness.</p></div>']
for item in coverage:
    cov.append(f'<section id="{item["evidence"][1:]}"><h3>{E(item["tradition"])}</h3><p><strong>{E(item["status"].replace("-"," ").capitalize())}.</strong> {E(item["edition"])}.</p><p><strong>Remaining gaps:</strong> {E(item["gaps"])}</p></section>')
cov.append(f'<h3 id="review-counts">What the counts measure</h3><p>The automated screen has {counts["all_candidates"]} rows, including headings and a separate scope-review queue. The main register maps {len(mapped_rows)} rows across {len(source_mappings)} indexed sources; {mapped_observance} are observance rows across {core_sources} eligible sources. A separate discovery-only list retains {len(discovery_rows)} rows outside that index. The editorial log has {len(reviewed)} context-review records, including readings for all {len(checked_core)} eligible core sources. There are {extract_count} translated source extracts and {family_count} semantic families. These different units must not be added together as a discourse total.</p>')
cov.append('<h3 id="reproducibility">Edition, search and reproducibility</h3><p>The Pāli source snapshot is Bilara <code>608381e63a2bfbcdaa81e2624ab7fa5fc39a8eb6</code>, accessed through the existing EBS corpus artifact. The shared corpus engine and bounded definition-candidate engine returned the same 346 discovery rows. Search uses NFC normalization, lowercase and the existing <span lang="pi">ṃ</span>→<span lang="pi">ṁ</span> normalization. Exact original text is retained separately. The corpus profile is versioned at <a href="/scripts/corpus-profiles/uposatha.json">scripts/corpus-profiles/uposatha.json</a>; see <a href="reproduce.md">reproduce.md</a> for commands, editions and limits.</p><p>The automated candidate files preserve their original pending fields as historical export metadata. Current reading status and bounded occurrence classification are documented separately in the editorial log and source mappings. The 29 December original checks use newer pinned EBS witnesses, recorded in the semantic review, without repinning the older census or claiming new full-discourse readings where earlier reviews were reused. Corpus-wide Chinese equivalents, semantic paraphrases and unavailable witnesses still require separate work.</p><h3 id="translation-and-art">Translations and illustration</h3><p>The short English passage renderings are EBS study translations. Source-language quotations are linked to their editions; no unlicensed modern translation is reproduced at length. Shared Pāli lookup is available, while independent morphology and full bilingual alignment remain open review tasks. The illustration is a symbolic scene of a laywoman listening to a monk beneath a full moon, drawn in the site’s established style. It does not reconstruct the time or appearance of a specific recorded teaching.</p></section>')

related='''<section id="related-concepts"><h2>Related Concepts</h2><p>Uposatha brings several independently studied aspects of the path into a defined occasion. The links below explain those concepts in their wider textual contexts.</p><ul>
<li><a href="/study/sila/index.html">Sīla</a> — ethical conduct and its deliberate cultivation.</li>
<li><a href="/study/anussati/index.html">Anussati</a> — recollection of qualities and teachings.</li>
<li><a href="/study/piti/index.html">Pīti</a> and <a href="/study/sukha/index.html">Sukha</a> — joy and happiness, with their different conditions and contexts.</li>
<li><a href="/study/nekkhamma/index.html">Nekkhamma</a> — renunciation and changes in what attracts the mind.</li>
<li><a href="/study/brahmavihara/index.html">Brahmavihāra</a> — the immeasurable attitudes, including loving-kindness.</li>
<li><a href="/study/appamada/index.html">Appamāda</a> — heedfulness in the practice of the path.</li>
<li><a href="/study/sotapatti/index.html">Sotāpatti</a> — stream-entry and the qualifications of attainment claims.</li>
<li><a href="/study/paritta/index.html">Paritta</a> and <a href="/study/rakkha/index.html">Rakkhā</a> — related protective language and practices; SN10.5 is a thematic connection, not an assertion that the terms are synonyms.</li>
<li><a href="/texts/dhamma-path.html">The Early Buddhist Path</a> and <a href="/research.html">Research Findings</a> — the wider synthesis and its open questions.</li>
</ul><p>Textual study connections: <a href="/texts/mn19.html">MN 19</a> on wholesome and unwholesome thought; <a href="/texts/an5.57.html">AN 5.57</a> on repeated reflection and ethical urgency. Their relevance is thematic; neither is presented as an independent Uposatha definition.</p></section>'''

reader=(ROOT/'scripts/uposatha-reader.html').read_text().replace('<!-- DEFINITIONS -->','\n'.join(summary))
reader=re.sub(r'<!-- QUOTE (UPO-[A-Z]\d+) -->',lambda m:source_passage(by_id[m[1]]),reader)
body=reader+lexical+'\n'.join(catalog)+'\n'.join(formulations)+occurrence+comparative+findings+'\n'.join(cov)+related
toc=[('concept-overview','Overview'),('definitions','Definitions in the early texts'),('eight-factors','The eight factors'),('recollection','Five recollections'),('loving-kindness','The ninth factor'),('calendar-and-community','Dates and community'),('results-and-release','Results and liberation'),('protection-and-conduct','Protection and conduct'),('always-uposatha','Always uposatha'),('practice-outline','A source-based outline'),('lexical-analysis','Lexical analysis'),('definition-catalogue','Full definition catalogue'),('unique-formulations','Source formulations'),('occurrence-register','Occurrence register'),('comparative-studies','Comparative studies'),('research-findings','Research findings'),('research-coverage','Research coverage'),('related-concepts','Related concepts')]
nav='<nav aria-label="Article contents"><ol class="toc">'+''.join(f'<li><a href="#{i}">{E(t)}</a></li>' for i,t in toc)+'</ol></nav>'
head='''<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uposatha — Concept Studies | Early Buddhism Studies</title>
<meta name="description" content="Uposatha in the early Buddhist texts: eight factors, five recollections, loving-kindness, communal observance, definitions and independently examined parallels.">
<link rel="canonical" href="https://earlybuddhismstudies.github.io/study/uposatha/">
<link rel="stylesheet" href="/assets/branches-v1.css?v=plain-line-1"><link rel="stylesheet" href="/assets/dictionary.css?v=editorial-2"><link rel="stylesheet" href="/assets/concept-article.css?v=open-editorial-1">
</head><body data-branch="bodhi" class="concept-article-page">
<header><div class="bar"><a href="/" class="brand">Early Buddhism Studies</a><nav class="headnav" aria-label="Site navigation"><a href="/concepts.html">Concept Studies</a><a href="/research.html">Research Findings</a></nav></div></header>
'''
footer='''<footer class="article-end"><p>Early Buddhism Studies · Concept Studies · Revised 31 December 2026. Bounded occurrence mapping complete; broader philological and comparative review remains open.</p><a href="/concepts.html">Concept Studies</a> · <a href="#top">Back to top ↑</a></footer>
<script defer src="/assets/concept-dictionary-v2.js?v=20261205-2"></script><script defer src="/assets/study-pages-v3.js?v=20261205-2"></script><script type="module" src="/assets/study-account.js?v=workspace-shortcut-29"></script><script type="module" src="/assets/concept-article-layout.js?v=section-names-1"></script><script defer src="/assets/site-navigation.js?v=workspace-shortcut-29"></script>
'''
rail=f'''<aside id="page-links" class="evidence-rail" aria-labelledby="evidence-title"><div class="evidence-header"><p class="evidence-kicker">Textual evidence &amp; research</p><h2 id="evidence-title">Uposatha sources</h2><p class="evidence-caption">{family_count} definition and context families · {extract_count} source extracts. Corpus candidates counted separately.</p><a class="evidence-button" href="#definition-catalogue">Full Definition Catalogue →</a><p><a href="register.html">Source-by-source register</a></p><p class="evidence-status">Source review in progress · gaps disclosed</p></div><nav class="rail-desktop" aria-label="Research materials"><div class="evidence-group"><h3>Core readings</h3><ul><li><a href="https://suttacentral.net/an3.70">AN 3.70 — purification and recollection</a></li><li><a href="https://suttacentral.net/an8.41">AN 8.41 — eight factors</a></li><li><a href="https://suttacentral.net/ma202">MĀ 202 — Visākhā parallel</a></li><li><a href="https://suttacentral.net/mn7">MN 7 — always uposatha</a></li></ul></div><div class="evidence-group"><h3>Review evidence</h3><ul><li><a href="#research-coverage">Coverage and unresolved witnesses</a></li><li><a href="review-notes.md">Separate source reviews</a></li><li><a href="reproduce.md">Reproduce the corpus search</a></li></ul></div></nav></aside>'''
page=head+f'<div class="wrap"><aside class="sidebar"><p class="label">On this page</p>{nav}</aside><main id="top"><div class="article-heading"><p class="crumb"><a href="/">Home</a> / <a href="/concepts.html">Concept Studies</a> / Uposatha</p><p class="eyebrow">Concept Studies</p><h1 lang="pi">Uposatha</h1><p class="subtitle">Observance, restraint and recollection</p></div>{rail}<div class="article-flow study-view" id="uposatha"><details class="mobile-toc"><summary>Contents</summary>{nav}</details><article>'+body+'</article>'+footer+'</div></main></div></body></html>\n'
# Apply the shared presentation rules to the new archive before deriving views.
from template_sync import load_rules, template_version, plan_page
rules=load_rules(ROOT)
spec=rules['templates'][0]
plan=plan_page(page, path='study/uposatha/index.html', template=spec,
               version=template_version(ROOT, rules, spec))
if plan['errors']:
    raise ValueError("Cannot synchronize rendered Uposatha: " + "; ".join(plan['errors']))
page=plan['html']
(OUT/'index.html').write_text(page)

classification_labels={
    'observance':'Observance',
    'excluded-name':'Excluded proper name',
    'excluded-summary':'Excluded closing summary',
    'excluded-heading':'Excluded heading',
    'related-form-lead':'Unresolved related form',
    'excluded-related-form':'Excluded related form',
}
def extract_links(ids):
    return ' · '.join(f'<a href="sources.html#{rid}">{rid}</a>' for rid in ids)
def occurrence_list(rows):
    parts=[]
    for row in rows:
        classification=classification_labels.get(row['classification'],row['classification'])
        details=f'<p><strong>Original segment:</strong></p><p lang="pi">{E(row["original"])}</p>'
        if row.get('speaker'):
            details+=f'<p><strong>Speaker:</strong> {E(row["speaker"])}</p>'
        if row.get('quoted_in'):
            details+='<p><strong>Quoted in:</strong> '+extract_links(row['quoted_in'])+'</p>'
        if row.get('grouped_with'):
            details+='<p><strong>Contextually grouped with:</strong> '+extract_links(row['grouped_with'])+'</p>'
        parts.append(f'<li data-occurrence-classification="{E(row["classification"])}"><details><summary><a href="{E(row["url"])}">{E(row["ref"])}</a> · <span>{E(classification)}</span></summary>{details}</details></li>')
    return '<ul>'+''.join(parts)+'</ul>'
def mapping_details(mapping):
    links=' · '.join(f'<a href="sources.html#{fid}">{E(family_by_id[fid]["title"])}</a>' for fid in mapping['family_ids'])
    if not links:links='No observance family assigned.'
    result='<details><summary>Reviewed family links and limits</summary><p>'+links+'</p><p>'+E(mapping.get('grouping_note',''))+'</p><p>'+E(mapping.get('limits',''))+'</p>'
    variants=mapping.get('wording_variants_against_UPO_P028',[])
    if variants:
        result+='<ul>'
        for variant in variants:
            refs=variant['refs']+variant['comparison_refs']
            citations='; '.join(a(s(ref.split(':')[0],ref.upper(),ref.split(':')[1])) for ref in refs)
            result+=f'<li>{E(variant["note"])} {citations}.</li>'
        result+='</ul>'
    return result+'</details>'
def mapping_row(mapping,status):
    categories=Counter(r['classification'] for r in mapping['occurrences'])
    numbers='<br>'.join(f'{n} <span>{E(classification_labels.get(kind,kind))}</span>' for kind,n in categories.items())
    extracts=extract_links(mapping['formulation_ids'])
    review=f'<p>{E(status)}</p>'+(f'<p>{extracts}</p>' if extracts else '')+mapping_details(mapping)
    return f'<tr><th scope="row"><a href="{E(mapping["url"])}">{E(mapping["uid"].upper())}</a></th><td>{numbers}</td><td>{review}</td><td>{occurrence_list(mapping["occurrences"])}</td></tr>'
regrows=[]
for row in discourse:
    uid=row['discourse']
    mapping=source_mappings.get(uid)
    if mapping:
        if uid in eligible:
            status='Context read; bounded occurrence mapping complete' if uid in review_ids else 'Occurrence mapping recorded; full-context reading pending'
        else:
            status='Exclusion reviewed in context' if uid in review_ids else 'Exclusion classified; full-discourse reading not claimed'
        regrows.append(mapping_row(mapping,status))
    else:
        regrows.append(f'<tr><th scope="row"><a href="https://suttacentral.net/{uid}">{E(uid.upper())}</a></th><td colspan="3">No occurrence mapping recorded.</td></tr>')
discovery_section=''
if discovery_only:
    discovery_regrows=[]
    for mapping in discovery_only:
        status='Context reviewed; excluded related-form match' if mapping['uid'] in review_ids else 'Heading inspected; full-discourse reading not claimed'
        discovery_regrows.append(mapping_row(mapping,status))
    discovery_section=f'''<section id="discovery-only"><h2>Discovery-only exclusions outside the main index</h2><p>These {len(discovery_rows)} rows from {len(discovery_only)} source IDs are retained separately from the {len(source_mappings)}-source register. Heading-only matches establish no body occurrence. AN10.23’s related form was excluded after a recorded complete Pāli reading; it describes a household dependent. Neither category adds an observance family.</p><div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><thead><tr><th scope="col">Source</th><th scope="col">Classification</th><th scope="col">Review and limits</th><th scope="col">Exact discovery match</th></tr></thead><tbody>{''.join(discovery_regrows)}</tbody></table></div></section>'''
reviewrows=[]
for r in reviewed:
    reviewrows.append(f'<tr><th scope="row"><a href="{r["url"]}">{E(r["uid"].upper())}</a></th><td>{E(r["review_language"])}</td><td>{E(r["notes"])}</td></tr>')
open_context_status=('Full-context reading pending: '+ '; '.join(a(s(u,u.upper())) for u in sorted(pending_core))+'.') if pending_core else f'All {core_sources} eligible core Pāli source IDs have a documented complete-context reading. The context-reading queue for this pinned lexical screen is closed.'
regbody=f'''<section id="register-scope"><h2>Scope and reading status</h2><p>The bounded register maps {len(mapped_rows)} rows across {len(source_mappings)} indexed sources. It preserves all {mapped_observance} observance rows across {core_sources} eligible sources, together with headings, named-entity and summary exclusions, and the unresolved related form. A source may repeat an expression without introducing a new definition. Each occurrence keeps its exact original and its classification.</p><p>All {len(checked_core)} eligible core source IDs have a documented complete-context reading; {len(pending_core)} remain pending. The {len(source_mappings)} indexed sources include exclusion-only sources, so the index total is not a count of full-discourse reviews. The separate log has {len(reviewed)} context-review records across the stated languages and evidence roles. <a href="sources.html#research-coverage">Full qualifications</a>.</p><p>Raw “pending” fields in the automated export are preserved as historical provenance. The context log and occurrence mappings record the later editorial status. Mapping the bounded register completes neither semantic deduplication nor independent original-language philology or the non-Pāli inventory.</p><p><a href="uposatha-screen.csv">Download the full discovery CSV</a> · <a href="formulations.csv">Download the reviewed extracts</a> · <a href="context-reviews.json">Read the separate review log</a></p></section>
<section id="core-register"><h2>Pāli source-by-source occurrence index</h2><p>All {len(source_mappings)} indexed sources have an expandable mapping to usage, definition or context families, or an explicit exclusion. “Quoted in” means that the occurrence is contained in the cited extract. “Contextually grouped with” links related evidence without representing it as a direct quotation. The <a href="source-mappings.json">complete mapping data</a> preserve speakers, grouping decisions, variants and limits.</p><div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><thead><tr><th scope="col">Source</th><th scope="col">Mapped classifications</th><th scope="col">Reading, family links and extracts</th><th scope="col">Occurrences and classification</th></tr></thead><tbody>{''.join(regrows)}</tbody></table></div></section>
{discovery_section}
<section id="context-log"><h2>Context-review records and reading limits</h2><p>These {len(reviewed)} records identify the actual reading scope. Earlier English readings with selected original-language checks retain that description; targeted original checks do not silently become new full-discourse reviews. Chinese witnesses are read separately. The existing Toh333 record now includes a complete reading of its received Tibetan digital text, with the earlier English-only reading preserved in its history. The separate Bhaiṣajyavastu and EĀ 1.1 original-passage reviews are not counted as complete-context records. Exclusion review is distinguished from observance evidence.</p><div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><thead><tr><th scope="col">Witness</th><th scope="col">Review language</th><th scope="col">Context and limits</th></tr></thead><tbody>{''.join(reviewrows)}</tbody></table></div></section>
<section id="targeted-royal-reviews"><h2>Additional original-passage reviews</h2><p>These three passage-level checks and the focused Peking edition comparison are separate from the complete-context log and the counted Pāli occurrence register.</p><ul><li><a href="https://suttacentral.net/ea1.1/lzh/taisho#t0551b27">EĀ 1.1, T II 551b27–552b04</a> — Chinese royal narrative in the introduction; no explicit observance.</li><li><a href="https://github.com/Esukhia/derge-kangyur/blob/a582cf471b7c85a101035071078032f106a8e536/text/002_%E0%BD%A0%E0%BD%91%E0%BD%B4%E0%BD%A3%E0%BC%8B%E0%BD%96%E0%BD%8D_%E0%BD%81.txt#L823-L886">D 1 Kha 52b.7–56b.6</a> — Tibetan royal narrative; explicit shared observance at 54b.3, without dates or the list of eight factors. <a href="https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/6bd16fc497db6e899b637aa1d86e8c3869004669/study/uposatha/bhaisajyavastu-peking-folio-followup-2026-12-31.json">Peking folio review and limits</a>.</li><li><a href="https://gretil.sub.uni-goettingen.de/gretil/corpustei/transformations/html/sa_bhaiSajyavastu.htm">Bhaiṣajyavastu, MSV I pp. 111–114</a> — Sanskrit cross-references and generosity verses; no explicit observance in the local entries.</li></ul><p><a href="royal-tradition-ea1-bhaisajyavastu-review-2026-12-30.json">Passage evidence, provenance and remaining questions</a>.</p></section>
<section id="open-candidates"><h2>Remaining review tasks</h2><p>{open_context_status}</p><p>The bounded occurrence mapping is complete. A complete inventory of distinct formulations, independent original-language philology, wider parallel review and non-Pāli corpus discovery remain open. The study is therefore still partial.</p></section>'''

reghead=head.replace('Uposatha — Concept Studies','Uposatha source register — Concept Studies').replace('href="https://earlybuddhismstudies.github.io/study/uposatha/"','href="https://earlybuddhismstudies.github.io/study/uposatha/register.html"')
regnav='<nav aria-label="Register contents"><ol class="toc"><li><a href="index.html">Return to Uposatha study</a></li><li><a href="#core-register">Pāli occurrence index</a></li><li><a href="#discovery-only">Discovery-only exclusions</a></li><li><a href="#context-log">Context-review log</a></li><li><a href="#targeted-royal-reviews">Additional original-passage reviews</a></li><li><a href="#open-candidates">Open candidates</a></li></ol></nav>'
regpage=reghead+f'<div class="wrap"><aside class="sidebar">{regnav}</aside><main id="top"><div class="article-heading"><p class="crumb"><a href="/concepts.html">Concept Studies</a> / <a href="index.html">Uposatha</a> / Source register</p><h1>Uposatha source register</h1><p class="subtitle">Occurrences, exclusions and actual reading scope</p></div><aside class="evidence-rail"><div class="evidence-header"><h2>Research status</h2><p>Corpus search and occurrence mapping are complete for the declared core index. Wider philological, comparative and non-Pāli work remains open.</p><a href="index.html">Return to the study →</a></div></aside><div class="article-flow study-view"><article>'+regbody+'</article>'+footer+'</div></main></div></body></html>\n'
(OUT/'register.html').write_text(regpage)
print(json.dumps({'families':len(families),'source_extracts':len(records),'context_reviews':len(reviewed),'eligible_core_ids':len(eligible),'context_read_core_ids':len(checked_core),'pending_core_ids':len(pending_core),'article_bytes':len(page.encode())},indent=2))

# Maintain deterministic public views from the newly rendered canonical archive.
from split_uposatha_research import main as split_research_views
split_research_views()
