"""Rank EBS pericopes by attestation in the published Bilara Pali sutta corpus.
Usage: python scripts/rank-pericopes.py /path/to/bilara-data
Each pattern identifies a characteristic formula, not every thematic occurrence.
A file (including a numbered range) counts once. No automatic pe expansion.
"""
import sys, json, re, pathlib, unicodedata, subprocess, html
from collections import Counter
site=pathlib.Path(__file__).resolve().parent.parent
p=site/'pali/pericopes'
root=pathlib.Path(sys.argv[1])
def norm(s):
    s=unicodedata.normalize('NFC',s.lower()).replace('ṃ','ṁ')
    s=re.sub(r'[‘’“”\'"]','',s)
    s=re.sub(r'[^\w\u0300-\u036f]+',' ',s)
    return ' '+s.strip()+' '
# Distinctive anchors. Alternations cover common grammatical or abbreviation variants.
anchors={
'mundane-right-view':'atthi dinnaṁ atthi yiṭṭhaṁ atthi hutaṁ',
'divine-eye':'dibbena cakkhunā visuddhena atikkantamānusakena',
'recollection-past-lives':'anekavihitaṁ pubbenivāsaṁ anussarati',
'feeling-dependent-on-contact':'uppajjati vedayitaṁ sukhaṁ vā dukkhaṁ vā adukkhamasukhaṁ vā',
'moderation-in-food':'neva davāya na madāya na maṇḍanāya',
'concentrated-mind':'samāhite citte parisuddhe pariyodāte anaṅgaṇe',
'thought-abandonment':'pajahati vinodeti byantīkaroti anabhāvaṁ gameti',
'kamma-inheritance':'kammadāyādā kammayon[īi] kammabandh[ūu]',
'law-of-conditionality':'ṭhitāva sā dhātu dhammaṭṭhitatā dhammaniyāmatā',
'escape-from-desire':'chandarāgavinayo chandarāgappahānaṁ',
'solitary-striving':'eko vūpakaṭṭho appamatto ātāpī pahitatto',
'impermanence-dialogue':'niccaṁ vā aniccaṁ vā',
'faith-power':'saddho hoti saddahati tathāgatassa bodhiṁ',
'secluded-lodging':'vivittaṁ senāsanaṁ bhajati',
'clear-comprehension':'abhikkante paṭikkante sampajānakārī',
'fivefold-understanding':'samudayañca atthaṅgamañca assādañca ādīnavañca nissaraṇañca yathābhūtaṁ',
'sense-pleasures':'iṭṭhā kantā manāpā piyarūpā kāmūpasaṁhitā rajanīyā',
'excellent-teaching':'ādikalyāṇaṁ majjhekalyāṇaṁ pariyosānakalyāṇaṁ',
'conduct-and-rebirth':'kāyassa bhedā paraṁ maraṇā (?:apāyaṁ|sugatiṁ)',
'going-for-refuge':'saraṇaṁ gacchāmi dhammañca bhikkhusaṅghañca',
'joy-to-concentration':'pamuditassa pīti jāyati',
'impermanence-suffering-not-self':'(?:yaṁ aniccaṁ|yadaniccaṁ) taṁ dukkhaṁ',
'aggregates-impermanent':'rūpaṁ (?:bhikkhave )?aniccaṁ',
'aroused-energy':'āraddhavīriyo viharati akusalānaṁ dhammānaṁ pahānāya',
'wisdom-arising-passing':'udayatthagāminiyā paññāya samannāgato',
'monastic-ethics':'sīlavā hoti pātimokkhasaṁvarasaṁvuto',
'meditation-posture':'pallaṅkaṁ ābhujitvā ujuṁ kāyaṁ paṇidhāya',
'mind-and-wisdom-liberation':'āsavānaṁ khayā anāsavaṁ cetovimuttiṁ paññāvimuttiṁ',
'arising-of-contact':'tiṇṇaṁ saṅgati phasso',
'cessation-perception-feeling':'nevasaññānāsaññāyatanaṁ samatikkamma saññāvedayitanirodhaṁ',
'formless-attainments':'rūpasaññānaṁ samatikkamā paṭighasaññānaṁ atthaṅgamā',
'ten-perceptions':'aniccasaññā anattasaññā asubhasaññā ādīnavasaññā pahānasaññā',
'four-nondistortions':'anicce (?:bhikkhave )?aniccanti nasaññāvipallāso',
'aggregates-not-self':r'rūpaṁ (?:bhikkhave )?anattā',
'aggregates-wise-attention':r'aniccato dukkhato rogato gaṇḍato sallato aghato ābādhato parato palokato suññato anattato',
'anapanasati':r'sabbakāyapaṭisaṁvedī assasissāmīti sikkhati',
'arising-and-vanishing':r'samudayadhammānupassī vā (?:kāyasmiṁ|vedanāsu|cittasmiṁ|dhammesu) viharati',
'awakening-factors':r'satisambojjhaṅgaṁ bhāveti vivekanissitaṁ virāganissitaṁ nirodhanissitaṁ',
'brahmaviharas':r'mettāsahagatena cetasā ekaṁ disaṁ pharitvā viharati',
'buddha':r'itipi so bhagavā arahaṁ sammāsambuddho vijjācaraṇasampanno',
'conditionality-formula':r'imasmiṁ sati idaṁ hoti imassuppādā idaṁ uppajjati',
'dependent-origination':r'avijjāpaccayā saṅkhārā',
'dhamma-eye':r'yaṁ kiñci samudayadhammaṁ sabbaṁ taṁ nirodhadhamma',
'dhamma':r'svākkhāto bhagavatā dhammo sandiṭṭhiko akāliko ehipassiko',
'disenchantment-liberation':r'nibbindaṁ virajjati virāgā vimuccati',
'eightfold-path':r'sammādiṭṭhi (?:pe )?(?:sammāsaṅkappo|sammāsamādhi)',
'five-faculties':r'saddhindriyaṁ (?:pe )?(?:vīriyindriyaṁ|paññindriyaṁ)',
'five-hindrances':r'abhijjhaṁ loke pahāya vigatābhijjhena cetasā viharati',
'five-powers':r'saddhābalaṁ (?:pe )?(?:vīriyabalaṁ|paññābalaṁ)',
'five-precepts':r'pāṇātipātā (?:paṭivirato hoti|veramaṇī) adinnādānā (?:paṭivirato hoti|veramaṇī)',
'four-awakening-stages':r'sotāpan[nk]\w* avinipātadhamm\w* niyat\w* sambodhiparāyan',
'four-clingings':r'kāmupādānaṁ diṭṭhupādānaṁ sīlabbatupādānaṁ attavādupādānaṁ',
'four-great-elements':r'pathavīdhātu āpodhātu tejodhātu vāyodhātu',
'four-jhanas':r'vivicceva kāmehi vivicca akusalehi dhammehi',
'four-noble-truths':r'dukkhaṁ ariyasaccaṁ|dukkhasamudayaṁ ariyasaccaṁ',
'four-nutriments':r'kabaḷīkāro āhāro oḷāriko vā sukhumo vā',
'four-perversions':r'anicce (?:bhikkhave )?niccanti saññāvipallāso',
'four-truths-definitions':r'jātipi dukkhā jarāpi dukkhā',
'gratification-danger-escape':r'assādaṁ pajānāti .*?ādīnavaṁ pajānāti .*?nissaraṇaṁ pajānāti',
'iddhipada':r'chandasamādhippadhānasaṅkhārasamannāgataṁ iddhipādaṁ',
'ignorance-definition':r'dukkhe aññāṇaṁ dukkhasamudaye aññāṇaṁ',
'knowledge-and-liberation':r'bojjhaṅgā (?:evaṁ )?bhāvitā (?:evaṁ )?bahulīkatā vijjāvimuttiṁ paripūrent',
'liberation-formula':r'khīṇā jāti vusitaṁ brahmacariyaṁ kataṁ karaṇīyaṁ',
'name-and-form':r'vedanā saññā cetanā phasso manasikāro',
'not-mine-not-self':r'netaṁ mama nesohamasmi na meso attā',
'recollection-deities':r'devatānussatiṁ bhāveti|yathārūpāya saddhāya samannāgatā tā devatā',
'recollection-ethics':r'attano sīlāni anussarati',
'recollection-generosity':r'muttacāgo payatapāṇi vosaggarato yācayogo dānasaṁvibhāgarato',
'right-efforts':r'anuppannānaṁ pāpakānaṁ akusalānaṁ dhammānaṁ anuppādāya chandaṁ janeti',
'sangha':r'suppaṭipanno bhagavato sāvakasaṅgho',
'satipatthana':r'kāye kāyānupassī viharati ātāpī sampajāno satimā',
'sense-restraint':r'cakkhunā rūpaṁ disvā na nimittaggāhī (?:hoti )?nānubyañjanaggāhī',
'six-consciousnesses':r'cakkhuviññāṇaṁ sotaviññāṇaṁ ghānaviññāṇaṁ',
'six-contacts':r'cakkhusamphasso sotasamphasso ghānasamphasso',
'six-cravings':r'rūpataṇhā saddataṇhā gandhataṇhā',
'six-elements':r'pathavīdhātu āpodhātu tejodhātu vāyodhātu ākāsadhātu viññāṇadhātu',
'six-exterior-bases':r'rūpāyatanaṁ saddāyatanaṁ gandhāyatanaṁ',
'six-feelings':r'cakkhusamphassajā vedanā sotasamphassajā vedanā',
'six-intentions':r'rūpasañcetanā saddasañcetanā gandhasañcetanā',
'six-perceptions':r'rūpasaññā saddasaññā gandhasaññā',
'six-sense-bases':r'cakkhāyatanaṁ sotāyatanaṁ ghānāyatanaṁ',
'skillful-roots':r'alobho (?:kusalamūlaṁ )?adoso (?:kusalamūlaṁ )?amoho',
'stream-enterer-qualities':r'buddhe aveccappasādena samannāgat',
'stream-entry-factors':r'sappurisasaṁsevo.*?saddhammassavanaṁ.*?yonisomanasikāro.*?dhammānudhammappaṭipatti',
'ten-action-paths':r'pāṇātipāto (?:kho āvuso )?(?:akusalaṁ )?adinnādānaṁ (?:akusalaṁ )?kāmesumicchācāro',
'ten-fetters':r'rūparāgo arūparāgo māno uddhaccaṁ avijjā',
'thirty-six-positions':r'cha gehasitāni somanassāni cha nekkhammasitāni somanassāni',
'three-becomings':r'kāmabhavo rūpabhavo arūpabhavo',
'three-characteristics':r'sabbe saṅkhārā aniccā',
'three-cravings':r'kāmataṇhā bhavataṇhā vibhavataṇhā',
'three-feelings':r'sukhā vedanā dukkhā vedanā adukkhamasukhā vedanā',
'three-fetters':r'sakkāyadiṭṭhi vicikicchā sīlabbataparāmāso',
'three-formations':r'kāyasaṅkhāro vacīsaṅkhāro cittasaṅkhāro',
'three-influxes':r'kāmāsavo bhavāsavo avijjāsavo',
'three-sufferings':r'dukkhadukkhatā saṅkhāradukkhatā vipariṇāmadukkhatā',
'three-trainings':r'adhisīlasikkhā adhicittasikkhā adhipaññāsikkhā',
'underlying-tendencies':r'kāmarāgānusayo paṭighānusayo diṭṭhānusayo',
'unskillful-roots':r'lobho (?:akusalamūlaṁ )?doso (?:akusalamūlaṁ )?moho',
'wakefulness':r'divasaṁ caṅkamena nisajjāya āvaraṇīyehi dhammehi cittaṁ parisodh',
'worldly-conditions':r'lābho ca alābho ca yaso ca ayaso ca nindā ca pasaṁsā',
}
# Use word boundaries except at the right edge, allowing case/quotative suffixes.
patterns={k:re.compile(r'(?<!\w)'+v) for k,v in anchors.items()}
hits={k:[] for k in anchors}
files=sorted((root/'root/pli/ms/sutta').rglob('*_root-pli-ms.json'))
for f in files:
    t=norm(' '.join(v for k,v in json.loads(f.read_text()).items() if ':0.' not in k))
    for k,pat in patterns.items():
        if pat.search(t):hits[k].append(f.name.removesuffix('_root-pli-ms.json'))
idx=p/'index.html'
s=idx.read_text()
source=re.sub(r'<span class="pcFrequency">.*?</span>','',s)
cards=dict((re.search(r'/pericopes/([^"/]+)\.html',c)[1],c) for c in re.findall(r'<a class="pcLibraryCard".*?</a>',source,re.S))
assert set(cards)==set(hits), (set(cards)-set(hits),set(hits)-set(cards))
ranked=sorted(hits,key=lambda k:(-len(hits[k]),k))
for k in ranked:print(len(hits[k]),k)
revision=subprocess.check_output(['git','-C',str(root),'rev-parse','HEAD'],text=True).strip()
(p/'frequency.json').write_text(json.dumps({'corpus':'Bilara published Pāli root sutta files','revision':revision,'files':len(files),'method':'Characteristic formula attestation; one hit per file, no expansion of abbreviated repetitions. Counts are lower-bound file attestations, not exact sutta counts.','entries':[{ 'slug':k,'count':len(hits[k]),'pattern':anchors[k],'files':hits[k]} for k in ranked]},ensure_ascii=False,indent=2)+'\n')
grid=''.join(cards[k].replace('<span class="pcStudyLink">',f'<span class="pcFrequency">{i}. · {len(hits[k])} text file'+('s' if len(hits[k])!=1 else '')+'</span><span class="pcStudyLink">') for i,k in enumerate(ranked,1))
block='<section class="pcLibraryGroup"><h2>Ranked by frequency</h2><p>Ranked by attested characteristic Pāli formulas in '+str(len(files))+' published SuttaCentral text files (DN, MN, SN, AN, KN). A file containing a numbered range counts once. Abbreviated repetitions are not expanded; wording variants can be missed. Equal counts are sorted by page identifier. <a href="frequency.json">Counts, source IDs and matching patterns</a>.</p><div class="pcLibraryGrid">'+grid+'</div></section>'
if '<div id="pcFrequencyView">' in s:
    s=re.sub(r'(<div id="pcFrequencyView">).*?(</div><div id="pcThemeView")',lambda m:m[1]+block+m[2],s,count=1,flags=re.S)
else:
    s=re.sub(r'<section class="pcLibraryGroup">.*?</section>(?:<section class="pcLibraryGroup">.*?</section>)*',lambda _:block,s,count=1,flags=re.S)
if ".pcFrequency{" not in s: s=s.replace('</style><link rel="stylesheet" href="/pali/pericopes/reading.css', '.pcFrequency{font:600 13px system-ui;color:#526455;margin:0 0 12px}</style><link rel="stylesheet" href="/pali/pericopes/reading.css')
idx.write_text(s)
