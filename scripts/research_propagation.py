"""Conservative, offline cross-site finding propagation. Candidates are not conclusions."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import hashlib
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import subprocess
import os
import shutil
import sys
import unicodedata
from urllib.parse import urlsplit, unquote

from research_memory import keys, SC

OUT = Path('research-memory/propagation')
LEDGER = Path('_research-memory/propagation-reviews.jsonl')
RECORD_TYPES = {'event', 'definition', 'parallel', 'thesis', 'secondary-source'}
REVIEW_STATES = {'updated', 'no-change', 'not-relevant'}
HUBS = {'index.html', 'concepts.html', 'concepts-archive.html', 'research.html',
        'thematic-studies.html', 'early-buddhist-texts.html', 'similes.html',
        'comparative-buddhist-studies.html', 'pali/index.html', 'history/index.html',
        'going-forth/index.html', 'quotations.html', 'search.html',
        'about.html', 'project-guide.html', 'faq.html', 'account.html'}
SKIP = {'head', 'nav', 'header', 'footer', 'script', 'style', 'svg', 'noscript'}
INLINE = re.compile(r'(?<!\w)(DN|MN|SN|AN|SĀ|SA|MĀ|MA|DĀ|DA|EĀ|EA)\s*([0-9]+(?:[.:][0-9]+)*)(?!\w)', re.I)


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                     separators=(',', ':')).encode()).hexdigest()


def norm(text):
    return ' '.join(re.sub(r'[^a-z0-9]+', ' ', ''.join(
        c for c in unicodedata.normalize('NFKD', text.lower())
        if not unicodedata.combining(c))).split())


def refset(text):
    out = {k for u in SC.findall(text) for k in keys(u)}
    for m in INLINE.finditer(text):
        out.add(norm(m[1]).replace(' ', '') + m[2])
    return out


class Body(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.hidden = []
        self.parts, self.links = [], []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        nav_aside = tag == 'aside' and any(x in (attributes.get('class','')+' '+attributes.get('aria-label','')).lower()
                                           for x in ('sidebar','navigation','menu'))
        if tag in SKIP or nav_aside:
            self.hidden.append(tag)
        if self.hidden:
            return
        attrs = dict(attrs)
        if attrs.get('id'):
            self.ids.add(attrs['id'])
        if tag == 'a' and attrs.get('href'):
            self.links.append(attrs['href'])

    def handle_endtag(self, tag):
        if self.hidden and tag == self.hidden[-1]:
            self.hidden.pop()

    def handle_data(self, data):
        if not self.hidden:
            self.parts.append(data)


def target(path, href, pages):
    try:
        u = urlsplit(href)
    except ValueError:
        return None
    if u.netloc or u.scheme or not u.path:
        return None
    raw = unquote(u.path)
    dest = posixpath.normpath(raw.lstrip('/') if raw.startswith('/') else
                             posixpath.join(posixpath.dirname(path), raw))
    for p in (dest, dest.rstrip('/') + '/index.html', dest + '.html'):
        if p in pages and p != path:
            return p
    return None


def section(path):
    if path == 'research.html':
        return 'research-findings'
    if path.startswith(('study/', 'concepts/')):
        return 'concepts'
    if path.startswith('texts/'):
        return 'early-path' if 'path' in path else 'textual'
    if path.startswith('themes/') or path in {'ethical-purification-to-jhana.html',
            'from-the-gross-to-the-subtle.html', 'hearing-dhamma-stream-entry.html',
            'vinaya-ethical-purification.html', 'women-in-early-buddhism.html'}:
        return 'thematic'
    if path.startswith('pali/'):
        return 'guided-course' if path.startswith('pali/study/') else 'pali-language'
    if path.startswith('going-forth/'):
        return 'going-forth'
    if path.startswith('similes/') or path == 'similes.html':
        return 'similes'
    if path.startswith('history/'):
        return 'history'
    if path.startswith('comparative/') or path == 'comparative-buddhist-studies.html':
        return 'comparative'
    return 'other-site-pages'


def build_graph(pages, read):
    concepts = {p.split('/')[1]: p for p in pages
                if re.fullmatch(r'study/[^/]+/index.html', p)}
    # Exact, whole tokens only. Pāli diacritics and compound separators are normalized.
    alias = {norm(c): c for c in concepts if len(norm(c)) >= 4}
    pattern = re.compile(r'(?<![a-z0-9])(?:' + '|'.join(
        re.escape(a) for a in sorted(alias, key=lambda a: (-len(a), a))) +
        r')(?![a-z0-9])') if alias else None

    def mentions(text):
        return {alias[m.group()] for m in pattern.finditer(norm(text))} if pattern else set()

    nodes, refs, terms, incoming = {}, defaultdict(set), defaultdict(set), defaultdict(set)
    for p, meta in sorted(pages.items()):
        raw = read(p)
        if p.endswith('.html'):
            parser = Body()
            parser.feed(raw)
            parser.close()
            prose = ' '.join(parser.parts)
            links = {q for u in parser.links if (q := target(p, u, pages))}
            citations = refset(prose) | {k for u in parser.links if u.startswith('https://suttacentral.net/') for k in keys(u)}
        else:
            prose, links, citations = raw, set(), refset(raw)
        words = mentions(prose) | {c for c, q in concepts.items() if q in links or q == p}
        for r in citations:
            refs[r].add(p)
            refs[r.partition(':')[0]].add(p)
        for c in words:
            terms[c].add(p)
        for q in links:
            incoming[q].add(p)
        nodes[p] = dict(meta, section=section(p), citations=sorted(citations),
                        concepts=sorted(words), links=sorted(links), hub=p in HUBS)
    return nodes, refs, terms, incoming, mentions


def registry(memory, profiles, nodes):
    inverted = defaultdict(set)
    for ref, ids in memory['index'].items():
        if re.fullmatch(r'[a-z][a-z0-9.-]*\d[a-z0-9.:-]*', ref):
            for key in ids:
                inverted[key].add(ref)
    findings = {}
    for key, record in sorted(memory['records'].items()):
        if record['type'] not in RECORD_TYPES:
            continue
        data = record['data']
        profile = profiles.get('profiles', {}).get(key) if record['type']=='thesis' else None
        sources = set(inverted[key])
        sources.update(refset(json.dumps(data, ensure_ascii=False)))
        if profile:
            sources.update(ref for e in profile.get('evidence', []) for ref in e.get('segments', {}))
        origins = sorted({p.split('#')[0] for p in record['pages']})
        retired = bool(data.get('retired') or data.get('status') == 'withdrawn')
        # Preserve source records without flattening support, limits or counterevidence.
        finding = dict(id=key, type=record['type'], pages=record['pages'],
                       data=data, profile=profile, refs=sorted(sources), retired=retired,
                       missing_pages=[p for p in origins if p not in nodes],
                       edition=profiles.get('bilara') if profile else None)
        finding['fingerprint'] = digest([finding, {p: nodes[p]['blob'] for p in origins if p in nodes}])
        findings[key] = finding
    return findings


def candidates(finding, nodes, refs, terms, incoming, mentions):
    reasons = defaultdict(set)
    origins = {p.split('#')[0] for p in finding['pages']}
    # A revision/withdrawal should reach former consumers as well as origins.
    for p in origins & nodes.keys():
        reasons[p].add('origin')
    for r in finding['refs']:
        for p in refs.get(r, ()):
            reasons[p].add(('segment:' if ':' in r else 'discourse:') + r)
        for p in refs.get(r.partition(':')[0], ()):
            reasons[p].add('discourse:' + r.partition(':')[0])
    concept_ids = mentions(json.dumps([finding['data'], finding['profile']], ensure_ascii=False))
    for p in origins:
        if re.fullmatch(r'study/[^/]+/index.html', p):
            concept_ids.add(p.split('/')[1])
    for c in concept_ids:
        for p in terms.get(c, ()):
            reasons[p].add('concept:' + c)
    # Links are directional: a page linking to the finding's origin may depend on it.
    # Do not expand through navigational hubs or all weak lexical hits.
    frontier = {p for p in origins if p in nodes and not nodes[p]['hub']}
    for depth in (1, 2):
        next_frontier = set()
        for p in sorted(frontier):
            for q in incoming.get(p, ()):
                reasons[q].add('link-%d:%s' % (depth, p))
                if not nodes[q]['hub'] and q not in origins:
                    next_frontier.add(q)
        frontier = next_frontier
    return reasons


def load_reviews(raw):
    reviews = {}
    for line in raw.splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        if (set(r) != {'finding', 'page', 'snapshot', 'status', 'reason', 'sources'} or
                not all(isinstance(r[k], str) and r[k] for k in ('finding','page','snapshot','status')) or
                r['status'] not in REVIEW_STATES or
                not re.fullmatch('[a-f0-9]{64}', r['snapshot']) or
                not isinstance(r['reason'], str) or not r['reason'].strip() or
                not isinstance(r['sources'], list) or not r['sources'] or
                any(not isinstance(s, str) or not s.strip() for s in r['sources'])):
            raise ValueError('Invalid propagation review')
        key = (r['finding'], r['page'], r['snapshot'])
        if key in reviews:
            raise ValueError('Duplicate propagation review snapshot')
        reviews[key] = r
    return reviews


def build(memory, profiles, read, reviews):
    nodes, refs, terms, incoming, mentions = build_graph(memory['pages'], read)
    findings = registry(memory, profiles, nodes)
    queue, flags, used = [], [], set()
    by_ref, by_origin = defaultdict(set), defaultdict(set)
    reviewed_pages = defaultdict(set)
    for key, page, _ in reviews:
        reviewed_pages[key].add(page)
    roles_by_ref = defaultdict(lambda: defaultdict(set))
    for key, finding in findings.items():
        for ref in finding['refs']:
            by_ref[ref].add(key)
        for e in (finding['profile'] or {}).get('evidence', []):
            for ref in e.get('segments', {}):
                roles_by_ref[ref][e['role']].add(key)
        for page in finding['pages']:
            by_origin[page.split('#')[0]].add(key)

    for key, finding in findings.items():
        data = finding['data']
        reasons = candidates(finding, nodes, refs, terms, incoming, mentions)
        for old_key in [key, data.get('supersedes')]:
            for p in reviewed_pages.get(old_key, ()):
                if p in nodes and p not in reasons:
                    reasons[p].add('historical-reviewed-target:' + old_key)
        if data.get('supersedes') in findings:
            previous = findings[data['supersedes']]
            for p in candidates(previous, nodes, refs, terms, incoming, mentions):
                if p not in reasons:
                    reasons[p].add('superseded-finding:' + previous['id'])
        for label, active in (
            ('missing-origin', finding['missing_pages']),
            ('source-recheck', data.get('recheck')),
            ('retired-or-withdrawn', finding['retired']),
            ('counterevidence', data.get('kind') == 'counterevidence' or any(
                e.get('role') in {'counter', 'counterevidence', 'against', 'limit'}
                for e in (finding['profile'] or {}).get('evidence', []))),
            ('no-external-target', not (set(reasons) - {p.split('#')[0] for p in finding['pages']})),
            ('no-source-address', not finding['refs']),
            ('unprofiled-thesis', finding['type'] == 'thesis' and not finding['profile']),
            ('secondary-source-primary-review-needed', finding['type'] == 'secondary-source')):
            if active:
                flags.append(dict(finding=key, flag=label))
        for p, why in sorted(reasons.items()):
            # A changed finding, target, source snapshot or dependency reason reopens review.
            snapshot = digest([key, finding['fingerprint'], p, nodes[p]['blob'], sorted(why)])
            review_key = key, p, snapshot
            decision = reviews.get(review_key)
            if decision:
                used.add(review_key)
            direct = any(w.startswith(('origin','discourse:','segment:','historical-reviewed-target:',
                                       'superseded-finding:')) for w in why)
            priority = (1 if any(w.startswith('segment:') for w in why) or
                        (direct and (finding['retired'] or data.get('recheck'))) else
                        2 if direct or any(w.startswith('link-1:') for w in why) else 3)
            queue.append(dict(finding=key, page=p, section=nodes[p]['section'],
                              snapshot=snapshot, priority=priority, reasons=sorted(why),
                              status=decision['status'] if decision else 'pending',
                              decision=decision))
    for ref, roles in sorted(roles_by_ref.items()):
        opposed = set().union(*(roles.get(r,set()) for r in ('limit','counterevidence','counter','against')))
        if roles.get('support') and opposed:
            flags.append(dict(flag='mixed-evidence-roles', ref=ref,
                              support=sorted(roles['support']), limits_or_counter=sorted(opposed)))
    for key, p, snapshot in reviews:
        if key not in findings or p not in nodes:
            flags.append(dict(flag='historical-target-missing', finding=key, page=p, snapshot=snapshot))
    queue.sort(key=lambda r: (r['priority'], r['page'], r['finding']))
    stats = dict(revision=memory['stats']['revision'], pages=len(nodes), findings=len(findings),
                 sections=dict(Counter(n['section'] for n in nodes.values())),
                 pending=sum(r['status']=='pending' for r in queue),
                 reviewed=len(used), historical_or_stale_reviews=len(reviews)-len(used),
                 flags=dict(Counter(r['flag'] for r in flags)),
                 pages_without_citations=sum(not n['citations'] for n in nodes.values()),
                 pages_without_findings=len(set(nodes)-{r['page'] for r in queue}))
    matched_pages = {r['page'] for r in queue}
    page_rows, finding_rows = defaultdict(list), defaultdict(list)
    for r in queue:
        if r['status'] == 'pending':
            page_rows[r['page']].append(r)
            finding_rows[r['finding']].append(r)
    def brief(rows):
        return dict(pending=len(rows), priority=dict(Counter(str(r['priority']) for r in rows)),
                    fingerprint=digest(sorted(r['snapshot'] for r in rows)))
    summary = dict(revision=stats['revision'],
                   pages={p:brief(page_rows[p]) for p in nodes},
                   findings={key:brief(finding_rows[key]) for key in findings})
    stats['pending_by_priority'] = dict(Counter(str(r['priority']) for r in queue if r['status']=='pending'))
    stats['pages_with_pending'] = sum(bool(rows) for rows in page_rows.values())
    coverage = [dict(page=p, section=n['section'], reasons=[
                    reason for reason, active in (
                        ('no-registered-origin', p not in by_origin),
                        ('no-candidate-finding', p not in matched_pages),
                        ('no-indexed-citation', not n['citations'])) if active])
                for p,n in nodes.items() if not n['hub']]
    # A missing registered origin is a screening lead, not a missing or invalid claim.
    return dict(graph=dict(pages=nodes, findings_by_ref={k:sorted(v) for k,v in by_ref.items()},
                           findings_by_origin={k:sorted(v) for k,v in by_origin.items()}, citations={k:sorted(v) for k,v in refs.items()},
                           concepts={k:sorted(v) for k,v in terms.items()}),
                findings=findings, queue=queue, consistency=flags, stats=stats, summary=summary,
                coverage=coverage, historical_reviews=[r for k,r in reviews.items() if k not in used])


def run():
    base = Path('research-memory')
    def load(p):
        return json.loads(Path(p).read_text())
    memory = {name: load(base / (name+'.json')) for name in ('pages','records','index','stats')}
    revision = subprocess.check_output(['git','rev-parse','HEAD'], text=True).strip()
    if revision != memory['stats']['revision']:
        raise ValueError('Stale research memory')
    tracked = subprocess.check_output(['git','ls-tree','-rz','HEAD'], text=True)
    for line in tracked.split('\0'):
        if not line:
            continue
        meta, p = line.split('\t', 1)
        if re.fullmatch(r'pali/study/(?:guided-lessons[^/]*\.js|curriculum\.js|passages\.json|verses\.json|reading-notes\.js)', p):
            memory['pages'][p] = dict(title=p, blob=meta.split()[-1])
    # Import current attributed source reviews, without upgrading witness status.
    for path in sorted(Path('_research-memory/source-reviews').glob('*.json')):
        source = load(path)
        for item in source.get('findings', []):
            key = 'secondary/' + item['id']
            if key in memory['records']:
                raise ValueError('Duplicate secondary source finding: '+key)
            memory['records'][key] = dict(type='secondary-source', pages=item['ebs_paths'],
                data=dict(record=item, bibliography=source.get('bibliography'),
                          review_limits=source.get('review_limits'), source=str(path)))
    raw = LEDGER.read_text()
    before = os.environ.get('MEMORY_BEFORE', '')
    if re.fullmatch('[a-f0-9]{40}', before) and before != '0'*40:
        if subprocess.check_output(['git','ls-tree',before,'--',str(LEDGER)], text=True):
            previous = subprocess.check_output(['git','show',before+':'+str(LEDGER)], text=True)
            if not raw.startswith(previous):
                raise ValueError('Append propagation decisions; preserve earlier review history')
    result = build(memory, load('scripts/hypothesis-evidence.json'),
                   lambda p: Path(p).read_text(errors='replace'), load_reviews(raw))
    OUT.mkdir(parents=True, exist_ok=True)
    for name,obj in result.items():
        (OUT/(name+'.json')).write_text(json.dumps(obj, ensure_ascii=False, sort_keys=True)+'\n')
    stats = result['stats']
    (OUT/'start.md').write_text('# Research propagation and consistency\n\n'
        + json.dumps(stats, ensure_ascii=False, indent=2) +
        '\n\nFilter queue.json to the requested finding or page. Inspect findings.json for the full'
        ' original record, profile, limits and counterevidence. Graph links/word matches are leads only.'
        ' Pending includes historical research. An empty candidate list never establishes completeness.\n')
    shutil.copyfile('scripts/propagation_lookup.py', OUT/'lookup.py')
    print(json.dumps(stats, ensure_ascii=False))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as summary:
            print('## Research propagation\n\n', stats['pages'], 'content files;',
                  stats['findings'], 'registered findings;', stats['pending'],
                  'pending candidate pairs. No automatic scholarly approval.', file=summary)


if __name__ == '__main__':
    run()
