"""Produce per-study research packets from one checked revision, without model calls."""
from collections import Counter, defaultdict
from html.parser import HTMLParser
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
from urllib.parse import unquote, urlsplit

from check_research_status import ROOT, STAGES
from research_overview import load


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')


def lines(path, rows):
    with path.open('w', encoding='utf-8') as out:
        for row in rows:
            print(json.dumps(row, ensure_ascii=False, separators=(',', ':')), file=out)


def anchor(url):
    u = urlsplit(url)
    return unquote(u.path.strip('/').split('/')[0])+':'+unquote(u.fragment)


def collect(db, registers, sources, reviews):
    """Select original segments once, including linked passages without lexical hits."""
    corpus = dict(db.execute('SELECT key,value FROM metadata'))
    if registers['corpus'] != corpus or sources['corpus'] != corpus or sources['revision'] != registers['revision']:
        raise ValueError('Different source revision')
    cited = defaultdict(set)
    for path, urls in sources['pages'].items():
        slug = Path(path).parts[1]
        for url, (state, _) in urls.items():
            if state == 'segment':
                cited[slug].add(anchor(url))
    for record in reviews:
        original = record['originals']
        if original['bilara'] == corpus['commit']:
            cited[record['concept']].add(anchor(original['pali']))
    needed = set()
    for slug, reg in registers['concepts'].items():
        needed.update(reg['candidate_segments'])
        needed.update(reg['secondary_only'])
        needed.update(cited[slug])
    segments = {ref:text for ref,text in db.execute(
        "SELECT ref,original FROM segments WHERE scope='core' AND heading=0 ORDER BY id") if ref in needed}
    if needed - segments.keys():
        raise ValueError('Unresolved source positions '+str(sorted(needed-segments.keys())[:5]))
    return dict(revision=registers['revision'], corpus=corpus, segments=segments,
                cited={k:sorted(v) for k,v in cited.items()})


class Findings(HTMLParser):
    """Retain published findings as editorial prose with their original anchors."""
    def __init__(self, required=()):
        super().__init__()
        self.required = set(required)
        self.sections = []
        self.rows = []
        self.current = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'section':
            self.sections.append(a.get('id'))
        if tag == 'p' and ('research-findings' in self.sections or a.get('id') in self.required or a.get('id','').startswith('finding-')):
            self.current = dict(anchor=a.get('id') or 'research-findings', text=[], links=[])
        if self.current and tag == 'a' and a.get('href'):
            self.current['links'].append(a['href'])

    def handle_data(self, data):
        if self.current:
            self.current['text'].append(data)

    def handle_endtag(self, tag):
        if tag == 'p' and self.current:
            row = self.current
            row['text'] = ' '.join(''.join(row['text']).split())
            if row['text']:
                self.rows.append(row)
            self.current = None
        if tag == 'section' and self.sections:
            self.sections.pop()


def passages(reg, cited, texts):
    primary = reg['candidate_segments']
    secondary = set(reg['secondary_only'])
    if secondary.intersection(primary):
        raise ValueError('Overlapping primary and secondary evidence')
    for ref in sorted(set(primary) | secondary | cited):
        uid, point = ref.split(':',1)
        yield dict(ref=ref, original=texts[ref], linked=ref in cited,
                   category='primary' if ref in primary else 'secondary' if ref in secondary else 'linked-only',
                   forms=primary.get(ref,[]), url=f'https://suttacentral.net/{uid}/pli/ms#{point}')


def pair_key(row):
    return row['base'], row['witness']


def parallels(gaps, stages, queue):
    records = {pair_key(x):x for x in stages}
    ranks = {pair_key(x):x for x in queue}
    if len(records)!=len(stages) or len(ranks)!=len(queue):
        raise ValueError('Duplicate evidence')
    for pair in gaps['pairs']:
        key = pair_key(pair)
        record = records.pop(key)
        rank = ranks.pop(key,None)
        if (rank is None) != (pair['status'] != 'not-detected') or record['citation']!=pair['status']:
            raise ValueError('Inconsistent citation status')
        yield dict(**pair, stage=record['stage'], evidence=record['evidence'],
                   priority=rank['priority'] if rank else None,
                   reason=rank['reason'] if rank else None,
                   relevant_refs=(rank['overlap'] or rank['linked'] or rank['hits']) if rank else [])
    if records or ranks:
        raise ValueError('Unmatched review or priority')


def validate(overview, pool, registers, gaps, stages, priorities, revision):
    for data in (overview,pool,registers,gaps,stages,priorities):
        if not revision or data['revision'] != revision:
            raise ValueError('Revision mismatch')
        if 'concepts' in data and data['concepts'].keys()!=overview['concepts'].keys():
            raise ValueError('Concept inventory mismatch')
    if not overview['concepts'] or pool['corpus']!=overview['corpus'] or registers['corpus']!=pool['corpus']:
        raise ValueError('Check corpus or directory')
    if gaps['source']!=overview['relationships'] or stages['source']!=gaps['source']:
        raise ValueError('Relationship mismatch')


def build():
    overview, pool, registers, gaps, stages, priorities = [
        load(n+'.json') for n in ('research-overview','concept-passages','all-registers',
                                   'parallel-gaps','research-status','parallel-priorities')]
    validate(overview,pool,registers,gaps,stages,priorities,os.environ['GITHUB_SHA'])
    out = Path('concept-briefs')
    out.mkdir(exist_ok=True)
    (out/'README.md').write_text("""# EBS concept research packets

Open the study folder and start with brief.md. Use index.json to select a study and check source revisions. Each JSONL line is a separate record.

- pali.jsonl preserves original Pāli segments from SuttaCentral Bilara and links to their context. Primary and secondary are separate lexical screens. Linked-only means a cited segment outside both screens. A lexical candidate can have a different sense. Inspect the quoted edition and adjacent segments.
- parallels.jsonl preserves directed relations for cited DN, MN, SN and AN texts, including partial matches and section anchors. The highest documented stage is independent of citation proximity. Evidence records include original-language source links and any comparison and finding IDs. Locate these IDs in the study article. No review record implies only that none was recorded in the ledger.
- other-leads.jsonl contains other full or partial candidates within the configured witness families. Resemblance and mention records are outside this screen. Non-Pāli originals remain at their source links.
- findings.json contains editorial paragraphs from the findings section and individually marked findings. Use links relative to the article. Other assessments can appear elsewhere.
- review.json records tasks and open coverage. Unknown coverage is distinct from completed work. definitions.json is included when a structured profile exists.

Source repositories are https://github.com/suttacentral/bilara-data and https://github.com/suttacentral/sc-data at the revisions in index.json. Lexical screening uses EBS data derived from Digital Pāḷi Dictionary v0.4.20261124 by Bodhirasa Bhikkhu and contributors (https://github.com/digitalpalidictionary/dpd-db). Retain CC BY-NC-SA 4.0 attribution for dictionary derivatives (https://creativecommons.org/licenses/by-nc-sa/4.0/). Candidate labels are for review only.
""")
    index = {}
    totals = Counter()
    for slug, info in overview['concepts'].items():
        if not re.fullmatch('[a-z0-9-]+', slug):
            raise ValueError('Invalid slug')
        dest = out/slug
        dest.mkdir(exist_ok=True)
        page = ROOT/'study'/slug/'index.html'
        required = {r['evidence']['finding']['id'] for r in stages['concepts'][slug]
                    if r['stage']=='finding'}
        parser = Findings(required)
        parser.feed(page.read_text())
        parser.close()
        missing = required - {r['anchor'] for r in parser.rows}
        if missing:
            raise ValueError(f'Missing published assessments in {slug} {sorted(missing)}')
        reg = registers['concepts'][slug]
        group = gaps['concepts'][slug]
        refs = list(passages(reg, set(pool['cited'][slug]),pool['segments']))
        pairs = list(parallels(group,stages['concepts'][slug],priorities['concepts'][slug]))
        counts = Counter(p['stage'] for p in pairs)
        if not refs or any(counts[s] != info[s] for s in STAGES):
            raise ValueError('Incomplete study '+slug)
        lines(dest/'pali.jsonl',refs)
        lines(dest/'parallels.jsonl',pairs)
        lines(dest/'other-leads.jsonl',group['other_for_review'])
        save(dest/'findings.json',parser.rows)
        save(dest/'review.json',info)
        profile = ROOT/'scripts/concept-definitions'/(slug+'.json')
        if profile.exists():
            save(dest/'definitions.json',load(profile))
        metrics = dict(passages=len(refs),primary=len(reg['candidate_segments']),
                       secondary=len(reg['secondary_only']),pairs=len(pairs),
                       other=len(group['other_for_review']),findings=len(parser.rows))
        totals.update(metrics)
        index[slug] = dict(**metrics,next_action=info['next_action'])
        article = f'https://earlybuddhismstudies.github.io/study/{slug}/'
        summary = [f'# [{slug}]({article})', '', '## Suggested review', '',
                   *('- '+action for action in info['actions'][:4]), '',
                   '## Evidence', '',
                   f'- {len(refs)} Pāli segments, including {metrics["primary"]} primary and {metrics["secondary"]} secondary lexical candidates.',
                   f'- {len(pairs)} direct Āgama pairs, {counts["finding"]} with a recorded finding. {metrics["other"]} other leads need eligibility review.',
                   f'- {len(parser.rows)} published finding paragraphs. Definition status is {info["definitions"]}.',
                   '', '## Starting points', '']
        for q in priorities['concepts'][slug][:3]:
            hits = q['overlap'] or q['linked'] or q['hits']
            summary.append(f'- P{q["priority"]} · {hits[0] if hits else q["base"]} / {q["witness"]} · {q["reason"]}')
        if not priorities['concepts'][slug]:
            summary.append('No outstanding citation leads in this queue. Check review.json for remaining work.')
        if required:
            first = next(row for row in parser.rows if row['anchor'] in required)
            summary.extend(['', '## Recorded assessment', '',
                            f"[Read the finding in context]({article}#{first['anchor']})"])
        if refs:
            example = next((r for r in refs if r['linked'] and r['category']=='primary'),
                           next((r for r in refs if r['linked']),refs[0]))
            summary.extend(['', '## Example passage', '',
                            f"[{example['ref']}]({example['url']}) · {example['category']}"])
        summary.extend(['', 'Use pali.jsonl for original passages and parallels.jsonl for evidence and source links. See findings.json for editorial assessments. Read the surrounding text before drawing conclusions.',
                        '', 'Revision '+overview['revision']+' · Bilara '+pool['corpus']['commit']+' · SC Data '+gaps['source']['commit']])
        (dest/'brief.md').write_text('\n'.join(summary)+'\n')
    save(out/'index.json',dict(revision=overview['revision'],corpus=pool['corpus'],
         relationships=gaps['source'], totals=totals, concepts=index))
    print('Concept briefs',len(index),len(pool['segments']),dict(totals))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print(f'\n## Research packets for {len(index)} studies\n\nOpen concept-briefs and read the selected study’s brief.md first.',file=f)


if __name__ == '__main__':
    if len(sys.argv)==2:
        with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri()+'?mode=ro', uri=True) as db:
            save(Path('concept-passages.json'),collect(db,load('all-registers.json'),
                 load('concept-sources.json'),load(ROOT/'scripts/concept-reviews.json')))
    else:
        build()
