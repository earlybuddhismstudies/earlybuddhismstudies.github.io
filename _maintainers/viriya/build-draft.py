from pathlib import Path
import json,re,html,sys
p=Path(__file__).parent
root=p/'draft'
base=root/'_page_requests'/'viriya'
base.mkdir(parents=True,exist_ok=True)
profile=json.loads((p/'consolidated-definition-profile-20261227.json').read_text())
e=html.escape
def a(label,url):return f'<a href="{e(url,quote=True)}">{e(label)}</a>'
def cite(ref):
    uid,anchor=(ref.split(':',1)+[''])[:2]
    return a(ref,'https://suttacentral.net/'+uid+'/pli/ms'+('#'+anchor if anchor else ''))
def links(sources):
    return '; '.join(a(s['label'],s['url']) for s in sources)
def g(id):return next(f for f in profile['families'] if f['id']=='def-'+id)
def familyref(id):return links(g(id)['sources'][:2])
def write(id,s):
    (base/(id+'.fragment')).write_text(s.strip()+'\n')
def ptag(s):return '<p>'+s+'</p>'
write('concept-overview',f"""
<div class="ana-opening"><p class="lead ana-chapter-lead"><i lang="pli">Vīriya</i> is energy or exertion. In the early Buddhist texts it is especially the energy that enables abandonment of unwholesome qualities and development of wholesome ones. It is not simply the intensity of an experience. The texts also distinguish bodily and mental exertion, describe energy as a faculty, a power and an awakening factor, and recognize ordinary exertion outside the path. {cite('sn48.9:2.1')}; {cite('sn46.52:12.1')}; {cite('an8.54:3.1')}.</p>
<p>The point of energy is best understood by its direction and its place within cultivation. Energy is to be aroused when needed, but an agitated mind does not necessarily need greater activation. The early discourses describe both excessive and insufficient exertion as obstacles. {cite('sn46.53:7.1')}; {cite('an6.55:7.1')}.</p></div>
<h3>One quality, several contexts</h3>
<p>When a discourse says that a disciple is energetic, the surrounding teaching determines whether it is speaking of a personal quality, a faculty, an ethical activity or a factor of awakening. The family of terms overlaps with right effort without collapsing into a single universal definition. The definitions and evidence catalogue below preserve the different contexts.</p>
<h3>Explore the research</h3>
<p><a href="#definitions">Read the definition synthesis</a> · <a href="#lexical-analysis">Meaning and terminology</a> · <a href="#definition-catalogue">Full catalogue</a> · <a href="#unique-formulations">Formulation register</a> · <a href="#complete-occurrence-register">Occurrences</a> · <a href="#comparative-studies">Parallel texts</a> · <a href="#research-findings">Practice and findings</a> · <a href="#definition-coverage">Coverage and limitations</a>.</p>""")
labels={'explicit':'Explicit definitions','classification':'Classifications','functional':'Functions and supporting conditions','context':'Extended and contextual uses'}
d=['<p>The following synthesis covers all 22 currently identified definition and usage families. It distinguishes direct definitions from named groups, supporting conditions and related uses. The 80 indexed records are not 78 independent definitions. See the <a href="#definition-catalogue">full catalogue</a> for qualifications and exact source links.</p>']
for k,l in labels.items():
    d.append(f'<h3>{l}</h3><div class="table-scroll"><table><thead><tr><th scope="col">Family</th><th scope="col">Explanation and primary sources</th></tr></thead><tbody>')
    for f in profile['families']:
        if f['kind']!=k:continue
        d.append(f'<tr><th scope="row">{a(f["title"],"#"+f["id"])}</th><td><p>{e(f["summary"])}</p><p><small>{e(f["limits"])}</small></p><details><summary>Primary passages ({len(f["sources"])})</summary><p>{links(f["sources"])}</p></details></td></tr>')
    d.append('</tbody></table></div>')
write('definitions','\n'.join(d))
write('lexical-analysis',f"""
<h3>Meaning and terminology</h3><p>The Pāli noun <i lang="pli">vīriya</i> occurs as energy, exertion or persistence. In the description of right effort the formula <i lang="pli">vīriyaṁ ārabhati</i> means that one arouses energy. The term is also found in compound names for the energy faculty (<i lang="pli">vīriyindriya</i>), power (<i lang="pli">vīriyabala</i>), and awakening factor (<i lang="pli">vīriyasambojjhaṅga</i>). {cite('sn45.8:8.2')}; {cite('sn48.43:3.1')}; {cite('sn46.52:12.1')}.</p>
<table><thead><tr><th scope="col">Tradition</th><th scope="col">Attested wording</th><th scope="col">Example</th></tr></thead><tbody>
<tr><th scope="row">Pāli</th><td><i lang="pli">vīriya</i>, <i lang="pli">vīriyindriya</i>, <i lang="pli">vīriyabala</i></td><td>{cite('sn48.43:3.1')}</td></tr>
<tr><th scope="row">Chinese</th><td><span lang="zh">精進、精勤、精進根、精進力、精進覺意</span> (context-dependent)</td><td>{familyref('faculty-power')}; {familyref('household-diligence')}</td></tr>
<tr><th scope="row">Sanskrit</th><td><i lang="sa">vīrya</i>; preserved <i lang="sa">vīryasaṁbodhyaṅgena</i></td><td>{a('SF 216, Tri 25.6','https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf/sf216.html#L19-L24')}</td></tr>
<tr><th scope="row">Tibetan</th><td><span lang="bo">བརྩོན་འགྲུས</span> (<i>brtson ’grus</i>)</td><td>{a('D318, 193b.3–4','https://github.com/tadhondup/derge-kangyur/blob/ac7a080e3910255247c6846a684bcab21698449e/derge-kangyur-tags/072-tagged.txt#L3074-L3075')}</td></tr>
</tbody></table>
<p>The Gāndhārī evidence requires special care: CKM14 preserves a partial reading in an effort passage, whereas no matching preserved form was located in the six inspected CKM66 fragments. A reconstructed word is not a surviving complete word. See the <a href="#coverage-other">witness limitations</a>.</p>
<p>Related terms include <i lang="pli">vāyāma</i> (effort), <i lang="pli">padhāna</i> (striving) and <i lang="pli">uṭṭhāna</i> (initiative). Their relation is established by particular passages rather than by treating them as exact synonyms. {cite('an4.13:1.3')}; {cite('sn51.13:2.1')}; {cite('an8.54:3.1')}.</p>""")
catalogue=[]
for f in profile['families']:
    catalogue.append(f'<section id="{f["id"]}" data-definition-kind="{f["kind"]}"><h3>{e(f["title"])}</h3><p>{e(f["summary"])}</p><p><strong>Limits:</strong> {e(f["limits"])}</p><p><strong>Primary evidence:</strong> {links(f["sources"])}</p><p><strong>Formulation records:</strong> {"; ".join(a(n,"#"+n) for n in f["records"])}</p></section>')
write('definition-catalogue','<p>Grouped evidence, with original-source links and the individual research records. See <a href="#definition-coverage">coverage</a> before interpreting the catalogue as a census.</p>\n'+'\n'.join(catalogue))
records={}
for fn in ['research-checkpoint.md','parallel-review-20261227.md','sense-and-fragments-20261227.md','pali-locus-review-completion-20261227.md','expanded-definition-and-witness-review-20261227.md','arthavistara-review-20261227.md','tibetan-nonfactor-review-20261227.md']:
    for m in re.finditer(r'^###? VIR-R(\d{3})[^\n]*? — ([^\n]+)\n(.*?)(?=^#{1,4} |\Z)',(p/fn).read_text(),re.M|re.S):
        n=int(m[1]);title=m[2];urls=re.findall(r'\[([^\]\n]+)\]\((https://[^)\s]+)\)',m[3])
        rec=records.setdefault(n,{'title':title,'sources':[]})
        if fn in {'arthavistara-review-20261227.md','tibetan-nonfactor-review-20261227.md'}:rec['title']=title
        for label,url in urls:
            if url not in [s['url'] for s in rec['sources']]:rec['sources'].append({'label':label,'url':url})
tib_base='https://github.com/tadhondup/derge-kangyur/blob/ac7a080e3910255247c6846a684bcab21698449e/derge-kangyur-tags/072-tagged.txt#L'
for n,locs in {54:[3381],31:[3381,3401],15:[3388,3400,3480,3660,3705],48:[3469],61:[3478],36:[3795]}.items():
    for line in locs:
        records[n]['sources'].append({'label':f'D326, tagged volume 072 line {line}','url':tib_base+str(line)})
r=['<p>Stable evidence identifiers are provided for cross-reference. The catalogue explains their definition role and qualifications. These are not a list of independent historical definitions.</p>']
for n,rec in sorted(records.items()):
    rid=f'VIR-R{n:03}'
    f=next(f for f in profile['families'] if rid in f['records'])
    r.append(f'<section id="{rid}"><h3>{rid} — {e(rec["title"])}</h3><p>{a(f["title"],"#"+f["id"])}. {e(f["limits"])}</p><p>{links(rec["sources"])}</p></section>')
write('unique-formulations','\n'.join(r))
arc='https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/6577b5288dea565ed4673529e1ec2d0c9f3ce761/_maintainers/viriya/'
write('complete-occurrence-register',f"""
<p>The current literal Pāli register is complete for the declared matching expression and pinned corpus, not for every synonym or parallel. It contains 876 candidate segments across 364 discourse identifiers, 984 word tokens and 95 forms in the original census. The latest status ledger assigns 844 locally reviewed, 29 elder-verse loci with separate early-stratum assessment and 3 excluded headings or colophons. These are local-context decisions rather than full discourse review at all locations.</p>
<table><thead><tr><th scope="col">Register</th><th scope="col">Contents and limitations</th></tr></thead><tbody>
<tr><th scope="row">{a('Pāli candidate register',arc+'pali-candidates.tsv')}</th><td>Literal candidates, word forms and statuses.</td></tr>
<tr><th scope="row">{a('Pāli local context completion',arc+'pali-locus-review-completion-20261227.tsv')}</th><td>Final 352-segment completion ledger; consult the later updates for scope qualifications.</td></tr>
<tr><th scope="row">{a('Elder verse stratum',arc+'elder-verse-stratum-20261227.tsv')}</th><td>29 separate assessments, four with strong cross-recensional verse-family evidence.</td></tr>
<tr><th scope="row">{a('Chinese factor-near candidates',arc+'chinese-factor-candidates.tsv')}</th><td>138 historical hits from the bounded query.</td></tr>
<tr><th scope="row">{a('Chinese explicit-definition cues',arc+'chinese-explicit-definition-candidates-20261227.tsv')}</th><td>53 hits; see R067 for the updated T97 scope decision.</td></tr>
<tr><th scope="row">{a('Sanskrit candidates',arc+'sanskrit-candidates-20261227.tsv')}</th><td>56 line-level candidates; supplied versus preserved text.</td></tr>
<tr><th scope="row">{a('Tibetan factor-near candidates',arc+'kangyur-factor-candidates.tsv')}</th><td>256 candidates; local review or catalogue-level scope decision, not all Tibetan uses. A separate eighteen-title exact nonfactor query yields 21 hits with local decisions.</td></tr>
</tbody></table>
<p>These registers preserve the original search method and its limits; do not aggregate counts across languages as independent witnesses. The <a href="#unique-formulations">formulation register</a> and <a href="#definition-coverage">coverage statement</a> explain the evidence decisions.</p>""")
write('comparative-studies',f"""
<h3>Shared teaching and differing formulations</h3>
<p>SN 48.8 and SĀ 646 directly connect the energy faculty with four right efforts. SN 48.10 and SĀ 647 give related detailed ethical descriptions. This is strong cross-recensional evidence. Yet SN 48.50 and SĀ 659 characterize the faculty differently: the Chinese wording links the energy that arises to the Tathāgata and aspiration to awakening; the Pāli exposition describes a faithful disciple arousing ethical energy. Neither wording should erase the other. {cite('sn48.8:1.7')}; {a('SĀ 646','https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L17044-L17050')}; {a('SĀ 659','https://github.com/cbeta-org/xml-p5/blob/7a838f655fbcc8232caccf9c155857e658452779/T/T02/T02n0099.xml#L17186-L17194')}; {cite('sn48.50:2.1')}.</p>
<h3>The Arthavistara family</h3>
<p>T97 describes a fourfold right-effort definition addressed to wholesome conduct, purification, mastery of collectedness and understanding. T98 and D318 share its wider exposition but do not reproduce the exact fourfold definition at the aligned locus. All three associate exertion with a group of supports and five mental qualities. The Tibetan list includes aspiration, energy, seclusion, not turning back, followed by gladness, joy, calming, ease and collectedness. These are related textual witnesses, not three independently originating doctrines. <a href="#VIR-R067">R067</a>; <a href="#VIR-R077">R077</a>; <a href="#VIR-R078">R078</a>.</p>
<h3>A significant verse variant</h3>
<p>In the Tibetan Udānavarga, D326 220a.7, a verse depicts wisdom as a weapon and energy as a power. Its Sanskrit counterpart Uv 12.19 instead reads <i lang="sa">dhyānabalopapetaḥ</i>, endowed with the power of meditative absorption. Both continue with collectedness, mindfulness, understanding the world's arising and cessation and liberation. This is a genuine divergence in the two received editions; it does not establish that energy and jhāna are the same quality. <a href="#VIR-R079">R079</a>. A second addition, D327, attests ordinary wealth earned through energy in a gift discourse parallel to AN 5.148; the Pāli gift discourse omits that particular earned-wealth formula. <a href="#VIR-R080">R080</a>.</p>
<h3>Attestation and reconstruction</h3>
<p>The Sanskrit SF 216 directly preserves its energy-awakening-factor form; in SF 253 SC 260 the energy name is editorially supplied. Both have research value, but they have different evidential force. The reported normalized Sanskrit parallel to MN 36 has a body calming/untensing reading in a passage where the Pāli body remains tense during austerity; this is still edition-level, not a manuscript-specific verified reading. {a('SF 216','https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf/sf216.html#L19-L24')}; {a('SF 253','https://github.com/suttacentral/sc-data/blob/c36ef7d039acb7ec7b17ad0c0293b5a7755817c5/html_text/san/sutta/sf/sf253.html#L353')}; {cite('mn36')}; <a href="#VIR-R044">R044</a>.</p>
<p>See the {a('comparative research notes',arc+'arthavistara-review-20261227.md')} and the <a href="#definition-catalogue">catalogue</a> for other individual variations.</p>""")
write('research-findings',f"""
<h3>The four directions of effort</h3>
<p>The four right efforts provide the clearest practical framework for the ethical orientation of energy. Their logic is twofold: distinguish the wholesome from the unwholesome, then distinguish what has arisen from what has not arisen. In SN 45.8 each task involves desire, striving, arousing energy, applying the mind and endeavoring. {cite('sn45.8:8.2')}; {cite('an4.13:1.3')}.</p>
<table><caption>The four tasks of right effort</caption><thead><tr><th scope="col">Qualities</th><th scope="col">Not arisen</th><th scope="col">Arisen</th></tr></thead><tbody><tr><th scope="row">Unwholesome</th><td>Prevent</td><td>Abandon</td></tr><tr><th scope="row">Wholesome</th><td>Arouse</td><td>Maintain, develop and bring to fulfillment</td></tr></tbody></table>
<p>This is not a four-step temporal sequence. Each task applies to a different situation. Right view and mindfulness help direct effort to its appropriate object, as MN 117 describes in relation to abandoning the wrong and attaining the corresponding right path factors. {cite('mn117:9.1')}.</p>
<h3>Nourishing and balancing energy</h3>
<p>The early awakening-factor discourses distinguish conditions that nourish energy from those that fail to nourish it. SN 46.51 names attention to the element of starting, exertion and persistence. The fire comparison in SN 46.53 makes the practical distinction clear: when the mind is sluggish the investigation, energy and joy factors are appropriate to develop; when it is agitated the calming, collectedness and equanimity factors are appropriate instead. Mindfulness is useful throughout. {cite('sn46.51:8.1')}; {cite('sn46.53:7.1')}.</p>
<p>The lute comparison makes a complementary point. Soṇa is instructed that strings too taut or too slack do not sound properly; appropriately tuned strings do. In the Pāli AN 6.55 the instruction explicitly connects adjustment of energy to balance of faculties, and MĀ 123 preserves the central contrast in different words. {cite('an6.55:7.1')}; {a('MĀ 123','https://github.com/suttacentral/sc-data/blob/9bb38e61575182ffecc36158a3a49655cdc4a6c5/html_text/lzh/sutta/ma/ma123.html')}. The point is not mechanical equalization of every faculty, but responding appropriately rather than treating effort as a quantity to maximize.</p>
<h3>Energy in the awakening factors</h3>
<p>SN 46.3 and MN 118 place the arousal of unflagging energy after investigation of the teaching or qualities. With energy aroused, joy arises; the following factors describe calming, collectedness and equanimity. The relation is presented as cultivation, not as brute force. {cite('sn46.3:3.4')}; {cite('mn118:32.2')}.</p>
<figure class="ebs-flow-figure ebs-model"><ol class="ebs-flow-list" role="list">
<li class="ebs-flow-step"><span class="ebs-flow-label">Mindfulness</span><span class="ebs-flow-term" lang="pli">sati</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Investigation</span><span class="ebs-flow-term" lang="pli">dhammavicaya</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Energy</span><span class="ebs-flow-term" lang="pli">vīriya</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Joy</span><span class="ebs-flow-term" lang="pli">pīti</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Calming</span><span class="ebs-flow-term" lang="pli">passaddhi</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Collectedness</span><span class="ebs-flow-term" lang="pli">samādhi</span></li>
<li class="ebs-flow-step"><span class="ebs-flow-label">Equanimity</span><span class="ebs-flow-term" lang="pli">upekkhā</span></li>
</ol><figcaption>The seven-factor development as described in SN 46.3 and MN 118; the diagram is a reading aid for these passages, not a universal timing prescription. {cite('sn46.3:3.4')}; {cite('mn118:32.2')}.</figcaption></figure>
<h3>Energy, collectedness and release</h3>
<p>SN 51.13 distinguishes energy from the collectedness that depends on energy and from the associated striving activities. The text does not define a numbered jhāna at this locus. One may cultivate the basis of accomplishment without equating its constituent energy and collectedness. {cite('sn51.13:2.1')}.</p>
<p>Energy can be present without release. MN 36 describes unflagging energy during unsuccessful austerity. The textual comparison in R044 also warns against absolutizing the Pāli body-tension refrain. Conversely, in SN 51.15 the energy previously required for attaining arahantship subsides when that particular goal is achieved. This is not a statement that all energy vanishes in an arahant or that an earlier trainee should abandon effort. {cite('mn36')}; {cite('sn51.15:5.2')}.</p>
<h3>Pictures of persistence</h3>
<p>In AN 7.67 the noble disciple's energy is compared with the protection of a frontier fortress. Its function is abandoning harmful qualities and fostering wholesome ones; MĀ 3 has a similar military-protection image. In SN 10.12 energy is associated with overcoming suffering. Such images show how the texts depict the work of cultivation rather than furnishing further universal lexical definitions. {cite('an7.67:18.1')}; {cite('sn10.12:5.1')}; <a href="#def-similes">Other similes</a>.</p>
<h3>Practical reading of the texts</h3>
<p>The passages suggest three questions for practice: What quality is being developed or abandoned? Is the mind sluggish or agitated? Is the effort supported by mindfulness, discernment and collectedness? These questions are an editorial synthesis of the four-effort and balancing passages, not a quotation or a complete meditation method. {cite('sn45.8:8.2')}; {cite('sn46.53:7.1')}.</p>""")
write('research-coverage',f"""
<p>The search is bounded by the pinned editions and recorded terms. Local context has been assessed for the candidate sets; the individual strata and preservation states differ. The exact unfinished items are listed below rather than treated as absence of evidence.</p>
<ul><li>{a('Core checkpoint and historical search decisions',arc+'research-checkpoint.md')}</li><li>{a('Parallel review',arc+'parallel-review-20261227.md')}</li><li>{a('Sense and fragment review',arc+'sense-and-fragments-20261227.md')}</li><li>{a('Pāli local-context completion',arc+'pali-locus-review-completion-20261227.md')}</li><li>{a('Expanded definitions and witness review',arc+'expanded-definition-and-witness-review-20261227.md')}</li><li>{a('Arthavistara comparison',arc+'arthavistara-review-20261227.md')}</li><li>{a('Targeted Tibetan nonfactor review','https://github.com/earlybuddhismstudies/earlybuddhismstudies.github.io/blob/main/_maintainers/viriya/tibetan-nonfactor-review-20261227.md')}</li></ul>
<p>Research is partial. No independent specialist has reviewed this material. Internal editorial, source and presentation checks must not be confused with scholarly peer review.</p>""")
cov=['<p>The five traditions have different coverage and gaps. No tradition is marked exhaustive.</p>']
for c in profile['coverage']:
    cov.append(f'<section id="{c["evidence"][1:]}"><h3>{e(c["tradition"])}</h3><p><strong>Status:</strong> {e(c["status"])}. {e(c["edition"])}.</p><p>{e(c["limitations"])}</p><p><strong>Open:</strong> {e(c["gaps"])}</p></section>')
write('definition-coverage','\n'.join(cov))
write('related-concepts',f"""
<h3>Summary</h3>
<p>Vīriya denotes energy or exertion; its spiritual value depends on direction and context. The early texts connect it with ethical development, faculties, powers and awakening factors and teach both arousing and adjusting it. Developing energy is therefore compatible with increasing calm and collectedness. {cite('sn48.9:2.1')}; {cite('sn46.53:7.1')}; {cite('sn46.3:3.4')}.</p>
<h3>Relations in the path</h3>
<ul><li><i lang="pli">Sammāvāyāma</i> — right effort, with defined ethical directions ({cite('sn45.8:8.2')}).</li><li><i lang="pli">Sati</i> and <i lang="pli">dhammavicaya</i> — mindfulness and investigation within awakening-factor cultivation ({cite('sn46.3:3.4')}).</li><li><i lang="pli">Pīti</i>, <i lang="pli">passaddhi</i> and <i lang="pli">samādhi</i> — joy, calming and collectedness in the same factor sequence ({cite('mn118:32.2')}).</li><li><i lang="pli">Saddhā</i> and <i lang="pli">paññā</i> — confidence and understanding related to the five faculties ({cite('sn48.50:2.1')}).</li></ul><p><a href="#definitions">Return to definition synthesis</a> · <a href="#research-coverage">Research methods</a> · <a href="#definition-coverage">Open evidence</a>.</p>""")
# Candidate record URLs are included in both catalogue and synthesis; use them as the declared linked source set.
sources=sorted({s['url'] for f in profile['families'] for s in f['sources']})
ids=['concept-overview','definitions','lexical-analysis','definition-catalogue','unique-formulations','complete-occurrence-register','comparative-studies','research-findings','research-coverage','definition-coverage','related-concepts']
req=dict(schema_version=1,family='concept',id='viriya',title='Vīriya',subtitle='Energy, effort and the development of wholesome qualities',summary='Energy as an ethical quality, faculty, power and awakening factor in the early Buddhist texts, with its relation to right effort, calm and collectedness.',publication='draft',sections=[dict(id=id,source='_page_requests/viriya/'+id+'.fragment') for id in ids],illustration={'alt':'Draft illustration not yet supplied; editorial artwork and alternative text require review.'},research=dict(status='partial',scope=profile['scope'],limitations='Unfinished diplomatic Sanskrit checks, nonfactor Tibetan and wider semantic searches, and individual verse-stratum decisions; no complete manuscript corpus claim. Source, art and responsive reader checks remain open.',primary_sources=sources),directory=dict(aliases=['viriya','vīriya','energy','effort','exertion','persistence'],themes=['Mind & meditation','Ethics & conduct','The gradual path']),concept_inputs=dict(definitions='_page_requests/viriya/definitions.json',agama_terms=['精進','精勤','精進根','精進力','精進覺意'],indic_terms={'san':['vīrya','vīryasaṁbodhyaṅga'],'pgd':['viria'],'xct':['བརྩོན་འགྲུས']}))
(base/'definitions.json').write_text(json.dumps(profile,ensure_ascii=False,indent=2)+'\n')
(root/'_page_requests'/'viriya.json').write_text(json.dumps(req,ensure_ascii=False,indent=2)+'\n')
sys.path.insert(0,str(p/'checks'))
import page_factory as pf
import check_concept_definitions as cd
req,bodies,pr,digest,missing=pf.request_inputs(root,'_page_requests/viriya.json')
# Validate exact section contract and definitions markup without requiring production site shell.
rendered=''.join(f'<section id="{anchor}"><h2>{title}</h2>{bodies[anchor]}</section>' for anchor,title in pf.CONCEPT_SECTIONS)
errors=cd.validate(rendered,pr,'viriya')
assert not errors,errors
print('Validated', len(bodies),'fragments,',len(pr['families']),'families and',pr['formulation_count'],'records; no fragment or definition markup errors.')
print('Draft input digest', digest)
print('Missing fragments:',missing)
