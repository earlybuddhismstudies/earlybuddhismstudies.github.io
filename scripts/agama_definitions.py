"""Build Chinese witness locators and independent term/cue searches. No XML prose in artifacts."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from agama_reader import FILES, PIN, path_for
from cbeta_pilot import digest, index, iter_documents

HERE = Path(__file__).resolve().parent
REPO = 'cbeta-org/xml-p5'
CUES = {
    'question':['云何','何謂','何等','何名','何者','何以故'],
    'designation':['是名','名為','是謂','謂之','故曰','說名','名曰'],
    'classification':['有二','有三','有四','有五','有六','有七','有八','有九','有十','一者','二者','幾種'],
    'function':['能令','能斷','能得','為欲','為斷','為得','令得','所用','能生','得至'],
    'simile':['譬如','猶如','如是比'],
    'caution':['邪見','非是','不名','非謂','莫作是說','或有說','外道','異學'],
    'abbreviation':['乃至','廣說','略說','亦復如是']}
PRIMARY = {'question','designation','classification','function'}
RX = re.compile('|'.join(re.escape(s) for terms in CUES.values() for s in terms))
LABEL = {s:k for k,v in CUES.items() for s in v}
RADIUS = 24
PROGRESSIVE = re.compile(r'施論.{0,10}?戒論.{0,10}?(?:生天之論|生天論|生天)')


def read(path):
    return json.loads(path.read_text())


def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')


def inventory(repo,stage):
    commit = subprocess.check_output(['git','-C',str(repo),'rev-parse','HEAD'],text=True).strip()
    if commit!=PIN:
        raise ValueError('Unexpected CBETA revision')
    files = {}
    lines = {}
    for kind,code in FILES.items():
        path = path_for(code)
        raw = (repo/path).read_bytes()
        (stage/(code+'.xml')).write_bytes(raw)
        files[code] = dict(collection=kind,path=path,sha256=digest(raw))
        lines[code] = {key:n for n,line in enumerate(raw.decode().split('\n'),1)
                       for key in re.findall(r'xml:id="([^"]+)"',line)}
    manifest = dict(commit=PIN,repository=REPO,records=list(files.values()))
    save(stage/'manifest.json',manifest)
    # This process has a separate six-file inventory. Keep the existing five-file audit intact.
    index['SOURCES']['da'] = FILES['da']
    _,counts,lookup = index['build'](stage)
    divisions = {}
    reverse = {}
    for uid,items in lookup.items():
        if len(items)!=1:
            raise ValueError('Ambiguous UID '+uid)
        row, = items
        sid = row['source_id']
        if uid not in row['members'] or divisions.setdefault(sid,row)!=row:
            raise ValueError('Invalid source mapping '+uid)
        reverse[uid] = sid
    if {u for u in reverse if u.startswith('da')}!={'da'+str(i) for i in range(1,31)}:
        raise ValueError('Check Dīrgha Āgama boundaries')
    if len(divisions)!=2469 or any(reverse.get(u)!=sid for sid,r in divisions.items() for u in r['members']):
        raise ValueError('Unexpected division inventory')
    return manifest,dict(commit=PIN,files=files,lookup=reverse,divisions=divisions,counts=counts),lines


def term_index(profiles):
    owners = defaultdict(set)
    for slug,terms in profiles.items():
        if not terms or len(terms)!=len(set(terms)) or not all(re.fullmatch('[一-鿿]+',t) for t in terms):
            raise ValueError('Empty, invalid or repeated term in '+slug)
        for t in terms:
            owners[t].add(slug)
    return owners


def scan(text,owners):
    # Never match across an unresolved glyph, suppressed variant or paragraph boundary.
    for part in text.split('\ufffc'):
        part = re.sub(r'\s+','',part)
        # A list of teaching topics can be present without an introductory question.
        # Keep the ordered formula distinct from lexical definition cues.
        for formula in PROGRESSIVE.finditer(part):
            if 'anupubbikatha' in owners.get('施論',set()):
                yield 'anupubbikatha','施論',{'ordered-topics'}
        cues = [(m.start(),m.end(),LABEL[m[0]]) for m in RX.finditer(part)]
        if not cues:
            continue
        for term,slugs in owners.items():
            pos = part.find(term)
            while pos>=0:
                kinds = {kind for start,end,kind in cues
                         if (end<=pos and pos-end<=RADIUS) or
                         (start>=pos+len(term) and start-pos-len(term)<=RADIUS)}
                if kinds & PRIMARY:
                    for slug in sorted(slugs):
                        yield slug,term,kinds
                pos = part.find(term,pos+1)


def search(documents,owners,lines,context=None):
    found = defaultdict(list)
    totals = Counter()
    for sid,blocks in documents:
        code = sid.split(':')[0]
        for key,text in blocks:
            line = lines[code][key]
            totals['blocks']+=1
            by_study = {}
            for slug,term,kinds in scan(text,owners):
                terms,signals = by_study.setdefault(slug,(set(),set()))
                terms.add(term)
                signals.update(kinds)
            if context is not None:
                plain = re.sub(r'\s+','',text)
                for term,slugs in owners.items():
                    if term in plain:
                        for slug in slugs:
                            if slug not in by_study:
                                context[slug][sid][key] = line
            for slug,(terms,signals) in by_study.items():
                found[slug].append(dict(source=sid,block=key,line=line,terms=sorted(terms),
                    cues=sorted(signals),broad=all(len(t)==1 or len(owners[t])>1 for t in terms)))
    return found,totals


def link(sid,line):
    return f"https://github.com/{REPO}/blob/{PIN}/{path_for(sid.split(':')[0])}#L{line}"


def compile_study(slug,folder,profile,info,lines,rows,revision):
    summary = read(folder/'summary.json')
    if summary['concept']!=slug or summary['revision']!=revision:
        raise ValueError('Summary revision mismatch')
    pairs = read(folder/'witnesses.json')['direct']
    if len(pairs)!=summary['metrics']['direct_pairs']:
        raise ValueError('Lost pair')
    direct = set()
    routed = []
    for p in pairs:
        uid = p['witness']
        sid = info['lookup'].get(uid)
        item = dict(base=p['base'],witness=uid,relations=p['relations'],stage=p['stage'],source=sid)
        if sid:
            row = info['divisions'][sid]
            direct.add(sid)
            item.update(scope=row['scope'],members=row['members'],start=row['start'],end=row['end'],
                        url=link(sid,lines[sid.split(':')[0]][row['paragraph_ids'][0]]))
        else:
            item['status'] = 'unresolved'
        routed.append(item)
    for hit in rows:
        hit['direct_division'] = hit['source'] in direct
    rows.sort(key=lambda h:(not h['direct_division'],h['broad'],'designation' not in h['cues'],
                            'question' not in h['cues'],h['source'],h['line']))
    counts = Counter(h['source'] for h in rows)
    for item in routed:
        item['candidate_blocks'] = counts[item['source']]
    metrics = dict(pairs=len(pairs),mapped=sum(bool(r['source']) for r in routed),
                   divisions=len(direct),direct_blocks=sum(counts[s] for s in direct),
                   independent_blocks=sum(n for s,n in counts.items() if s not in direct),
                   broad_only=sum(h['broad'] for h in rows))
    return dict(concept=slug,revision=revision,cbeta=PIN,bilara=summary['bilara'],sc_data=summary['sc_data'],
                terms=profile,metrics=metrics,pairs=routed),rows


def publish(dest,report,hits,info,context):
    dest.mkdir()
    save(dest/'pairs.json',report)
    save(dest/'context.json',context)
    md = ['# '+report['concept']+' · Chinese Āgama review','',
          'Search hypotheses · '+' · '.join(report['terms']),'',
          'Each link opens the pinned XML. These prompts do not establish meaning, speaker, agreement or scope. Inspect the complete division. See start.md for the reader.','',
          '## Direct catalogue pairs','']
    for p in report['pairs']:
        label = p['base']+' / '+p['witness']
        if p['source']:
            md.append(f"- [{label}]({p['url']}) · {p['scope']} · {p['candidate_blocks']} candidate blocks")
        else:
            md.append('- '+label+' · unresolved')
    with (dest/'candidates.jsonl').open('w') as f:
        for h in hits:
            print(json.dumps(h,ensure_ascii=False,separators=(',',':')),file=f)
    for direct,title in [(True,'Within linked divisions'),(False,'Elsewhere in the six sources')]:
        relevant = [h for h in hits if h['direct_division']==direct]
        md.extend(['',f'## {title} · {len(relevant)} candidate blocks',''])
        if not relevant:
            md.append('No matching block selected. Review alternative renderings and the primary sources.')
        for h in relevant[:8]:
            labels = ', '.join(info['divisions'][h['source']]['members'])
            md.append(f"- [{labels} · {h['block']}]({link(h['source'],h['line'])}) · "+
                      ' / '.join(h['terms'])+' · '+', '.join(h['cues'])+(' · broad' if h['broad'] else ''))
    md.extend(['','## Further context','',
               'context.json maps additional term-only occurrences by source division and block to XML line. These lack a definition signal. Check wording and relevance directly.'])
    (dest/'summary.md').write_text('\n'.join(md)+'\n')


def main(repo,briefs,out,context_dir=None,relations=None,witness_out=None):
    base = read(briefs/'index.json')
    profiles = read(HERE/'agama-terms.json')
    if set(profiles)!=set(base['concepts']) or base['revision']!=os.environ['GITHUB_SHA']:
        raise ValueError('Update the Chinese search profiles or revision')
    owners = term_index(profiles)
    context = defaultdict(lambda:defaultdict(dict))
    with tempfile.TemporaryDirectory() as name:
        stage = Path(name)
        manifest,info,lines = inventory(repo,stage)
        found,stats = search(iter_documents(stage,manifest,info['divisions']),owners,lines,context)
    out.mkdir(exist_ok=True)
    save(out/'sources.json',info)
    for name in ('agama_reader.py','cbeta_pilot.py','index-cbeta-parallels.py'):
        shutil.copyfile(HERE/name,out/name)
    studies = {}
    md = ['# Chinese Āgama definition searches','',base['revision'],'',
          'Open one summary.md first. To read a full division run python3 agama_reader.py ma102 from this directory. Add a block ID for adjacent context. For up to 16 complete witnesses together use python3 agama_reader.py --batch sa1214 sa-2.230 ea35.9. Each pinned XML file is fetched once per batch and shared divisions appear once. The reader retrieves CBETA XML from GitHub on demand and validates the pinned file. It requires internet access. Check apparatus and omitted readings in the linked original.',
          'CBETA · Taishō T 1, 26, 99, 100, 101 and 125 · '+PIN,
          'Each pairs.json retains the direct SC Data relations including anchors. A combined division can cover several numbers. Its hits cannot be assigned to an individual member automatically.',
          'Filter candidates.jsonl by source, term or cue. Join source to sources.json divisions. The line number points to the XML block opening. Broad marks blocks matched only by single characters or terms shared across profiles. Treat all terms as provisional search prompts.',
          'Search radius is 24 characters in one block after removing whitespace, excluding unresolved readings. A question, designation, classification or function cue is required except for the separately labelled ordered giving, ethics and heaven formula. Check negations, reported views and abbreviations. No automatic findings. Other collections and unindexed material require separate searches.','']
    for slug in sorted(profiles):
        report,hits = compile_study(slug,briefs/slug,profiles[slug],info,lines,found[slug],base['revision'])
        report['metrics']['context_only'] = sum(map(len,context[slug].values()))
        publish(out/slug,report,hits,info,context[slug])
        studies[slug] = report['metrics']
        stats.update(report['metrics'])
        md.append(f"- [{slug}]({slug}/summary.md) · {len(hits)} candidate blocks")
    save(out/'index.json',dict(revision=base['revision'],cbeta=PIN,profiles=profiles,cues=CUES,ordered_topics=PROGRESSIVE.pattern,
                                radius=RADIUS,studies=studies,totals=stats))
    (out/'start.md').write_text('\n'.join(md)+'\n')
    if context_dir is not None:
        from checkpoint_witnesses import from_inventory
        from_inventory(context_dir,relations,read(out/'sanna/pairs.json'),
                       info,lines,base['revision'],witness_out)
    print(len(studies),stats)
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f"## Chinese Āgama searches\n\n{len(studies)} studies. {stats['mapped']} of {stats['pairs']} direct pair records located. Open agama-definitions/start.md.",file=f)


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
