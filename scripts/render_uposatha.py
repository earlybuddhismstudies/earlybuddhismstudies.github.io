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

def s(uid, label=None, segment=None):
    return {'label':label or uid.upper(), 'url':'https://suttacentral.net/'+uid+(('/pli/ms#'+segment) if segment else '')}
def a(src): return f'<a href="{src["url"]}">{E(src["label"])}</a>'
def pids(*nums):return [f'UPO-P{n:03}' for n in nums]
def cids(*nums):return [f'UPO-C{n:03}' for n in nums]
families=[]
def family(id,kind,title,summary,limits,ids,sources,details=None):
    assert all(x in by_id for x in ids),(id,ids)
    families.append({'id':id,'kind':kind,'title':title,'summary':summary,'limits':limits,'records':ids,'sources':sources,'details':details or []})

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
 pids(12,13,14,15,16,17,18,19,20)+cids(3,4,5,6,10,14),[s('an8.41','AN 8.41','2.1'),s('ma202','MĀ 202'),s('t87','T87'),s('t88','T88'),s('t89','T89')],['eight-factors','food-and-rest'])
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
 'Sn 2.14 names the eighth, fourteenth and fifteenth of a fortnight; T88 gives six monthly dates. In royal narratives, too, uposatha names a recurring observance. These are temporal and narrative uses, not additional precept lists.',
 'The meaning of pāṭihāriyapakkha remains unresolved here. The data do not establish one modern Gregorian calendar. MN 79 and MN 80 use the date in a moon-brightness comparison rather than prescribing observance. DN 26’s wheel-treasure narrative also includes the king’s righteous duties.',
 pids(23,40,42)+cids(9,16),[s('snp2.14','Sn 2.14:28','28.1'),s('t88','T88'),s('sa-2.46','SĀ²46'),s('mn83','MN 83','3.3'),s('dn26','DN 26','5.11')],['lunar-dates'])
family('def-ceremony','variant','Receiving instruction and undertaking the observance',
 'EĀ 24.6 depicts asking the fourfold assembly for instruction, acknowledging wrongdoing and undertaking the eightfold observance. T89 supplies a named undertaking and includes not inducing another person to transgress.',
 'These are received procedural formulations, not proof that all valid observances require one identical ceremony or a monk alone. EĀ 24.6 includes expanded religious aspirations; the age of every distinctive feature is not established by its presence in an Āgama.',
 cids(12,13),[s('ea24.6','EĀ 24.6'),s('t89','T89')],['receiving-instruction'])
family('def-community','context','A monastic communal act',
 'MN 108 connects uposatha with assembling, reciting the Pātimokkha and addressing offences. Ud 5.5 assigns recitation to the monks. AN 8.51 has a fortnightly bhikkhunī inquiry and instructional procedure.',
 'This institutional meaning is distinct from the lay eight-factor undertaking. Ud 5.8’s separate observance is Devadatta’s schismatic announcement, not the Buddha’s prescription. The historical development of each procedure and a full Vinaya parallel comparison remain open.',
 pids(27,28,37,41),[s('mn108','MN 108:10','10.14'),s('ud5.5','Ud 5.5:8','8.2'),s('ud5.8','Ud 5.8','2.3'),s('an8.51','AN 8.51:13','13.1')],['monastic-observance'])
family('def-teaching','context','An occasion for hearing and teaching Dhamma',
 'AN 7.52 explicitly invites lay followers to return on uposatha to hear teaching. MN 109, MN 118 and AN 10.67–68 use observance settings for substantial instruction and discussion.',
 'A narrative setting is not a definition imposing that particular teaching or meditation on every observer. MN 118 moves from a pavāraṇā gathering to the following month. Anālayo notes that MN 109’s SĀ58 parallel has an afternoon setting rather than its full-moon frame.',
 pids(29,30,38),[s('an7.52','AN 7.52','1.5'),s('mn109','MN 109','2.1'),s('mn118','MN 118','3.1'),s('an10.67','AN 10.67'),s('an10.68','AN 10.68')])
family('def-food-context','context','Food restraint and meal omission',
 'AN 7.74 mentions the observer not eating a meal within a reflection on life’s limited meals. This supplies descriptive fasting language alongside the more precise factors in AN 8.41.',
 'It is one item in a calculation of missed meals, not an independent prescription of a total twenty-four-hour fast. The more detailed food formulations and their Chinese variants are catalogued with the eight factors.',
 pids(39),[s('an7.74','AN 7.74:11.1','11.1')],['food-and-rest'])
family('def-fruit','functional','Gladness, generosity and heavenly aspirations',
 'Sn 2.14 describes glad giving after observance; T88 describes next-day gladness. AN 8.42 states the possibility of heavenly rebirth. SN 29.3–6 attribute a better-rebirth motivation to nāgas, while Mittā’s verses distinguish her former heavenly aspiration from her present renunciation.',
 'These are stated results, motivations and follow-up practices, not additional defining factors. Heavenly rebirth is an explicit religious claim, not merely a mood metaphor. The different speakers and narrative settings must remain distinct.',
 pids(24,25,35,36)+cids(11),[s('snp2.14','Sn 2.14:29–30','29.1'),s('t88','T88'),s('an8.42','AN 8.42','4.5'),s('sn29.3','SN 29.3–6'),s('thig2.7','Thig 2.7')],['heavenly-results'])
family('def-path','functional','The liberating path and its qualifications',
 'AN 10.46 connects diligent practice as instructed, in a conversation about uposatha, with noble attainments. AN 3.38 and SĀ1117 place the arahant’s freedom above Sakka’s still-conditioned status.',
 'The AN 10.46 result includes heedfulness, ardency, resolution and practice as instructed; it is not an automatic eight-rule guarantee. MN 83’s limit concerns its whole former royal practice, not every Buddhist observance. These are relationships to the path, not a lexical definition of uposatha as stream-entry.',
 pids(26,31)+cids(15),[s('an10.46','AN 10.46','12.9'),s('an3.38','AN 3.38'),s('sa1117','SĀ 1117'),s('mn83','MN 83:21','21.7')],['stream-entry','beyond-heaven'])
family('def-rite-context','context','Reported ritual and the Buddha’s distinct response',
 'AN 10.119 and AN 10.167 place Jāṇussoṇi’s fire rite on uposatha. The Buddha responds with a different meaning of “descent”: abandoning wrong path factors in the former and unwholesome courses of action in the latter.',
 'The word uposatha occurs in the setting and the reported brahmin ceremony. The term directly redefined in the Buddha’s reply is paccorohaṇī. These discourses must not be presented as a ten-factor uposatha definition or as prescribing the fire rite.',
 pids(33,34),[s('an10.119','AN 10.119'),s('an10.167','AN 10.167')],['ritual-and-purity'])

coverage=[
 {'tradition':'Pāli Nikāyas and early Khuddaka','edition':'SuttaCentral Bilara root-pli-ms, 608381e63a2bfbcdaa81e2624ab7fa5fc39a8eb6; licensed Sujato comparisons separately identified in review notes','status':'partial','evidence':'#coverage-pali','gaps':'Full-context and semantic review is still pending for some corpus candidates; all materially distinct formulations and repeated attestation mappings have not yet been exhaustively classified.'},
 {'tradition':'Chinese Āgamas','edition':'SuttaCentral/CBETA Taishō Chinese texts, including independently read MĀ93, MĀ202, EĀ24.6, SĀ1117 and SĀ²46','status':'partial','evidence':'#coverage-chinese','gaps':'No collection-wide equivalent-term census; SĀ862, SĀ863 and SĀ1040 remain unread; not all related passages or abbreviations independently compared.'},
 {'tradition':'Sanskrit','edition':'SuttaCentral relationship catalogue lead SHT Sutta55 / manuscript SHT1161; source text not inspected','status':'not-surveyed','evidence':'#coverage-sanskrit','gaps':'Catalogue identification only; no direct Sanskrit passage review, corpus census or translation.'},
 {'tradition':'Tibetan','edition':'No directly inspected Tibetan uposatha witness in this study','status':'not-surveyed','evidence':'#coverage-tibetan','gaps':'Witness identification, corpus access, lexical equivalents and complete-context comparison remain open.'},
 {'tradition':'Other early witnesses','edition':'Independent Chinese sūtras T87, T88 and T89, SuttaCentral/CBETA Taishō text and accessible mirror','status':'partial','evidence':'#coverage-other','gaps':'Three received witnesses read; further independent or fragmentary early texts have not been exhaustively inventoried. Historical stratification of distinctive features remains unresolved.'}
]
spec={'concept':'uposatha','reviewed':'2026-12-24','status':'partial',
      'scope':'Fifteen source-based semantic families with 59 numbered Pāli/Chinese extracts. Separately: 346 automated candidate rows in 5764 Pāli source files, including 199 core observance candidate segments across 49 source IDs after explicit heading, summary and proper-name exclusions. The candidate screen is not complete contextual or semantic review; non-Pāli corpus coverage remains partial or unsurveyed.',
      'families':families,'coverage':coverage,'independent_review':'Bounded separate source reviews are documented in study/uposatha/review-notes.md; not a certification of complete available-corpus coverage.'}
(ROOT/'scripts/concept-definitions/uposatha.json').write_text(json.dumps(spec,ensure_ascii=False,indent=2)+'\n')

summary=['<section id="definitions"><h2>Definitions in the Early Buddhist Texts</h2><p>The sources do not offer just one interchangeable meaning. The following synthesis distinguishes direct descriptions, variants, classifications, functions and contexts. Each item links to its evidence in the <a href="#definition-catalogue">Full Definition Catalogue</a>; outcomes and settings are expressly labelled rather than treated as extra definitions.</p>']
for f in families:
    summary.append(f'<h3><a href="#{f["id"]}">{E(f["title"])}</a></h3><p><em>{f["kind"].capitalize()} description.</em> {E(f["summary"])} '+ '; '.join(a(x) for x in f['sources'])+'.</p>')
summary.append('<p><a href="#definition-coverage">Scope, editions and unresolved candidates →</a></p></section>')

catalog=['<section id="definition-catalogue"><h2>Full Definition Catalogue</h2><p>These fifteen families group the materially different meanings and functions identified in the reviewed scope. The 59 numbered extracts below are evidence records, not 59 independent definitions. Individual repeated lexical occurrences remain in the separate corpus screen. A complete deduplicated formulation inventory and complete parallel census are still pending.</p>']
for f in families:
    rs=' · '.join(f'<a href="#{rid}">{rid}</a>' for rid in f['records'])
    ds=' · '.join(f'<a href="#{rid}">{E(rid.replace("-"," "))}</a>' for rid in f['details'])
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
<p>These are contextual lexical observations. Full independent morphological verification and token-to-translation alignment remain open; the shared Pāli lookup is a study aid, not proof of those tasks’ completion.</p></section>'''

formulations=['<section id="unique-formulations"><h2>Unique Formulations</h2><p>The following 59 numbered source extracts preserve the wording underlying the catalogue. They include definitions, functional descriptions, variants, results and contextual qualifications, with the role of each passage explained. This is a reviewed reader within a larger unfinished deduplication task; it is not a claim that every distinctive corpus formulation is already translated here.</p><p><a href="formulations.csv">Download formulations.csv</a> · <a href="formulations.json">Download formulations.json</a>. English renderings are labelled EBS translations. Pāli originals are taken from the pinned Bilara edition; Chinese extracts preserve the cited received text. An extract is identified where only part of a segment is quoted.</p>']
for r in records:
    refs=' · '.join(a(s(r['uid'],ref,ref.split(':')[1])) for ref in r['refs'])
    label = r['uid'].upper()
    if r['refs']:
        label += ':' + r['refs'][0].split(':')[1]
        if len(r['refs'])>1: label += '–' + r['refs'][-1].split(':')[1]
    if r.get('excerpt'): label += ' (selected phrase)'
    mirror=f' · <a href="{r["mirror_url"]}">Accessible Chinese edition</a>' if r.get('mirror_url') else ''
    formulations.append(f'<details id="{r["id"]}" class="source-record"><summary>{r["id"]} · {E(r["title"])}</summary><figure class="ebs-source-passage"><blockquote lang="{r["lang"]}">{E(r["original"])}</blockquote><blockquote lang="en">{E(r["translation"])}</blockquote><figcaption>{E(r["attribution"])}. <a href="{r["url"]}">{E(label)}</a>{mirror}.</figcaption></figure>'+ (f'<p class="source-segments">Exact segments: {refs}.</p>' if refs else '')+f'<p><strong>Context and limits:</strong> {E(r["notes"])}</p></details>')
formulations.append('</section>')

reviewed=json.loads((OUT/'context-reviews.json').read_text())['reviewed_witnesses']
assert len({r['uid'] for r in reviewed})==len(reviewed)
review_ids={r['uid'] for r in reviewed}

screen=list(csv.DictReader((OUT/'uposatha-screen.csv').open()))
discourse=list(csv.DictReader((OUT/'uposatha-discourse-candidates.csv').open()))
eligible={r['discourse'] for r in screen if r['scope']=='core' and r['record_type']=='lexical-candidate'}
checked_core=eligible & review_ids
pending_core=eligible-review_ids

occurrence=f'''<section id="occurrence-register"><h2>Complete Occurrence Register</h2>
<p><strong>Corpus census available; complete semantic register still in progress.</strong> The shared engine screened 4,050 core Pāli source files containing 152,301 segments. Its broad lexical search found 214 non-heading core segments across 54 source IDs. Eleven proper-name segments and four closing summaries are retained as explicit exclusions, leaving <strong>199 observance candidates across 49 source IDs</strong>. Source IDs and segments are not counts of individual word tokens or independent doctrines.</p>
<p>The separate context-review log currently covers {len(reviewed)} early discourses or witnesses, including Chinese comparison texts and contextual evidence. Of the 49 core Pāli source IDs in the observance queue, {len(checked_core)} have a documented complete-discourse context reading and {len(pending_core)} still await it. A context reading does not by itself establish complete formulation classification, independent philology or parallel coverage. SĀ861 is deliberately recorded as cosmological context without uposatha wording.</p>
<p><a href="register.html">Open the source-by-source register →</a></p>
<ul><li><a href="uposatha-screen.csv">uposatha-screen.csv</a> — all 346 discovery rows, with exact text, segment links, scope and exclusions.</li><li><a href="uposatha-discourse-candidates.csv">uposatha-discourse-candidates.csv</a> — source IDs and all matching segments; discovery status is preserved.</li><li><a href="context-reviews.json">context-reviews.json</a> — the separate human-readable review evidence and qualifications.</li><li><a href="uposatha-corpus-manifest.json">uposatha-corpus-manifest.json</a> — version, search expressions, counts and limitations.</li></ul>
<p>The 1,714 additional Pāli source files outside the declared early-discourse core remain a separate scope-review queue. Their matches are not adopted as early doctrinal evidence. No non-Pāli corpus was screened by this Pāli index. The Chinese sources in the article were independently located and read; they do not represent a completed Chinese lexical census.</p></section>'''

comparative='''<section id="comparative-studies"><h2>Comparative Studies</h2>
<p>Correspondence is recorded at the level actually supported by the texts. A close parallel, a shorter related teaching, a shared verse and a merely contextual association are different kinds of evidence.</p>
<div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><caption>Selected independently examined comparisons</caption><thead><tr><th scope="col">Witnesses</th><th scope="col">Shared material</th><th scope="col">Material difference or limit</th></tr></thead><tbody>
<tr><th scope="row"><a href="https://suttacentral.net/an3.70">AN 3.70</a> / <a href="https://suttacentral.net/ma202">MĀ 202</a></th><td>Three types, eight factors, five recollections, cleansing imagery and heavenly results.</td><td>Recollections precede factors in AN; MĀ gives factors first. MĀ varies lifelong/day-and-night wording and the order of the last factors.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t87">T87</a></th><td>A close independent observance teaching with eight factors and five recollections.</td><td>Buddha-Dhamma observance terminology; six monthly days; after-midday food restriction; added wakefulness wording; jewel simile.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t88">T88</a></th><td>Arahant emulation, eight factors and cleansing reflections.</td><td>Explicit six dates, household instruction, honey-water allowance, next-day joy and permission for more frequent observance. Not a verbatim five-recollection counterpart.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/ea24.6">EĀ 24.6</a></th><td>Observance days, ethical undertaking and guardian-kings material.</td><td>Instruction from the fourfold assembly, confession and expanded aspirations. Received features are not all automatically assigned to the earliest common layer.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/t89">T89</a></th><td>A concise independent eight-factor undertaking.</td><td>Named participant and explicit avoidance of inducing some transgressions in others; an immeasurable-merit river comparison.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/an3.38">AN 3.38</a> / <a href="https://suttacentral.net/sa1117">SĀ 1117</a> / <a href="https://suttacentral.net/sa-2.46">SĀ²46</a></th><td>Calendar wording and the correction of Sakka’s verse.</td><td>These do not reproduce the whole Visākhā eight-factor/five-recollection discourse. They are partial or thematic correspondences.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/mn7">MN 7</a> / <a href="https://suttacentral.net/ma93">MĀ 93</a></th><td>Purity reframed through conduct rather than river bathing.</td><td>Always uposatha in Pāli; continual precept recitation in Chinese. The surrounding defilement list and narrative ending also differ.</td></tr>
<tr><th scope="row"><a href="https://suttacentral.net/sa861">SĀ 861</a></th><td>Tusita lifespan and the destinations of ordinary and noble disciples.</td><td>Read as a contextual cosmological correspondence. Its short body does not provide an uposatha teaching; it is not counted as a lexical attestation.</td></tr>
</tbody></table></div>
<h3 id="secondary-comparisons">What the uploaded comparative study adds</h3>
<p>Anālayo’s <cite>A Comparative Study of the Majjhima-nikāya</cite>, volume II, pp. 625–626, compares MN 108 with MĀ145 and notes the role of common recitation and disciplinary accountability; the Chinese account also has Dhamma instruction producing joy and respect. On p. 630, note 214, he identifies the difference between MN 109’s full-moon setting and SĀ58’s afternoon setting. These are explicitly attributed secondary comparisons from the uploaded study. They are not added to the count of Chinese texts independently read in full for this page. <a href="https://suttacentral.net/mn108">MN 108</a>; <a href="https://suttacentral.net/ma145">MĀ 145</a>; <a href="https://suttacentral.net/mn109">MN 109</a>; <a href="https://suttacentral.net/sa58">SĀ 58</a>.</p>
</section>'''

findings='''<section id="research-findings"><h2>Research Findings</h2>
<h3 id="ethics-and-gladness">Restraint and gladness belong together</h3>
<p><strong>Explicit evidence:</strong> AN 3.70 and MĀ202 join ethical restraint, recollection and the calming or clearing of the mind with gladness. Recollection of one’s own conduct is explicit. <strong>EBS synthesis:</strong> uposatha provides a concentrated occasion for the ethical and affective dimensions of the path to support each other. This supports the wider investigation of <a href="/study/sila/index.html">sīla</a>, <a href="/study/anussati/index.html">anussati</a> and <a href="/study/piti/index.html">pīti</a>, without making these terms synonymous. <a href="https://suttacentral.net/an3.70/pli/ms#13.3">AN 3.70:13–15</a>; <a href="https://suttacentral.net/ma202">MĀ 202</a>.</p>
<h3 id="necessary-and-sufficient">Conditions are not automatic guarantees</h3>
<p>AN 10.46 makes a strong attainment claim with explicit qualifications. AN 8.42 instead emphasizes heavenly possibilities, and Thig 2.7 distinguishes a previous heavenly aspiration from a later renunciant perspective. These passages support examining the observer’s orientation and practice; they do not license a single guaranteed outcome from the calendar date or an external checklist. <a href="https://suttacentral.net/an10.46">AN 10.46</a>; <a href="https://suttacentral.net/an8.42">AN 8.42</a>; <a href="https://suttacentral.net/thig2.7">Thig 2.7</a>.</p>
<h3 id="ritual-and-purity">A rite’s setting is not the Buddha’s prescription</h3>
<p>AN 10.119 and AN 10.167 report Jāṇussoṇi’s fire ceremony on uposatha. The Buddha’s reply reinterprets “descent” through abandonment: ten wrong path factors in the former, ten unwholesome courses in the latter. The ceremony belongs to the brahmin’s report. Neither text should be catalogued as the Buddha prescribing fire worship or defining a ten-factor lay uposatha. <a href="https://suttacentral.net/an10.119/pli/ms#4.1">AN 10.119:4–15</a>; <a href="https://suttacentral.net/an10.167/pli/ms#4.1">AN 10.167:4–15</a>.</p>
<h3 id="calendar-is-not-definition">A lexical occurrence can be only a date</h3>
<p>In MN 79 and MN 80, uposatha supplies the date of the full moon within an argument about incomparable brightness. The word is present, but the passage does not define the observance or prescribe its factors. Similarly, royal, monastic, contemplative and schismatic settings need their own context labels. This is why the occurrence register and definition catalogue are separate outputs. <a href="https://suttacentral.net/mn79/pli/ms#16.2">MN 79:16–17</a>; <a href="https://suttacentral.net/mn80/pli/ms#9.2">MN 80:9–10</a>; <a href="https://suttacentral.net/ud5.8">Ud 5.8</a>.</p>
<h3 id="editorial-review">Critical review and consequences for EBS</h3>
<p>A separate source review corrected several tempting overstatements: there is no identical order of practice across the Visākhā witnesses; AN 3.70 has five recollections, not six; T87 qualifies any blanket statement about sleep; the nāga texts and Mittā’s verses prevent an attainment-exclusive or human-only definition; MN 7 broadens a calendar-only definition; and AN 10.119 must not be confused with AN 10.167. Full references and actual reading scope are recorded in <a href="review-notes.md">review-notes.md</a> and <a href="context-reviews.json">context-reviews.json</a>.</p>
<p>The relevant EBS discussions of ethical conduct, recollection, joy and the path are cross-linked with these qualifications. The study is published as a substantive, revisable concept article. It is not marked as a completed all-witness survey: the remaining candidates, philological checks and Sanskrit/Tibetan gaps are explicit below.</p>
</section>'''

cov=['<section id="research-coverage"><h2>Research Coverage</h2><div id="definition-coverage"><h3>Definition catalogue: scope and remaining work</h3><p>Reviewed 24 December 2026. Fifteen semantic families and 59 source extracts are catalogued. “All identified” refers to the distinct meanings and functions established within this reviewed scope, not to an assertion that every surviving early witness has been located or read.</p></div>']
for item in coverage:
    cov.append(f'<section id="{item["evidence"][1:]}"><h3>{E(item["tradition"])}</h3><p><strong>{E(item["status"].replace("-"," ").capitalize())}.</strong> {E(item["edition"])}.</p><p><strong>Remaining gaps:</strong> {E(item["gaps"])}</p></section>')
cov.append(f'<h3 id="review-counts">What the counts measure</h3><p>The automated screen has 346 rows, of which 342 match the lexical expression; those numbers include headings and a separate scope-review queue. The early core has 199 remaining observance candidate segments across 49 source IDs after the stated exclusions. The separate editorial log covers {len(reviewed)} source contexts, of which {len(checked_core)} overlap those 49 core IDs. There are 59 translated source extracts and 15 semantic families. These are different units and must not be added together as a discourse total.</p>')
cov.append('<h3 id="reproducibility">Edition, search and reproducibility</h3><p>The Pāli source snapshot is Bilara <code>608381e63a2bfbcdaa81e2624ab7fa5fc39a8eb6</code>, accessed through the existing EBS corpus artifact. The shared corpus engine and bounded definition-candidate engine returned the same 346 discovery rows. Search uses NFC normalization, lowercase and the existing <span lang="pi">ṃ</span>→<span lang="pi">ṁ</span> normalization. Exact original text is retained separately. The corpus profile is versioned at <a href="/scripts/corpus-profiles/uposatha.json">scripts/corpus-profiles/uposatha.json</a>; see <a href="reproduce.md">reproduce.md</a> for commands, editions and limits.</p><p>The automated candidate files preserve original pending status. Complete-discourse reading is documented separately in the editorial log; it does not silently convert every candidate into a definition. Corpus-wide Chinese equivalents, semantic paraphrases and unavailable witnesses require separate work. Candidate discovery, lexical validation, full-context reading, independent parallel review and semantic grouping remain distinct.</p><h3 id="translation-and-art">Translations and illustration</h3><p>The short English passage renderings are EBS study translations. Source-language quotations are linked to their editions; no unlicensed modern translation is reproduced at length. Shared Pāli lookup is available, while independent morphology and full bilingual alignment remain open review tasks. The illustration is a symbolic scene of a laywoman listening to a monk beneath a full moon, drawn in the site’s established style. It does not reconstruct the time or appearance of a specific recorded teaching.</p></section>')

related='''<section id="related-concepts"><h2>Related Concepts</h2><p>Uposatha brings several independently studied aspects of the path into a defined occasion. The links below explain those concepts in their wider textual contexts.</p><ul>
<li><a href="/study/sila/index.html">Sīla</a> — ethical conduct and its deliberate cultivation.</li>
<li><a href="/study/anussati/index.html">Anussati</a> — recollection of qualities and teachings.</li>
<li><a href="/study/piti/index.html">Pīti</a> and <a href="/study/sukha/index.html">Sukha</a> — joy and happiness, with their different conditions and contexts.</li>
<li><a href="/study/nekkhamma/index.html">Nekkhamma</a> — renunciation and changes in what attracts the mind.</li>
<li><a href="/study/brahmavihara/index.html">Brahmavihāra</a> — the immeasurable attitudes, including loving-kindness.</li>
<li><a href="/study/appamada/index.html">Appamāda</a> — heedfulness in the practice of the path.</li>
<li><a href="/study/sotapatti/index.html">Sotāpatti</a> — stream-entry and the qualifications of attainment claims.</li>
<li><a href="/texts/dhamma-path.html">The Early Buddhist Path</a> and <a href="/research.html">Research Findings</a> — the wider synthesis and its open questions.</li>
</ul><p>Textual study connections: <a href="/texts/mn19.html">MN 19</a> on wholesome and unwholesome thought; <a href="/texts/an5.57.html">AN 5.57</a> on repeated reflection and ethical urgency. Their relevance is thematic; neither is presented as an independent Uposatha definition.</p></section>'''

reader=(ROOT/'scripts/uposatha-reader.html').read_text().replace('<!-- DEFINITIONS -->','\n'.join(summary))
body=reader+lexical+'\n'.join(catalog)+'\n'.join(formulations)+occurrence+comparative+findings+'\n'.join(cov)+related
toc=[('concept-overview','Overview'),('definitions','Definitions in the early texts'),('eight-factors','The eight factors'),('recollection','Five recollections'),('loving-kindness','The ninth factor'),('calendar-and-community','Dates and community'),('results-and-release','Results and liberation'),('always-uposatha','Always uposatha'),('practice-outline','A source-based outline'),('lexical-analysis','Lexical analysis'),('definition-catalogue','Full definition catalogue'),('unique-formulations','Source formulations'),('occurrence-register','Occurrence register'),('comparative-studies','Comparative studies'),('research-findings','Research findings'),('research-coverage','Research coverage'),('related-concepts','Related concepts')]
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
footer='''<footer class="article-end"><p>Early Buddhism Studies · Concept Studies · Revised 24 December 2026. Source-based article; corpus and parallel review remain open.</p><a href="/concepts.html">Concept Studies</a> · <a href="#top">Back to top ↑</a></footer>
<script defer src="/assets/concept-dictionary-v2.js?v=20261205-2"></script><script defer src="/assets/study-pages-v3.js?v=20261205-2"></script><script type="module" src="/assets/study-account.js?v=section-names-1"></script><script type="module" src="/assets/concept-article-layout.js?v=section-names-1"></script><script defer src="/assets/site-navigation.js?v=uposatha-1"></script>
'''
rail=f'''<aside id="page-links" class="evidence-rail" aria-labelledby="evidence-title"><div class="evidence-header"><p class="evidence-kicker">Textual evidence &amp; research</p><h2 id="evidence-title">Uposatha sources</h2><p class="evidence-caption">15 definition and context families · 59 source extracts. Corpus candidates counted separately.</p><a class="evidence-button" href="#definition-catalogue">Full Definition Catalogue →</a><p><a href="register.html">Source-by-source register</a></p><p class="evidence-status">Source review in progress · gaps disclosed</p></div><nav class="rail-desktop" aria-label="Research materials"><div class="evidence-group"><h3>Core readings</h3><ul><li><a href="https://suttacentral.net/an3.70">AN 3.70 — purification and recollection</a></li><li><a href="https://suttacentral.net/an8.41">AN 8.41 — eight factors</a></li><li><a href="https://suttacentral.net/ma202">MĀ 202 — Visākhā parallel</a></li><li><a href="https://suttacentral.net/mn7">MN 7 — always uposatha</a></li></ul></div><div class="evidence-group"><h3>Review evidence</h3><ul><li><a href="#research-coverage">Coverage and unresolved witnesses</a></li><li><a href="review-notes.md">Separate source reviews</a></li><li><a href="reproduce.md">Reproduce the corpus search</a></li></ul></div></nav></aside>'''
page=head+f'<div class="wrap"><aside class="sidebar"><p class="label">On this page</p>{nav}</aside><main id="top"><div class="article-heading"><p class="crumb"><a href="/">Home</a> / <a href="/concepts.html">Concept Studies</a> / Uposatha</p><p class="eyebrow">Concept Studies</p><h1 lang="pi">Uposatha</h1><p class="subtitle">Observance, restraint and recollection</p></div>{rail}<div class="article-flow study-view" id="uposatha"><details class="mobile-toc"><summary>Contents</summary>{nav}</details><article>'+body+'</article>'+footer+'</div></main></div></body></html>\n'
(OUT/'index.html').write_text(page)

regrows=[]
for r in discourse:
    uid=r['discourse']; matched=[x for x in screen if x['discourse']==uid and x['scope']=='core' and x['heading']=='false']
    n=sum(x['record_type']=='lexical-candidate' for x in matched)
    status='Context read; complete semantic mapping pending' if uid in review_ids else ('Excluded from observance evidence' if not n else 'Full context review pending')
    source_links=' · '.join(a(s(uid,x['segment'].split(':')[1],x['segment'].split(':')[1])) + (' (related-form lead)' if x['record_type']=='related-form-candidate' else '') for x in matched)
    formulations_links=' · '.join(f'<a href="index.html#{x["id"]}">{x["id"]}</a>' for x in records if x['uid']==uid)
    excluded=sum(x['record_type'] in {'proper-name','summary'} for x in matched)
    regrows.append(f'<tr><th scope="row"><a href="https://suttacentral.net/{uid}">{E(uid.upper())}</a></th><td>{n} candidates'+(f'; {excluded} excluded' if excluded else '')+f'</td><td>{E(status)}'+(f'<br>{formulations_links}' if formulations_links else '')+f'</td><td>{source_links}</td></tr>')
reviewrows=[]
for r in reviewed:
    reviewrows.append(f'<tr><th scope="row"><a href="{r["url"]}">{E(r["uid"].upper())}</a></th><td>{E(r["review_language"])}</td><td>{E(r["notes"])}</td></tr>')
regbody=f'''<section id="register-scope"><h2>Scope and reading status</h2><p>The complete automated discovery output is preserved. The semantic occurrence register remains unfinished: 199 core observance candidate segments across 49 source IDs, plus named-entity and summary exclusions. A source may contain many repeated lexical occurrences without introducing a new definition. Exact segment links below preserve repetitions.</p><p>This table contains 54 source IDs because it also retains sources whose only matches are excluded names or closing summaries. {len(checked_core)} of the 49 eligible core IDs have a documented complete-context reading; {len(pending_core)} remain pending. The separate reading log includes Chinese and contextual sources outside that lexical count. <a href="index.html#research-coverage">Full qualifications</a>.</p><p><a href="uposatha-screen.csv">Download the full discovery CSV</a> · <a href="formulations.csv">Download the reviewed extracts</a> · <a href="context-reviews.json">Read the separate review log</a></p></section>
<section id="core-register"><h2>Pāli source-by-source occurrence index</h2><div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><thead><tr><th scope="col">Source</th><th scope="col">Segments</th><th scope="col">Review and extracts</th><th scope="col">Every matched non-heading segment</th></tr></thead><tbody>{''.join(regrows)}</tbody></table></div></section>
<section id="context-log"><h2>Complete-context readings and their limits</h2><p>These {len(reviewed)} entries record a bounded context review. English reading with selected original-language checks is identified, rather than relabelled a full philological audit. Independent Chinese witnesses are read separately; secondary-only comparisons are not counted here.</p><div class="ebs-editorial-table-wrap"><table class="ebs-editorial-table"><thead><tr><th scope="col">Witness</th><th scope="col">Review language</th><th scope="col">Context and limits</th></tr></thead><tbody>{''.join(reviewrows)}</tbody></table></div></section>
<section id="open-candidates"><h2>Open core context queue</h2><p>{'; '.join(a(s(u,u.upper())) for u in sorted(pending_core))}.</p><p>These are discovery leads, not an invitation to infer doctrine from isolated matching phrases. Non-Pāli corpus discovery, unresolved source access, full morphological verification and complete deduplication are additional tasks.</p></section>'''
reghead=head.replace('Uposatha — Concept Studies','Uposatha source register — Concept Studies').replace('href="https://earlybuddhismstudies.github.io/study/uposatha/"','href="https://earlybuddhismstudies.github.io/study/uposatha/register.html"')
regnav='<nav aria-label="Register contents"><ol class="toc"><li><a href="index.html">Return to Uposatha study</a></li><li><a href="#core-register">Pāli occurrence index</a></li><li><a href="#context-log">Context-review log</a></li><li><a href="#open-candidates">Open candidates</a></li></ol></nav>'
regpage=reghead+f'<div class="wrap"><aside class="sidebar">{regnav}</aside><main id="top"><div class="article-heading"><p class="crumb"><a href="/concepts.html">Concept Studies</a> / <a href="index.html">Uposatha</a> / Source register</p><h1>Uposatha source register</h1><p class="subtitle">Occurrences, exclusions and actual reading scope</p></div><aside class="evidence-rail"><div class="evidence-header"><h2>Research status</h2><p>Corpus search complete for its stated snapshot and patterns. Contextual and comparative completion remains open.</p><a href="index.html">Return to the study →</a></div></aside><div class="article-flow study-view"><article>'+regbody+'</article>'+footer+'</div></main></div></body></html>\n'
(OUT/'register.html').write_text(regpage)
print(json.dumps({'families':len(families),'source_extracts':len(records),'context_reviews':len(reviewed),'eligible_core_ids':len(eligible),'context_read_core_ids':len(checked_core),'pending_core_ids':len(pending_core),'article_bytes':len(page.encode())},indent=2))
