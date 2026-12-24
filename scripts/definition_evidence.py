"""Link declared definition evidence to corpus positions without adjudicating claims."""
from collections import Counter, defaultdict
import json
import os
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit

from check_concept_sources import classify, index, ROOT
from vocabulary_morphology import readonly, tokens


def citation(url, refs, files):
    u = urlsplit(url)
    if u.scheme != 'https' or not u.hostname:
        return 'invalid-url', None
    if u.hostname != 'suttacentral.net':
        return 'external-review', None
    kind = classify(url, refs, files)
    if kind != 'segment':
        return kind, None
    return kind, unquote(u.path).strip('/').split('/')[0]+':'+unquote(u.fragment)


def review_rows(raw, form_index, ref):
    rows = []
    for i, word in enumerate(tokens(raw)):
        if word == 'pe':
            continue
        entry = form_index[word]
        if [ref, i] not in entry['occurrences']:
            raise ValueError(f'Missing morphology position {ref} {i}')
        candidates = entry['candidates']
        counts = dict(headwords=len({n for c in candidates for n in c['ids']}),
                      grammar=sum(len(c['grammar']) for c in candidates),
                      splits=sum(len(c['splits']) for c in candidates))
        flags = ['multiple_'+k for k, n in counts.items() if n > 1]
        if not any(counts.values()):
            flags.append('no_analysis')
        elif not counts['grammar']:
            flags.append('no_grammar_record')
        if flags:
            rows.append(dict(offset=i, word=word, counts=counts, flags=flags))
    return rows


def assess(spec, refs, files):
    families = {}
    for family in spec['families']:
        key = family['id']
        if key in families:
            raise ValueError('Duplicate family '+key)
        sources = []
        for src in family['sources']:
            kind, ref = citation(src['url'], refs, files)
            sources.append(dict(url=src['url'], label=src['label'], status=kind, ref=ref))
        issues = []
        if not sources or not family.get('records'):
            issues.append('missing_evidence')
        if not any(s['ref'] for s in sources):
            issues.append('no_exact_pali_anchor')
        if any(s['status'] in {'invalid-url','missing-uid','missing-segment','empty','heading','invalid-group'}
               for s in sources):
            issues.append('check_source')
        families[key] = dict(records=family.get('records', []), sources=sources, issues=issues)
    return dict(status=spec['status'], families=families,
                open_coverage=[r for r in spec['coverage'] if r['status'] != 'reviewed' or r.get('gaps')])


def main(database, morph, definitions, out):
    data = json.loads(morph.read_text())
    pages = json.loads(definitions.read_text())['concepts']
    profiles = {}
    used = defaultdict(set)
    sources, issues, flags = Counter(), Counter(), Counter()
    with readonly(database) as db:
        if data['source'] != dict(db.execute('SELECT key,value FROM metadata')):
            raise ValueError('Corpus revision mismatch')
        refs, files = index(db)
        for slug, page in pages.items():
            if page['status'] == 'legacy-backlog':
                continue
            spec = json.loads((ROOT/'scripts/concept-definitions'/f'{slug}.json').read_text())
            profile = profiles[slug] = assess(spec, refs, files)
            for key, family in profile['families'].items():
                issues.update(family['issues'])
                for src in family['sources']:
                    sources[src['status']] += 1
                    if src['ref']:
                        used[src['ref']].add(slug+'#'+key)
        segments = {}
        for ref in sorted(used):
            raw, = db.execute('SELECT original FROM segments WHERE ref=?', (ref,)).fetchone()
            rows = review_rows(raw, data['forms'], ref)
            segments[ref] = dict(families=sorted(used[ref]), review=rows)
            for row in rows:
                flags.update(row['flags'])
    if not segments:
        raise ValueError('No corpus positions checked')
    backlog = sorted(k for k,v in pages.items() if v['status']=='legacy-backlog')
    totals = dict(profiles=len(profiles), backlog=len(backlog),
                  families=sum(len(p['families']) for p in profiles.values()),
                  open_coverage=sum(len(p['open_coverage']) for p in profiles.values()),
                  sources=sources, family_flags=issues, segments=len(segments),
                  flagged_positions=sum(len(s['review']) for s in segments.values()), flags=flags)
    report = dict(revision=os.getenv('GITHUB_SHA'), source=data['source'],
                  dpd_archive_sha256=data['dpd_archive_sha256'], attribution=data['attribution'],
                  scope='Editorial signals only. One cited starting segment per exact anchor. Offsets are zero-based. Other editions require separate review.',
                  totals=totals, backlog=backlog, profiles=profiles, segments=segments)
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n')
    print('Evidence totals', json.dumps(totals))


if __name__ == '__main__':
    main(*map(Path, sys.argv[1:]))
