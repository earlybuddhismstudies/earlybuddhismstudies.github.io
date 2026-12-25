"""Generate review locators only. No translations, reconstructed text or AI calls."""
import hashlib, json, os, re, subprocess, sys, unicodedata
from collections import defaultdict, Counter
from html.parser import HTMLParser
from pathlib import Path

LANG = ('san','pgd','xct')
RULES = (r'sf\d+|uvs?\d+|sht-sutta\d+', r'g3?dhp\d+-\d+|g2dhp|gf(?:5b|10|20|30)',
         r'uv-kg\d+|up\d+\.\d+|d(?:290|291|292|294|296|297|300|313|316|331|337|338)')
CUES = {
    'question': ('katam|kathaṃ|kiṃ','kadama|katha|kida','གང་ཞེ|ཇི་ལྟར|གང་དག|gaṅ źe|ji ltar|gaṅ dag'),
    'designation': ('ucyate|yad uta|tadyathā|nāma','vucadi|vucati|ṇama','ཅེས་བྱ|ཞེས་བྱ|ces bya|źes bya'),
    'enumeration': ('trīṇ|catvā|pañca','catvari|trayo|paṃca','བཞི|གསུམ|gsum|bźi'),
    'purpose': ('saṃvartate|prahāṇāya','saṃvatadi|prahaṇaya','ཕྱིར|phyir')}
TERMS = Path(__file__).with_name('indic-terms.tsv')


def language(uid):
    return next((l for l,r in zip(LANG,RULES) if re.fullmatch(r,uid)),None)


def norm(s):
    return ' '.join(unicodedata.normalize('NFC',s.lower()).replace('ṁ','ṃ').replace('’','ḥ').replace('༌','་').split())


class Body(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.rows, self.skip = [], [], []
        self.active = self.p = False

    def handle_starttag(self,t,attrs):
        a = dict(attrs)
        if t=='article':
            self.ids.append((a.get('id'),a.get('lang')))
            self.active = True
        if not self.active:
            return
        if t in ('br','hr','img','wbr','input','meta','link'):
            if self.p and not self.skip:
                self.buf.append(' ' if t=='br' else '�')
            return
        if self.skip:
            self.skip.append(t)
            return
        if t=='p':
            self.p, self.buf, self.refs, self.line = True, [], [], self.getpos()[0]
        if self.p and a.get('id') and t in ('a','p'):
            self.refs.append(a['id'])
        classes = (a.get('class') or '').split()
        if t in ('header','nav','footer','aside','script','style','del','ins','sup','a') or any(
                c.startswith(('supplied','gap','add','note','metre','ref','lacuna','omitted','unclear','comment')) for c in classes):
            if self.p and t!='a':
                self.buf.append('�')
            self.skip.append(t)

    def handle_endtag(self,t):
        if self.skip:
            if self.skip[-1]==t:
                self.skip.pop()
            if self.skip:
                return
        if t=='p' and self.p:
            s = norm(''.join(self.buf))
            if any(c.isalpha() for c in s):
                self.rows.append((self.line,self.refs,s))
            self.p = False
        if t=='article':
            self.active = self.p = False

    def handle_data(self,s):
        if self.p and not self.skip:
            self.buf.append(s)


def inspect(uid,lang,source):
    b = Body()
    b.feed(source)
    b.close()
    if b.ids != [(uid,lang)]:
        return 'identity-review', []
    if b.active or b.skip or not b.rows:
        return 'body-review', []
    return 'searched', b.rows


def find(rows,lang,terms):
    pattern = re.compile('|'.join(map(re.escape,sorted(terms,key=len,reverse=True))))
    cues = {k:re.compile(v[LANG.index(lang)]) for k,v in CUES.items()}
    for line,anchors,s in rows:
        for i,chunk in enumerate(re.split(r'[�…\[\]⟨⟩<>]|\.\.+',s)):
            for m in pattern.finditer(chunk):
                near = chunk[max(0,m.start()-80):m.start()]+'�'+chunk[m.end():m.end()+80]
                yield dict(line=line,anchors=anchors,part=i,offset=m.start(),term=m[0],
                           cues=[k for k,r in cues.items() if r.search(near)])


def write(p,x):
    p.write_text(json.dumps(x,ensure_ascii=False,indent=1)+'\n')


def pairs(folder,expected,index):
    bases = defaultdict(set)
    count = 0
    for line in (folder/'candidates.jsonl').read_text().splitlines():
        for o in json.loads(line)['occurrences']:
            count += 1
            bases[o['ref'].split(':')[0]].add(o['category'])
    if count!=expected:
        raise ValueError(folder)
    result = defaultdict(list)
    for base in sorted(bases):
        for a,k,b in index.get(base,[]):
            pali,target = (a,b) if a.split('#')[0]==base else (b,a)
            uid = target.split('#')[0]
            if language(uid):
                result[uid].append(dict(edge=[a,k,b],pali=pali,target=target,roles=sorted(bases[base])))
    return result


def scope(edges,anchors):
    if not edges:
        return 'independent'
    if any('#' in e['target'] and e['target'].partition('#')[2] in anchors for e in edges):
        return 'anchor-in-paragraph'
    return 'same-document'


def main(root,src,relations,out):
    info = json.loads((src/'index.json').read_text())
    rel = json.loads(relations.read_text())
    pin = subprocess.check_output(['git','-C',root,'rev-parse','HEAD'],text=True).strip()
    if pin!=info['sc_data'] or pin!=rel['commit'] or info['revision']!=os.getenv('GITHUB_SHA',info['revision']):
        raise ValueError('Input revisions disagree')
    profiles = {}
    for line in TERMS.read_text().splitlines():
        slug,*cols = line.split('\t')
        if len(cols)!=3 or slug in profiles or not all(all(x.split(',')) for x in cols):
            raise ValueError(line)
        profiles[slug] = dict(zip(LANG,[sorted(set(norm(t) for t in x.split(','))) for x in cols]))
    if set(profiles)!=set(info['concepts']):
        raise ValueError('Update all language profiles with the study inventory')
    out.mkdir(exist_ok=True)
    (out/TERMS.name).write_bytes(TERMS.read_bytes())
    docs, bodies = {}, {}
    for lang in LANG:
        for f in sorted((root/'html_text'/lang/'sutta').rglob('*.html')):
            uid = f.stem
            if language(uid)!=lang:
                continue
            if uid in docs:
                raise ValueError('Duplicate '+uid)
            raw = f.read_bytes()
            status,rows = inspect(uid,lang,raw.decode())
            docs[uid] = dict(lang=lang,status=status,sha256=hashlib.sha256(raw).hexdigest(),
                             url=f'https://github.com/suttacentral/sc-data/blob/{pin}/{f.relative_to(root)}')
            if rows:
                bodies[uid] = rows
    coverage = Counter(language(u) for u in bodies)
    if set(coverage)!=set(LANG):
        raise ValueError(coverage)
    index = dict(revision=info['revision'],sc_data=pin,bilara=info['bilara'],searched=coverage,concepts={})
    intro = ['# Sanskrit, Gāndhārī and Tibetan review locators','',
             'Provisional substrings only. Check negation, compounds, damage and the original source. No automatic equivalence.',
             'See documents.json for unavailable or excluded bodies and indic-terms.tsv for queries.','']
    for slug,terms in profiles.items():
        folder = out/slug
        folder.mkdir(exist_ok=True)
        links = pairs(src/slug,info['concepts'][slug]['occurrences'],rel['index'])
        for u in links:
            docs.setdefault(u,dict(lang=language(u),status='unresolved',url='https://suttacentral.net/'+u))
        write(folder/'pairs.json',links)
        summary = ['# '+slug,'','Check original passages. Exact relation direction, section limits and Pāli roles are in pairs.json. An anchor only identifies a paragraph. All leads are pending review.','']
        stats = index['concepts'][slug] = {}
        with (folder/'hits.jsonl').open('w') as stream:
            for lang in LANG:
                hits = []
                for u,rows in bodies.items():
                    if language(u)!=lang:
                        continue
                    for hit in find(rows,lang,terms[lang]):
                        h = dict(uid=u,language=lang,scope=scope(links.get(u),hit['anchors']),
                                 url=docs[u]['url']+'#L'+str(hit['line']),**hit)
                        hits.append(h)
                        print(json.dumps(h,ensure_ascii=False),file=stream)
                linked = sorted(u for u in links if language(u)==lang)
                cues = [h for h in hits if h['cues']]
                stats[lang] = dict(related=len(linked),searched_related=sum(u in bodies for u in linked),
                                   hits=len(hits),cue_hits=len(cues),scopes=Counter(h['scope'] for h in hits))
                summary += ['## '+lang+' — '+', '.join(terms[lang]),'',
                            f'{len(hits)} hits, {len(cues)} with nearby cues. See hits.jsonl for every location.','']
                for label in ('anchor-in-paragraph','same-document','independent'):
                    summary += ['### '+label,'']
                    group = [h for h in hits if h['scope']==label]
                    seen = set()
                    for h in sorted(group,key=lambda h:not h['cues']):
                        if h['url'] in seen:
                            continue
                        seen.add(h['url'])
                        summary.append(f"- [{h['uid']} L{h['line']}]({h['url']}) · {h['term']} · "+(', '.join(h['cues']) or 'term only'))
                        if len(seen)==6:
                            break
                    if not seen:
                        summary.append('No match in this search.')
                    summary.append('')
                summary += ['### Related documents including missing witnesses','']
                for u in linked:
                    kinds = ', '.join(sorted({e['edge'][1] for e in links[u]}))
                    summary.append(f"- [{u}]({docs[u]['url']}) · {kinds} · {docs[u]['status']}")
                summary.append('')
        (folder/'summary.md').write_text('\n'.join(summary))
        intro.append(f'- [{slug}]({slug}/summary.md)')
    write(out/'index.json',index)
    write(out/'documents.json',docs)
    (out/'start.md').write_text('\n'.join(intro)+'\n')
    print(len(profiles),coverage)


if __name__=='__main__':
    main(*map(Path,sys.argv[1:]))
