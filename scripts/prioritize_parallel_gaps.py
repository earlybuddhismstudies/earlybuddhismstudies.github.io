"""Read-only review queue joining two artifacts from the same commit."""
from collections import Counter, defaultdict
from pathlib import Path
import json
import os
import re


def bounds(fragment):
    match = re.fullmatch(r'(\d+(?:\.\d+)*)(?:-#?(\d+(?:\.\d+)*))?', fragment)
    if not match:
        return None
    start, end = match.groups()
    a, b = [tuple(map(int, x.split('.'))) for x in (start, end or start)]
    return (a, b) if a <= b and len(a) == len(b) else None


def classify(pair, hits, exact):
    base = pair['base']
    overlap, unresolved = set(), set()
    for left, kind, right in pair['relations']:
        endpoint = left if left.split('#')[0] == base else right
        if endpoint.split('#')[0] != base:
            raise ValueError('Wrong base for relation')
        if '#' not in endpoint:
            if kind == 'partial' or '#' in left or '#' in right:
                unresolved.add('no-pali-anchor')
            continue
        limits = bounds(endpoint.split('#', 1)[1])
        if not limits:
            unresolved.add('unsupported-anchor')
            continue
        a, b = limits
        for ref in hits:
            point = ref.split(':', 1)[1]
            if not re.fullmatch(r'\d+(?:\.\d+)*', point):
                unresolved.add('unsupported-segment')
                continue
            n = tuple(map(int, point.split('.')))
            if len(n) != len(a):
                unresolved.add('different-depth')
            elif a <= n <= b:
                overlap.add(ref)
    if overlap:
        rank, reason = 1, 'within-pali-section'
    elif 'unanchored' in pair['scopes'] and hits:
        rank, reason = (1, 'linked-lexical-segment') if exact else (2, 'lexical-discourse')
    else:
        rank = 3
        reason = 'no-primary-hit' if not hits else 'check-anchor' if unresolved else 'outside-section'
    return dict(**pair, priority=rank, reason=reason, hits=sorted(hits),
                linked=sorted(exact), overlap=sorted(overlap), flags=sorted(unresolved))


def build(gaps, registers):
    if not gaps['revision'] or gaps['revision'] != registers['revision']:
        raise ValueError('Revision mismatch')
    if not gaps['concepts'] or gaps['concepts'].keys() != registers['concepts'].keys():
        raise ValueError('Directory mismatch')
    queue = {}
    for slug, group in sorted(gaps['concepts'].items()):
        lex = registers['concepts'][slug]
        by_uid = defaultdict(set)
        for ref in lex['candidate_segments']:
            by_uid[ref.split(':')[0]].add(ref)
        exact = set(lex['exact_segment_links'])
        rows = []
        seen = set()
        for pair in group['pairs']:
            if pair['status'] != 'not-detected':
                continue
            base = pair['base']
            key = base, pair['witness']
            if key in seen:
                raise ValueError('Duplicate pair')
            seen.add(key)
            hits = by_uid[base]
            row = classify(pair, hits, hits & exact)
            row['citations'] = group['locations'][base]
            rows.append(row)
        queue[slug] = sorted(rows, key=lambda x:(x['priority'], x['reason'], x['base'], x['witness']))
    return dict(revision=gaps['revision'], relationships=gaps['source'], corpus=registers['corpus'],
                scope='Review order only. No semantic verification. Inspect both witnesses.', concepts=queue)


def main():
    report = build(*(json.loads(Path(f+'.json').read_text()) for f in ('parallel-gaps','all-registers')))
    rows = report['concepts']
    lines = ['## Review order for undetected Āgama references', '',
             '1. Section overlap or linked hit for an unanchored relation',
             '2. Other lexical hit for an unanchored relation',
             '3. Check source, scope or terminology', '',
             '| Concept | 1 | 2 | 3 |', '|---|---:|---:|---:|']
    for slug, group in rows.items():
        c = Counter(x['priority'] for x in group)
        lines.append(f'| {slug} | {c[1]} | {c[2]} | {c[3]} |')
    print('Queue', Counter(x['reason'] for group in rows.values() for x in group))
    Path('parallel-priorities.json').write_text(json.dumps(report, ensure_ascii=False)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            f.write('\n'.join(lines)+'\n')


if __name__ == '__main__':
    main()
