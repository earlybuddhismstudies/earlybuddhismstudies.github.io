"""Build compact parallel-reading lists. No inference of translation or doctrine."""
from collections import defaultdict, Counter
from pathlib import Path
import hashlib, json, os

P, C, I, OUT = map(Path, ('definition-summaries','agama-definitions',
                          'indic-tibetan-definitions','definition-comparisons'))
CACHE = Path('.comparison-cache/manifest.json')
LANG = ('lzh','san','pgd','xct')


def read(path):
    return json.loads(path.read_text())


def encode(obj):
    return json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(',',':'))


def digest(obj):
    return hashlib.sha256(encode(obj).encode()).hexdigest()


def rows(path):
    for line in path.read_text().splitlines():
        yield json.loads(line)


def eligible(o):
    return o['category']=='primary' and o['route'] in ('explicit','functional','classification')


def matches(ref,pali,target,h,scope):
    base,_,seg = ref.partition(':')
    uid,_,anchor = pali.partition('#')
    if uid!=base or (anchor and anchor!=seg) or scope!='single':
        return False
    marker = target.partition('#')[2]
    return not marker or marker in h.get('anchors',[])


def classes(cues):
    return sorted({{'designation':'explicit','question':'explicit','function':'functional',
                    'purpose':'functional','enumeration':'classification',
                    'classification':'classification'}[x] for x in cues
                   if x in ('designation','question','function','purpose','enumeration','classification')})


def link_index(slug,docs,info):
    links, zh, other = defaultdict(set),defaultdict(list),defaultdict(list)
    report = read(C/slug/'pairs.json')
    if report['concept']!=slug or any(report[k]!=info[k] for k in info):
        raise ValueError('Chinese provenance mismatch '+slug)
    for r in report['pairs']:
        if not r['source']:
            continue
        for a,k,b in r['relations']:
            p,t = (a,b) if a.partition('#')[0]==r['base'] else (b,a)
            if k=='full' and t.partition('#')[0]==r['witness']:
                links[r['base']].add(('lzh',p,t,r['source'],r['scope'],r['url'].split('#')[0]))
    for h in rows(C/slug/'candidates.jsonl'):
        if h['direct_division']:
            zh[h['source']].append(h)
    for uid,edges in read(I/slug/'pairs.json').items():
        for e in edges:
            if e['edge'][1]=='full' and docs[uid]['status']=='searched':
                links[e['pali'].partition('#')[0]].add((docs[uid]['lang'],e['pali'],e['target'],uid,'single',''))
    for h in rows(I/slug/'hits.jsonl'):
        if h['cues'] or h['anchors']:
            other[h['uid']].append(h)
    return links,zh,other


def compare(slug,docs,info):
    links,zh,other = link_index(slug,docs,info)
    groups = defaultdict(dict)
    for row in rows(P/slug/'candidates.jsonl'):
        for o in row['occurrences']:
            if o['category']!='primary':
                continue
            base = o['ref'].partition(':')[0]
            for lang,p,t,src,scope,url in sorted(links.get(base,())):
                if not eligible(o) and '#' not in t:
                    continue
                for h in (zh if lang=='lzh' else other).get(src,[]):
                    if not matches(o['ref'],p,t,h,scope):
                        continue
                    if not h['cues'] and '#' not in t:
                        continue
                    routes = classes(h['cues'])
                    level = 'anchor' if '#' in t else 'division' if lang=='lzh' else 'document'
                    key = (base,o['route'],p if '#' in p else base)
                    item = groups[key].setdefault((lang,t,src,h['line'],h.get('block'),h.get('term'),h.get('part'),h.get('offset')),
                        dict(lang=lang,target=t,level=level,source=src,locator=h.get('block',h.get('anchors')),
                             url=h.get('url') or url+'#L'+str(h['line']),terms=h.get('terms') or [h.get('term')],
                             cues=h['cues'],broad=h.get('broad',False),routes=routes,
                             signal=('unclassified' if not routes else 'overlap' if o['route'] in routes else 'different'),
                             pali={}))
                    item['pali'][o['ref']] = dict(url=o['url'],forms=o['forms'],cues=o['cues'],group=row['id'])
    result = []
    for (base,route,p),items in groups.items():
        targets = sorted(items.values(),key=lambda x:(x['broad'],x['level']=='document',
                         x['signal']!='different',x['lang'],x['target'],x['url']))
        refs = {}
        for t in targets:
            refs.update(t.pop('pali'))
        languages = sorted({t['lang'] for t in targets})
        pool = 'comparison' if route!='context' and any(t['cues'] for t in targets) else 'verse'
        result.append(dict(pool=pool,id=slug+'/'+p+'/'+route,base=base,route=route,relation=p,
                           languages=languages,pali=refs,targets=targets))
    return sorted(result,key=lambda r:(r['pool']=='verse',all(t['broad'] for t in r['targets']),
                  -len(r['languages']),not any(t['level']=='anchor' for t in r['targets']),
                  not any(t['signal']=='different' for t in r['targets']),r['id']))


def delta(current,previous):
    if previous is None:
        return {'baseline':sorted(current)}
    return dict(added=sorted(current.keys()-previous.keys()),removed=sorted(previous.keys()-current.keys()),
                changed=sorted(k for k in current.keys() & previous.keys() if current[k]!=previous[k]))


def brief(slug,groups,changes):
    md = ['# '+slug,'','Full catalogue relations. Verse leads may lack definition cues. '
          'Check anchors and context. Different signals are prompts, never findings.',
          '',f'{len(groups)} groups. '+', '.join(k+' '+str(len(v)) for k,v in changes.items())+'.',
          'See changes.json for IDs and groups.jsonl for all sources.','']
    changed = set(changes.get('added',[])+changes.get('changed',[]))
    first = sorted(groups,key=lambda g:g['id'] not in changed)
    for g in [g for g in first if g['pool']=='comparison'][:5]+[g for g in first if g['pool']=='verse'][:2]:
        ref = sorted(g['pali'])[0]
        md += ['### '+g['pool']+' · '+g['id']+(' · updated' if g['id'] in changed else ''),
               '',f"- [pli {ref}]({g['pali'][ref]['url']}) · {g['route']}"]
        for lang in g['languages']:
            h = next(t for t in g['targets'] if t['lang']==lang)
            md.append(f"- [{lang} {h['target']}]({h['url']}) · {h['level']} · "+(', '.join(h['cues']) or 'term only')+
                      ' · '+h['signal']+(' · broad term' if h['broad'] else ''))
        md.append('')
    if not groups:
        md.append('No eligible pair. Consult both language searches for other leads and missing texts.')
    return '\n'.join(md)+'\n'


def main():
    pi,ci,ii = [read(folder/'index.json') for folder in (P,C,I)]
    if not (pi['revision']==ii['revision']==ci['revision']==os.getenv('GITHUB_SHA',pi['revision'])
            and pi['sc_data']==ii['sc_data'] and pi['bilara']==ii['bilara']
            and pi['concepts'].keys()==ci['studies'].keys()==ii['concepts'].keys()):
        raise ValueError('Mixed runs or incomplete inventories')
    info = dict(revision=pi['revision'],sc_data=pi['sc_data'],bilara=pi['bilara'],cbeta=ci['cbeta'])
    pins = {k:v for k,v in info.items() if k!='revision'}
    docs = read(I/'documents.json')
    old = read(CACHE) if CACHE.exists() else {}
    manifest = dict(**info,studies={})
    index = dict(**info,previous=old.get('revision'),studies={})
    md = ['# Five-language review','', 'Previous cached run — '+str(index['previous'] or 'none'),
          '', 'Start with changed studies. Baseline means no earlier snapshot. Unchanged does not mean reviewed. '
          'For other term-only, weak, independent or unavailable witnesses consult the original search artifacts.','']
    for slug in sorted(pi['concepts']):
        folder = OUT/slug
        folder.mkdir(parents=True,exist_ok=True)
        groups = compare(slug,docs,info)
        hashes = manifest['studies'][slug] = {g['id']:digest([pins,g]) for g in groups}
        if len(hashes)!=len(groups):
            raise ValueError('Duplicate group ID')
        diff = delta(hashes,old.get('studies',{}).get(slug))
        stats = index['studies'][slug] = dict(groups=len(groups),changes={k:len(v) for k,v in diff.items()},
            languages=Counter(l for g in groups for l in g['languages']),
            pools=Counter(g['pool'] for g in groups),
            different=sum(g['pool']=='comparison' and any(t['signal']=='different' for t in g['targets']) for g in groups))
        (folder/'groups.jsonl').write_text(''.join(encode(g)+'\n' for g in groups))
        (folder/'changes.json').write_text(encode(diff)+'\n')
        (folder/'brief.md').write_text(brief(slug,groups,diff))
        md.append(f"- [{slug}]({slug}/brief.md) · {len(groups)} groups · "+
                  ', '.join(k+' '+str(v) for k,v in stats['changes'].items()))
    (OUT/'index.json').write_text(encode(index)+'\n')
    (OUT/'start.md').write_text('\n'.join(md)+'\n')
    CACHE.parent.mkdir(exist_ok=True)
    CACHE.write_text(encode(manifest)+'\n')
    print(len(index['studies']),sum(t['groups'] for t in index['studies'].values()),index['previous'])


if __name__=='__main__':
    main()
