"""Assemble indexed EBS definitions and a separate, reproducible Pāli review list."""
from collections import Counter, defaultdict
from hashlib import sha256
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import runpy
import sqlite3
import unicodedata
from urllib.parse import urljoin
from check_concept_definitions import DEFINITION_ROLES, definition_role

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://earlybuddhismstudies.github.io/'
DEFAULTS = runpy.run_path(str(Path(__file__).with_name('definition-candidates.py')))['DEFAULT_CUES']
CUES = {**DEFAULTS,
    'enumeration':r'\b(?:dve|tīṇi|tisso|tayo|cattāro|catasso|cattāri|pañca|cha|satta|aṭṭha|nava|dasa|duvidh\w*|tividh\w*)\b',
    'function':r'\b(?:saṁvattati|saṁvattanti|pahānāya|bhāvanāya|sacchikiriyāya|upakār\w*|\w+atthāya)\b',
    'simile':r'\b(?:seyyathāpi|opammaṁ|evamevaṁ)\b',
    'caution':r'\b(?:micchā\w*|natthi|no hetaṁ|mā hevaṁ|na vuccati|na vadāmi)\b',
    'abbreviated':r'…|\.{3}'}
PATTERNS = {key:re.compile(value) for key,value in CUES.items()}
KINDS = ('explicit','classification','functional','variant','context')
TRADITIONS = ['Pāli Nikāyas and early Khuddaka','Chinese Āgamas','Sanskrit','Tibetan','Other early witnesses']


def read(p):
    return json.loads(Path(p).read_text())


def save(p,obj):
    p.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')


def stream(p):
    with p.open() as f:
        for line in f:
            yield json.loads(line)


class Introduction(HTMLParser):
    """Use existing introductory prose, never construct doctrine from hits."""
    def __init__(self,html,url):
        super().__init__()
        self.url = url
        self.sections = []
        self.current = None
        self.rows = []
        self.feed(html)
        self.close()

    def handle_starttag(self,tag,attrs):
        a = dict(attrs)
        if tag=='section':
            self.sections.append(a.get('id'))
        if tag=='p':
            lead = 'lead' in a.get('class','').split()
            overview = next((k for k in self.sections if k in ('overview','concept-overview','reader-overview')),None)
            if lead or overview:
                self.current = dict(lead=lead,anchor=overview,links=[],parts=[])
        if tag=='a' and self.current and a.get('href'):
            self.current['links'].append(urljoin(self.url,a['href']))

    def handle_data(self,data):
        if self.current:
            self.current['parts'].append(data)

    def handle_endtag(self,tag):
        if tag=='section' and self.sections:
            self.sections.pop()
        if tag=='p' and self.current:
            row,self.current = self.current,None
            row['text'] = ' '.join(''.join(row.pop('parts')).split())
            if row['text'] and row['links']:
                self.rows.append(row)

    def select(self):
        return sorted(self.rows,key=lambda r:not r['lead'])[:2]


def normalize(text):
    return ' '.join(unicodedata.normalize('NFC',text.lower()).replace('ṃ','ṁ').split())


def signals(text):
    s = normalize(text)
    return [k for k,p in PATTERNS.items() if p.search(s)]


def route(center,near):
    # Retrieval cues only. Preserve simultaneous signals and contrary contexts.
    if 'designation' in center or ('question' in center and 'answer' in near):
        return 'explicit'
    if 'enumeration' in center or ('question' in center and 'enumeration' in near):
        return 'classification'
    if 'function' in center:
        return 'functional'
    return 'context'


def source(ref):
    uid,seg = ref.split(':',1)
    return f'https://suttacentral.net/{uid}/pli/ms#{seg}'


class Corpus:
    def __init__(self,db):
        self.docs = defaultdict(list)
        self.index = {}
        self.cues = {}
        for ref,file,text in db.execute("SELECT ref,file,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
            if ref.endswith(('.0',':0')) or not text.strip():
                continue
            key = file,ref.partition(':')[0]
            self.index[ref] = key,len(self.docs[key])
            self.docs[key].append((ref,text))

    def window(self,ref):
        key,i = self.index[ref]
        return self.docs[key][max(0,i-2):i+3]

    def inspect(self,row):
        ref = row['ref']
        window = self.window(ref)
        if dict(window)[ref]!=row['original'] or row['url']!=source(ref):
            raise ValueError('Stale passage '+ref)
        cues = {}
        for addr,text in window:
            if addr not in self.cues:
                self.cues[addr] = signals(text)
            if self.cues[addr]:
                cues[addr] = self.cues[addr]
        center = cues.get(ref,[])
        near = set().union(*cues.values())
        kind = route(center,near)
        return dict(ref=ref,url=row['url'],category=row['category'],forms=row['forms'],
                    linked=row['linked'],route=kind,cues=cues,context=[k for k,_ in window],
                    review='pending')


def grouped(slug,rows,corpus):
    groups = {}
    seen = set()
    for row in rows:
        hit = corpus.inspect(row)
        if hit['ref'] in seen:
            raise ValueError('Duplicate occurrence '+hit['ref'])
        seen.add(hit['ref'])
        key = sha256((slug+'\n'+normalize(row['original'])).encode()).hexdigest()
        group = groups.setdefault(key,dict(id=key,occurrences=[]))
        group['occurrences'].append(hit)
    return list(groups.values())


def screen(groups):
    counts = Counter()
    best = {}
    for group in groups:
        for hit in group['occurrences']:
            kind = hit['route']
            counts[kind]+=1
            if hit['category']!='primary':
                continue
            center = hit['cues'].get(hit['ref'],[])
            cue_set = set().union(*hit['cues'].values())
            score = (int('question' in center and 'answer' in cue_set),
                     int('designation' in center and 'question' in cue_set),
                     int('abbreviated' not in center),
                     int('designation' in center),int('question' in center),
                     int('answer' in center),int(hit['linked']))
            if kind not in best or score>best[kind][0]:
                best[kind] = score,hit
    return counts,[best[k][1] for k in KINDS if k in best]


def assemble(slug,folder,out,article,reg,audit,meta,corpus):
    out.mkdir(parents=True,exist_ok=True)
    spec = read(folder/'definitions.json') if (folder/'definitions.json').exists() else None
    status = audit['status']
    if audit['errors'] or (spec is None and status!='legacy-backlog') or (
            spec and (spec['concept']!=slug or spec['status']!=status)):
        raise ValueError('Profile mismatch '+slug)
    url = SITE+'study/'+slug+'/index.html'
    intro = Introduction(article,url).select()
    families = spec['families'] if spec else []
    coverage = spec['coverage'] if spec else [dict(tradition=t,status='no-structured-record') for t in TRADITIONS]
    groups = grouped(slug,stream(folder/'pali.jsonl'),corpus)
    counts,examples = screen(groups)
    primary = {h['ref']:h['forms'] for g in groups for h in g['occurrences'] if h['category']=='primary'}
    if primary!=reg['candidate_segments']:
        raise ValueError('Primary register mismatch '+slug)
    refs = {r for g in groups for h in g['occurrences'] for r in h['context']}
    texts = {ref:text for g in groups for h in g['occurrences'] for ref,text in corpus.window(h['ref'])}
    if set(texts)!=refs:
        raise ValueError('Missing source context')
    save(out/'segments.json',texts)
    with (out/'candidates.jsonl').open('w') as f:
        for group in groups:
            print(json.dumps(group,ensure_ascii=False,separators=(',',':')),file=f)
    direct = list(stream(folder/'parallels.jsonl'))
    other = list(stream(folder/'other-leads.jsonl'))
    save(out/'witnesses.json',dict(direct=direct,other_unassessed=other))
    metrics = dict(status=status,families=len(families),primary=len(primary),groups=len(groups),
                   occurrences=sum(counts.values()),routes=counts,direct_pairs=len(direct),
                   other_leads=len(other),intro_paragraphs=len(intro))
    summary = dict(**meta,concept=slug,article=url,metrics=metrics,editorial_intro=intro,
                   catalogue=spec,coverage=coverage,terms=reg['terms'],aliases=reg['aliases'],
                   suggested_refs=[h['ref'] for h in examples])
    save(out/'summary.json',summary)
    md = [f'# {slug} · Definitions in the Early Buddhist Texts','',
          f'[EBS article]({url}) · Catalogue status **{status}** · Revision {meta["revision"][:10]}','',
          '## Existing EBS introduction','']
    for row in intro:
        md.extend([row['text'],'',' '.join(f'[Source {i}]({link})' for i,link in enumerate(row['links'],1)),''])
    if not intro:
        md.extend(['Read the linked article for the original introduction.',''])
    md.extend(['## Documented families',''])
    if not families:
        md.extend(['No structured catalogue is recorded yet. The evidence below awaits review.',''])
    if families and not any(definition_role(f) == 'explicit' for f in families):
        md.extend(['No explicit definition is currently recorded in this catalogue; this is not a claim of absence across the corpus.', ''])
    role_labels = {'explicit':'Explicit Definitions','classification':'Classifications',
                   'functional':'Functions and Supporting Conditions','context':'Extended and Contextual Uses'}
    for role in DEFINITION_ROLES:
        selected = [f for f in families if definition_role(f) == role]
        if not selected:
            continue
        md.extend([f"### {role_labels[role]}",''])
        for family in selected:
            relation = family.get('formulation_relation')
            qualifier = ' · ' + relation.replace('-', ' ') if relation else ''
            md.extend([f"#### [{family['title']}]({url}#{family['id']}){qualifier}",'',
                       family['summary'],'',family['limits'],'',
                       ' · '.join(f"[{s['label']}]({s['url']})" for s in family['sources']),''])
    md.extend(['## Coverage',''])
    for entry in coverage:
        md.append(f"- {entry['tradition']} · {entry['status']} {entry.get('gaps','')}")
    md.extend(['','## Pāli review samples','',
               f"{len(primary)} primary hits. {len(groups)} wording groups across {sum(counts.values())} primary, secondary and linked occurrences.",
               'These labels are search prompts. Check who is speaking, what is rejected, and whether the passage is abbreviated. Read the full discourse before classifying a definition.',''])
    for hit in examples:
        md.extend([f"### {hit['route']} review · [{hit['ref']}]({hit['url']})",''])
        md.extend(['Central segment signals · '+(', '.join(hit['cues'].get(hit['ref'],[])) or 'none')+'.',''])
        for ref in hit['context']:
            md.append(f"- [{ref}]({source(ref)}) {texts[ref]}")
        md.append('')
    md.extend(['## Further checks','',
               f"Check {len(direct)} direct pairs and {len(other)} other leads in witnesses.json. Verify scope independently. Catalogue links and lexical matches cannot establish agreement.",
               'Consult candidates.jsonl and segments.json for all addresses and original wording. See summary.json for editions, family records and search terms.'])
    (out/'summary.md').write_text('\n'.join(md)+'\n')
    return metrics


def build(root,db,out):
    briefs = root/'concept-briefs'
    index = read(briefs/'index.json')
    audit = read(root/'concept-definitions.json')['concepts']
    registers = read(root/'all-registers.json')
    names = set(index['concepts'])
    meta = dict(revision=index['revision'],bilara=index['corpus']['commit'],sc_data=index['relationships']['commit'])
    if (not names or names!=set(audit) or names!=set(registers['concepts']) or
            registers['revision']!=meta['revision'] or registers['corpus']!=index['corpus'] or
            dict(db.execute('SELECT key,value FROM metadata'))!=index['corpus'] or
            os.getenv('GITHUB_SHA',meta['revision'])!=meta['revision']):
        raise ValueError('Study inventory or revision mismatch')
    corpus = Corpus(db)
    report = {}
    lines = ['# Concept definition summaries','',meta['revision'],'',
             'Open one summary.md first. Registered families and EBS introductions are editorial material. Machine-selected passages remain pending, including those with no cues.',
             'The core Pāli register excludes headings. Each window stays within its discourse and source file. Grouping folds case, whitespace, NFC and nasal spelling. Every occurrence retains its reference and original wording through segments.json.',
             'Routes prioritize designation or question and answer cues, then enumeration and functional cues. Context is the fallback. Variants require editorial comparison. Non-Pāli searches are independent work. Other leads require a scope check.','']
    for slug in sorted(names):
        if not re.fullmatch('[a-z0-9-]+',slug):
            raise ValueError('Invalid slug')
        page = (root/'study'/slug/'index.html').read_text()
        stats = assemble(slug,briefs/slug,out/slug,page,registers['concepts'][slug],audit[slug],meta,corpus)
        if stats['occurrences']!=index['concepts'][slug]['passages']:
            raise ValueError('Missing occurrences '+slug)
        report[slug] = stats
        lines.append(f"- [{slug}]({slug}/summary.md) · {stats['status']} · {stats['families']} families · {stats['primary']} primary hits")
    totals = {k:sum(r[k] for r in report.values()) for k in ('primary','occurrences','families','groups','direct_pairs','other_leads')}
    save(out/'index.json',dict(**meta,concepts=report,totals=totals,patterns=CUES,context_radius=2))
    (out/'start.md').write_text('\n'.join(lines)+'\n')
    print(len(report),totals)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f"## Definition summaries\n\n{len(report)} studies, {totals['families']} documented families. Open definition-summaries/start.md. All cue matches require review.",file=f)


if __name__=='__main__':
    with sqlite3.connect('file:core.sqlite?mode=ro',uri=True) as db:
        build(ROOT,db,Path('definition-summaries'))
