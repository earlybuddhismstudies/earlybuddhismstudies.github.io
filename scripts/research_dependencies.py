"""Conservative, explainable dependencies for research triage snapshots.

This indexes complete editorial sections, not packet excerpts. Source editions
remain mandatory dependencies; an unchanged excerpt never proves an unchanged
discourse. Missing source pages or unresolved scope use a broad fallback.
"""
from collections import defaultdict
import ast
from functools import lru_cache
from html.parser import HTMLParser
import json
from pathlib import PurePosixPath
import posixpath
import re
import subprocess
import unicodedata
from urllib.parse import unquote, urlsplit

from research_impact import digest, git


SCHEMA_VERSION = 1
UID = re.compile(r'(?:sa-[23]\.[0-9]+|[a-z]+[0-9]+(?:[.-][0-9]+)*)')
SKIP = {'head', 'script', 'style', 'nav', 'button', 'select'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
        'meta', 'param', 'source', 'track', 'wbr'}
BLOCK = {'address', 'article', 'aside', 'blockquote', 'br', 'caption', 'dd',
         'details', 'div', 'dl', 'dt', 'figcaption', 'figure', 'h1', 'h2',
         'h3', 'h4', 'h5', 'h6', 'hr', 'li', 'main', 'ol', 'p', 'pre',
         'section', 'summary', 'table', 'tbody', 'td', 'th', 'tr', 'ul'}
# These generated fields describe routing, presentation, or other queue items.
# Unknown fields are retained: adding a new explicit scope cannot weaken a key.
DERIVED_REVIEW = {'page', 'pages', 'title', 'bilara', 'sc_data', 'actions',
                  'next_action', 'addresses_to_check', 'unindexed_bases',
                  'citation_locations', 'exact_anchors', 'context_files',
                  'definitions', 'final_record', 'candidate_ids',
                  'register_matches', 'cited_elsewhere', 'uncited', 'uncited_ids',
                  'catalogue', 'identified', 'originals', 'comparison',
                  'finding', 'p1', 'p2', 'p3', 'open_coverage'}
CBETA_INPUTS = ('scripts/agama_reader.py', 'scripts/cbeta_pilot.py',
                'scripts/index-cbeta-parallels.py')
DEFINITION_INPUTS = (*CBETA_INPUTS, 'scripts/agama_definitions.py',
    'scripts/definition_summaries.py', 'scripts/definition-candidates.py',
    'scripts/definition_evidence.py', 'scripts/check_concept_definitions.py',
    'scripts/build-corpus-index.py', 'scripts/corpus-engine.py', 'scripts/agama-terms.json')


def text(value):
    return unicodedata.normalize('NFC', ' '.join((value or '').split()))


def discourse(value):
    """Resolve explicit discourse identifiers/links; do not guess from prose."""
    if not isinstance(value, str):
        return None
    uid = value.partition(':')[0]
    if UID.fullmatch(uid):
        return uid
    try:
        url = urlsplit(value)
    except ValueError:
        return None
    path = unquote(url.path).strip('/')
    if url.hostname in ('suttacentral.net', 'www.suttacentral.net'):
        uid = path.split('/')[0]
        return uid if UID.fullmatch(uid) else None
    if not url.scheme and not url.netloc:
        match = re.fullmatch(r'texts/([^/]+)\.html', path)
        if match and UID.fullmatch(match[1]):
            return match[1]
    return None


def task_sources(category, detail):
    if not isinstance(detail, dict):
        return set()
    if category == 'parallel':
        values = [detail.get('base'), detail.get('witness'), *detail.get('refs', [])]
    elif category in ('edition', 'impact-direct', 'impact-base'):
        values = [detail.get('ref')]
    elif category == 'quotation':
        values = [row.get('ref') for row in detail.get('locations', [])]
        if not values or any(not discourse(value) for value in values):
            return set()
    elif category == 'address':
        values = [detail.get('url')]
    else:
        return set()
    return {uid for value in values if (uid := discourse(value))}


def task_identity(study, category, action, detail):
    """Separate the continuing question from changing evidence and priorities."""
    selector = action
    if isinstance(detail, dict):
        if category == 'parallel':
            selector = [detail['base'], detail['witness'], detail['stage']]
        elif category == 'quotation':
            selector = [detail['path'], detail['status']]
        elif category == 'definitions' and 'tradition' in detail:
            selector = detail['tradition']
        elif category in ('edition', 'impact-direct', 'impact-base'):
            selector = [detail.get('ref'), detail.get('anchor')]
        elif category == 'address':
            selector = detail.get('url', detail)
    return digest(['research-task-v2', study, category, selector])


def task_detail(category, detail):
    # Offsets route quotation packets, but moving unchanged HTML is not evidence.
    # The complete editorial wording and links below still guard the quotation.
    if category == 'quotation' and isinstance(detail, dict):
        return dict(detail, locations=[{k: v for k, v in row.items() if k != 'offset'}
                                       for row in detail['locations']])
    return detail


class Node:
    def __init__(self, tag, attrs=()):
        self.tag, self.attrs, self.children = tag, dict(attrs), []


class Editorial(HTMLParser):
    """Keep every visible editorial word, caption, table cell and source link.

    H2 headings delimit whole editorial sections. Presentation attributes and
    source positions are deliberately absent. A page without reliable headings
    is still hashed whole, but cannot support narrowed reuse.
    """
    def __init__(self, html):
        super().__init__(convert_charrefs=True)
        self.root = Node('root')
        self.stack = [self.root]
        self.feed(html)
        self.close()
        # Research disclosures and source attributions can be siblings of main.
        # Exclude explicit navigation, not arbitrary material outside main.
        bodies = self.find(self.root, 'body')
        root = bodies[0] if len(bodies) == 1 else self.root
        self.sections = []
        self.current = None
        self.new_section('preamble')
        self.walk(root)
        self.sections = [s for s in self.sections if text(''.join(s['parts'])) or s['links']
                         or s['evidence_attributes'] or s['resources']]
        for section in self.sections:
            section['text'] = text(''.join(section.pop('parts')))
            section['links'] = sorted(set(section['links']))
            section['sources'] = sorted(set(section['declared_sources']) |
                                        {uid for link in section['links'] if (uid := discourse(link))})
            section['unknown_links'] = [link for link in section['links']
                                        if not discourse(link) and not link.startswith('#')]
            section['fingerprint'] = digest({k: section[k] for k in
                                             ('text', 'links', 'link_context', 'evidence_attributes', 'resources')})
        labels = [s['section'] for s in self.sections]
        self.bounded = len(labels) > 1 and len(labels) == len(set(labels))

    @staticmethod
    def find(node, tag):
        return ([node] if node.tag == tag else []) + [child for item in node.children
                if isinstance(item, Node) for child in Editorial.find(item, tag)]

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs)
        self.stack[-1].children.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for n in range(len(self.stack) - 1, 0, -1):
            if self.stack[n].tag == tag:
                del self.stack[n:]
                break

    def handle_data(self, value):
        self.stack[-1].children.append(value)

    @staticmethod
    def wording(node):
        if node.tag in SKIP:
            return ''
        return ''.join(Editorial.wording(c) if isinstance(c, Node) else c
                       for c in node.children)

    def new_section(self, label):
        self.current = dict(section=label, parts=[], links=[], anchors=[],
                            link_context=[], evidence_attributes=[], resources=[],
                            declared_sources=[], unresolved_declarations=[], _length=0, _space=False)
        self.sections.append(self.current)

    def add_text(self, value):
        self.current['parts'].append(value)
        for token in re.findall(r'\s+|\S+', unicodedata.normalize('NFC', value)):
            if token.isspace():
                self.current['_space'] = True
            else:
                self.current['_length'] += len(token) + bool(self.current['_space'] and self.current['_length'])
                self.current['_space'] = False

    @staticmethod
    def semantic_offset(section):
        return section['_length'] + bool(section['_space'] and section['_length'])

    def walk(self, node):
        if node.tag in SKIP:
            return set()
        if node.tag == 'h2':
            self.new_section(text(self.wording(node)) or 'untitled-section')
        section = self.current
        touched = set()
        if node.tag in BLOCK:
            self.add_text(' ')
        if node.tag == 'a' and node.attrs.get('href'):
            section['links'].append(node.attrs['href'])
            section['link_context'].append(dict(offset=self.semantic_offset(section),
                href=node.attrs['href'], label=text(self.wording(node))))
            touched.add(len(self.sections) - 1)
        # Language, attribution, source declarations and research status affect
        # interpretation. Arbitrary styling and class/data-version values do not.
        attrs = {k: v for k, v in node.attrs.items() if k in ('lang', 'cite', 'alt', 'title', 'aria-label', 'aria-labelledby') or
                 k.startswith(('data-bilara', 'data-source', 'data-status', 'data-evidence'))}
        if attrs:
            attribute_context = dict(offset=self.semantic_offset(section), values=attrs)
            section['evidence_attributes'].append(attribute_context)
            touched.add(len(self.sections) - 1)
            for name, value in attrs.items():
                if name != 'cite' and not name.startswith(('data-bilara', 'data-source', 'data-evidence')):
                    continue
                tokens = re.split(r'[\s,;]+', (value or '').strip())
                for token in tokens:
                    uid = discourse(token)
                    if uid:
                        section['declared_sources'].append(uid)
                    else:
                        section['unresolved_declarations'].append(name)
        if node.tag in ('img', 'source', 'audio', 'video', 'iframe', 'embed', 'image', 'object'):
            urls = [node.attrs[k] for k in ('src', 'poster', 'href', 'xlink:href', 'data') if node.attrs.get(k)]
            if node.attrs.get('srcset'):
                urls.extend(part.strip().split()[0] for part in node.attrs['srcset'].split(',') if part.strip())
            for url in urls:
                try:
                    parsed = urlsplit(url)
                except ValueError:
                    parsed = None
                if parsed and not parsed.scheme and not parsed.netloc:
                    # Local cache-busting parameters do not identify a different
                    # source; the exact file object is checked independently.
                    url = parsed.path + ('#' + parsed.fragment if parsed.fragment else '')
                resource = (dict(kind='embedded', fingerprint=digest(url)) if url.startswith('data:')
                            else dict(kind=node.tag, url=url))
                resource['offset'] = self.semantic_offset(section)
                section['resources'].append(resource)
                touched.add(len(self.sections) - 1)
        if node.tag == 'svg':
            def graphic(item):
                return (dict(tag=item.tag, attrs=item.attrs, children=[graphic(c) for c in item.children
                                                                      if isinstance(c, Node) or text(c)])
                        if isinstance(item, Node) else text(item))
            section['resources'].append(dict(kind='inline-svg', offset=self.semantic_offset(section), fingerprint=digest(graphic(node))))
            touched.add(len(self.sections) - 1)
        for child in node.children:
            if isinstance(child, Node):
                touched.update(self.walk(child))
            else:
                self.add_text(child)
                if child.strip():
                    touched.add(len(self.sections) - 1)
        if node.attrs.get('id'):
            for n in touched or {len(self.sections) - 1}:
                self.sections[n]['anchors'].append(node.attrs['id'])
        if attrs:
            attribute_context['extent'] = (max(0, self.current['_length'] - attribute_context['offset'])
                                           if self.current is section else 'through-section:' + self.current['section'])
        if node.tag in BLOCK:
            self.add_text(' ')
        return touched


class Dependencies:
    def __init__(self, db, reader=None, profiles=None, resource_reader=None):
        self.db = db
        self.head, self.bilara, self.sc = db.execute('SELECT * FROM editions').fetchone()
        self.studies = {s: dict(page=p, review=json.loads(r))
                        for s, p, r in db.execute('SELECT * FROM studies')}
        self.notes = defaultdict(list)
        for study, page, anchor, section, body, links in db.execute(
                'SELECT study,page,anchor,section,body,links FROM notes ORDER BY id'):
            self.notes[study].append(dict(page=page, anchor=anchor, section=section,
                                         text=text(body), links=sorted(set(json.loads(links or '[]')))))
        self.profiles = profiles or {}
        self.custom_reader = reader is not None
        self.reader = reader or (lambda path: git('show', self.head + ':' + path))
        self.resource_reader = resource_reader
        self.pairs = defaultdict(list)
        for study, base, witness, stage, raw in db.execute('SELECT * FROM parallels'):
            row = json.loads(raw)
            # shared_blocks contains HTML line/column locators. Complete page
            # semantics below retain the actual discussion and citation links.
            self.pairs[study, base, witness].append(dict(
                base=base, witness=witness, stage=stage,
                record={k: v for k, v in row.items() if k != 'shared_blocks'}))
        self.sources = defaultdict(list)
        for study, ref, role, linked, forms, original, url in db.execute(
                'SELECT study,ref,role,linked,forms,original,url FROM uses JOIN passages USING(ref) ORDER BY study,ref'):
            self.sources[study].append(dict(ref=ref, role=role, linked=linked,
                forms=json.loads(forms or '[]'), original=original, url=url))

    @lru_cache(maxsize=None)
    def read(self, path):
        parsed = PurePosixPath(path)
        if parsed.is_absolute() or '..' in parsed.parts or not path:
            return None
        try:
            return self.reader(path)
        except (OSError, KeyError, UnicodeError, subprocess.CalledProcessError):
            return None

    @lru_cache(maxsize=None)
    def editorial(self, path):
        raw = self.read(path)
        return Editorial(raw) if raw is not None else None

    @lru_cache(maxsize=None)
    def configured_input(self, path):
        raw = self.read(path)
        if raw is None:
            return dict(path=path, status='unavailable')
        row = dict(path=path, status='pinned')
        try:
            if path.endswith('.py'):
                tree = ast.parse(raw)
                declarations = {}
                for node in tree.body:
                    if isinstance(node, ast.Assign):
                        for target in node.targets:
                            if isinstance(target, ast.Name) and target.id in ('PIN', 'FILES'):
                                try:
                                    declarations[target.id] = ast.literal_eval(node.value)
                                except (ValueError, TypeError):
                                    pass
                # Comments, source positions and documentation-only edits do
                # not change an extractor. Never execute source code to hash it.
                for node in ast.walk(tree):
                    body = getattr(node, 'body', None)
                    if isinstance(body, list) and body and isinstance(body[0], ast.Expr) and isinstance(body[0].value, ast.Constant) and isinstance(body[0].value.value, str):
                        del body[0]
                value = ast.dump(tree, include_attributes=False)
                if declarations:
                    row['declared_sources'] = declarations
                if path == 'scripts/agama_reader.py' and set(declarations) != {'PIN', 'FILES'}:
                    row['status'] = 'unresolved-source-configuration'
            elif path.endswith('.json'):
                value = json.loads(raw)
            else:
                value = [line.rstrip() for line in raw.splitlines() if line.strip() and not line.lstrip().startswith('#')]
        except (SyntaxError, ValueError, TypeError):
            row['status'] = 'unparseable'
            value = raw
        row['fingerprint'] = digest(value)
        return row

    def configured_inputs(self, study, category, wanted):
        definitions = study.startswith('concept/') and category in ('definitions', 'register', 'final-review')
        chinese_pair = category == 'parallel' and any(re.match(r'(?:da|ma|sa|ea)[.-]?\d', uid) for uid in wanted)
        required = DEFINITION_INPUTS if definitions else CBETA_INPUTS if chinese_pair else ()
        if not required:
            return None
        records = [self.configured_input(path) for path in required]
        if definitions:
            slug = study.split('/', 1)[1]
            # Absence means that this optional engine/profile is not configured
            # in the pinned source tree. Its later addition changes the hash.
            for path in ('scripts/corpus-profiles/' + slug + '.json',
                         'scripts/indic_definitions.py', 'scripts/indic-terms.tsv',
                         'scripts/compare_definitions.py'):
                row = self.configured_input(path)
                records.append(dict(row, status='not-configured') if row['status'] == 'unavailable' else row)
        return dict(policy='Pinned source configuration and semantic search/extraction inputs; candidate outputs are not reviews',
                    records=records)

    @lru_cache(maxsize=None)
    def resource(self, page, url):
        try:
            parsed = urlsplit(url)
        except ValueError:
            return dict(url=url, status='unavailable')
        if parsed.scheme or parsed.netloc:
            return dict(url=url, status='unavailable')
        path = posixpath.normpath(parsed.path.lstrip('/') if parsed.path.startswith('/')
                                 else posixpath.join(posixpath.dirname(page), parsed.path))
        if path.startswith('../') or path == '..' or not parsed.path:
            return dict(url=url, status='unavailable')
        if self.resource_reader is not None:
            try:
                blob = self.resource_reader(path)
            except (OSError, KeyError, subprocess.CalledProcessError):
                blob = None
            if blob is not None:
                if not isinstance(blob, str) or not re.fullmatch(r'(?:[a-f0-9]{40}|[a-f0-9]{64})', blob):
                    raise ValueError('Resource reader must return a Git blob object ID or None')
                return dict(path=path, status='pinned', fingerprint=digest(['git-blob', blob]))
        elif self.custom_reader:
            raw = self.read(path)
            if raw is not None:
                return dict(path=path, status='pinned', fingerprint=digest(
                    ['resource', raw.hex() if isinstance(raw, bytes) else raw]))
        else:
            try:
                blob = git('rev-parse', '--verify', self.head + ':' + path).strip()
                return dict(path=path, status='pinned', fingerprint=digest(['git-blob', blob]))
            except subprocess.CalledProcessError:
                pass
        return dict(path=path, status='unavailable')

    def pages(self, study):
        record = self.studies.get(study, {})
        paths = {record.get('page'), *record.get('review', {}).get('pages', [])}
        paths.update(note['page'] for note in self.notes[study])
        if study.startswith('research/'):
            paths.add('research.html')
        return sorted(path.lstrip('/') for path in paths if path)

    def contexts(self, study, wanted):
        sections, missing, reasons = [], [], []
        pages = self.pages(study)
        if not pages:
            missing.append('No source page recorded for ' + study)
        for page in pages:
            editorial = self.editorial(page)
            if editorial is None or not editorial.sections:
                missing.append('Full editorial source unavailable: ' + page)
                continue
            sections.extend(dict(section, page=page) for section in editorial.sections)
            if not editorial.bounded:
                reasons.append('Unresolved editorial section boundaries: ' + page)
        # Notes are incomplete excerpts in the source packets. They can add a
        # conservative guard, but never substitute for the full page above.
        orphaned = []
        for note in self.notes[study]:
            candidates = [s for s in sections if not note['page'] or s['page'] == note['page'].lstrip('/')]
            if note['section']:
                candidates = [s for s in candidates if s['section'] == text(note['section'])]
            elif note['anchor'] and any(note['anchor'] in s['anchors'] for s in candidates):
                candidates = [s for s in candidates if note['anchor'] in s['anchors']]
            matches = [s for s in candidates if note['text'] in s['text'] and
                       set(note['links']) <= set(s['links'])]
            if len(matches) != 1:
                orphaned.append(note)
        if orphaned:
            reasons.append('Indexed notes cannot all be placed in a complete editorial section')
        if not wanted:
            reasons.append('Task has no unambiguous discourse dependency')
        elif not any(wanted.intersection(s['sources']) for s in sections):
            reasons.append('Task sources have no complete linked editorial section')
        # A later objection linking back to a claim is just as relevant as an
        # outgoing reference. Resolve local study links in both directions.
        edges = defaultdict(set)
        for i, section in enumerate(sections):
            for link in section['links']:
                try:
                    url = urlsplit(link)
                except ValueError:
                    continue
                if url.scheme or url.netloc:
                    continue
                page = (posixpath.normpath(url.path.lstrip('/') if url.path.startswith('/')
                        else posixpath.join(posixpath.dirname(section['page']), url.path))
                        if url.path else section['page'])
                if page not in pages or (not url.path and not url.fragment):
                    continue
                targets = [n for n, s in enumerate(sections) if s['page'] == page and
                           (not url.fragment or unquote(url.fragment) in s['anchors'])]
                if not targets or (url.fragment and len(targets) != 1):
                    reasons.append('Unresolved or ambiguous local context link')
                else:
                    for target in targets:
                        edges[i].add(target)
                        edges[target].add(i)
        whole = bool(missing or reasons)
        chosen = set(range(len(sections))) if whole else {
            i for i, s in enumerate(sections) if not s['sources'] or s['unknown_links'] or s['unresolved_declarations']}
        # Keep all unlinked/uncertain context. Follow source overlap and local
        # section links transitively before excluding a separately linked topic.
        expanded = set(wanted)
        while not whole:
            before, previous_sources = set(chosen), set(expanded)
            for i, section in enumerate(sections):
                if i in chosen or expanded.intersection(section['sources']):
                    chosen.add(i)
                    expanded.update(section['sources'])
            for i in list(chosen):
                chosen.update(edges[i])
            if before == chosen and previous_sources == expanded:
                break
        def compact(section):
            result = {k: section[k] for k in ('page', 'section', 'sources', 'fingerprint')}
            resources = [self.resource(section['page'], r['url']) for r in section['resources'] if 'url' in r]
            if resources:
                result['resources'] = resources
                for resource in resources:
                    if resource['status'] != 'pinned':
                        missing.append('Editorial resource unavailable: ' + resource.get('path', resource.get('url', 'unknown')))
            return result
        included = [compact(s) for i, s in enumerate(sections) if i in chosen]
        if missing and not whole:
            whole = True
            chosen = set(range(len(sections)))
            included = [compact(s) for s in sections]
        excluded = [{k: s[k] for k in ('page', 'section', 'sources')}
                    for i, s in enumerate(sections) if i not in chosen]
        return dict(study=study, sections=included, reasons=sorted(set(reasons + missing)),
                    orphaned_notes_hash=digest(orphaned) if orphaned else None,
                    missing=bool(missing), whole=whole), excluded

    def build(self, rank, study, category, action, detail):
        wanted = task_sources(category, detail)
        studies = {study}
        if isinstance(detail, dict) and category.startswith('impact-'):
            studies.update(r['study'] for r in detail.get('sources', []))
        contexts, exclusions = [], []
        for key in sorted(studies):
            context, excluded = self.contexts(key, wanted)
            contexts.append(context)
            exclusions.extend(dict(row, study=key) for row in excluded)
        scope = ('project-fallback' if study == 'project' else
                 'study-fallback' if any(c['whole'] for c in contexts) else 'linked-sections')
        # Broad study tasks use all indexed source material. Narrow tasks retain
        # every indexed passage of each relevant discourse, never one excerpt.
        contextual_sources = wanted | {uid for context in contexts
                                        for section in context['sections'] for uid in section['sources']}
        selected = [dict(row, study=s) for s in sorted(studies) for row in self.sources[s]
                    if scope != 'linked-sections' or discourse(row['ref']) in contextual_sources]
        reviews = {s: {k: v for k, v in self.studies.get(s, {}).get('review', {}).items()
                       if k not in DERIVED_REVIEW} for s in sorted(studies)}
        dependencies = dict(schema_version=SCHEMA_VERSION, scope=scope,
            study=study, task=dict(priority=rank, category=category, action=action,
                                  detail=task_detail(category, detail)),
            editions=dict(bilara=self.bilara, sc_data=self.sc),
            source_uids=sorted(wanted), source_context=dict(
                policy='Edition pins retained; no full-source equivalence inferred from indexed passages',
                indexed_passages=len(selected), fingerprint=digest(selected)),
            editorial=[{k: v for k, v in c.items() if k not in ('missing', 'whole')} for c in contexts],
            study_scope=reviews)
        if study in self.profiles:
            # A packet's raw-markup checksum is a locator/integrity aid. The
            # complete semantic editorial context above guards actual content.
            if self.profiles[study] is None:
                dependencies['missing_evidence_profile'] = study
                dependencies['revision_guard'] = self.head
            else:
                dependencies['evidence_profile'] = {k: v for k, v in self.profiles[study].items()
                                                    if k not in ('card_sha256', 'revision')}
        if category == 'parallel':
            dependencies['pair_records'] = sorted(self.pairs[study, detail['base'], detail['witness']], key=digest)
        configured = self.configured_inputs(study, category, wanted)
        if configured:
            dependencies['configured_inputs'] = configured
            if any(row['status'] not in ('pinned', 'not-configured') for row in configured['records']):
                dependencies['revision_guard'] = self.head
        if study.startswith('concept/'):
            path = 'scripts/concept-definitions/' + study.split('/', 1)[1] + '.json'
            raw = self.read(path)
            if raw is not None:
                profile = json.loads(raw)
                # The review date alone is not a changed corpus or definition.
                dependencies['definition_profile'] = dict(path=path, fingerprint=digest(
                    {k: v for k, v in profile.items() if k != 'reviewed'}))
            elif self.studies.get(study, {}).get('review', {}).get('definitions') not in (None, 'legacy-backlog'):
                dependencies['missing_definition_profile'] = path
                dependencies['revision_guard'] = self.head
        if study == 'project' or any(c['missing'] for c in contexts):
            # Unknown or inaccessible dependencies must not survive an unproved
            # revision change merely because the available excerpts match.
            dependencies['revision_guard'] = self.head
        return dict(dependency_hash=digest(dependencies), dependency_scope=scope,
                    dependencies=dependencies, dependency_exclusions=exclusions)
