"""Audit the new reader definition standard; this does not verify doctrine or exhaustiveness."""
import json
from pathlib import Path
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit
from collections import Counter

from check_concept_quality import ROOT, local, read

KINDS = {'explicit', 'variant', 'classification', 'functional', 'context'}
DEFINITION_ROLES = ('explicit', 'classification', 'functional', 'context')
FORMULATION_RELATIONS = {'alternative-formulation', 'extended-formulation',
                         'parallel-variation', 'extended-usage',
                         'related-formulation', 'lexical-attestation'}


def definition_role(family):
    """Existing kind is provenance; variation is not an evidence role."""
    return family.get('definition_role', family.get('kind'))


def valid_definition_role(family):
    kind = family.get('kind')
    role = definition_role(family)
    relation = family.get('formulation_relation')
    return (kind in KINDS and role in DEFINITION_ROLES
            and (kind == 'variant' or role == kind)
            and (relation is None or relation in FORMULATION_RELATIONS)
            and (kind != 'variant' or relation in FORMULATION_RELATIONS))
TRADITIONS = {'Pāli Nikāyas and early Khuddaka', 'Chinese Āgamas', 'Sanskrit', 'Tibetan', 'Other early witnesses'}
STATES = {'partial', 'reviewed', 'not-surveyed'}


class Markup(HTMLParser):
    def __init__(self, value):
        super().__init__()
        self.ids = Counter()
        self.blocks = {}
        self.stack = []
        self.hrefs = {}
        self.feed(value)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        ident = a.get('id')
        if ident:
            self.ids[ident] += 1
        if tag in {'section', 'article'}:
            self.stack.append((tag, ident))
            if ident:
                self.blocks[ident] = a
                self.hrefs[ident] = set()
        if tag == 'a' and a.get('href'):
            for _, ident in self.stack:
                if ident:
                    self.hrefs[ident].add(a['href'])

    def handle_endtag(self, tag):
        if tag in {'section', 'article'} and self.stack and self.stack[-1][0] == tag:
            self.stack.pop()


def validate(html, spec, slug):
    errors = []
    m = Markup(html)
    def need(ok, message):
        if not ok:
            errors.append(message)
    need(spec.get('concept') == slug, 'Profile concept differs from slug')
    need(spec.get('status') in {'partial', 'complete'}, 'Missing catalogue status')
    need(bool(spec.get('reviewed') and spec.get('scope')), 'Missing date or scope')
    need(m.ids['definitions'] == m.ids['definition-catalogue'] == m.ids['definition-coverage'] == 1,
         'Missing/duplicate reader synthesis, catalogue or coverage')
    need(bool(re.search(r'<section\b[^>]*id="definitions"[^>]*>\s*<h2>Definitions in the (?:Early Buddhist Texts|early Buddhist texts)</h2>', html)),
         'Missing standard definition heading')
    need(bool(re.search(r'<section\b[^>]*id="definition-catalogue"[^>]*>\s*<h2>Full Definition Catalogue</h2>', html)),
         'Missing catalogue heading')
    need(0 <= html.find('id="definitions"') < html.find('id="definition-catalogue"'),
         'Definition synthesis must precede deep materials')
    start = html.find('id="definitions"')
    overview = max(html.rfind('id="reader-overview"', 0, start),
                   html.rfind('id="concept-overview"', 0, start),
                   html.rfind('id="overview"', 0, start))
    need(overview >= 0, 'Definitions must follow an overview')
    need('#definition-catalogue' in m.hrefs.get('definitions', set()), 'Reader must link to full catalogue')
    coverage = spec.get('coverage', [])
    need({c.get('tradition') for c in coverage} == TRADITIONS and len(coverage) == len(TRADITIONS),
         'Coverage record must identify every tradition once')
    for c in coverage:
        need(c.get('status') in STATES and bool(c.get('edition')), 'Missing edition/status: ' + str(c.get('tradition')))
        need(c.get('evidence', '').startswith('#') and m.ids[c['evidence'][1:]] == 1,
             'Missing coverage evidence: ' + str(c.get('tradition')))
        if c.get('status') != 'reviewed':
            need(bool(c.get('gaps')), 'Disclose open coverage: ' + str(c.get('tradition')))
    if spec.get('status') == 'complete':
        need(all(c.get('status') == 'reviewed' and not c.get('gaps') for c in coverage),
             'Complete claim conflicts with gaps')
        need(spec.get('unresolved_candidates') == 0,
             'Complete claim requires no unresolved candidates within the declared scope')
        review = spec.get('final_editorial_review')
        need(isinstance(review, dict), 'Complete claim requires documented internal final editorial review')
        if isinstance(review, dict):
            need(review.get('method') == 'internal-ai-assisted' and bool(review.get('reviewed') and review.get('scope'))
                 and review.get('external_specialist_review') is False,
                 'Final review must disclose its internal method, date, scope and lack of external specialist review')
            checks = review.get('checks')
            questions = {'witnesses', 'counterexample', 'translation', 'divergence', 'consequences'}
            need(isinstance(checks, dict) and set(checks) == questions,
                 'Final review must address all five editorial questions')
            if isinstance(checks, dict):
                anchors = list(checks.values())
                need(all(isinstance(a, str) and a.startswith('#') and m.ids[a[1:]] == 1
                         and bool(m.hrefs.get(a[1:], set())) for a in anchors)
                     and len({str(a) for a in anchors}) == len(anchors),
                     'Final review needs distinct, existing, source-linked evidence sections')
    families = spec.get('families', [])
    need(bool(families), 'Empty catalogue: add verified entries or an explicit no-definition finding with evidence')
    family_ids = [f.get('id') for f in families]
    need(len(family_ids) == len(set(family_ids)), 'Duplicate family ID')
    records = []
    for family in families:
        ident = family.get('id') or ''
        need(bool(re.fullmatch(r'def-[a-z0-9-]+', ident)), 'Invalid family ID: ' + ident)
        need(m.ids[ident] == 1 and m.blocks.get(ident, {}).get('data-definition-kind') == family.get('kind')
             and family.get('kind') in KINDS, 'Family markup/kind mismatch: ' + ident)
        need(valid_definition_role(family), 'Missing or invalid evidence role/formulation relation: ' + ident)
        need('#' + ident in m.hrefs.get('definitions', set()), 'Family missing from reader: ' + ident)
        need(all(family.get(k) for k in ('title', 'summary', 'limits', 'records', 'sources')), 'Missing family evidence/qualification: ' + ident)
        for source in family.get('sources', []):
            url = source.get('url', '')
            u = urlsplit(url)
            need(bool(source.get('label')) and u.scheme == 'https' and bool(u.netloc), 'Invalid direct source: ' + ident)
            need(url in m.hrefs.get(ident, set()) and url in m.hrefs.get('definitions', set()), 'Source not linked in catalogue and summary: ' + ident)
        for record in family.get('records', []) + family.get('details', []):
            need(m.ids[record] == 1 and '#' + record in m.hrefs.get(ident, set()), 'Missing record/link: ' + record)
        records.extend(family.get('records', []))
    if spec.get('formulation_prefix') and 'formulation_count' in spec:
        prefix = spec['formulation_prefix']
        existing = {ident for ident in m.ids if re.fullmatch(re.escape(prefix) + r'\d+', ident)}
        need(set(records) == existing and len(existing) == spec['formulation_count'],
             'Formulation mapping omits or adds records')
        need(len(records) == len(set(records)), 'Formulation primary group repeated')
    return errors


def main():
    directory = ROOT / 'scripts/concept-definitions'
    migration = json.loads((directory / 'migration.json').read_text(encoding='utf-8'))
    paths = {t[0] for _, href in read('concepts.html').links
             if (t := local('concepts.html', href)) and re.fullmatch('study/[^/]+/index.html', t[0])}
    indexed = {Path(p).parent.name: p for p in paths}
    report = {}
    for slug, path in sorted(indexed.items()):
        profile = directory / (slug + '.json')
        if not profile.exists():
            status = 'legacy-backlog' if slug in migration['legacy_backlog'] and slug not in migration['required'] else 'missing-required'
            report[slug] = {'status': status, 'errors': [] if status == 'legacy-backlog' else ['Missing mandatory profile']}
            continue
        page = ROOT / path
        spec = json.loads(profile.read_text(encoding='utf-8'))
        errors = validate(page.read_text(encoding='utf-8'), spec, slug) if page.exists() else ['Missing indexed page']
        report[slug] = {'status': 'invalid' if errors else spec['status'], 'errors': errors}
    for slug in set(migration['required']) - indexed.keys():
        report[slug] = {'status': 'missing-required','errors': ['Required pilot not indexed']}
    counts = dict(Counter(item['status'] for item in report.values()))
    Path('concept-definitions.json').write_text(json.dumps({'scope': 'Reader structure and catalogue provenance; no semantic verification', 'counts': counts, 'concepts': report}, ensure_ascii=False, indent=2) + '\n')
    print('Definition audit:', counts)
    for slug, item in report.items():
        if item['errors']:
            print(slug, item['errors'])
    if any(item['errors'] for item in report.values()):
        raise SystemExit('Definition catalogue quality checks failed')


if __name__ == '__main__':
    main()
