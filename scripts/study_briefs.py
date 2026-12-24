"""Assemble small research packets from the two live study directories."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import os
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import unquote, urljoin, urlsplit

from check_concept_sources import index, classify
from check_concept_parallels import SKIP
from check_parallel_gaps import assess, BASE
from concept_briefs import ROOT, save, lines, load, anchor

SITE = 'https://earlybuddhismstudies.github.io/'
HUBS = {'textual':'texts/sutta-studies.html', 'thematic':'thematic-studies.html'}


class Directory(HTMLParser):
    def __init__(self, kind, html):
        super().__init__()
        self.kind = kind
        self.entries = {}
        self.feed(html)
        self.close()
        if not self.entries:
            raise ValueError('Empty directory '+kind)

    def handle_starttag(self, tag, attrs):
        if tag != 'a':
            return
        a = dict(attrs)
        if self.kind == 'textual':
            if 'data-discourse' not in a:
                return
        elif 'theme-entry' not in a.get('class','').split():
            return
        url = urlsplit(urljoin(SITE+HUBS[self.kind], a['href']))
        path = url.path.lstrip('/')
        slug = Path(path).stem
        if (url.netloc != urlsplit(SITE).netloc or not re.fullmatch(r'[a-z0-9._-]+\.html',Path(path).name)
                or not re.fullmatch(r'[\w./-]+',path) or '..' in path or slug in self.entries):
            raise ValueError('Invalid or duplicate study '+path)
        if self.kind == 'textual' and (slug != a['data-discourse'] or path != 'texts/'+slug+'.html'):
            raise ValueError('Wrong discourse target '+slug)
        self.entries[slug] = path


class Article(HTMLParser):
    """Keep the original editorial wording and URL context, without scripts or navigation."""
    def __init__(self, raw):
        super().__init__()
        self.skip = 0
        self.heading = ''
        self.title = ''
        self.active = None
        self.links = set()
        self.rows = []
        self.feed(raw)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag in SKIP - {'header'}:
            self.skip += 1
        if self.skip:
            return
        a = dict(attrs)
        if tag in ('h1','h2','h3','p','summary','li','td','dd'):
            self.active = dict(tag=tag, section=self.heading, id=a.get('id'),
                               position=self.getpos(), text=[], links=[])
        if tag == 'br' and self.active:
            self.active['text'].append(' ')
        if tag == 'a' and a.get('href'):
            self.links.add(a['href'])
            if self.active:
                self.active['links'].append(a['href'])

    def handle_data(self, data):
        if self.active and not self.skip:
            self.active['text'].append(data)

    def handle_endtag(self, tag):
        if tag in SKIP - {'header'}:
            self.skip = max(0,self.skip-1)
        if self.skip or not self.active or tag != self.active['tag']:
            return
        row, self.active = self.active, None
        row['text'] = ' '.join(''.join(row['text']).split())
        if not row['text']:
            return
        if tag == 'h1':
            self.title = row['text']
        if tag == 'h2':
            self.heading = row['text']
            row['section'] = self.heading
        self.rows.append(row)


def select(path, article, primary, group, refs, files):
    wanted = set(group['bases'])
    if primary:
        wanted.add(primary)
    exact, urls = set(), []
    for href in sorted(article.links):
        u = urlsplit(href)
        if u.hostname not in ('suttacentral.net','www.suttacentral.net'):
            if u.scheme in ('https','http'):
                urls.append(dict(url=href,status='external'))
            continue
        uid = unquote(u.path).strip('/').split('/')[0]
        state = classify(href,refs,files)
        if state == 'segment':
            exact.add(anchor(href))
        if uid in refs:
            wanted.add(uid)
        elif uid in files:
            wanted.update(files[uid])
        urls.append(dict(url=href,status=state))
    if primary and primary not in refs and primary not in files:
        raise ValueError('Missing base text '+path)
    selected = set()
    for uid in wanted:
        if uid in refs:
            selected.add(uid)
        else:
            selected.update(files.get(uid,()))
    return selected, exact, urls


def chapters(slug, links):
    if slug != 'vinaya-ethical-purification':
        return []
    return sorted({urlsplit(href).path[1:] for href in links
                   if re.fullmatch(r'/themes/vinaya/[a-z0-9-]+\.html',urlsplit(href).path)
                   and not urlsplit(href).netloc})


def focus(pair, primary):
    if not primary:
        return 'theme-citation'
    return 'base' if pair['base']==primary else 'supporting-citation'


def compile_study(out, kind, slug, path, relations, refs, files, corpus, edition, sc):
    raw = (ROOT/path).read_text()
    article = Article(raw)
    primary = slug if kind=='textual' else None
    pages = [(path,raw)]
    for row in article.rows:
        row['page'] = path
    for extra in chapters(slug, article.links):
        source = (ROOT/extra).read_text()
        pages.append((extra,source))
        child = Article(source)
        article.links.update(child.links)
        article.rows.extend(dict(row,page=extra) for row in child.rows)
    group = assess(pages,relations)
    for pair in group['pairs']+group['other_for_review']:
        pair['focus'] = focus(pair,primary)
    if primary and BASE.fullmatch(primary) and primary not in group['bases']:
        raise ValueError('No base citation '+slug)
    selected, exact, sources = select(path,article,primary,group,refs,files)
    dest = out/kind/slug
    dest.mkdir(parents=True,exist_ok=True)
    records = []
    included = set()
    for uid in sorted(selected):
        for row in corpus[uid]:
            if row['ref'] in exact or uid == primary or uid in files.get(primary,set()):
                records.append(row)
                included.add(row['ref'])
    if exact-included or (primary and not records):
        raise ValueError('Missing source passages '+slug)
    if not article.rows:
        raise ValueError('Missing editorial material '+slug)
    lines(dest/'pali.jsonl',records)
    lines(dest/'editorial.jsonl',article.rows)
    sections = Counter((r['page'],r['section']) for r in article.rows if r['section'])
    lines(dest/'sections.jsonl',[dict(page=p,section=s,blocks=n) for (p,s),n in sections.items()])
    lines(dest/'related.jsonl',[dict(source=a,relation=k,target=b) for a,k,b in group['excluded']])
    lines(dest/'sources.jsonl',sources)
    lines(dest/'parallels.jsonl',group['pairs'])
    lines(dest/'other-leads.jsonl',group['other_for_review'])
    counts = Counter(p['status'] for p in group['pairs'])
    missing = [s for s in sources if s['status'] in
               {'missing-uid','missing-segment','invalid-group','range-review','anchor-review',
                'group-anchor-review','empty','heading'}]
    leads = sorted((p for p in group['pairs'] if p['status']=='not-detected'),
                   key=lambda p:(p['base']!=primary,p['base'],p['witness']))
    actions = []
    if missing:
        actions.append('Check source address '+missing[0]['url'])
    if not exact:
        actions.append('Locate precise Pāli anchors where relevant. Check the original edition of other witnesses.')
    if primary and not any(p['focus']=='base' for p in group['pairs']):
        actions.append('Check related.jsonl and the published comparisons for '+primary+'. No direct Āgama pair was indexed for the base.')
    for pair in leads[:2]:
        actions.append(f"Check relevance and previous discussion of {pair['base']} / {pair['witness']}")
    if not actions:
        actions.append('Recheck the published interpretation against the complete passages and contrary evidence.')
    review = dict(page=path, pages=[p for p,_ in pages], title=article.title or slug, primary=primary, bilara=edition, sc_data=sc,
                  actions=actions, addresses_to_check=missing, unindexed_bases=group['unindexed'],
                  citation_locations=group['locations'], exact_anchors=sorted(exact),
                  context_files={u:'pali/'+u+'.jsonl' for u in sorted(selected)})
    save(dest/'review.json',review)
    direct = sum(p["focus"]=="base" for p in group["pairs"])
    metrics = dict(article=path,base_pairs=direct, passages=len(records), anchors=len(exact), context_texts=len(selected),
                   pairs=len(group['pairs']),other_leads=len(group['other_for_review']),
                   editorial_blocks=len(article.rows), address_checks=len(missing),next_action=actions[0])
    brief = [f'# [{review["title"]}]({SITE}{path})', '', '## Suggested checks','',
             *('- '+action for action in actions), '', '## Sources','',
             f'- {len(records)} local Pāli segments, {len(exact)} exact linked anchors and {len(selected)} source texts in the shared folder.',
             f'- {len(group["pairs"])} direct Āgama candidates. {counts["same-block"]} cited in the same block, {counts["elsewhere"]} elsewhere and {counts["not-detected"]} without a detected witness citation.',
             f'- {len(group["other_for_review"])} other leads. Citation proximity cannot establish agreement or review status.',
             '', 'Filter editorial.jsonl by section for prior discussion. Read review.json for source paths and unresolved addresses. Consult original witnesses before interpretation.',
             '', f'Bilara {edition} · SC Data {sc}']
    if primary:
        brief.insert(brief.index('## Sources')+2,f'- {direct} direct Āgama pairs for {primary}. Other pairs concern supporting citations.')
    (dest/'brief.md').write_text('\n'.join(brief)+'\n')
    return metrics,selected


def main(database, relation_path):
    out = Path('study-briefs')
    out.mkdir(exist_ok=True)
    (out/'README.md').write_text("""# Textual and Thematic Studies

Open index.json to find the article and revisions, then read the corresponding brief.md. The atlas is a separate companion. Use the exact article revision when following HTML section IDs and source positions.

- pali.jsonl includes the base discourse of each individual textual study and precise core Pāli citations. Thematic studies have no assumed base discourse. If there are no exact anchors, this file can be empty. Follow review.json to the shared pali folder. These context files preserve the original Bilara order and omit headings. A discourse citation or translation link is a lead only.
- editorial.jsonl preserves selected page blocks, including discussion and interpretations. Use sections.jsonl to select a section and follow links relative to the recorded page. The Vinaya study includes its linked chapters. Positions are HTML line and zero-based column. Check the original article for attribution, tables, omissions, and surrounding arguments. No automatic judgment is made about prior review.
- sources.jsonl records external links. Check addresses flagged in review.json before relying on them. Non-Pāli sources and translations remain at their original links.
- parallels.jsonl lists direct full or partial Āgama candidates from DN, MN, SN and AN references. other-leads.jsonl is a separate eligibility queue for additional witness families. related.jsonl preserves the other directed catalogue records separately, including resemblances and mentions. These are unassessed and may be outside the study scope. Nearby citations do not establish an editorial comparison. The first proposed checks prioritize the base discourse and use stable identifier order.
- review.json lists suggested checks, source locations and paths relative to this packet root. Keep evidence gaps distinct from evidence against a claim.

Pāli sources from https://github.com/suttacentral/bilara-data and catalogue relations from https://github.com/suttacentral/sc-data at the revisions in index.json. Editorial material from the corresponding EBS pages. This is a working research inventory.
""")
    data = load(relation_path)
    corpus = defaultdict(list)
    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro', uri=True) as db:
        refs, files = index(db)
        meta = dict(db.execute('SELECT key,value FROM metadata'))
        for ref,original in db.execute("SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id"):
            uid,point = ref.split(':',1)
            corpus[uid].append(dict(ref=ref,original=original,url=f'https://suttacentral.net/{uid}/pli/ms#{point}'))
    hubs = {k:Directory(k,(ROOT/path).read_text()).entries for k,path in HUBS.items()}
    if 'buddhas-world.html' in (ROOT/HUBS['thematic']).read_text() and 'buddhas-world' not in hubs['thematic']:
        hubs['atlas']={'buddhas-world':'buddhas-world.html'}
    studies, used = {},set()
    for kind, entries in hubs.items():
        for slug,path in entries.items():
            row,selected = compile_study(out,kind,slug,path,data['index'],refs,files,corpus,meta['commit'],data['commit'])
            studies[kind+'/'+slug] = row
            used.update(selected)
    (out/'pali').mkdir(exist_ok=True)
    for uid in sorted(used):
        if not re.fullmatch('[a-z0-9.-]+',uid) or not corpus[uid]:
            raise ValueError('Check context ID '+uid)
        lines(out/'pali'/(uid+'.jsonl'),corpus[uid])
    sizes = {k:len(v) for k,v in hubs.items()}
    save(out/'index.json',dict(revision=os.environ.get('GITHUB_SHA'),corpus=meta,
         relationships=data['commit'],directories=HUBS,counts=sizes,studies=studies))
    print('Study packets',sizes,'shared texts',len(used),'address checks',sum(v['address_checks'] for v in studies.values()))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('## Study packets\n\nOpen study-briefs and read the selected brief.md. Check index.json for revision and scope.\n',file=f)
            print('| Study | Pāli segments | Āgama leads | Address checks |\n|---|---:|---:|---:|',file=f)
            for k,v in studies.items():
                print(f"| [{k}]({SITE}{v['article']}) | {v['passages']} | {v['pairs']} | {v['address_checks']} |",file=f)


if __name__ == '__main__':
    main(Path(sys.argv[1]),Path(sys.argv[2]))
