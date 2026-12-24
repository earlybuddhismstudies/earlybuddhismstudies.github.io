"""Definition candidate discovery over the existing shared Pāli SQLite index.

Use: python3 scripts/definition-candidates.py corpus.sqlite profile.json
A candidate may be an ordinary use, a rejected view, a question or other context.
Do not infer a definition or cross-language completeness from this queue.
"""
import json
from pathlib import Path
import re
import sqlite3
import sys
from collections import Counter, defaultdict

DEFAULT_CUES = {
    'question': r'\b(?:katam[aoāeṁ][\w]*|kathañca|kiṁ|kathaṁ)\b',
    'designation': r'\b(?:vuccati|vuccanti|vadāmi|adhivacana[ṁs]?|nāma)\b',
    'answer': r'\b(?:idha|yadidaṁ|ayaṁ|idaṁ|ime|imā)\b',
}


def discover(db, profile, radius=2):
    if not 0 <= radius <= 5:
        raise ValueError('Context radius must be bounded (0–5)')
    patterns = {k: re.compile(v) for k, v in profile['patterns'].items()}
    cues = {k: re.compile(v) for k, v in profile.get('definition_cues', DEFAULT_CUES).items()}
    meta = dict(db.execute('SELECT key,value FROM metadata'))
    counts = Counter()
    by_discourse = defaultdict(list)
    for ref, file, scope, heading, original, norm in db.execute(
            'SELECT ref,file,scope,heading,original,normalized FROM segments ORDER BY id'):
        counts[scope] += 1
        by_discourse[(file, ref.split(':', 1)[0])].append((ref, scope, bool(heading), original, norm))
    candidates = []
    for (file, uid), rows in by_discourse.items():
        for i, (ref, scope, heading, original, norm) in enumerate(rows):
            matched = {k: sorted({m.group() for m in p.finditer(norm)}) for k, p in patterns.items()}
            matched = {k: v for k, v in matched.items() if v}
            if not matched:
                continue
            context = []
            for near_ref, _, near_heading, near_original, near_norm in rows[max(0, i-radius):i+radius+1]:
                found = sorted(k for k, regex in cues.items() if regex.search(near_norm))
                context.append({'segment': near_ref, 'heading': near_heading, 'text': near_original, 'cues': found})
            candidates.append({'segment': ref, 'discourse': uid, 'file': file, 'scope': scope,
                               'heading': heading, 'matched': matched, 'text': original,
                               'context': context, 'has_cue': any(c['cues'] for c in context),
                               'review': 'pending'})
    present = {c['segment'] for c in candidates}
    if set(profile.get('required_segments', [])) - present:
        raise ValueError('Missing expected corpus matches')
    return {'profile': profile['id'], 'edition': meta['commit'], 'scope': 'Shared Pāli index only; cross-language searches and full context review separate',
            'search_patterns': profile['patterns'], 'definition_cues': {k: p.pattern for k, p in cues.items()},
            'context_radius': radius, 'scanned_segments': dict(counts),
            'candidate_counts': dict(Counter(c['scope'] for c in candidates)),
            'candidates': candidates}


if __name__ == '__main__':
    profile = json.loads(Path(sys.argv[2]).read_text(encoding='utf-8'))
    with sqlite3.connect(Path(sys.argv[1]).resolve().as_uri() + '?mode=ro', uri=True) as db:
        print(json.dumps(discover(db, profile), ensure_ascii=False, indent=2))
