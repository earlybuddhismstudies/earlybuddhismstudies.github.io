"""Export the shared-engine Uposatha screen; this is not semantic attestation."""
import csv, json, sqlite3, re, collections, pathlib, hashlib, sys

if len(sys.argv) != 4:
    raise SystemExit('Usage: python3 scripts/export_uposatha_candidates.py CORPUS.sqlite PROFILE.json OUTPUT_DIR')
HERE = pathlib.Path(sys.argv[3]).resolve()
HERE.mkdir(parents=True, exist_ok=True)
db = sqlite3.connect(pathlib.Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True)
profile = json.loads(pathlib.Path(sys.argv[2]).read_text())
meta = dict(db.execute('select * from metadata'))
existing_manifest = HERE/'uposatha-corpus-manifest.json'
if existing_manifest.exists():
    recorded_commit = json.loads(existing_manifest.read_text()).get('source',{}).get('commit')
    if recorded_commit and recorded_commit != meta['commit']:
        raise SystemExit('Existing Uposatha census has a different source revision. Use a fresh output directory; do not silently repin the historical census.')
patterns = {k: re.compile(v) for k, v in profile['patterns'].items()}
name_refs = {'dn17:1.12.2','dn17:2.5.5','dn17:2.10.11','dn17:2.11.15','dn17:2.12.12','dn17:2.14.4','dn17:2.15.5','mn129:36.2','sn22.96:3.6','sn22.96:4.5','mn116:6.32'}
summary_refs = {'an3.70:41.4','an4.190:8.4','an8.20:10.4','an8.50:14.6','ud5.10:5.2','sn29.21-50:4.2'}
rows = []
for ref, file, scope, heading, raw, norm in db.execute('select ref,file,scope,heading,original,normalized from segments order by id'):
    hits = {k: p.findall(norm) for k, p in patterns.items()}
    hits = {k: v for k, v in hits.items() if v}
    if not hits: continue
    uid, segment = ref.split(':',1)
    is_heading = bool(heading or segment == '0' or segment.endswith('.0'))
    kind = 'heading' if is_heading else 'summary' if ref in summary_refs else 'proper-name' if ref in name_refs else 'lexical-candidate' if 'lexical' in hits else 'related-form-candidate'
    note = 'Uposatha is a paccekabuddha\'s proper name in this list; exclude from observance evidence.' if ref=='mn116:6.32' else 'Uposatha is the elephant king\'s proper name here; exclude from observance evidence.' if kind == 'proper-name' else 'Closing collection summary retained for reproducibility; not an independent doctrinal occurrence.' if kind=='summary' else 'Heading retained for reproducibility; not a doctrinal occurrence.' if kind == 'heading' else 'Outside the declared early-discourse core; inclusion requires separate source review.' if scope != 'core' else 'Form match only; full-discourse context and semantic classification remain pending.'
    rows.append(dict(segment=ref,discourse=uid,file=file,scope=scope,heading=str(is_heading).lower(),record_type=kind,matched_patterns='|'.join(hits),matched_tokens='|'.join(dict.fromkeys(t for v in hits.values() for t in v)),original=raw,source=f'https://suttacentral.net/{uid}/pli/ms#{segment}',edition=meta['commit'],lexical_review='named-entity-excluded' if kind=='proper-name' else 'automatic-match',context_review='pending',parallel_review='pending',note=note))

def write_csv(name,data):
    with (HERE/name).open('w',encoding='utf-8',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(data)

write_csv('uposatha-screen.csv', rows)
lexical=[r for r in rows if 'lexical' in r['matched_patterns'].split('|')]
# Preserve the original lexical-discovery snapshot when refreshing classifications.
if not (HERE/'uposatha-lexical-candidates.csv').exists():
    write_csv('uposatha-lexical-candidates.csv', lexical)
core=[r for r in rows if r['scope']=='core' and r['heading']=='false']
corelex=[r for r in core if 'lexical' in r['matched_patterns'].split('|')]
eligible=[r for r in corelex if r['record_type'] not in {'proper-name','summary'}]
by_uid=collections.defaultdict(list)
for r in corelex: by_uid[r['discourse']].append(r)
with (HERE/'uposatha-discourse-candidates.csv').open('w',encoding='utf-8',newline='') as f:
    fields=['discourse','segments','candidate_segments','proper_name_segments','summary_segments','source','context_review']
    w=csv.DictWriter(f,fieldnames=fields);w.writeheader()
    for uid, rr in by_uid.items():
        w.writerow(dict(discourse=uid,segments='|'.join(r['segment'] for r in rr),candidate_segments=len(rr),proper_name_segments=sum(r['record_type']=='proper-name' for r in rr),summary_segments=sum(r['record_type']=='summary' for r in rr),source=f'https://suttacentral.net/{uid}/pli/ms',context_review='pending'))

manifest={
 'concept':'uposatha','status':'automated-candidate-screen','created':'2026-12-24',
 'source':{'repository':'https://github.com/suttacentral/bilara-data','commit':meta['commit'],'artifact_repository':'earlybuddhismstudies/earlybuddhismstudies.github.io','artifact_id':17796784710,'workflow_run':51657183939,'schema':meta,'snapshot_description':'Existing shared EBS corpus SQLite artifact, generated from Bilara original Pāli source files.'},
 'scope':{'core':'DN, MN, SN, AN; early Khuddaka Dhammapada, Suttanipāta, Udāna, Itivuttaka, Theragāthā, Therīgāthā and Khuddakapāṭha as indexed by scripts/build-corpus-index.py. Source files can contain bundled discourse IDs.','scope-review':'Other indexed Pāli sutta files are retained as a separate review queue; no inclusion as early evidence is implied.','excluded':'Vinaya, all non-Pāli witnesses and unindexed editions are not screened by this index.','scanned':[dict(scope=s,files=f,segments=n) for s,f,n in db.execute('select scope,count(distinct file),count(*) from segments group by scope')]},
 'patterns':profile['patterns'],'normalization':meta['normalization'],
 'pattern_limits':'The broad posath substring retains compounds, ūposatha sandhi and elided-u forms such as ahaṁposathaṁ. Related upavas/upavās/upavutth forms are discovery leads; neither matches nor absence establish doctrinal meaning or semantic exhaustiveness.',
 'counts':{'all_candidates':len(rows),'lexical_candidates':len(lexical),'core_lexical_nonheading_segments':len(corelex),'core_lexical_nonheading_discourse_ids':len(by_uid),'proper_name_excluded_segments':sum(r['record_type']=='proper-name' for r in corelex),'summary_excluded_segments':sum(r['record_type']=='summary' for r in corelex),'remaining_core_lexical_candidate_segments':len(eligible),'remaining_core_lexical_candidate_discourse_ids':len({r['discourse'] for r in eligible}),'core_related_only_nonheading_segments':sum(r['record_type']=='related-form-candidate' for r in core),'by_scope_and_kind':dict(collections.Counter(r['scope']+' / '+r['record_type'] for r in rows))},
 'editorial_review':{'full_context_review':'not established by this export','independent_parallel_review':'not established by this export','proper_names':f'Ten exact source segments identify Uposatha as a named elephant; MN116:6.32 names a paccekabuddha. All remain traceable but are excluded from observance candidates. {len(summary_refs)} closing collection summaries are also distinguished. This does not certify full-discourse review.','proper_name_segments':sorted(name_refs),'summary_segments':sorted(summary_refs),'classification_updates':[{'date':'2026-12-29','ref':'an3.70:41.4','previous':'lexical-candidate','corrected':'summary','context':'AN3.70:41.0 Tassuddānaṁ introduces the closing list; 41.4 titthiyamūluposathoti belongs to that list. Original segment text and the census edition remain unchanged.'}]},
 'outputs':{'uposatha-screen.csv':'All matching lexical and related-form rows, with exact source text, segment and source URL.','uposatha-lexical-candidates.csv':'Original lexical-discovery snapshot preserved byte-for-byte, including headings and out-of-scope records. Later classification corrections are recorded in uposatha-screen.csv and this manifest.','uposatha-discourse-candidates.csv':'Core non-heading lexical source IDs; includes named-entity-only SN22.96 with explicit excluded count.','uposatha-candidates.json':'Unmodified output of scripts/query-corpus-index.py.','uposatha-definition-candidates.json':'Unmodified bounded-context discovery queue from scripts/definition-candidates.py.'},
 'reproduce':['python3 scripts/query-corpus-index.py corpus.sqlite uposatha-profile.json > uposatha-candidates.json','python3 scripts/definition-candidates.py corpus.sqlite uposatha-profile.json > uposatha-definition-candidates.json','python3 scripts/export_uposatha_candidates.py corpus.sqlite scripts/corpus-profiles/uposatha.json OUTPUT_DIR']
}
(HERE/'uposatha-corpus-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(manifest['counts'],ensure_ascii=False,indent=2))
