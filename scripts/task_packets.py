"""Small, deterministic reading packets for every ranked EBS task."""
from collections import Counter, defaultdict
from functools import lru_cache
import json
import os
from pathlib import Path
import re
import sqlite3

from check_concept_quotes import quotations
from evidence_extraction import Locator, enrich
from parallel_library import pair_path, save
from research_database import reference

QUESTIONS = {
    'parallel':'Which passages actually correspond, where do they differ and what bears on this study?',
    'edition':'Does the cited wording or segment boundary differ between revisions?',
    'quotation':'Does the displayed wording match an identifiable original or an explicitly marked excerpt?',
    'definitions':'Which definitions, variants and counterexamples remain unaccounted for in this scope?',
    'register':'Which uncited occurrences are relevant in context, and which are lexical coincidences?',
    'final-review':'Which witnesses, register gaps and counterexamples remain before a final review?',
    'profile':'Which early passages support or qualify the assessment, and what remains uncertain?',
    'anchors':'Which claims can be tied to precise primary addresses?',
    'catalogue':'Which witnesses need checking outside the indexed relations?',
    'base-coverage':'What sources or non-direct relationships need checking for this discourse?',
    'baseline':'Which starting revision and source formats are available for comparison?',
    'address':'Can this address be resolved in the cited edition?',
    'quality-review':'Does the published register match the article’s stated scope and citations?',
}


def read(path):
    return json.loads(Path(path).read_text())


def short(text,limit=400):
    return text if len(text)<=limit else text[:limit]+'…'


def source(uid):
    return 'https://suttacentral.net/'+uid


def continuation(row, required=False):
    keys = ('task_key', 'dependency_hash', 'dependency_scope')
    if not required and not any(key in row for key in keys):
        return {}
    if (not all(re.fullmatch('[a-f0-9]{64}', row.get(key, ''))
                for key in keys[:2]) or row.get('dependency_scope') not in
            ('linked-sections', 'study-fallback', 'project-fallback')):
        raise ValueError('Missing or invalid continuation identity')
    return {**{key: row[key] for key in keys}, 'work_state': 'scripts/research-work.json'}


def validate(queue,impact,library,brief,quotes,editions,corpus):
    head,bilara,sc = editions
    if (any(data['revision']!=head for data in (queue,library,brief,quotes))
            or (impact['head'],impact['base'])!=(head,queue['baseline'])
            or (queue['bilara'],queue['sc_data'])!=(bilara,sc)
            or corpus!=bilara or brief['edition']!=bilara or quotes['corpus']['commit']!=bilara):
        raise ValueError('Task inputs do not share revisions')
    ids = {row['id'] for row in queue['queue']}
    if (len(ids)!=len(queue['queue']) or len(ids)!=queue['total']
            or not all(re.fullmatch('[a-f0-9]{64}',key) for key in ids)):
        raise ValueError('Invalid or duplicate queue ID')
    if queue.get('schema_version', 1) == 2:
        for row in queue['queue']:
            continuation(row, required=True)
        if len({row['task_key'] for row in queue['queue']}) != len(ids):
            raise ValueError('Duplicate stable task identity')
    elif queue.get('schema_version', 1) != 1:
        raise ValueError('Unsupported queue schema')


@lru_cache(maxsize=3)
def excerpts(path):
    if not re.fullmatch(r'study/[\w./-]+\.html',path) or '..' in path:
        raise ValueError('Invalid article path')
    return {start:text for start,_,_,text in quotations(Path(path).read_text())}


class Packets:
    def __init__(self,db,core,impact,quotes):
        self.head,self.bilara,self.sc = db.execute('SELECT * FROM editions').fetchone()
        self.studies = {s:json.loads(r) for s,r in db.execute('SELECT study,review FROM studies')}
        self.originals = dict(core.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"))
        self.uses = defaultdict(list)
        self.by_uid = defaultdict(list)
        for study,ref,role,linked in db.execute('SELECT study,ref,role,linked FROM uses ORDER BY linked DESC,ref'):
            self.uses[study].append((ref,role))
            self.by_uid[study,ref.partition(':')[0]].append((ref,role))
        self.notes = defaultdict(list)
        for ref,study,page,anchor,position,body in db.execute(
                'SELECT DISTINCT ref,study,page,anchor,position,body FROM passage_notes ORDER BY ref,study,id'):
            self.notes[ref].append(dict(study=study,page=page,anchor=anchor,
                                        position=json.loads(position),excerpt=short(body,270)))
        self.changes = {c['fingerprint']:c for c in impact.get('changes',[])}
        self.base = impact['base']
        self.quotes = {(r['path'],r['offset']):r for r in quotes['rows']}
        self.recheck = {}
        for study,raw in db.execute("SELECT study,record FROM parallels WHERE stage='finding'"):
            row = json.loads(raw)
            ev = row['evidence']
            self.recheck[study,ev['finding']['id'],reference(ev['originals']['pali'])] = row

    @lru_cache(maxsize=64)
    def pair(self,a,b):
        data = read(Path('parallel-library')/pair_path(a,b))
        if (data['base'],data['witness'],data['revision'],data['bilara'],data['sc_data'])!=(
                a,b,self.head,self.bilara,self.sc):
            raise ValueError('Wrong pair or revision')
        return data

    def packet(self,n,row):
        study,cat,d = row['study'],row['category'],row['detail']
        review = self.studies.get(study,{})
        question = QUESTIONS.get(cat,'What needs verification before the cited claim or page can be updated?')
        out = dict(id=row['id'],rank=n,priority=row['priority'],study=study,page=row['page'],
                   category=cat,action=row['action'],question=question,revision=self.head,
                   bilara=self.bilara,sc_data=self.sc,queue='research-queue/index.json')
        out.update(continuation(row))
        refs = {}
        def add(ref,reason):
            if ref:
                refs.setdefault(ref,reason)
        if cat in ('parallel','edition'):
            pair = d if cat=='parallel' else self.recheck[study,d['anchor'],d['ref']]
            a,b = pair['base'],pair['witness']
            info = self.pair(a,b)
            path = pair_path(a,b)
            if cat=='parallel':
                if path!=row['library'] or not any(t['id']==row['id'] and t['study']==study
                        and t['rank']==n for t in info['tasks']):
                    raise ValueError('Task missing from pair')
                for ref in d['refs']:
                    add(ref,'queue candidate')
                out['scope'] = {k:d[k] for k in ('focus','stage','status','reason','lead_priority')}
            else:
                add(d['ref'],'edition check')
                out['check'] = d
            out['pair'] = dict(base=source(a),witness=source(b),library=path,
                               related_tasks=len(info['tasks']),records=len(info['records']))
            leads = [r for r in info['leads'] if r['study']==study]
            if leads:
                lead = leads[0]
                out['unverified_locator'] = dict(signal=lead['signal'],
                    locations=(lead.get('locations') or lead.get('passages',[]))[:1])
            records = sorted(info['records'],key=lambda x:(x['study']!=study,x['edition_check'],x['ref'] not in refs))
            out['prior_work'] = []
            for rec in records[:2]:
                add(rec['ref'],'prior study address' if not rec['edition_check'] else 'other edition address')
                entry = {k:rec[k] for k in ('study','page','ref','edition_check','stage')}
                orig = rec['originals']
                entry.update(bilara=orig['bilara'],pali=orig['pali'],chinese=orig['chinese'][:2])
                for name in ('comparison','finding'):
                    if name in rec:
                        entry[name] = dict(anchor=rec[name]['anchor'],excerpt=short(rec[name]['text']))
                out['prior_work'].append(entry)
            for ref,role in self.by_uid[study,a][:3]:
                if role!='base':
                    add(ref,'study context: '+role)
            if not refs:
                out['gap'] = 'Locate the exact passages in both witnesses. Catalogue pairing only.'
            else:
                out['check_scope'] = 'Check witness lines and passage boundaries. Prior addresses can concern other questions.'
        elif cat=='quotation':
            out['location_count'] = len(d['locations'])
            out['flags'] = []
            for loc in d['locations'][:3]:
                offset = loc['offset']
                audit = self.quotes[d['path'],offset]
                if audit['status']!=d['status'] or audit['ref']!=loc['ref']:
                    raise ValueError('Quote changed')
                shown = excerpts(d['path'])[offset]
                out['flags'].append(dict(page=d['path'],offset=offset,status=d['status'],
                    displayed_excerpt=short(shown,500),candidates=audit.get('candidates',[])[:3],ref=loc['ref']))
                add(loc['ref'],'citation to check')
                for ref in audit.get('candidates',[])[:3]:
                    add(ref,'possible match only')
            out['more'] = 'concept-quotes/concept-quotes.json and queue detail.locations'
        elif cat.startswith('impact-'):
            out['question'] = 'Does the change affect the target study in context? Check both revisions.'
            out['base'] = self.base
            if isinstance(d,dict):
                add(d['ref'],'shared address')
                changes = d['sources']
            else:
                changes = d
            out['changes'] = [self.changes[c['fingerprint']] for c in changes[:3]]
            out['change_count'] = len(changes)
            out['more'] = 'research-queue/impact.json'
            for change in out['changes']:
                for ref in change['refs'][:2]:
                    add(ref,'changed block')
        elif study.startswith('research/'):
            key = study.split('/')[1]
            if not re.fullmatch('[A-Z]+-[0-9]+',key):
                raise ValueError('Invalid thesis ID')
            card = read(Path('review-brief')/(key+'.json'))
            if card['id']!=key:
                raise ValueError('Wrong thesis')
            out['more'] = 'review-brief/'+key+'.json'
            out['thesis'] = dict(question=card['question'],assessment=short(card['assessment_excerpt'] or ''),
                                 open_question=card['open_question'],links=card['sc_links'][:4])
            out['check'] = d
            for quote in card['labelled_quotes']:
                add(quote.get('ref'),'labelled quotation')
            for link in card['sc_links']:
                add(reference(link),'linked passage')
        elif cat=='register':
            out['scope'] = dict(total=d['count'],sample=d['ids'][:5])
            for uid in d['ids'][:5]:
                for ref,role in self.by_uid[study,uid][:1]:
                    add(ref,'register candidate: '+role)
        else:
            out['check'] = d
            if review:
                out['context'] = review['actions'][:2]
            if cat in ('definitions','final-review','quality-review'):
                for ref,role in self.uses[study][:3]:
                    add(ref,'study sample only: '+role)
            if cat in ('catalogue','base-coverage','anchors'):
                uids = d if cat=='catalogue' else ([review['primary']] if review.get('primary') else list(review['citation_locations'])[:3])
                out['discourse_leads'] = [source(uid) for uid in uids[:5]]
                for uid in uids[:3]:
                    for ref,role in self.by_uid[study,uid][:1]:
                        if role!='base':
                            add(ref,'source lead: '+role)
        out['passages'] = []
        out['additional_addresses'] = max(0,len(refs)-4)
        for ref,reason in list(refs.items())[:4]:
            passage = dict(ref=ref,basis=reason)
            if ref in self.originals:
                uid,segment = ref.split(':',1)
                text = self.originals[ref]
                passage.update(url=source(uid)+'/pli/ms#'+segment,pali=short(text,650),truncated=len(text)>650)
            else:
                passage['gap'] = 'No exact segment in current core. Check address or range.'
            notes = sorted(self.notes[ref],key=lambda x:x['study']!=study)
            if notes and cat not in ('parallel','edition'):
                passage['linked_block'] = notes[0]
            out['passages'].append(passage)
        if not refs and 'gap' not in out:
            out['gap'] = 'No precise segment selected. Inspect the cited page and primary witnesses.'
        return out


def build(out):
    queue = read('research-queue/index.json')
    impact = read('research-queue/impact.json')
    library = read('parallel-library/index.json')
    brief = read('review-brief/index.json')
    quotes = read('concept-quotes.json')
    with sqlite3.connect('file:research-database/research.sqlite?mode=ro',uri=True) as db, \
            sqlite3.connect('file:core.sqlite?mode=ro',uri=True) as core:
        editions = db.execute('SELECT * FROM editions').fetchone()
        validate(queue,impact,library,brief,quotes,editions,dict(core.execute('SELECT * FROM metadata'))['commit'])
        packets = Packets(db,core,impact,quotes)
        locator = Locator(db,packets.originals)
    studies = defaultdict(list)
    searches = []
    counts = Counter()
    sizes = []
    lines = ['## Research task packets','',queue['revision'],'',
        'For ongoing work, read the matching research-work report and the fresh scripts/research-work.json state first. A local claim becomes shared only after a successful expected-head GitHub commit. Match task_key and dependency_hash before continuing; a stale checkpoint is a prompt to revalidate, not permission to skip evidence.',
        'Open tasks/<full queue ID>.json or find the study in studies.json. Rank and priority follow the same-run research-queue. The first 15 tasks are listed below.',
        'Pāli excerpts use the current Bilara revision even for edition checks. Check flagged earlier editions separately. Chinese references point to original lines where recorded. Other references can be discourse-level leads.',
        'For parallel gaps, search.candidates gives unverified leads in the base text only. Review the method and original address. A range start is a locator. No result validates a parallel or closes a task.',
        'Review every excerpt in context. A sample or prior finding does not decide a task. Open the full queue detail by ID for omitted locations and the same-run parallel-library for complete records.',
        '','### First tasks','']
    for n,row in enumerate(queue['queue'],1):
        packet = packets.packet(n,row)
        packet['minimizer'] = dict(artifact='ai-work-minimizer',page='pages/'+row['page']+'.md',
                                   key=row['task_key'],status='Check same-run minimize job and current work state')
        packet['formulations'] = dict(artifact='recurring-formulations',path='pages/'+row['page']+'.md',
                                      revision=queue['revision'],status='Check same-run formulations job. Verify contexts.')
        packet['memory'] = dict(workflow='EBS research memory',artifact='research-memory',
                                revision=queue['revision'],lookup=row['page'],study=row['study'],
                                reuse='reuse/'+row['page']+'.md',
                                instructions='Open the same-revision reuse brief and inspect matched sources before use.')
        if row['category']=='definitions':
            slug = row['study'].split('/')[1]
            summary = read(Path('definition-summaries')/slug/'summary.json')
            if summary['revision']!=queue['revision'] or summary['concept']!=slug:
                raise ValueError('Wrong definition summary')
            packet['comparison'] = dict(artifact='definition-comparisons',path=slug+'/brief.md',
                                        changes=slug+'/changes.json',status='Check same-run comparisons job first')
            packet['indic_tibetan_search'] = dict(artifact='indic-tibetan-definitions',path=slug+'/summary.md',
                                                 status='Check same-run witnesses job before use')
            packet['chinese_search'] = dict(artifact='agama-definitions',path=slug+'/summary.md',
                                            status='Check same-run agama job before use')
            packet['definitions'] = dict(path=slug+'/summary.md',artifact='definition-summaries',
                                         metrics=summary['metrics'],review_refs=summary['suggested_refs'])
        enrich(packet,row,locator,packets.pair)
        if 'search' in packet:
            result = packet['search']
            counts['_search_'+result['status']] += 1
            searches.append(dict(id=row['id'],study=row['study'],base=row['detail']['base'],
                                 witness=row['detail']['witness'],status=result['status'],
                                 leads=[[h['ref'],h['method']] for h in result['candidates']]))
        relative = 'tasks/'+row['id']+'.json'
        if row['packet']!=relative:
            raise ValueError('Task path mismatch')
        dest = out/relative
        save(dest,packet)
        sizes.append(dest.stat().st_size)
        counts[row['category']] += 1
        counts['_with_pali'] += int(any('pali' in p for p in packet['passages']))
        counts['_with_records'] += int(bool(packet.get('prior_work')))
        studies[row['study']].append(dict(rank=n,priority=row['priority'],category=row['category'],
                                          action=row['action'],path=relative,**continuation(row)))
        if n<=15:
            lines.append(f"{n}. P{row['priority']} · [{row['study']} · {row['action']}]({relative})")
    if len(list((out/'tasks').glob('*.json')))!=queue['total']:
        raise ValueError('Packet count mismatch')
    stats = dict(total=len(sizes),median_bytes=sorted(sizes)[len(sizes)//2] if sizes else 0,
                 max_bytes=max(sizes,default=0),total_bytes=sum(sizes),counts=counts,revision=queue['revision'],
                 dependency_scopes=dict(Counter(row.get('dependency_scope', 'legacy') for row in queue['queue'])))
    save(out/'search.json',dict(revision=queue['revision'],bilara=queue['bilara'],sc_data=queue['sc_data'],tasks=searches))
    lines.extend(['','### Automatic evidence extraction','',
        f"Screened {len(searches)} parallel gaps. {counts['_search_review']} tasks have candidates to check. See search.json for methods and unresolved tasks."])
    save(out/'stats.json',stats)
    save(out/'studies.json',studies)
    (out/'start.md').write_text('\n'.join(lines)+'\n')
    print(stats)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f"## Research task packets\n\n{len(sizes)} tasks. Open task-packets/start.md or tasks/<full ID>.json. Median {stats['median_bytes']} bytes.",file=f)


if __name__=='__main__':
    build(Path('task-packets'))
