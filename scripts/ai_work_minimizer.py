"""Read-only EBS triage. No automatic claims, findings, or task closures."""
import os, json, shutil
from collections import Counter, defaultdict
from pathlib import Path
import research_work as work

OUT = Path('ai-work-minimizer')
CACHE = Path('.minimizer-cache/snapshot.json')
MEM = Path('research-memory/reuse')
FORM = Path('recurring-formulations')
DEF = Path('definition-comparisons')
LIB = Path('parallel-library')


def read(path):
    return json.loads(Path(path).read_text())


def save(path,obj):
    path.parent.mkdir(exist_ok=True,parents=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),sort_keys=True)+'\n')


def check(match,reason):
    if not match:
        raise ValueError(reason)


def route(status,prior):
    if status['operation']!='claim':
        return status['operation']
    if status['recorded_status']:
        return 'continue'
    return 'assess-prior' if prior else 'review'


def delta(previous,key,value):
    if previous is None:
        return 'baseline'
    if key not in previous:
        return 'added'
    return 'unchanged' if previous[key]==value else 'changed'


def prior_record(record,base,witness,cards,pin):
    study = record['study']
    key = 'pair/'+study.removeprefix('concept/')+'/'+base+'/'+witness
    card = cards.get(key)
    return (key if study.startswith('concept/') and record['stage']=='finding'
            and record.get('edition_check') is False and record['originals'].get('bilara')==pin
            and card and not card['flags'] and card['text'] and card['kind']=='parallel'
            and record['originals']==card['sources']
            and record['page']+'#'+record['finding']['anchor'] in card['paths'] else None)


def gate(keys,tasks,meta,compared):
    if not compared:
        return 'check-baseline'
    if meta['counts']['recheck'] or meta['counts']['open']:
        return 'inspect-flags'
    if not keys:
        return 'automated-only'
    if all(tasks[k]['route']=='wait' for k in keys):
        return 'wait'
    if all(tasks[k]['change']=='unchanged' for k in keys):
        return 'no-new-trigger'
    return 'inspect-delta'


def source_unit(q,row,cards):
    d = row['detail']
    path = row['library']
    pair = read(LIB/path)
    check(all(pair[k]==q[k] for k in ('revision','bilara','sc_data'))
          and all(pair[k]==d[k] for k in ('base','witness')), 'Wrong source pair')
    prior,checks = [],[]
    for record in pair['records']:
        key = prior_record(record,d['base'],d['witness'],cards,q['bilara'])
        if key:
            prior.append(key)
        else:
            checks.append(record['study'])
    return dict(library=path,base=d['base'],witness=d['witness'],prior=sorted(set(prior)),
                inspect=sorted(set(checks)),tasks=[],catalogue=['https://suttacentral.net/'+d[k]
                                                             for k in ('base','witness')])


def validate_packet(q,row,p):
    check(all(p[k]==q[k] for k in ('revision','bilara','sc_data')) and
          all(p[k]==row[k] for k in ('task_key','dependency_hash','id','study','category','page')),
          'Mismatched task packet')


def packet_lookup(packet, hashes):
    """Coverage of the sample only. A card may still lack its source text."""
    refs = dict.fromkeys(row['ref'] for row in packet['passages'])
    return dict(indexed=[r for r in refs if r in hashes],
                unindexed=[r for r in refs if r not in hashes],
                additional_addresses=packet['additional_addresses'])


def pair_refs(packet, unit):
    """Keep local search hits separate from other studies' base-text leads."""
    check(packet['pair']['library']==unit['library'], 'Wrong packet library')
    def refs(rows):
        return list(dict.fromkeys(r['ref'] for r in rows if r.get('pali')
                                  and r['ref'].partition(':')[0]==unit['base']
                                  and ':' in r['ref'] and not r.get('gap')))
    return refs(packet['passages']),refs(packet.get('search',{}).get('candidates',[]))


def locate_pairs(tasks, units, candidates):
    counts = Counter()
    for path,unit in units.items():
        donors = {}
        for key in unit['tasks']:
            check(tasks[key]['unit']==path, 'Wrong pair membership')
            for ref in candidates[key][0]:
                donors.setdefault(ref,[]).append(key)
        for key in unit['tasks']:
            t = tasks[key]
            if t['lookup']['indexed'] or t['lookup']['unindexed']:
                continue
            local = candidates[key][1]
            if local:
                hint = dict(origin='packet search',refs=local[:3],total=len(local))
            else:
                leads = []
                for ref,keys in donors.items():
                    other = next((k for k in keys if tasks[k]['study']!=t['study']),None)
                    if other is not None:
                        leads.append((ref,other))
                if leads:
                    hint = dict(origin='other study, same pair',total=len(leads),
                                refs=[dict(ref=ref,study=tasks[k]['study'],packet=tasks[k]['packet'])
                                      for ref,k in leads[:3]])
                else:
                    hint = dict(origin='manual location',refs=[],total=0)
            t['unverified_base_leads'] = hint
            counts[hint['origin']] += 1
    return dict(counts)


def focus(p,status):
    if status['operation']!='claim':
        return status['instruction']
    if status['recorded_status']:
        return status['next_step']
    if p['category'].startswith('impact-'):
        return 'Which claims on this page depend on the changed material, and do they still hold?'
    return p['question']


def signal_input(q, state, stats, now):
    """Produce a read-only projection of an already checked full queue."""
    scope = dict(study='concept/sanna', category='register')
    options = dict(expected_queue_revision=q['revision'], now=now, **scope)
    full = work.report(q, state, **options)
    if full['outcome']=='queue_comparison_required':
        return dict(schema_version=1, blocked=full['outcome'], revision=q['revision'])
    check(not full['diagnostics'], 'Cannot project an invalid or unconfirmed queue')
    check(stats['revision']==q['revision'] and stats['tasks']==q['total'] and
          stats['comparison']==q['comparison'] and stats['work_digest']==full['state_digest'],
          'Mixed signal inputs')
    rows = [r for r in q['queue'] if all(r[k]==v for k,v in scope.items())]
    subset = {k:q[k] for k in ('schema_version','dependency_schema_version','revision',
                                'bilara','sc_data','baseline','comparison')}
    subset.update(queue=rows, total=len(rows))
    scoped = work.report(subset, state, **options)
    # The number of rows in the unrestricted input is the only expected difference.
    scoped['metrics']['queue_rows'] = q['total']
    check(full==scoped, 'Signal projection changed the work decision')
    return dict(schema_version=1, scope=scope, queue=subset, stats=stats,
                matching_rows=full['metrics']['matching_rows'], projection_digest=work.digest(subset))


def propagation_gates(summary, previous, revision):
    """Separate cross-site routing hints from ownership-bearing queue tasks."""
    check(summary['revision']==revision,'Mixed propagation revision')
    out = {}
    for page,row in sorted(summary['pages'].items()):
        check(sum(row['priority'].values())==row['pending'],'Incomplete propagation summary')
        change = delta(previous, page, row['fingerprint'])
        out[page] = dict(pending=row['pending'], priority=row['priority'], change=change,
                         gate='no-pending-candidates' if not row['pending'] else
                              'unchanged-pending' if change=='unchanged' else 'inspect-delta')
    return out


def build():
    q = read('research-queue/index.json')
    state = read('scripts/research-work.json')
    work.validate_queue(q)
    work.validate_state(state)
    rev = q['revision']
    now = work.utc_now()
    report = read('research-work/next.json')
    reuse = read(MEM/'index.json')
    defs = read(DEF/'index.json')
    forms = read(FORM/'stats.json')
    check(report['state_digest']==work.digest(state),'Work state mismatch')
    check(all(v==rev for v in [os.environ.get('GITHUB_SHA',rev),report['queue_revision'],
          reuse['stats']['revision'],forms['revision'],defs['revision'],read(LIB/'index.json')['revision']]),
          'Mixed revisions')
    check(q['bilara']==forms['bilara']==defs['bilara'] and q['sc_data']==defs['sc_data'],'Mixed editions')
    cards = read(MEM/'cards.json')
    segments = read(MEM/'segment-summary.json')
    check(segments['revision']==rev and segments['bilara']==q['bilara'] and
          len(segments['hashes'])==segments['addresses'], 'Inconsistent segment index')
    groups = read(FORM/'groups.json')
    old = read(CACHE) if CACHE.exists() else {}
    previous = old.get('fingerprints')
    propagation = read('research-memory/propagation/summary.json')
    propagation_projection = propagation_gates(propagation,old.get('propagation'),rev)
    save(OUT/'propagation-gates.json',dict(revision=rev,pages=propagation_projection))
    snapshot = {}
    tasks,units,studies,pages = {},{},defaultdict(list),{}
    by_page = defaultdict(list)
    for page in reuse['targets']:
        matches = read(MEM/(page+'.json'))
        words = read(FORM/'pages'/(page+'.json'))
        ids = {x['id'] for section in ('open','prior','local','recheck') for x in matches[section]}
        top = sorted((k for k,v in words.items() if v=='segment'),
                     key=lambda k:(not groups[k]['earlier'],-groups[k]['complete'],k))
        pages[page] = dict(memory={k:[i['id'] for i in matches[k][:3]]
                          for k in ('recheck','open','prior','local')},counts=reuse['targets'][page],
                          formulations=top[:3],precise_groups=len(top),
                          evidence=work.digest([matches,{k:cards[k] for k in ids},words]))
    check(len(pages)==forms['pages'],'Missing page coverage')
    pair_candidates = {}
    for rank,row in enumerate(q['queue'],1):
        p = read(Path('task-packets')/row['packet'])
        validate_packet(q,row,p)
        key,page,study = row['task_key'],row['page'],row['study']
        check(page in pages and key not in tasks,'Unmapped or duplicate task')
        status = work.describe(row,state['tasks'].get(key),now)
        pair,prior,extra = None,[],None
        if row['category']=='parallel':
            pair = row['library']
            if pair not in units:
                units[pair] = source_unit(q,row,cards)
            unit = units[pair]
            check(unit['base']==row['detail']['base'] and unit['witness']==row['detail']['witness'],
                  'Shared library mismatch')
            prior = unit['prior']
            unit['tasks'].append(key)
            pair_candidates[key] = pair_refs(p,unit)
            extra = dict(prior=[cards[k] for k in prior],inspect=unit['inspect'])
        if row['category']=='definitions':
            slug = study.split('/')[1]
            extra = work.digest([defs['cbeta'],(DEF/slug/'groups.jsonl').read_text()])
        links = list(dict.fromkeys(x['url'] for x in p.get('passages',[]) if x.get('url')))
        info = dict(rank=rank,study=study,page=page,category=row['category'],action=row['action'],
                    route=route(status,prior),question=focus(p,status),packet=row['packet'],
                    sources=links[:3],source_count=len(links),unit=pair,prior=prior[:3],
                    dependency_hash=row['dependency_hash'],id=row['id'],task_key=key)
        info['lookup'] = packet_lookup(p,segments['hashes'])
        if status['recorded_status']:
            info['checkpoint'] = status
        if row['category']=='definitions':
            info['comparison'] = dict(path=slug+'/brief.md',groups=defs['studies'][slug]['groups'])
        snap = work.digest([row['id'],row['dependency_hash'],pages[page]['evidence'],extra,
                            state['tasks'].get(key),info['route'],info['question'],links,q['bilara'],q['sc_data']])
        snapshot[key] = snap
        info['change'] = delta(previous,key,snap)
        tasks[key] = info
        studies[study].append(key)
        by_page[page].append(key)
    check(len(tasks)==q['total'],'Incomplete routing')
    removed = sorted(set(previous or {})-set(snapshot))
    routes = Counter(t['route'] for t in tasks.values())
    changes = Counter(t['change'] for t in tasks.values())
    stats = dict(revision=rev,bilara=q['bilara'],sc_data=q['sc_data'],
                 as_of=work.stamp(now),work_digest=report['state_digest'],
                 previous=old.get('revision'),tasks=len(tasks),pages=len(pages),queued_studies=len(studies),
                 comparison=q['comparison'],routes=routes,changes=changes,removed=len(removed),
                 source_units=len(units),parallel_tasks=sum(len(v['tasks']) for v in units.values()),
                 reused_snapshots=len(q['reviewed']),pages_without_tasks=len(pages)-len(by_page),
                 tasks_with_prior=sum(bool(t['prior']) for t in tasks.values()))
    stats['shared_lookups']=stats['parallel_tasks']-len(units)
    stats['empty_parallel_samples'] = locate_pairs(tasks,units,pair_candidates)
    stats['unindexed_samples'] = sum(bool(t['lookup']['unindexed']) and not t['lookup']['indexed']
                                      for t in tasks.values())
    gates = {p:gate(by_page[p],tasks,m,q['comparison']=='compared') for p,m in pages.items()}
    stats['gates'] = Counter(gates.values())
    stats['propagation_gates'] = Counter(v['gate'] for v in propagation_projection.values())
    save(OUT/'gates.json',gates)
    save(OUT/'prior.json',{k:cards[k] for unit in units.values() for k in unit['prior']})
    save(OUT/'stats.json',stats)
    save(Path('signal-input-sanna/input.json'), signal_input(q,state,stats,now))
    save(OUT/'index.json',dict(studies=studies,pages={p:by_page[p] for p in pages}))
    save(OUT/'tasks.json',tasks)
    save(OUT/'pages.json',pages)
    save(OUT/'source-units.json',units)
    save(OUT/'changes.json',dict(notifications=[k for k,t in tasks.items() if t['change']!='unchanged'],
                                 removed=removed,earlier_decisions=q['review_decisions']))
    for page,meta in pages.items():
        keys = by_page[page]
        ready = [tasks[k] for k in keys if tasks[k]['route'] in ('continue','review','assess-prior')]
        decision = ('Read the selected question' if ready else 'Check recorded holds' if keys else
                    'Check outstanding memory flags' if meta['counts']['recheck'] or meta['counts']['open']
                    else 'No queued action for this page')
        lines = ['# '+page,'',rev,'','Scheduled scan · '+gates[page],decision+'. '+str(len(keys))+' queue items.',
                 'Check fresh work state and user scope first. This report never authorizes task closure.',
                 '', '## Completed by GitHub without AI','',
                 'Memory and source matching, repeated wording search, queue and dependency checks.',
                 'Memory counts '+json.dumps(meta['counts'])+'. Precise wording groups '+str(meta['precise_groups'])+'.']
        for name,ids in meta['memory'].items():
            if ids:
                lines.append('- '+name+' · '+', '.join(ids))
        supplemental = propagation_projection.get(page.partition('#')[0])
        if supplemental:
            lines += ['', '## Cross-site propagation',
                      f"{supplemental['pending']} pending candidates; {supplemental['gate']}.",
                      'Open the matching research-memory propagation lookup for this page and selected finding.']
        if keys:
            lines+=['','## Next decisions in queue order','']
            for t in [tasks[k] for k in keys[:3]]:
                lines += ['- '+t['route']+' · '+t['action']+' · '+t['change'], '  '+t['question'],
                          '  '+t['task_key']]
        lines+=['','Use python3 read.py with the page or a task key for scoped evidence.']
        dest = OUT/'pages'/(page+'.md')
        dest.parent.mkdir(exist_ok=True,parents=True)
        dest.write_text('\n'.join(lines)+'\n')
    shutil.copyfile(Path(__file__).with_name('minimal_reader.py'),OUT/'read.py')
    (OUT/'start.md').write_text("""# AI Work Minimizer

Use python3 read.py concept/sanna register or python3 read.py study/jhana/index.html.
Use an exact task key for its decision, source pointers and checkpoint. Append --all to list all selected keys.
After a verified reservation use read_segments.py with --compact for indexed addresses only.
Unindexed samples require direct source checks. Additional addresses are outside this sample.
Unverified base leads are navigation only. Check both witnesses separately in full.
After verified reservation, extract indexed Pāli once per base with
python3 read.py --sources core.sqlite AUDIT_SHA PARALLEL_KEY [PARALLEL_KEY ...]
Use the same audit's research-core. Keep the output local and select only the source needed.
Indexed means a card exists. Always check missing text, full sources and contrary evidence.
Use --changes to select only baseline, added or changed tasks. The default retains outstanding tasks.
For routine scanning see gates.json. Automated-only means no queue row or open/recheck flag here.
No-new-trigger means no new task signal. Neither gate cancels requested work or backlog review.
Read the requested study first. Confirm the revision, current work state and lease before acting.
GitHub has completed the technical checks and consolidated shared retrieval. Each study still needs its own assessment.
Changes are notification filters only. Baseline means no cached comparison. An unchanged or absent row never proves completion.
See propagation-gates.json for separate cross-site candidate flags, including pages outside the study queue. This does not start new AI jobs or close tasks.
See changes.json for new or changed IDs, removed keys and earlier queue decisions. Check stats.json for incomplete impact comparisons.
All paths to other artifacts refer to the same successful run. Check the original witnesses in context.
""")
    from segment_memory import budget
    report = budget(segments,old.get('segments'),tasks,stats,Path('research-budget'))
    print('Bounded first read',report['initial_read_limit_bytes'],'bytes')
    save(CACHE,dict(revision=rev,fingerprints=snapshot,segments=segments['hashes'],propagation={p:r['fingerprint'] for p,r in propagation['pages'].items()}))
    print(json.dumps(stats))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f"## AI Work Minimizer\n\n{len(tasks)} tasks. {stats['parallel_tasks']} pair requests grouped into {len(units)} source units. "
                  "Open ai-work-minimizer/start.md. No review statuses changed.",file=f)


if __name__=='__main__':
    build()

