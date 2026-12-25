#!/usr/bin/env python3
"""Arrange existing Concept Studies from recorded editorial recipes.

This program makes no model or network calls. It moves balanced source spans,
never serializes old study HTML, and records technical preservation separately
from an editor's actual review. Compose mode is additive only. It cannot replace
claims, change research status, or certify source/context/parallel scholarship.
"""
from __future__ import annotations

import argparse
from collections import Counter
from datetime import date
import difflib
from html import escape
from html.parser import HTMLParser
import ipaddress
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tempfile
from urllib.parse import unquote, urlsplit

import page_factory as factory
from page_factory import (ANCHOR, SHA, SLUG, Document, Fragment, canonical,
                          change_digest, checked_path, read_bytes, sha256)
import template_sync
from check_concept_quality import Page


ROOT = Path(__file__).resolve().parents[1]
REQUESTS = '_concept_remodels'
RECEIPTS = 'scripts/concept-remodel/applied.json'
SEARCH_INDEX = 'assets/search-references.json'
PILOT = 'study/anapanasati/index.html'
MAX_PAGE = 16 * 1024 * 1024
MAX_BLOCKS = 300
UI_TITLE = 'Sources and research records'
UI_SUMMARY = 'Original study and research materials'
RESERVED_IDS = {'reader-research', 'reader-research-materials'}
REORGANIZE_CHECKS = {'arrangement', 'preservation', 'citations', 'anchors', 'desktop-mobile'}
COMPOSE_CHECKS = REORGANIZE_CHECKS | {'sources', 'full-context', 'parallel-status'}
VOID = template_sync.VOID_ELEMENTS
INERT = {'template', 'noscript', 'script', 'style'}
CONTROL = {'button', 'input', 'select', 'option', 'optgroup', 'textarea', 'label',
           'form', 'nav', 'summary', 'audio', 'video', 'canvas', 'iframe'}
PROTECTED = CONTROL | {'figure', 'figcaption', 'blockquote', 'q', 'details'}
HEADING = re.compile(r'h[1-6]')
SCOPE = ('Exact-span editorial arrangement of existing indexed Concept Studies. '
         'Recorded review is distinct from technical validation; no automatic '
         'source interpretation, research completion, or visual certification.')


class SourceDocument(Document):
    """Extend the existing position parser with explicit balanced-node ends."""

    def __init__(self, source):
        self.errors = []
        super().__init__(source)
        if '<' in self.rawdata:
            self.errors.append((len(source) - len(self.rawdata), 'Unterminated markup'))
        self.close()
        for index in self.stack:
            self.errors.append((self.nodes[index]['start'], 'Unclosed ' + self.nodes[index]['tag']))
        self.by_id = {}
        for index, node in enumerate(self.nodes):
            node['index'] = index
            node['parent'] = node['ancestors'][-1] if node['ancestors'] else None
            ident = node['attrs'].get('id')
            if ident:
                self.by_id.setdefault(ident, []).append(node)

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        node = self.nodes[-1]
        node['end'] = node['open_end'] if tag in VOID else None
        if len(attrs) != len(dict(attrs)):
            self.errors.append((node['start'], 'Duplicate attributes on ' + tag))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        node = self.nodes[-1]
        if tag not in VOID:
            foreign = tag in {'svg', 'math'} or any(self.nodes[i]['tag'] in {'svg', 'math'}
                                                  for i in node['ancestors'])
            if not foreign:
                self.errors.append((node['start'], 'Non-void self-closing element: ' + tag))
            if self.stack and self.stack[-1] == len(self.nodes) - 1:
                self.stack.pop()
            node['end'] = node['open_end']

    def handle_endtag(self, tag):
        position = self.position()
        indices = [i for i in self.stack if self.nodes[i]['tag'] == tag]
        if not indices:
            self.errors.append((position, 'Unmatched closing ' + tag))
            return
        index = indices[-1]
        if self.stack[-1] != index:
            self.errors.append((position, 'Unbalanced closing ' + tag))
        end = self.source.find('>', position)
        if end < 0:
            self.errors.append((position, 'Unterminated closing ' + tag))
            return
        super().handle_endtag(tag)
        self.nodes[index]['end'] = end + 1

    def unique_id(self, ident):
        found = self.by_id.get(ident, [])
        if len(found) != 1:
            raise ValueError('Expected exactly one existing ID: ' + str(ident))
        return found[0]

    def raw(self, node):
        if node['end'] is None:
            raise ValueError('Unclosed selected node: ' + str(node['attrs'].get('id', node['tag'])))
        return self.source[node['start']:node['end']]

    def children(self, node):
        return [n for n in self.nodes if n['parent'] == node['index']]


class TextTokens(HTMLParser):
    def __init__(self, value):
        super().__init__(convert_charrefs=True)
        self.tokens = Counter()
        self.parts = []
        self.feed(value)
        self.close()

    def handle_data(self, value):
        self.tokens.update(value.split())
        self.parts.append(value)


def visible_text(doc, node):
    if node['close_start'] is None:
        return ''
    return ' '.join(''.join(TextTokens(doc.source[node['open_end']:node['close_start']]).parts).split())


def source_digest(html, path):
    """Only known template resource wiring is excluded from editorial review."""
    return sha256(template_sync.preserved_html(html, path))


def classes(node):
    return set((node['attrs'].get('class') or '').split())


def live(doc, node):
    return node['tag'] not in INERT and not any(doc.nodes[i]['tag'] in INERT
                                               for i in node['ancestors'])


def find_root(doc):
    candidates = []
    for node in doc.nodes:
        if not live(doc, node) or node['parent'] is None:
            continue
        parent = doc.nodes[node['parent']]
        kind = None
        if node['tag'] == 'article' and 'reader-article-source' in classes(parent):
            kind = 'reader-article-source'
        elif 'ts-section' in classes(node) and parent['tag'] == 'main' and 'text-studies-shell' in classes(parent):
            kind = 'preliminary'
        elif node['tag'] == 'article' and 'article-flow' in classes(parent):
            kind = 'static-article'
        if kind:
            candidates.append((node, kind))
    if len(candidates) != 1:
        raise ValueError('Expected one supported content root; found ' + str(len(candidates)) +
                         '. Ambiguous or unsupported page structures need individual editorial work.')
    node, kind = candidates[0]
    if node['close_start'] is None or node['end'] is None:
        raise ValueError('The content root must have explicit balanced closing markup')
    errors = [message for offset, message in doc.errors if node['start'] <= offset < node['end']]
    if errors:
        raise ValueError('Unbalanced content root: ' + '; '.join(errors[:8]))
    return node, kind


def quote_node(node):
    return (node['tag'] in {'blockquote', 'q'} or
            any('source-quote' in cls or cls in {'source-passage', 'source-text', 'pali-quote'}
                for cls in classes(node)))


def inside(root, node):
    return (node['end'] is not None and root['open_end'] <= node['start']
            and node['end'] <= root['close_start'])


def safe_selection(doc, root, node):
    if not inside(root, node) or not live(doc, node):
        raise ValueError('Selected node must be wholly inside the supported content root')
    for index in node['ancestors']:
        ancestor = doc.nodes[index]
        if ancestor['index'] == root['index']:
            continue
        if (ancestor['tag'] in PROTECTED or quote_node(ancestor)
                or ancestor['attrs'].get('id') == 'research-coverage'):
            raise ValueError('Cannot extract source quotation, figure, research-coverage, disclosure, or control internals')
    if node['tag'] in INERT:
        raise ValueError('Cannot extract executable or inert content')


def promote_heading(raw, heading, offset):
    """Change only the two h3 tag names; retain attributes, ID and wording."""
    if heading['tag'] != 'h3' or heading['close_start'] is None:
        raise ValueError('A chapter must begin with a balanced h3')
    start = heading['start'] - offset
    close = heading['close_start'] - offset
    opening = re.match(r'<h3(?=[\s>])', raw[start:], re.I)
    closing = re.match(r'</\s*h3(?=[\s>])', raw[close:], re.I)
    if not opening or not closing:
        raise ValueError('Unsupported heading markup for promotion')
    return template_sync.edit_source(raw, [
        (start + opening.end() - 2, start + opening.end(), 'h2'),
        (close + closing.end() - 2, close + closing.end(), 'h2'),
    ])


def heading_selection(doc, root, block):
    if 'heading_id' in block:
        heading = doc.unique_id(block['heading_id'])
        if 'within' in block:
            container = doc.unique_id(block['within'])
            if container['index'] not in heading['ancestors']:
                raise ValueError('Heading ID is outside the requested container')
    else:
        container = doc.unique_id(block['within'])
        found = [n for n in doc.nodes if n['tag'] == 'h3'
                 and container['index'] in n['ancestors']
                 and visible_text(doc, n) == block['heading_text']]
        if len(found) != 1:
            raise ValueError('Heading text must identify one h3 within ' + block['within'])
        heading = found[0]
    if heading['tag'] != 'h3':
        raise ValueError('Existing chapter heading selectors must identify an h3')
    safe_selection(doc, root, heading)
    if quote_node(heading):
        raise ValueError('A source quotation heading cannot be promoted')
    parent = doc.nodes[heading['parent']]
    siblings = doc.children(parent)
    following = siblings[siblings.index(heading) + 1:]
    boundary = next((n for n in following if HEADING.fullmatch(n['tag']) and int(n['tag'][1]) <= 3), None)
    end = boundary['start'] if boundary else parent['close_start']
    explicit = next((key for key in ('until_id', 'until_heading_text', 'until_summary_text') if key in block), None)
    if explicit:
        if explicit == 'until_id':
            target = doc.unique_id(block[explicit])
            matches = [target] if target in following else []
        elif explicit == 'until_heading_text':
            matches = [n for n in following if HEADING.fullmatch(n['tag']) and visible_text(doc, n) == block[explicit]]
        else:
            matches = []
            for sibling in following:
                summaries = [n for n in doc.children(sibling) if n['tag'] == 'summary'] if sibling['tag'] == 'details' else []
                if len(summaries) == 1 and visible_text(doc, summaries[0]) == block[explicit]:
                    matches.append(sibling)
        if len(matches) != 1:
            raise ValueError('Explicit boundary must identify one following direct sibling: ' + explicit)
        if matches[0]['start'] > end:
            raise ValueError('Explicit boundary cannot cross the next heading of the same or higher rank')
        end = matches[0]['start']
    if end is None or end <= heading['start']:
        raise ValueError('Cannot identify a balanced heading-block boundary')
    selected = [n for n in siblings if heading['start'] <= n['start'] < end]
    if any(n['end'] is None or n['end'] > end for n in selected):
        raise ValueError('Heading block would split an existing node')
    if not explicit and any(n['tag'] == 'details' and heading['start'] <= n['start'] < end
                            for n in doc.nodes):
        raise ValueError('Heading block includes a disclosure; supply an explicit until_id, until_heading_text, or until_summary_text boundary')
    for node in selected:
        safe_selection(doc, root, node)
    return {'start': heading['start'], 'end': end, 'heading': heading,
            'label': block.get('heading_id', block.get('heading_text')),
            'kind': 'heading', 'nodes': len(selected)}


def public_https(value):
    if not isinstance(value, str) or not value.startswith('https://') or not factory.safe_url(value):
        return False
    try:
        parsed = urlsplit(value)
        host = parsed.hostname
        if not host or host == 'localhost' or host.endswith(('.localhost', '.local', '.internal')):
            return False
        try:
            return ipaddress.ip_address(host).is_global
        except ValueError:
            return '.' in host
    except ValueError:
        return False


def validate_keys(value, allowed, label):
    if not isinstance(value, dict):
        raise ValueError(label + ' must be an object')
    unexpected = set(value) - allowed
    if unexpected:
        raise ValueError('Unsupported ' + label + ' fields: ' + ', '.join(sorted(unexpected)))


def anchor(value, label):
    if not isinstance(value, str) or not ANCHOR.fullmatch(value):
        raise ValueError(label + ' needs a valid stable HTML ID')


def request_inputs(root, relative):
    """Validate the recipe and additive fragments without assuming a live pin.

    The pinned normalized source fingerprint participates in the input digest.
    A fresh plan checks it against the actual source before rendering; replay
    instead checks the receipt, so later editorial changes are never overwritten.
    """
    request = factory.load_json(root, relative)
    validate_keys(request, {'schema_version', 'id', 'page', 'source_sha256', 'publication',
                            'mode', 'front', 'back', 'chapters', 'approval'}, 'request')
    if type(request.get('schema_version')) is not int or request['schema_version'] != 1:
        raise ValueError('Request needs schema_version 1')
    ident = request.get('id')
    if not isinstance(ident, str) or not SLUG.fullmatch(ident) or Path(relative).stem != ident:
        raise ValueError('Request ID must be a slug matching its JSON filename')
    page = request.get('page')
    if not isinstance(page, str) or not re.fullmatch(template_sync.PAGE_PATTERN, page):
        raise ValueError('Only existing study/<slug>/index.html pages are supported')
    if page == PILOT:
        raise ValueError('The approved Anapanasati pilot is excluded from automatic remodeling')
    if not isinstance(request.get('source_sha256'), str) or not SHA.fullmatch(request['source_sha256']):
        raise ValueError('source_sha256 must pin the normalized existing source')
    if request.get('publication') not in {'draft', 'ready'}:
        raise ValueError('Publication must be draft or ready')
    if request.get('mode') not in {'reorganize', 'compose'}:
        raise ValueError('Mode must be reorganize or compose')
    for position in ('front', 'back'):
        nodes = request.get(position, [])
        if not isinstance(nodes, list) or len(nodes) > MAX_BLOCKS:
            raise ValueError(position + ' must be a bounded array of whole-node selectors')
        for node in nodes:
            validate_keys(node, {'id'}, position + ' selector')
            anchor(node.get('id'), position + ' selector')
    chapters = request.get('chapters')
    if not isinstance(chapters, list) or not chapters or len(chapters) > 80:
        raise ValueError('Chapters must be a nonempty array of at most 80 entries')
    bodies, fragment_hashes, ids = {}, {}, set()
    block_count = 0
    prefix = f'{REQUESTS}/{Path(relative).stem}/'
    for chapter in chapters:
        validate_keys(chapter, {'id', 'blocks'}, 'chapter')
        anchor(chapter.get('id'), 'Chapter')
        if chapter['id'] in ids or chapter['id'] in RESERVED_IDS:
            raise ValueError('Repeated or reserved new chapter ID: ' + chapter['id'])
        ids.add(chapter['id'])
        blocks = chapter.get('blocks')
        if not isinstance(blocks, list) or not blocks:
            raise ValueError('Every chapter needs at least one existing heading block or safe fragment')
        block_count += len(blocks)
        if block_count > MAX_BLOCKS:
            raise ValueError('Request has too many blocks')
        for block in blocks:
            validate_keys(block, {'heading_id', 'heading_text', 'within', 'until_id',
                                  'until_heading_text', 'until_summary_text', 'fragment'}, 'block')
            selectors = set(block) & {'heading_id', 'heading_text', 'fragment'}
            if len(selectors) != 1:
                raise ValueError('A block needs exactly one heading or fragment selector')
            if 'fragment' in block:
                if set(block) != {'fragment'} or request['mode'] != 'compose':
                    raise ValueError('Only compose mode permits an additive fragment block')
                path = block['fragment']
                if not isinstance(path, str) or not path.startswith(prefix) or not path.endswith('.fragment'):
                    raise ValueError('Fragment must be a request-local .fragment inside ' + prefix)
                data = read_bytes(root, path, factory.MAX_FRAGMENT)
                body = data.decode('utf-8')
                parsed = Fragment(body)
                if parsed.errors:
                    raise ValueError(path + ': ' + '; '.join(parsed.errors))
                if not ''.join(parsed.words).strip():
                    raise ValueError('An additive fragment must contain substantive text')
                bodies[path], fragment_hashes[path] = body, sha256(data)
                continue
            if 'heading_id' in block:
                anchor(block['heading_id'], 'Heading selector')
            elif 'within' not in block:
                raise ValueError('A heading_text selector needs a within container ID')
            if 'within' in block:
                anchor(block['within'], 'Heading container')
            if 'until_id' in block:
                anchor(block['until_id'], 'Boundary selector')
            for key in ('heading_text', 'until_heading_text', 'until_summary_text'):
                if key in block and (not isinstance(block[key], str) or not block[key].strip()
                                     or len(block[key]) > 2000):
                    raise ValueError(key + ' must contain exact nonempty visible text')
            if len(set(block) & {'until_id', 'until_heading_text', 'until_summary_text'}) > 1:
                raise ValueError('A heading block accepts only one explicit boundary')
    recipe = {key: value for key, value in request.items() if key not in {'publication', 'approval'}}
    digest = sha256(canonical({'request': recipe, 'source_sha256': request['source_sha256'],
                               'fragments': fragment_hashes}))
    return request, bodies, digest, fragment_hashes


def readiness_errors(root, request, bodies, digest):
    errors = []
    approval = request.get('approval', {})
    if not isinstance(approval, dict):
        return ['Approval must be an object recording actual completed review']
    if approval.get('input_sha256') != digest:
        errors.append('Missing or stale approval input_sha256; record actual review of these inputs')
    reviewed = approval.get('reviewed')
    try:
        if not isinstance(reviewed, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', reviewed):
            raise ValueError()
        date.fromisoformat(reviewed)
    except ValueError:
        errors.append('Approval needs a YYYY-MM-DD review date')
    reference = approval.get('reference')
    if not public_https(reference):
        try:
            if not isinstance(reference, str) or not factory.safe_url(reference):
                raise ValueError()
            parsed = urlsplit(reference)
            if parsed.scheme or parsed.netloc or parsed.query or not parsed.path:
                raise ValueError()
            path = unquote(parsed.path).lstrip('/')
            if path in {request['page'], RECEIPTS, f'{REQUESTS}/{request["id"]}.json'}:
                raise ValueError()
            if Path(path).suffix not in {'.md', '.json', '.html'}:
                raise ValueError()
            checked_path(root, path, required=True)
        except (ValueError, OSError):
            errors.append('Approval needs a public HTTPS or existing same-repository review-record URL')
    required = COMPOSE_CHECKS if request['mode'] == 'compose' else REORGANIZE_CHECKS
    checks = approval.get('checks')
    if (not isinstance(checks, list) or not all(isinstance(item, str) for item in checks)
            or len(checks) != len(set(checks)) or set(checks) != required):
        errors.append('Record exactly the completed review checks: ' + ', '.join(sorted(required)))
    if request['mode'] == 'compose':
        sources = approval.get('primary_sources')
        if (not isinstance(sources, list) or not sources or not all(public_https(url) for url in sources)
                or len(sources) != len(set(sources))):
            errors.append('Compose approval needs explicit reviewed primary_sources HTTPS URLs')
        else:
            citations = {url for body in bodies.values() for kind, url in Fragment(body).links if kind == 'href'}
            if not set(sources) <= citations:
                errors.append('Every declared primary source must be cited in the additive fragments')
            for path, body in bodies.items():
                cited = {url for kind, url in Fragment(body).links if kind == 'href'}
                if not cited & set(sources):
                    errors.append('Every additive fragment needs a declared primary-source citation: ' + path)
    return errors


def render_request(source, path, request, bodies):
    doc = SourceDocument(source)
    root, kind = find_root(doc)
    duplicates = [ident for ident, count in Counter(doc.ids).items() if count != 1]
    if duplicates:
        raise ValueError('Original IDs must be unique before remodeling: ' + ', '.join(duplicates[:8]))
    collisions = RESERVED_IDS & set(doc.ids)
    if collisions:
        raise ValueError('Existing generated reference IDs collide: ' + ', '.join(sorted(collisions)) +
                         '. This bounded first release does not rewrap an already remodeled root; '
                         'preserve the applied receipt and use individual editorial maintenance.')
    new_ids = {chapter['id'] for chapter in request['chapters']}
    if new_ids & set(doc.ids):
        raise ValueError('Chapter IDs must be new: ' + ', '.join(sorted(new_ids & set(doc.ids))))
    spans, front, back, chapters, fragment_sequence = [], [], [], [], []
    for position, pieces in (('front', front), ('back', back)):
        for selection in request.get(position, []):
            node = doc.unique_id(selection['id'])
            safe_selection(doc, root, node)
            span = {'start': node['start'], 'end': node['end'], 'label': selection['id'],
                    'kind': 'whole-node', 'nodes': 1}
            spans.append(span)
            pieces.append(doc.raw(node))
    for chapter in request['chapters']:
        pieces = []
        for index, block in enumerate(chapter['blocks']):
            if 'fragment' in block:
                body = bodies[block['fragment']]
                parsed = SourceDocument(body)
                if parsed.errors:
                    raise ValueError('Fragment markup is not balanced: ' + block['fragment'])
                if index == 0:
                    children = [n for n in parsed.nodes if n['parent'] is None]
                    if not children or children[0]['tag'] != 'h3' or body[:children[0]['start']].strip():
                        raise ValueError('The leading fragment of a chapter must begin with an h3')
                    body = promote_heading(body, children[0], 0)
                pieces.append(body)
                fragment_sequence.append(bodies[block['fragment']])
            else:
                span = heading_selection(doc, root, block)
                spans.append(span)
                body = source[span['start']:span['end']]
                pieces.append(promote_heading(body, span['heading'], span['start']) if index == 0 else body)
        chapters.append('<section id="' + escape(chapter['id'], quote=True) + '" data-concept-remodel-chapter>\n' +
                        '\n'.join(pieces) + '\n</section>')
    ordered = sorted(spans, key=lambda span: span['start'])
    cursor, remainder = root['open_end'], []
    for span in ordered:
        if span['start'] < cursor or span['end'] > root['close_start']:
            raise ValueError('Selected spans overlap or leave the supported root: ' + span['label'])
        remainder.append(source[cursor:span['start']])
        cursor = span['end']
    remainder.append(source[cursor:root['close_start']])
    remaining = ''.join(remainder)
    reference = ('<section id="reader-research">\n<h2>' + UI_TITLE + '</h2>\n'
                 '<details id="reader-research-materials"><summary>' + UI_SUMMARY + '</summary>\n'
                 + remaining + '\n</details>\n</section>')
    inner = '\n' + '\n'.join(front + chapters + [reference] + back) + '\n'
    output = source[:root['open_end']] + inner + source[root['close_start']:]
    after = SourceDocument(output)
    after_root, after_kind = find_root(after)
    if kind != after_kind or (after_root['tag'], after_root['attrs']) != (root['tag'], root['attrs']):
        raise ValueError('Remodeling changed or made the content root ambiguous')
    extras = Counter(new_ids | RESERVED_IDS)
    for body in fragment_sequence:
        extras.update(Fragment(body).ids)
    expected_ids = Counter(doc.ids) + extras
    if Counter(after.ids) != expected_ids or any(count != 1 for count in expected_ids.values()):
        raise ValueError('Existing IDs must survive exactly once; new chapter/fragment IDs must not collide')
    added_links = Counter(link for body in fragment_sequence for link in Document(body).links)
    if Counter(after.links) != Counter(doc.links) + added_links:
        raise ValueError('Source href/src multiset was not preserved')
    added_text = TextTokens(UI_TITLE + ' ' + UI_SUMMARY).tokens
    for body in fragment_sequence:
        added_text.update(TextTokens(body).tokens)
    if TextTokens(output).tokens != TextTokens(source).tokens + added_text:
        raise ValueError('Existing source text was not preserved')
    protected = [n for n in doc.nodes if quote_node(n) or n['tag'] == 'figure'
                 or n['attrs'].get('id') == 'research-coverage']
    old_material = Counter(doc.raw(n) for n in protected)
    new_material = Counter(after.raw(n) for n in after.nodes if quote_node(n) or n['tag'] == 'figure'
                           or n['attrs'].get('id') == 'research-coverage')
    if old_material - new_material:
        raise ValueError('Source quotations, figures or research-coverage bytes changed')
    original_quality, remodeled_quality = Page(source), Page(output)
    if original_quality.headings != remodeled_quality.headings:
        raise ValueError('Primary research heading order/count changed; keep the original eight-section sequence')
    for section, content in original_quality.content.items():
        if ''.join(content).strip() and not ''.join(remodeled_quality.content[section]).strip():
            raise ValueError('Primary research section became empty: ' + section)
    # A proof of conservation independent of rendered text comparisons: the
    # disjoint selected spans plus every remainder byte reconstruct the old root.
    source_bytes = len(source[root['open_end']:root['close_start']].encode('utf-8'))
    selected_bytes = sum(len(source[s['start']:s['end']].encode('utf-8')) for s in spans)
    remainder_bytes = len(remaining.encode('utf-8'))
    if selected_bytes + remainder_bytes != source_bytes:
        raise ValueError('Source partition failed byte conservation')
    preservation = {
        'source_bytes': source_bytes, 'preserved_source_bytes': selected_bytes + remainder_bytes,
        'selected_bytes': selected_bytes, 'remainder_bytes': remainder_bytes,
        'selected_blocks': len(spans), 'selected_nodes': sum(s['nodes'] for s in spans),
        'chapters': len(chapters), 'added_fragments': len(fragment_sequence),
        'original_ids': len(doc.ids), 'preserved_ids': len(doc.ids),
        'original_links': len(doc.links), 'preserved_links': len(doc.links),
        'source_quotations': sum(quote_node(n) for n in doc.nodes),
        'figures': sum(n['tag'] == 'figure' for n in doc.nodes),
        'research_coverage_records': sum(n['attrs'].get('id') == 'research-coverage' for n in doc.nodes),
        'primary_research_headings_before': original_quality.headings,
        'primary_research_headings_after': remodeled_quality.headings,
        'source_text_preserved': True, 'protected_markup_preserved': True,
        'blocks': [{'kind': span['kind'], 'selector': span['label'],
                    'source_sha256': sha256(source[span['start']:span['end']]),
                    'source_bytes': len(source[span['start']:span['end']].encode('utf-8'))}
                   for span in spans],
    }
    return output, preservation, kind


def load_receipts(root):
    path = checked_path(root, RECEIPTS)
    if not path.exists():
        return {'schema_version': 1, 'requests': {}}
    receipts = factory.load_json(root, RECEIPTS, 8 * 1024 * 1024)
    if (not isinstance(receipts, dict) or receipts.get('schema_version') != 1
            or not isinstance(receipts.get('requests'), dict)):
        raise ValueError('Invalid concept remodel receipt registry')
    for ident, row in receipts['requests'].items():
        if (not isinstance(ident, str) or not SLUG.fullmatch(ident) or not isinstance(row, dict)
                or row.get('request') != f'{REQUESTS}/{ident}.json'
                or not isinstance(row.get('page'), str)
                or not re.fullmatch(template_sync.PAGE_PATTERN, row['page']) or row['page'] == PILOT
                or row.get('mode') not in {'reorganize', 'compose'}
                or not isinstance(row.get('approval'), dict)
                or any(not isinstance(row.get(key), str) or not SHA.fullmatch(row[key])
                       for key in ('input_sha256', 'source_sha256', 'output_sha256', 'output_source_sha256'))):
            raise ValueError('Invalid concept remodel receipt: ' + str(ident))
        checked_path(root, row['page'])
    return receipts


def tracked_page(root, path):
    """A real Git checkout may not adopt an untracked landing page."""
    if factory.repository_revision(root) is None:
        return
    try:
        subprocess.check_output(['git', 'ls-files', '--error-unmatch', '--', path], cwd=root,
                                stderr=subprocess.DEVNULL)
    except (OSError, subprocess.CalledProcessError) as exc:
        raise ValueError('Existing landing page is not tracked; refusing untracked adoption: ' + path) from exc


def fingerprint(root, path):
    target = checked_path(root, path)
    return sha256(target.read_bytes()) if target.exists() else None


def empty_report(root):
    return {'schema_version': 1, 'revision': factory.repository_revision(root), 'scope': SCOPE,
            'applied': False, 'errors': [], 'requests': [], 'changes': [], 'preview_changes': [],
            'changed_paths': [], 'changed_pages': [], 'preview_pages': [], 'input_snapshot': {},
            'summary': {'total': 0, 'draft': 0, 'ready': 0, 'blocked': 0, 'changed': 0,
                        'changed_pages': 0, 'changed_files': 0, 'preserved': 0}}


def plan(root):
    root = Path(root).resolve()
    report, updates, previews = empty_report(root), {}, {}
    directory = root / REQUESTS
    if directory.is_symlink() or (directory.exists() and not directory.is_dir()):
        raise ValueError('Request directory must be a regular directory, not a symlink')
    paths = sorted(directory.glob('*.json')) if directory.exists() else []
    if len(paths) > factory.MAX_REQUESTS:
        raise ValueError('Request batch exceeds ' + str(factory.MAX_REQUESTS))
    report['request_paths'] = [path.relative_to(root).as_posix() for path in paths]
    report['summary']['total'] = len(paths)
    receipts = load_receipts(root)
    report['input_snapshot'][RECEIPTS] = fingerprint(root, RECEIPTS)
    indexed = set()
    if paths:
        for input_path in ('concepts.html', template_sync.RULES_PATH):
            report['input_snapshot'][input_path] = fingerprint(root, input_path)
        rules = template_sync.load_rules(root)
        indexed = set(template_sync.discover_pages(root, rules['templates'][0]))
    pending = set()
    for path in paths:
        relative = path.relative_to(root).as_posix()
        row = {'request': relative, 'id': None, 'page': None, 'mode': None, 'publication': None,
               'status': 'blocked', 'input_sha256': None, 'review_scope': [], 'blockers': [],
               'preservation': {}}
        report['requests'].append(row)
        try:
            report['input_snapshot'][relative] = fingerprint(root, relative)
            request, bodies, digest, fragment_hashes = request_inputs(root, relative)
            row.update(id=request['id'], page=request['page'], mode=request['mode'],
                       publication=request['publication'], input_sha256=digest,
                       source_sha256=request['source_sha256'])
            approval = request.get('approval', {})
            if isinstance(approval, dict):
                checks = approval.get('checks', [])
                row['review_scope'] = checks if isinstance(checks, list) and all(isinstance(c, str) for c in checks) else []
                row['review_reference'] = approval.get('reference')
                row['reviewed'] = approval.get('reviewed')
                reference = approval.get('reference')
                if isinstance(reference, str) and factory.safe_url(reference):
                    reference_url = urlsplit(reference)
                    if not reference_url.scheme and not reference_url.netloc and reference_url.path:
                        reference_path = unquote(reference_url.path).lstrip('/')
                        report['input_snapshot'][reference_path] = fingerprint(root, reference_path)
            row['required_review_checks'] = sorted(COMPOSE_CHECKS if request['mode'] == 'compose' else REORGANIZE_CHECKS)
            report['input_snapshot'].update(fragment_hashes)
            page = request['page']
            if page not in indexed:
                raise ValueError('Target is not an existing indexed Concept Study: ' + page)
            tracked_page(root, page)
            data = read_bytes(root, page, MAX_PAGE)
            source = data.decode('utf-8')
            report['input_snapshot'][page] = sha256(data)
            row['current_source_sha256'] = source_digest(source, page)
            row['before_sha256'] = sha256(data)
            previous = receipts['requests'].get(request['id'])
            if previous is not None:
                if (previous['request'] != relative or previous['page'] != page or previous['mode'] != request['mode']
                        or previous['input_sha256'] != digest or request['publication'] != 'ready'
                        or previous['approval'] != approval):
                    raise ValueError('An applied request changed; preserve its receipt and create a separately reviewed revision with a new request ID')
                row.update(status='preserved', after_sha256=sha256(data),
                           subsequently_edited=sha256(data) != previous['output_sha256'],
                           editorially_edited=row['current_source_sha256'] != previous['output_source_sha256'],
                           preservation=previous.get('preservation', {}))
                report['summary']['preserved'] += 1
                continue
            if page in pending:
                raise ValueError('Two unapplied requests target the same page: ' + page)
            pending.add(page)
            if row['current_source_sha256'] != request['source_sha256']:
                raise ValueError('Stale source_sha256: the editorial source changed after review; rebase and review a new recipe')
            output, preservation, kind = render_request(source, page, request, bodies)
            row.update(preservation=preservation, variant=kind, after_sha256=sha256(output))
            previews[page] = output
            blockers = readiness_errors(root, request, bodies, digest)
            row['blockers'] = blockers
            if request['publication'] == 'draft':
                row['status'] = 'draft'
                report['summary']['draft'] += 1
                continue
            if blockers:
                raise ValueError('; '.join(blockers))
            if request['mode'] == 'compose':
                # Check additions without changing legacy-link policy: source
                # links and anchors already present are protected as a multiset.
                additions = '\n'.join(bodies.values())
                errors = factory.local_link_errors(root, page, additions, {page: output})
                if errors:
                    raise ValueError('Additive fragment links: ' + '; '.join(errors))
            row['status'] = 'ready'
            report['summary']['ready'] += 1
            updates[page] = output
            receipts['requests'][request['id']] = {
                'request': relative, 'page': page, 'mode': request['mode'],
                'input_sha256': digest, 'source_sha256': request['source_sha256'],
                'output_sha256': sha256(output), 'output_source_sha256': source_digest(output, page),
                'applied_from_revision': report['revision'], 'approval': approval,
                'preservation': preservation,
            }
        except (ValueError, TypeError, KeyError, AttributeError, OSError, UnicodeError) as exc:
            row['status'] = 'blocked'
            if not row['blockers']:
                row['blockers'] = [str(exc)]
            report['summary']['blocked'] += 1
            report['errors'].append(relative + ': ' + str(exc))
    if updates and not report['errors']:
        try:
            report['input_snapshot'][SEARCH_INDEX] = fingerprint(root, SEARCH_INDEX)
            report['input_snapshot']['scripts/build-search-references.py'] = fingerprint(root, 'scripts/build-search-references.py')
            checked_path(root, SEARCH_INDEX, required=True)
            updates[SEARCH_INDEX] = factory.source_index(root, updates)
            updates[RECEIPTS] = json.dumps(receipts, ensure_ascii=False, sort_keys=True, indent=2) + '\n'
        except (ValueError, TypeError, KeyError, AttributeError, OSError, UnicodeError) as exc:
            report['errors'].append('Source-search regeneration: ' + str(exc))
    if report['errors']:
        updates = {}
    for path, output in sorted(updates.items()):
        before, after = fingerprint(root, path), sha256(output)
        if before != after:
            report['changes'].append({'path': path, 'before_sha256': before, 'after_sha256': after})
    updates = {change['path']: updates[change['path']] for change in report['changes']}
    for path, output in sorted(previews.items()):
        before, after = fingerprint(root, path), sha256(output)
        if before != after:
            report['preview_changes'].append({'path': path, 'before_sha256': before, 'after_sha256': after})
    report['changed_paths'] = [change['path'] for change in report['changes']]
    report['changed_pages'] = [path for path in report['changed_paths'] if re.fullmatch(template_sync.PAGE_PATTERN, path)]
    report['preview_pages'] = list(sorted(previews))
    report['summary'].update(changed=len(report['changed_pages']), changed_pages=len(report['changed_pages']),
                             changed_files=len(report['changes']))
    report['plan_sha256'] = change_digest(report['changes'])
    report['plan_digest'] = report['plan_sha256']
    return report, updates, previews


def assert_snapshot(root, report):
    if factory.repository_revision(root) != report['revision']:
        raise ValueError('Repository revision changed during planning; no stale plan may be applied')
    directory = root / REQUESTS
    if directory.is_symlink():
        raise ValueError('Request directory became a symlink')
    current = sorted(path.relative_to(root).as_posix() for path in directory.glob('*.json')) if directory.exists() else []
    if current != report['request_paths']:
        raise ValueError('Request batch changed during planning')
    for path, expected in report['input_snapshot'].items():
        if fingerprint(root, path) != expected:
            raise ValueError('Source snapshot changed during planning: ' + path)


def apply_changes(root, report, updates):
    """Keep cooperating local writers from interleaving staged transactions."""
    root = Path(root).resolve()
    try:
        import fcntl
    except ImportError as exc:
        raise ValueError('Safe apply requires an operating system with advisory file locks') from exc
    lock = Path(tempfile.gettempdir()) / ('ebs-concept-remodel-' + sha256(str(root)) + '.lock')
    descriptor = os.open(lock, os.O_CREAT | os.O_RDWR | getattr(os, 'O_NOFOLLOW', 0), 0o600)
    try:
        try:
            fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as exc:
            raise ValueError('Another concept remodel apply is active for this checkout; retry its completed snapshot') from exc
        _apply_changes(root, report, updates)
    finally:
        os.close(descriptor)


def _apply_changes(root, report, updates):
    """Revalidate the whole batch, stage all outputs, then roll back on failure."""
    root = Path(root).resolve()
    if report['errors']:
        raise ValueError('Blocked batches cannot be applied')
    assert_snapshot(root, report)
    fresh, fresh_updates, _ = plan(root)
    if (fresh['errors'] or fresh['changes'] != report['changes'] or fresh_updates != updates
            or fresh['input_snapshot'] != report['input_snapshot']):
        raise ValueError('Plan changed during application; repeat the audited plan')
    allowed = set(report['changed_pages']) | {RECEIPTS, SEARCH_INDEX}
    if set(updates) != set(report['changed_paths']) or not set(updates) <= allowed:
        raise ValueError('Output paths differ from the narrowly allowed plan')
    originals = {}
    for change in report['changes']:
        path = checked_path(root, change['path'])
        original = path.read_bytes() if path.exists() else None
        if (sha256(original) if original is not None else None) != change['before_sha256']:
            raise ValueError('Output changed during planning: ' + change['path'])
        if sha256(updates[change['path']]) != change['after_sha256']:
            raise ValueError('Rendered output differs from plan: ' + change['path'])
        if change['path'] != RECEIPTS and original is None:
            raise ValueError('Remodeling cannot create or adopt a page or source index')
        originals[change['path']] = original
    staged, replaced = {}, []
    try:
        for relative, value in sorted(updates.items()):
            target = checked_path(root, relative)
            target.parent.mkdir(parents=True, exist_ok=True)
            checked_path(root, relative)
            descriptor, temporary = tempfile.mkstemp(prefix='.concept-remodel-', dir=target.parent)
            staged[relative] = Path(temporary)
            with os.fdopen(descriptor, 'wb') as stream:
                stream.write(value.encode('utf-8'))
                stream.flush()
                os.fsync(stream.fileno())
            staged[relative].chmod(target.stat().st_mode & 0o777 if target.exists() else 0o644)
        assert_snapshot(root, report)
        for relative, temporary in staged.items():
            target = checked_path(root, relative)
            if fingerprint(root, relative) != (sha256(originals[relative]) if originals[relative] is not None else None):
                raise ValueError('Output changed immediately before writing: ' + relative)
            os.replace(temporary, target)
            replaced.append(relative)
    except (OSError, ValueError) as exc:
        restore_errors = []
        for relative in reversed(replaced):
            try:
                target = checked_path(root, relative)
                if originals[relative] is None:
                    target.unlink()
                else:
                    descriptor, temporary = tempfile.mkstemp(prefix='.concept-remodel-restore-', dir=target.parent)
                    try:
                        with os.fdopen(descriptor, 'wb') as stream:
                            stream.write(originals[relative])
                        os.replace(temporary, target)
                    finally:
                        Path(temporary).unlink(missing_ok=True)
            except OSError:
                restore_errors.append(relative)
        if restore_errors:
            raise RuntimeError('Write failed; inspect unrestored paths: ' + ', '.join(restore_errors)) from exc
        raise ValueError('Write stopped; original file contents restored: ' + str(exc)) from exc
    finally:
        for temporary in staged.values():
            temporary.unlink(missing_ok=True)
    report['applied'] = bool(updates)
    for row in report['requests']:
        if row['status'] == 'ready' and row['page'] in report['changed_pages']:
            row['status'] = 'applied'


def report_location(root, report_dir):
    original = Path(report_dir).absolute()
    for part in (original, *original.parents):
        if part.is_symlink():
            raise ValueError('Report directory and its parents must not be symlinks')
    output = original.resolve()
    if output == root or output.is_relative_to(root):
        raise ValueError('Reports and previews must be outside the published repository')
    return output


def make_patch(root, updates, previews):
    files = dict(previews)
    files.update(updates)
    patch = []
    for path, output in sorted(files.items()):
        target = checked_path(root, path)
        source = target.read_bytes().decode('utf-8') if target.exists() else ''
        if source != output:
            for line in difflib.unified_diff(source.splitlines(keepends=True), output.splitlines(keepends=True),
                                            fromfile='a/' + path if target.exists() else '/dev/null',
                                            tofile='b/' + path):
                patch.append(line if line.endswith('\n') else line + '\n\\ No newline at end of file\n')
    return ''.join(patch)


def write_report(root, report_dir, report, previews, patch=''):
    output = report_location(root, report_dir)
    output.mkdir(parents=True, exist_ok=True)
    checked_path(output, 'report.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    checked_path(output, 'changes.patch').write_text(patch, encoding='utf-8')
    checked_path(output, 'changed-paths.txt').write_text(''.join(path + '\n' for path in report['changed_paths']), encoding='utf-8')
    summary = report['summary']
    lines = ['# Concept Study remodeling', '', SCOPE, '',
             f"Revision: `{report['revision']}`. Plan SHA-256: `{report['plan_sha256']}`.",
             f"Requests: {summary['total']}; draft: {summary['draft']}; ready: {summary['ready']}; preserved: {summary['preserved']}; blocked: {summary['blocked']}.",
             f"Changed pages: {summary['changed_pages']}; changed files: {summary['changed_files']}. Applied: `{str(report['applied']).lower()}`.", '',
             'Drafts produce only outside-repository previews and diffs. The change digest covers applicable outputs; the patch also shows draft previews.',
             'Review scope lists recorded work only. Hashes and structural tests do not certify scholarship, full context, independent parallel review, or appearance.', '']
    for row in report['requests']:
        lines += [f"## {row['id'] or row['request']}", '',
                  f"Status: `{row['status']}`. Page: `{row['page']}`. Mode: `{row['mode']}`.",
                  f"Input SHA-256: `{row['input_sha256']}`.",
                  'Recorded checks: ' + (', '.join(row['review_scope']) if row['review_scope'] else 'none') + '.']
        if row.get('review_reference'):
            lines.append('Review record: ' + str(row['review_reference']))
        if row.get('subsequently_edited'):
            lines.append('The page was subsequently edited. Its current content is preserved; the previous recipe is not replayed.')
        preserved = row.get('preservation', {})
        if preserved:
            lines.append(f"Preserved source: {preserved['preserved_source_bytes']} bytes; selected blocks: {preserved['selected_blocks']}; "
                         f"IDs: {preserved['preserved_ids']}; href/src values: {preserved['preserved_links']}.")
        if row['blockers']:
            lines += ['', 'Readiness requirements:' if row['status'] == 'draft' else 'Blockers:', '']
            lines += ['- ' + blocker for blocker in row['blockers']]
        lines.append('')
    if report['errors']:
        lines += ['## Errors', ''] + ['- ' + error for error in report['errors']] + ['']
    checked_path(output, 'summary.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    for path, value in previews.items():
        target = checked_path(output, 'previews/' + path)
        target.parent.mkdir(parents=True, exist_ok=True)
        checked_path(output, 'previews/' + path).write_text(value, encoding='utf-8')


def run(root, mode, report_dir, expected_plan_sha256=None):
    root = Path(root).resolve()
    report_location(root, report_dir)
    if mode not in {'plan', 'digest', 'apply', 'verify'}:
        raise ValueError('Unknown remodel mode')
    if expected_plan_sha256 is not None and (not isinstance(expected_plan_sha256, str) or not SHA.fullmatch(expected_plan_sha256)):
        raise ValueError('Expected plan digest must be a full SHA-256')
    report, updates, previews = plan(root)
    patch = make_patch(root, updates, previews)
    if expected_plan_sha256 is not None and report['plan_sha256'] != expected_plan_sha256:
        report['errors'].append('Plan differs from the expected audited digest; no files were written')
    if mode == 'apply' and not report['errors']:
        try:
            apply_changes(root, report, updates)
        except (ValueError, OSError, RuntimeError) as exc:
            report['errors'].append(str(exc))
    elif mode == 'verify':
        try:
            assert_snapshot(root, report)
        except (ValueError, OSError) as exc:
            report['errors'].append(str(exc))
        if report['changes'] or any(row['status'] == 'ready' for row in report['requests']):
            report['errors'].append('Ready remodeling changes remain; idempotence verification failed')
    write_report(root, report_dir, report, previews, patch)
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=('plan', 'digest', 'apply', 'verify'))
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--report-dir', type=Path, required=True)
    parser.add_argument('--expected-plan-sha256')
    args = parser.parse_args(argv)
    try:
        report = run(args.root, args.mode, args.report_dir, args.expected_plan_sha256)
    except (ValueError, TypeError, KeyError, AttributeError, OSError, RuntimeError) as exc:
        parser.exit(2, 'Concept remodel: ' + str(exc) + '\n')
    print(json.dumps({key: report[key] for key in ('revision', 'summary', 'plan_sha256', 'changed_paths', 'errors')}, ensure_ascii=False))
    return 2 if report['errors'] else 0


if __name__ == '__main__':
    raise SystemExit(main())
