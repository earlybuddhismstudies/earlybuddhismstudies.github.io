"""Prepare one existing research task's pinned context; no research or state writes.

Outputs must use a fresh directory outside the checkout. Packet source samples
are locators, never an inferred replacement for the saved next step.
"""
import argparse
from collections import defaultdict
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import stat
import subprocess
import sys
import tempfile
from urllib.parse import quote

import research_work as work
from research_dependencies import Editorial, UID, discourse, task_sources


SCHEMA = 1
MAX_BYTES = 32 * 1024 * 1024
EXACT = re.compile(r'([a-z]+[0-9]+(?:[.-][0-9]+)*):([0-9]+(?:[.-][0-9]+)*)')
PREPARABLE = {'ready', 'paused', 'interrupted', 'in_progress', 'revalidation_required'}
POLICY = ('Mechanical preparation only: no source review, translation, task claim, '
          'research-status change or completeness finding. Read checkpoint.json first. '
          'Packet samples do not determine the saved next step.')
SOURCE_SCOPE = ('Every available indexed segment of the selected Bilara file, in index '
                'order, including headings and abbreviations. This does not reconstruct '
                'lost or unavailable text, expand abbreviations, or certify corpus completeness.')


class ContextError(work.WorkError):
    def __init__(self, outcome, message):
        super().__init__(message)
        self.outcome = outcome


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + '\n').encode('utf-8')


def add_file(files, name, data):
    if len(files) >= 1998 or sum(map(len, files.values())) + len(data) > MAX_BYTES:
        raise ContextError('context_too_large', 'Context exceeds the output limit; no partial source text was exported')
    files[name] = data


def path_at(root, value):
    path = Path(value)
    return work.file_path(path if path.is_absolute() else root / path)


def stamp(path):
    info = path.stat()
    if not stat.S_ISREG(info.st_mode):
        raise ContextError('invalid_input', 'Input is not a regular file: ' + str(path))
    return (info.st_ino, info.st_size, info.st_mtime_ns, info.st_ctime_ns)


def read(path, seen, role, limit=MAX_BYTES):
    try:
        before = stamp(path)
        value = work.read_json(path, limit=limit)
        if stamp(path) != before:
            raise ContextError('changed_input', 'Input changed during reading: ' + str(path))
        seen[path] = before
        return value
    except FileNotFoundError as exc:
        raise ContextError('missing_' + role, str(exc)) from exc


def verify_packet(packet, row, queue):
    expected = {key: row[key] for key in ('id', 'task_key', 'dependency_hash',
                'dependency_scope', 'study', 'category')}
    expected.update({key: queue[key] for key in ('revision', 'bilara', 'sc_data')})
    if not isinstance(packet, dict) or any(packet.get(k) != v for k, v in expected.items()):
        raise ContextError('mixed_packet', 'Packet identity, scope or source pins do not match the selected queue row')
    if not isinstance(packet.get('passages'), list):
        raise ContextError('invalid_packet', 'Packet passages must be a list')


def source_selection(row, packet, checkpoint, requested):
    """Use explicit fields only; never parse the free-text next step."""
    locators = [p.get('ref') for p in packet['passages'] if isinstance(p, dict)]
    search = packet.get('search', {})
    if isinstance(search, dict):
        locators += [p.get('ref') for p in search.get('candidates', []) if isinstance(p, dict)]
    exact = [r for r in locators if isinstance(r, str) and EXACT.fullmatch(r)]
    refs = list(dict.fromkeys(exact))
    defaults = list(dict.fromkeys(r.split(':')[0] for r in refs))
    declared = set(defaults) | task_sources(row['category'], row.get('detail'))
    declared.update(row['dependencies'].get('source_uids', []))
    for context in row['dependencies'].get('editorial', []):
        for section in context.get('sections', []):
            declared.update(section.get('sources', []))
    detail = row.get('detail')
    if row['category'] == 'register' and isinstance(detail, dict):
        declared.update(detail.get('ids', []))
    if checkpoint:
        for name in ('last_verified', 'completion'):
            for ref in (checkpoint.get(name) or {}).get('references', []):
                if uid := discourse(ref):
                    declared.add(uid)
    declared = {uid for uid in declared if isinstance(uid, str) and UID.fullmatch(uid)}
    requested = list(dict.fromkeys(requested))
    if any(not isinstance(uid, str) or not UID.fullmatch(uid) for uid in requested):
        raise ContextError('invalid_selection', 'Use exact discourse IDs for --uid')
    if set(requested) - declared:
        raise ContextError('outside_task_scope', 'Requested UID is not declared by this task, its selected sections or checkpoint references: '
                           + ', '.join(sorted(set(requested) - declared)))
    chosen = requested or defaults
    return dict(basis='explicit-uids' if requested else 'packet-precise-ref-sample',
                requested_uids=requested, candidate_uids=chosen, precise_packet_refs=refs,
                nonexact_locator_count=len(locators) - len(exact), duplicate_ref_count=len(exact) - len(refs),
                declared_uid_count=len(declared), declared_uids=sorted(declared),
                packet_additional_addresses=packet.get('additional_addresses', 0),
                packet_scope=packet.get('scope'), checkpoint_priority_inferred=False,
                task_scope_complete=False, selected_uids=[], omitted_uids=[], unavailable=[])


def planned_selection(root, row, packet, checkpoint, uids, seen, manifest, maximum):
    """Match a manually prepared list without interpreting free-text instructions."""
    default = source_selection(row, packet, checkpoint, uids)
    if uids or not checkpoint or (row['study'], row['category']) != ('concept/sanna', 'register'):
        return default
    path = path_at(root, 'scripts/research-context-selection.json')
    if not path.exists():
        return default
    hint = read(path, seen, 'selection', 4096)
    if (hint['task_key'] != row['task_key'] or
            hint['next_step_digest'] != work.digest(checkpoint['next_step'])):
        manifest['diagnostics'].append('Saved source selection no longer matches the task or next step. '
                                       'Showing packet samples only. Refresh the selection separately.')
        return default
    chosen = hint['uids']
    if (not isinstance(chosen, list) or not 1 <= len(chosen) <= maximum or
            not all(isinstance(uid, str) and UID.fullmatch(uid) for uid in chosen) or
            len(set(chosen)) != len(chosen) or not set(chosen) <= set(default['declared_uids'])):
        manifest['diagnostics'].append('Saved selection invalid, outside scope or above limit. '
                                       'Showing packet samples only.')
        return default
    selected = source_selection(row, packet, checkpoint, chosen)
    selected['basis'] = 'checkpoint-bound-uids'
    return selected


def editorial_context(root, row, files, manifest, seen):
    pages, used = {}, defaultdict(set)
    contexts = row['dependencies'].get('editorial', [])
    if not isinstance(contexts, list):
        raise ContextError('invalid_dependencies', 'Editorial dependency records must be a list')
    for context in contexts:
        for expected in context.get('sections', []):
            relative = work.relative_path(expected['page'], 'editorial page')
            path = path_at(root, relative)
            if path not in pages:
                try:
                    before = stamp(path)
                    if before[1] > MAX_BYTES:
                        raise ContextError('context_too_large', 'Editorial page exceeds the input size limit')
                    pages[path] = Editorial(path.read_text(encoding='utf-8')).sections
                    if stamp(path) != before:
                        raise ContextError('changed_input', 'Editorial page changed during reading')
                    seen[path] = before
                except FileNotFoundError as exc:
                    raise ContextError('missing_editorial', 'Missing editorial page: ' + relative) from exc
            matches = [(n, section) for n, section in enumerate(pages[path])
                       if n not in used[(context['study'], path)] and section['section'] == expected['section']
                       and section['fingerprint'] == expected['fingerprint']
                       and section['sources'] == expected['sources']]
            if not matches:
                raise ContextError('stale_editorial', 'Selected full section no longer matches: ' + relative + ' / ' + expected['section'])
            index, section = matches[0]
            used[(context['study'], path)].add(index)
            name = 'editorial/' + str(len(manifest['editorial']) + 1).zfill(4) + '.json'
            payload = {key: value for key, value in section.items() if not key.startswith('_')}
            payload.update(study=context['study'], page=relative, source_section_index=index,
                           revision=manifest['queue_revision'],
                           extraction='Complete dependency-selected section; NFC and whitespace normalized, not byte-identical HTML')
            add_file(files, name, encoded(payload))
            manifest['editorial'].append(dict(path=name, study=context['study'], page=relative,
                section=section['section'], fingerprint=section['fingerprint'], characters=len(section['text'])))


def source_context(core, queue, selection, files, manifest, seen, maximum):
    try:
        before = stamp(core)
    except FileNotFoundError as exc:
        raise ContextError('missing_core', 'Missing core database: ' + str(core)) from exc
    seen[core] = before
    with sqlite3.connect(core.as_uri() + '?mode=ro', uri=True) as db:
        db.execute('PRAGMA query_only=ON')
        metadata = dict(db.execute('SELECT key,value FROM metadata'))
        if metadata.get('commit') != queue['bilara'] or metadata.get('schema') != '1':
            raise ContextError('mixed_core', 'Core schema or Bilara edition differs from the queue and packet')
        selection['unresolved_packet_refs'] = [ref for ref in selection['precise_packet_refs']
            if not db.execute("SELECT 1 FROM segments WHERE ref=? AND scope='core'", (ref,)).fetchone()]
        grouped = {}
        for uid in selection['candidate_uids']:
            found = db.execute("SELECT DISTINCT file,scope FROM segments WHERE ref>=? AND ref<? ORDER BY file",
                               (uid + ':', uid + ';')).fetchall()
            if not found:
                selection['unavailable'].append(dict(uid=uid, url='https://suttacentral.net/' + uid,
                    reason='No indexed source for this UID; non-Pāli witnesses and unavailable sources remain external'))
                continue
            if len(found) != 1 or found[0][1] != 'core':
                raise ContextError('unsupported_source', 'UID does not resolve to one file in the declared core: ' + uid)
            source_file = work.relative_path(found[0][0], 'indexed source file')
            if source_file not in grouped and len(grouped) >= maximum:
                if selection['requested_uids']:
                    raise ContextError('source_limit_exceeded', 'Explicit selection exceeds --max-sources; choose fewer files')
                selection['omitted_uids'].append(uid)
                continue
            grouped.setdefault(source_file, []).append(uid)
            selection['selected_uids'].append(uid)
        for source_file, chosen in grouped.items():
            count, size = db.execute('SELECT count(*),coalesce(sum(length(CAST(original AS BLOB))),0) FROM segments WHERE file=?',
                                     (source_file,)).fetchone()
            if count > 50000 or size > MAX_BYTES:
                raise ContextError('context_too_large', 'Selected source file exceeds the size or segment limit; no truncation was exported')
            raw = db.execute('SELECT id,ref,original,heading,scope FROM segments WHERE file=? ORDER BY id LIMIT 50001',
                             (source_file,)).fetchall()
            if len(raw) > 50000:
                raise ContextError('context_too_large', 'Selected source file exceeds the segment limit; no truncation was exported')
            segments = []
            for index, ref, original, heading, scope in raw:
                match = EXACT.fullmatch(ref)
                if not match or not isinstance(original, str) or heading not in (0, 1) or scope != 'core':
                    raise ContextError('invalid_core', 'Invalid segment or mixed source scope in ' + source_file)
                uid, point = match.groups()
                segments.append(dict(index_id=index, ref=ref, original=original, heading=bool(heading),
                                     url='https://suttacentral.net/' + uid + '/pli/ms#' + point))
            name = 'sources/' + str(len(manifest['sources']) + 1).zfill(2) + '.json'
            included = sorted({r['ref'].split(':')[0] for r in segments})
            payload = dict(bilara=queue['bilara'], language='pi', file=source_file,
                source_url='https://github.com/suttacentral/bilara-data/blob/' + queue['bilara']
                           + '/root/pli/ms/sutta/' + quote(source_file, safe='/'),
                selected_uids=chosen, included_uids=included, completeness_scope=SOURCE_SCOPE,
                segments=segments)
            add_file(files, name, encoded(payload))
            manifest['sources'].append(dict(path=name, file=source_file, selected_uids=chosen,
                included_uids=included, segments=len(segments), headings=sum(r['heading'] for r in segments),
                bytes=len(files[name]), source_url=payload['source_url']))
        selection['omitted_uid_count'] = len(selection['omitted_uids'])
        selection['unavailable_uid_count'] = len(selection['unavailable'])
        selection['declared_uids_not_selected'] = len(set(selection['declared_uids']) - set(selection['selected_uids']))


def register_preview(files, manifest):
    """Bounded, offline locator table. No classification or publication."""
    from html import escape
    selected = manifest['selected']
    if (selected['study'], selected['category']) != ('concept/sanna', 'register'):
        return
    exact = set(manifest['selection']['precise_packet_refs'])
    groups = {}
    seen = set()
    count = 0
    size = 0
    for source in manifest['sources']:
        for segment in json.loads(files[source['path']])['segments']:
            text = segment['original']
            ref = segment['ref']
            if segment['heading'] or 'saññ' not in text.casefold():
                continue
            if ref in seen:
                raise ContextError('invalid_core', 'Duplicate candidate reference: ' + ref)
            seen.add(ref)
            count += 1
            if count > 500 or len(text) > 4000 or size + len(text) > 150000:
                continue
            size += len(text)
            groups.setdefault(text, []).append(dict(ref=ref, url=segment['url'],
                packet_locator=ref in exact, source=source['path']))
    rows = []
    entries = []
    for original, hits in groups.items():
        key = hashlib.sha256(original.encode()).hexdigest()
        entries.append(dict(sha256=key, original=original, attestations=hits))
        links = ' '.join('<a href="' + escape(hit['url'], quote=True) + '">' +
                         escape(hit['ref']) + '</a>' for hit in hits)
        rows.append('<tr id="g-' + key + '"><td lang="pi">' + escape(original) +
                    '</td><td>' + links + '</td></tr>')
    included = sum(len(hits) for hits in groups.values())
    note = ('Unreviewed candidates in selected source files only. Literal case-insensitive saññ substring, '
            'excluding headings. Identical original segments grouped without normalization. '
            'Check full contexts, meaning, variants and independent witnesses before use. '
            'No coverage or equivalence claim. Displayed ' + str(included) + ' of ' + str(count) + ' hits.')
    preview = dict(scope=note, revision=manifest['queue_revision'], bilara=manifest['bilara'],
                   selected=selected, matched=count, omitted=count-included, groups=entries)
    data = encoded(preview)
    page = ('<!doctype html><html lang="en"><meta charset="utf-8"><title>Saññā candidates</title>'
            '<h1>Saññā · review only</h1><p>' + note +
            '</p><table><thead><tr><th>Exact segment</th><th>Locations</th></tr></thead><tbody>'
            + ''.join(rows) + '</tbody></table></html>').encode()
    if sum(map(len, files.values())) + len(page) + len(data) > MAX_BYTES - 1024*1024:
        manifest['diagnostics'].append('Optional register preview omitted to preserve full source files.')
        return
    add_file(files, 'register-candidates.json', data)
    add_file(files, 'register-preview.html', page)
    manifest['register_preview'] = dict(matched=count, omitted=count-included, groups=len(entries))


def summary(manifest):
    lines = ['# Research context preparation', '', POLICY, '',
             f"Status: `{manifest['status']}`. Outcome: `{manifest['outcome']}`.",
             f"Existing work outcome: `{manifest.get('work_outcome') or 'unavailable'}`.",
             f"Queue revision: `{manifest.get('queue_revision') or 'unavailable'}`.", '']
    selected = manifest.get('selected')
    if selected:
        lines += [f"Selected task: {selected['study']} · {selected['category']} · `{selected['task_key']}`.", '',
                  '**Recorded next step:** ' + manifest['next_step'], '',
                  '1. Read `checkpoint.json` for the recorded next step and its provenance.',
                  '2. Read `packet.json` for the existing question, samples, witness links and edition rechecks.',
                  '3. Open only the selected source and editorial files listed in `manifest.json`.', '']
    if manifest.get('selection'):
        selection = manifest['selection']
        lines += [f"Source selection: `{selection['basis']}`; {len(manifest['sources'])} source files, "
                  f"{selection.get('omitted_uid_count', 0)} omitted selected UIDs, "
                  f"{selection.get('unavailable_uid_count', 0)} unavailable UIDs.",
                  ('The saved selection matches the task and next step. Confirm the current checkpoint and dependencies before use.'
                   if selection['basis'] == 'checkpoint-bound-uids' else
                   'Default packet samples are not the checkpoint priority. Use explicit `--uid` values for a chosen declared source.'), '',
                  SOURCE_SCOPE, '',
                  f"Editorial context: {len(manifest['editorial'])} complete dependency-selected sections. "
                  'NFC and whitespace are normalized; these are not byte-identical HTML copies.', '']
        for source in manifest['sources']:
            lines.append('- [' + ', '.join(source['selected_uids']) + '](' + source['path'] + '): '
                         + str(source['segments']) + ' indexed segments, including '
                         + str(source['headings']) + ' headings; complete available file.')
        lines += ['', 'Full editorial section locations and source-file scope: [manifest.json](manifest.json).', '']
    if 'register_preview' in manifest:
        lines += ['[Unreviewed Saññā locators](register-preview.html) · [exact groups](register-candidates.json). '
                  'Selected files only. Check omitted hits and full sources.', '']
    for issue in manifest['diagnostics']:
        lines.append('- ' + issue)
    lines += ['', 'This preparation does not establish a completed reading, independent witness comparison, '
              'empty research backlog or permission to resume a blocked or reserved task.', '']
    return '\n'.join(lines).encode('utf-8')


def publish(out, files, manifest):
    if out.exists():
        raise work.WorkError('Output already exists; choose a fresh directory to prevent mixed or stale files')
    manifest['files'] = {name: dict(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
                         for name, data in files.items()}
    files = dict(files, **{'manifest.json': encoded(manifest), 'start.md': summary(manifest)})
    if len(files) > 2000 or sum(map(len, files.values())) > MAX_BYTES:
        raise work.WorkError('Output exceeds the bounded size; no partial context was written')
    out.parent.mkdir(parents=True, exist_ok=True)
    work.file_path(out)
    temporary = Path(tempfile.mkdtemp(prefix='.' + out.name + '-', dir=out.parent))
    try:
        for relative, data in files.items():
            target = temporary / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
        if out.exists():
            raise work.WorkError('Output appeared during preparation; refusing to replace it')
        os.rename(temporary, out)
    finally:
        if temporary.exists():
            shutil.rmtree(temporary)


def build(*, repo, out, queue='research-queue/index.json', state='scripts/research-work.json',
          packets='task-packets', core='core.sqlite', study=None, category=None, task_key=None,
          uids=(), max_sources=4, now=None):
    root = work.file_path(repo)
    if work.repository_root(root) != root:
        raise work.WorkError('--repo must name the Git repository root')
    paths = {name: path_at(root, value) for name, value in
             [('queue', queue), ('state', state), ('packets', packets), ('core', core)]}
    out = path_at(root, out)
    if (out == root or root in out.parents or out in root.parents or
            any(out == p or out in p.parents or p in out.parents for p in paths.values())):
        raise work.WorkError('Output must be outside the repository and must not overlap any input')
    if out.exists():
        raise work.WorkError('Output already exists; use a fresh directory')
    if type(max_sources) is not int or not 1 <= max_sources <= 8:
        raise work.WorkError('--max-sources must be between 1 and 8')
    head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=root, text=True).strip()
    manifest = dict(schema_version=SCHEMA, status='invalid', outcome='invalid_input',
        current_revision=head, queue_revision=None, policy=POLICY, diagnostics=[],
        request=dict(study=study, category=category, task_key=task_key, uids=list(uids), max_sources=max_sources),
        selected=None, editorial=[], sources=[], context_prepared=False)
    files, seen = {}, {}
    try:
        q = read(paths['queue'], seen, 'queue', 128 * 1024 * 1024)
        saved = read(paths['state'], seen, 'state')
        report = work.file_report(paths['queue'], paths['state'], current_revision=head, repo=root,
            expected_queue_revision=None, study=study, category=category, task_key=task_key, now=now)
        files['status.json'] = encoded(report)
        manifest.update(work_outcome=report['outcome'], queue_revision=report['queue_revision'])
        if report['diagnostics']:
            raise ContextError(report['outcome'], '; '.join(d['message'] for d in report['diagnostics']))
        selected = report['next']
        manifest.update(status='report_only', outcome=report['outcome'])
        if selected and selected.get('snapshot_id'):
            row = work.validate_queue(q)[selected['task_key']]
            if row['id'] != selected['snapshot_id'] or work.digest(saved) != report['state_digest']:
                raise ContextError('changed_input', 'Queue or state changed between selection and preparation')
            manifest['selected'] = {k: row[k] for k in ('id', 'task_key', 'study', 'category', 'dependency_hash', 'dependency_scope')}
            manifest['next_step'] = selected['next_step']
            manifest['upstream_missing'] = {k: v for k, v in row['dependencies'].items() if k.startswith('missing_')}
            manifest['dependency_context'] = [{k: v for k, v in c.items() if k != 'sections'}
                | {'recorded_sections': len(c.get('sections', []))} for c in row['dependencies'].get('editorial', [])]
            manifest.update(bilara=q['bilara'], sc_data=q['sc_data'])
            packet = read(path_at(paths['packets'], row['packet']), seen, 'packet', 2 * 1024 * 1024)
            verify_packet(packet, row, q)
            files['packet.json'] = encoded(packet)
            checkpoint = work.checkpoint_of(saved['tasks'][row['task_key']]) if row['task_key'] in saved['tasks'] else None
            files['checkpoint.json'] = encoded(dict(current_selection=selected, saved_checkpoint=checkpoint,
                state_revision=report['state_revision'], state_digest=report['state_digest'], policy=work.POLICY))
            if report['outcome'] in PREPARABLE and selected.get('operation') != 'wait':
                if report['outcome'] == 'revalidation_required':
                    manifest['diagnostics'].append('Saved work requires explicit revalidation; preparing current context does not revalidate it.')
                selection = planned_selection(root, row, packet, checkpoint, uids, seen, manifest, max_sources)
                manifest['selection'] = selection
                editorial_context(root, row, files, manifest, seen)
                source_context(paths['core'], q, selection, files, manifest, seen, max_sources)
                reasons = list(dict.fromkeys(reason for c in manifest['dependency_context'] for reason in c.get('reasons', [])))
                manifest['diagnostics'].extend('Upstream scope note: ' + reason for reason in reasons[:4])
                if manifest['upstream_missing']:
                    manifest['diagnostics'].append('Upstream missing dependencies: ' + ', '.join(sorted(manifest['upstream_missing'])))
                if selection['unresolved_packet_refs']:
                    manifest['diagnostics'].append('Packet addresses absent from this core: ' + ', '.join(selection['unresolved_packet_refs']))
                if not manifest['editorial']:
                    manifest['outcome'] = 'upstream_context_unavailable'
                    manifest['diagnostics'].append('The current queue records no available full editorial sections; source availability does not fill that gap.')
                elif manifest['sources']:
                    register_preview(files, manifest)
                    manifest.update(status='prepared', outcome='context_prepared', context_prepared=True)
                    if reasons or manifest['upstream_missing'] or selection['unresolved_packet_refs'] or selection['unavailable']:
                        manifest.update(status='prepared_with_limits', outcome='context_prepared_with_limits')
                else:
                    manifest['outcome'] = 'source_selection_required' if not selection['candidate_uids'] else 'source_unavailable'
                    manifest['diagnostics'].append('Choose an explicit --uid from the full task scope; no available source file was selected.')
        for path, before in seen.items():
            if stamp(path) != before:
                raise ContextError('changed_input', 'Input changed during preparation: ' + str(path))
        work.compatible_revision(q['revision'], head, root)
    except (work.WorkError, OSError, ValueError, TypeError, KeyError, AttributeError, sqlite3.Error) as exc:
        manifest.update(status='invalid', outcome=getattr(exc, 'outcome', 'invalid_input'), context_prepared=False)
        manifest['diagnostics'].append(str(exc))
        manifest['editorial'], manifest['sources'] = [], []
        files = {name: body for name, body in files.items() if name == 'status.json'}
    if 'status.json' not in files:
        files['status.json'] = encoded(dict(outcome=manifest['outcome'], diagnostics=manifest['diagnostics'], next=None))
    publish(out, files, manifest)
    return manifest


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', default='.')
    parser.add_argument('--queue', default='research-queue/index.json')
    parser.add_argument('--state', default='scripts/research-work.json')
    parser.add_argument('--packets', default='task-packets')
    parser.add_argument('--core', default='core.sqlite')
    parser.add_argument('--out', required=True)
    parser.add_argument('--study')
    parser.add_argument('--category')
    parser.add_argument('--task-key')
    parser.add_argument('--uid', action='append', dest='uids', default=[])
    parser.add_argument('--max-sources', type=int, default=4)
    try:
        result = build(**vars(parser.parse_args(argv)))
        print(json.dumps({key: result[key] for key in ('status', 'outcome', 'context_prepared')}, sort_keys=True))
        return 2 if result['status'] == 'invalid' else 0
    except (work.WorkError, OSError, subprocess.CalledProcessError) as exc:
        print('research-context: ' + str(exc), file=sys.stderr)
        return 2


if __name__ == '__main__':
    raise SystemExit(main())
