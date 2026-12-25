"""Public, resumable work items; never a source review or a study-completion ledger.

Read-only reports consume a versioned research queue. Mutations use local locking,
optimistic state checks and short ownership leases. A shared Git commit with a
checked parent is additionally required for coordination between separate clones.
"""
import argparse
from collections import Counter
from copy import deepcopy
from datetime import datetime, timedelta, timezone
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import secrets
import stat
import subprocess
import sys
import tempfile
from urllib.parse import unquote, urlsplit


SCHEMA = 1
STATUSES = {'ready', 'in_progress', 'paused', 'blocked', 'completed'}
SCOPES = {'linked-sections', 'study-fallback', 'project-fallback'}
OPERATIONS = {'claim', 'renew', 'checkpoint', 'release', 'complete', 'revalidate'}
STATE_ONLY_PATHS = {
    'scripts/research-work.json', 'scripts/community-reviews.json',
    'AGENTS.md', 'project-guide.html', '_maintainers/project-handbook.md',
}
ARTIFACT_DIRECTORIES = {
    'agama-definitions', 'bilara', 'concept-briefs', 'definition-summaries',
    'parallel-library', 'research-database', 'research-impact', 'research-queue',
    'research-work', 'research-work-sanna', 'review-brief', 'sc-data',
    'study-briefs', 'task-packets',
}
ARTIFACT_FILES = {
    'all-registers.json', 'comparison-inventory.json', 'concept-definitions.json',
    'concept-parallels.json', 'concept-passages.json', 'concept-quality.json',
    'concept-quotes.json', 'concept-registers.json', 'concept-sources.json',
    'core.sqlite', 'corpus.sqlite', 'hypothesis-evidence.json', 'parallel-gaps.json',
    'parallel-index.json', 'parallel-priorities.json', 'research-overview.json',
    'research-overview.md', 'research-overview.csv', 'research-status.json', 'source-verification.json',
    'scripts/.research-work.json.lock',
}
SNAPSHOT_FIELDS = {
    'study', 'category', 'action', 'snapshot_id', 'dependency_hash',
    'dependency_scope', 'queue_revision', 'status', 'updated_at', 'next_step',
    'blockers', 'last_verified', 'unreviewed_notes', 'completion',
}
PROVENANCE_FIELDS = {'at', 'snapshot_id', 'dependency_hash', 'queue_revision'}
POLICY = (
    'Work-item status only. This register does not verify research, certify study '
    'completeness, change Research Findings, or close the research queue. '
    'Local leases are not global reservations until committed to shared main '
    'with an expected parent SHA or an ordinary fast-forward push.'
)


class WorkError(ValueError):
    """An invalid input or an explicit prerequisite prevents this operation."""


class Conflict(WorkError):
    """A changed revision, owner or lease prevents a stale write."""


def digest(value):
    # Keep identical to research_impact.digest, without importing corpus modules.
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False,
                                    allow_nan=False).encode()).hexdigest()


def encoded(value):
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2,
                       allow_nan=False) + '\n').encode()


def fields(value, expected, label):
    if not isinstance(value, dict) or set(value) != expected:
        raise WorkError(f'Invalid {label} fields')


def text(value, label, maximum=4000, empty=False):
    if (not isinstance(value, str) or len(value) > maximum or
            (not empty and not value.strip()) or
            any(ord(c) < 32 and c not in '\n\t' for c in value)):
        raise WorkError(f'Invalid {label}')
    return value


def hex_id(value, label='ID', length=64):
    if not isinstance(value, str) or not re.fullmatch('[a-f0-9]{' + str(length) + '}', value):
        raise WorkError(f'Invalid {label}')
    return value


def study_id(value):
    if (not isinstance(value, str) or len(value) > 160 or '..' in value or
            not re.fullmatch(r'[A-Za-z][A-Za-z0-9_-]*(/[A-Za-z0-9][A-Za-z0-9._-]*)?', value)):
        raise WorkError('Invalid study ID')
    return value


def category_id(value):
    if not isinstance(value, str) or not re.fullmatch('[a-z][a-z0-9-]{0,79}', value):
        raise WorkError('Invalid category')
    return value


def owner_id(value):
    if not isinstance(value, str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.:@-]{0,79}', value):
        raise WorkError('Invalid public worker label')
    return value


def timestamp(value):
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', value):
        raise WorkError('Timestamps must be UTC, for example 2026-12-26T09:00:00Z')
    try:
        return datetime.strptime(value, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
    except ValueError as exc:
        raise WorkError('Invalid UTC timestamp') from exc


def utc_now():
    return datetime.now(timezone.utc).replace(microsecond=0)


def stamp(value):
    if not isinstance(value, datetime) or value.tzinfo is None:
        raise WorkError('An aware UTC time is required')
    return value.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def relative_path(value, label='relative path', fragment=False):
    text(value, label, 2048)
    decoded = unquote(value)
    path = decoded.split('#', 1)[0] if fragment else decoded
    if (not path or path.startswith('/') or '\\' in decoded or ':' in path or
            '?' in path or any(p in ('', '.', '..') for p in path.split('/')) or
            any(c.isspace() for c in decoded) or (not fragment and '#' in path)):
        raise WorkError(f'Invalid {label}')
    return value


def reference(value):
    text(value, 'evidence reference', 2048)
    if any(c.isspace() for c in value) or '\\' in value:
        raise WorkError('Use an exact URL, repository path or source address as a reference')
    if value.startswith(('https://', 'http://')):
        parsed = urlsplit(value)
        if (not parsed.hostname or parsed.username or parsed.password or
                '..' in unquote(parsed.path).split('/')):
            raise WorkError('Invalid evidence URL')
    elif re.fullmatch(r'[a-z][a-z0-9.-]*:\d[\w.:-]*', value):
        pass
    else:
        relative_path(value, 'evidence path', fragment=True)
        if '.' not in value.split('#', 1)[0].split('/')[-1]:
            raise WorkError('Evidence paths must identify a file; use a precise source URL otherwise')
    return value


def strings(value, label, maximum=40, item_maximum=4000):
    if not isinstance(value, list) or len(value) > maximum:
        raise WorkError(f'Invalid {label}')
    for item in value:
        text(item, label, item_maximum)
    return value


def references(value, required=False):
    strings(value, 'references', maximum=40, item_maximum=2048)
    if required and not value:
        raise WorkError('At least one exact evidence reference is required')
    for item in value:
        reference(item)
    if len(set(value)) != len(value):
        raise WorkError('Duplicate evidence references')


def file_path(value):
    """Reject traversal and symlinks before reading or writing user-selected files."""
    raw = os.fspath(value)
    if not raw or '\\' in raw or '\x00' in raw or '..' in Path(raw).parts:
        raise WorkError('Invalid file path: parent traversal is not allowed')
    path = Path(raw).absolute()
    for part in (path, *path.parents):
        if part.is_symlink():
            raise WorkError('Symlink file paths are not supported')
    return path


def no_duplicates(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise WorkError('Duplicate JSON object key: ' + key)
        result[key] = value
    return result


def read_json(path, limit=128 * 1024 * 1024):
    path = file_path(path)
    if not path.is_file():
        raise FileNotFoundError(f'Missing JSON file: {path}')
    if path.stat().st_size > limit:
        raise WorkError('JSON input exceeds the bounded file size')
    try:
        return json.loads(path.read_text(encoding='utf-8'), object_pairs_hook=no_duplicates,
                          parse_constant=lambda value: (_ for _ in ()).throw(
                              WorkError('Invalid JSON constant: ' + value)))
    except (UnicodeError, json.JSONDecodeError) as exc:
        raise WorkError(f'Invalid JSON in {path.name}: {exc}') from exc


def initial_state():
    return {'schema_version': SCHEMA, 'revision': 0, 'tasks': {}}


def validate_queue(queue):
    if (not isinstance(queue, dict) or type(queue.get('schema_version')) is not int or
            queue.get('schema_version') != 2 or type(queue.get('dependency_schema_version')) is not int or
            queue.get('dependency_schema_version') != 1):
        raise WorkError('A research queue with schema_version=2 and dependency_schema_version=1 is required')
    for key in ('revision', 'bilara', 'sc_data', 'baseline', 'comparison'):
        text(queue.get(key), 'queue ' + key, 200)
    rows = queue.get('queue')
    if (not isinstance(rows, list) or type(queue.get('total')) is not int or
            queue['total'] != len(rows)):
        raise WorkError('Queue total does not match its rows')
    by_key, ids = {}, set()
    for row in rows:
        if not isinstance(row, dict):
            raise WorkError('Invalid queue row')
        for key in ('id', 'task_key', 'dependency_hash'):
            hex_id(row.get(key), 'queue ' + key)
        study_id(row.get('study'))
        category_id(row.get('category'))
        text(row.get('action'), 'queue action', 4000)
        if type(row.get('priority')) is not int or not 0 <= row['priority'] <= 4:
            raise WorkError('Invalid queue priority')
        if 'round' in row and (type(row['round']) is not int or row['round'] < 1):
            raise WorkError('Invalid queue round')
        if not isinstance(row.get('dependency_scope'), str) or row['dependency_scope'] not in SCOPES:
            raise WorkError('Invalid dependency scope')
        deps = row.get('dependencies')
        if (not isinstance(deps, dict) or type(deps.get('schema_version')) is not int or deps.get('schema_version') != 1 or
                deps.get('editions') != {'bilara': queue['bilara'], 'sc_data': queue['sc_data']} or
                digest(deps) != row['dependency_hash']):
            raise WorkError('Invalid or mismatched task dependencies')
        if row['id'] != digest(['research-queue-snapshot-v2', row['task_key'], row['dependency_hash']]):
            raise WorkError('Queue snapshot does not match its task and dependency hash')
        if row.get('packet') != 'tasks/' + row['id'] + '.json':
            raise WorkError('Invalid task packet path')
        if row.get('page') is not None:
            relative_path(row['page'], 'queue page', fragment=True)
        if 'library' in row:
            relative_path(row['library'], 'parallel library path')
        if row['task_key'] in by_key or row['id'] in ids:
            raise WorkError('Duplicate stable task key or queue snapshot')
        by_key[row['task_key']] = row
        ids.add(row['id'])
    return by_key


def validate_evidence(value, kind):
    if value is None:
        return
    word = 'summary' if kind == 'last_verified' else 'reason'
    fields(value, PROVENANCE_FIELDS | {word, 'references'}, kind)
    text(value[word], kind + ' ' + word, 8000)
    references(value['references'], required=True)
    timestamp(value['at'])
    hex_id(value['snapshot_id'], kind + ' snapshot')
    hex_id(value['dependency_hash'], kind + ' dependency hash')
    text(value['queue_revision'], kind + ' queue revision', 200)


def validate_snapshot(item):
    fields(item, SNAPSHOT_FIELDS, 'work checkpoint')
    study_id(item['study'])
    category_id(item['category'])
    text(item['action'], 'work action', 4000)
    hex_id(item['snapshot_id'], 'work snapshot')
    hex_id(item['dependency_hash'], 'work dependency hash')
    if (not isinstance(item['dependency_scope'], str) or item['dependency_scope'] not in SCOPES or
            not isinstance(item['status'], str) or item['status'] not in STATUSES):
        raise WorkError('Invalid work scope or status')
    text(item['queue_revision'], 'work queue revision', 200)
    at = timestamp(item['updated_at'])
    text(item['next_step'], 'next step', 4000)
    strings(item['blockers'], 'blockers')
    strings(item['unreviewed_notes'], 'unreviewed notes')
    if item['status'] == 'blocked' and not item['blockers']:
        raise WorkError('Blocked work needs an explicit blocker')
    for name in ('last_verified', 'completion'):
        validate_evidence(item[name], name)
        if item[name] and timestamp(item[name]['at']) > at:
            raise WorkError('Evidence cannot be newer than its checkpoint')
    if (item['status'] == 'completed') != (item['completion'] is not None):
        raise WorkError('Completed work needs its own reason and evidence')
    if item['completion']:
        if item['blockers']:
            raise WorkError('Work with unresolved blockers cannot be completed')
        for key in ('snapshot_id', 'dependency_hash', 'queue_revision'):
            if item['completion'][key] != item[key]:
                raise WorkError('Completion evidence belongs to another task snapshot')


def checkpoint_of(item):
    return {key: deepcopy(item[key]) for key in SNAPSHOT_FIELDS}


def validate_task_snapshot(key, item):
    validate_snapshot(item)
    for snapshot in (item, item['last_verified'], item['completion']):
        if snapshot and snapshot['snapshot_id'] != digest([
                'research-queue-snapshot-v2', key, snapshot['dependency_hash']]):
            raise WorkError('A saved snapshot does not match its stable task and dependencies')


def validate_lease(lease, checkpoint):
    if lease is not None:
        fields(lease, {'owner', 'token', 'acquired_at', 'expires_at'}, 'lease')
        owner_id(lease['owner'])
        hex_id(lease['token'], 'lease token', 32)
        acquired, expires = timestamp(lease['acquired_at']), timestamp(lease['expires_at'])
        updated = timestamp(checkpoint['updated_at'])
        if not acquired <= updated < expires <= updated + timedelta(seconds=1800):
            raise WorkError('Invalid ownership lease interval')
    if (checkpoint['status'] == 'in_progress') != (lease is not None):
        raise WorkError('Only in-progress work may have an ownership lease')


def validate_history_transition(previous, event):
    operation, at = event['operation'], timestamp(event['checkpoint']['updated_at'])
    lease = event['lease']
    if lease and lease['owner'] != event['owner']:
        raise WorkError('Event ownership differs from its lease')
    if previous is None:
        if operation != 'claim':
            raise WorkError('A new work history must begin with a claim')
    else:
        earlier = previous['lease']
        active = earlier is not None and timestamp(earlier['expires_at']) > at
        if operation == 'claim':
            if active or previous['checkpoint']['status'] == 'completed':
                raise WorkError('History cannot reclaim active or completed work')
        elif operation == 'revalidate':
            if active and earlier['owner'] != event['owner']:
                raise WorkError('History cannot revalidate another active owner’s work')
        elif not active or earlier['owner'] != event['owner']:
            raise WorkError('History operation lacks an active matching owner')
        if operation != 'revalidate' and any(event['checkpoint'][key] != previous['checkpoint'][key]
                                             for key in ('snapshot_id', 'dependency_hash')):
            raise WorkError('History changed dependencies without explicit revalidation')
        if operation == 'renew' and any(lease[key] != earlier[key] for key in ('owner', 'token', 'acquired_at')):
            raise WorkError('Renewal cannot change lease ownership or token')
        if operation == 'checkpoint' and lease is not None and lease != earlier:
            raise WorkError('A checkpoint cannot silently change its lease')
        if operation in ('claim', 'revalidate') and earlier and lease['token'] == earlier['token']:
            raise WorkError('Reacquisition requires a fresh lease token')
    if operation in ('claim', 'revalidate') and timestamp(lease['acquired_at']) != at:
        raise WorkError('A new lease must begin at its recorded acquisition event')


def validate_state(state):
    fields(state, {'schema_version', 'revision', 'tasks'}, 'work state')
    if (type(state['schema_version']) is not int or state['schema_version'] != SCHEMA or
            type(state['revision']) is not int or state['revision'] < 0 or
            not isinstance(state['tasks'], dict)):
        raise WorkError('Invalid work state schema or revision')
    revisions = set()
    for key, item in state['tasks'].items():
        hex_id(key, 'stable task key')
        fields(item, SNAPSHOT_FIELDS | {'lease', 'history'}, 'work item')
        validate_task_snapshot(key, checkpoint_of(item))
        lease = item['lease']
        validate_lease(lease, item)
        history = item['history']
        if not isinstance(history, list) or not history:
            raise WorkError('A persisted work item needs its checkpoint history')
        previous, previous_time, previous_event = 0, None, None
        for event in history:
            fields(event, {'revision', 'operation', 'owner', 'reason', 'references', 'checkpoint', 'lease'}, 'history event')
            rev = event['revision']
            if (type(rev) is not int or not previous < rev <= state['revision'] or rev in revisions):
                raise WorkError('Invalid or duplicate history revision')
            if not isinstance(event['operation'], str) or event['operation'] not in OPERATIONS:
                raise WorkError('Invalid history operation')
            owner_id(event['owner'])
            text(event['reason'], 'history reason', 8000, empty=True)
            references(event['references'], required=event['operation'] in ('complete', 'revalidate'))
            if event['operation'] in ('complete', 'revalidate') and not event['reason'].strip():
                raise WorkError('Completion and revalidation need an explicit reason')
            validate_task_snapshot(key, event['checkpoint'])
            validate_lease(event['lease'], event['checkpoint'])
            operation, status = event['operation'], event['checkpoint']['status']
            if ((operation in ('claim', 'renew', 'revalidate') and status != 'in_progress') or
                    (operation == 'complete' and status != 'completed') or
                    (operation == 'release' and status not in ('ready', 'paused', 'blocked')) or
                    (operation == 'checkpoint' and status == 'completed')):
                raise WorkError('History operation and checkpoint status disagree')
            validate_history_transition(previous_event, event)
            event_time = timestamp(event['checkpoint']['updated_at'])
            if previous_time is not None and event_time < previous_time:
                raise WorkError('Checkpoint history moves backwards in time')
            if (event['checkpoint']['study'], event['checkpoint']['category']) != (item['study'], item['category']):
                raise WorkError('A stable task cannot change study or category')
            revisions.add(rev)
            previous, previous_time, previous_event = rev, event_time, event
        if history[-1]['checkpoint'] != checkpoint_of(item) or history[-1]['lease'] != lease:
            raise WorkError('Work checkpoint does not match its latest history event')
        if lease and lease['owner'] != history[-1]['owner']:
            raise WorkError('Ownership differs from the latest work event')
    if len(revisions) != state['revision']:
        raise WorkError('Work history must preserve every state revision')
    return state


def short(value, limit=1200):
    return value if len(value) <= limit else value[:limit] + '…'


def evidence_preview(value):
    if value is None:
        return None
    result = deepcopy(value)
    for field in ('summary', 'reason'):
        if field in result:
            result[field] = short(result[field])
    result['reference_count'] = len(value['references'])
    result['references'] = value['references'][:8]
    return result


def lease_active(item, now):
    return item is not None and item['lease'] is not None and timestamp(item['lease']['expires_at']) > now


def current(item, row):
    return (item['snapshot_id'], item['dependency_hash']) == (row['id'], row['dependency_hash'])


def require_lease(item, owner, token, now):
    if not lease_active(item, now):
        raise Conflict('Lease expired or missing; claim the work again before changing its checkpoint')
    if item['lease']['owner'] != owner or item['lease']['token'] != token:
        raise Conflict('Ownership or lease token changed; reload shared state')


def transition(state, queue, operation, *, task_key, owner, snapshot_id,
               dependency_hash, queue_revision, now=None, token=None,
               lease_seconds=900, next_step=None, blockers=None,
               unreviewed_notes=None, verified_summary=None, references_=None,
               reason=None, status=None):
    """Return a new state. Call mutate_file for locked, optimistic persistence."""
    validate_state(state)
    by_key = validate_queue(queue)
    now = timestamp(stamp(now or utc_now()))
    if operation not in OPERATIONS:
        raise WorkError('Unknown work operation')
    hex_id(task_key, 'stable task key')
    owner_id(owner)
    hex_id(snapshot_id, 'expected queue snapshot')
    hex_id(dependency_hash, 'expected dependency hash')
    if token is not None:
        hex_id(token, 'lease token', 32)
    if type(lease_seconds) is not int or not 30 <= lease_seconds <= 1800:
        raise WorkError('Ownership leases must last between 30 and 1800 seconds')
    row = by_key.get(task_key)
    if row is None:
        raise Conflict('Task is absent from the current queue; no silent resume is permitted')
    if (queue_revision, snapshot_id, dependency_hash) != (queue['revision'], row['id'], row['dependency_hash']):
        raise Conflict('Queue revision, snapshot or dependencies changed; reload the queue')
    if queue['comparison'] != 'compared':
        raise WorkError('Restore the queue comparison baseline before recording research work')
    result = deepcopy(state)
    item = result['tasks'].get(task_key)
    if item and now < timestamp(item['updated_at']):
        raise Conflict('Clock precedes the latest checkpoint; do not overwrite newer work')
    if item and (item['study'], item['category']) != (row['study'], row['category']):
        raise Conflict('Stable task identity changed')
    if operation != 'revalidate' and item and not current(item, row):
        raise Conflict('Dependencies or snapshot changed; explicit revalidation with evidence is required')
    refs = [] if references_ is None else list(references_)
    references(refs, required=operation in ('complete', 'revalidate') or verified_summary is not None)
    if reason is not None:
        text(reason, 'reason', 8000)
    if operation in ('complete', 'revalidate'):
        text(reason, 'completion/revalidation reason', 8000)
    if next_step is not None:
        text(next_step, 'next step', 4000)
    if blockers is not None:
        strings(blockers, 'blockers')
    if unreviewed_notes is not None:
        strings(unreviewed_notes, 'unreviewed notes')
    if verified_summary is not None:
        text(verified_summary, 'verified summary', 8000)
    if status is not None and status not in STATUSES - {'completed'}:
        raise WorkError('Invalid checkpoint status; use complete for completion')
    if operation in ('claim', 'renew') and any(v is not None for v in
            (next_step, blockers, unreviewed_notes, verified_summary, references_, reason, status)):
        raise WorkError('Claim and renew only change ownership; use checkpoint for work updates')
    if operation in ('complete', 'revalidate') and next_step is None:
        raise WorkError('Completion and revalidation require a concrete next step')
    if operation == 'claim':
        if token is not None:
            raise WorkError('Claim creates a new lease; do not supply an earlier token')
        if lease_active(item, now):
            raise Conflict('Task already has an active lease; only its owner and token can renew it')
        if item and item['status'] == 'completed':
            raise Conflict('This work item is completed; explicitly revalidate it before reopening')
        if item is None:
            item = dict(study=row['study'], category=row['category'], action=row['action'],
                        snapshot_id=row['id'], dependency_hash=row['dependency_hash'],
                        dependency_scope=row['dependency_scope'], queue_revision=queue['revision'],
                        status='ready', updated_at=stamp(now), next_step=row['action'],
                        blockers=[], last_verified=None, unreviewed_notes=[], completion=None,
                        lease=None, history=[])
            result['tasks'][task_key] = item
    elif operation == 'revalidate':
        if item is None:
            raise WorkError('Claim new work before recording its first checkpoint')
        if lease_active(item, now):
            require_lease(item, owner, token, now)
        elif token is not None:
            raise Conflict('An expired lease token cannot authorize revalidation; reload and acquire a new lease')
    else:
        if item is None:
            raise Conflict('Claim this work before changing its checkpoint')
        require_lease(item, owner, token, now)
    if operation in ('claim', 'revalidate'):
        item['lease'] = dict(owner=owner, token=secrets.token_hex(16), acquired_at=stamp(now),
                             expires_at=stamp(now + timedelta(seconds=lease_seconds)))
        item['status'] = 'in_progress'
        item['completion'] = None
    elif operation == 'renew':
        item['lease']['expires_at'] = stamp(now + timedelta(seconds=lease_seconds))
    elif operation == 'release':
        item['status'] = status or 'paused'
        if item['status'] == 'in_progress':
            raise WorkError('Release must leave work ready, paused or blocked')
        item['lease'] = None
    elif operation == 'checkpoint':
        item['status'] = status or 'in_progress'
        if item['status'] != 'in_progress':
            item['lease'] = None
    elif operation == 'complete':
        if status is not None:
            raise WorkError('Complete sets only the work-item status to completed')
        item['status'], item['lease'] = 'completed', None
        item['completion'] = dict(reason=reason, references=refs, at=stamp(now),
                                  snapshot_id=row['id'], dependency_hash=row['dependency_hash'],
                                  queue_revision=queue['revision'])
    if operation == 'revalidate' and status is not None:
        raise WorkError('Revalidation acquires an in-progress lease')
    if next_step is not None:
        item['next_step'] = next_step
    if blockers is not None:
        item['blockers'] = list(blockers)
    if unreviewed_notes is not None:
        item['unreviewed_notes'] = list(unreviewed_notes)
    if verified_summary is not None:
        item['last_verified'] = dict(summary=verified_summary, references=refs, at=stamp(now),
                                     snapshot_id=row['id'], dependency_hash=row['dependency_hash'],
                                     queue_revision=queue['revision'])
    if references_ and operation not in ('complete', 'revalidate') and verified_summary is None:
        raise WorkError('References need a verified summary; unreviewed observations belong in unreviewed_notes')
    item.update(snapshot_id=row['id'], dependency_hash=row['dependency_hash'],
                dependency_scope=row['dependency_scope'], queue_revision=queue['revision'],
                action=row['action'], updated_at=stamp(now))
    result['revision'] += 1
    item['history'].append(dict(revision=result['revision'], operation=operation, owner=owner,
                               reason=reason or '', references=refs, checkpoint=checkpoint_of(item),
                               lease=deepcopy(item['lease'])))
    validate_state(result)
    return result


def atomic_write(path, data):
    path = file_path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    mode = stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644
    fd, temporary = tempfile.mkstemp(prefix='.' + path.name + '.', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            stream.write(data)
            stream.flush()
            os.fchmod(stream.fileno(), mode)
            os.fsync(stream.fileno())
        os.replace(temporary, path)
        directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(directory)
        finally:
            os.close(directory)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def repository_root(repo=None):
    candidate = file_path(repo or Path.cwd())
    try:
        value = subprocess.check_output(['git', 'rev-parse', '--show-toplevel'], cwd=candidate,
                                        stderr=subprocess.PIPE).decode().strip()
        return file_path(value)
    except (OSError, subprocess.CalledProcessError) as exc:
        raise WorkError('A local Git checkout is required for shared-state validation') from exc


def compatible_revision(queue_revision, current_revision, repo=None):
    """Prove that a queue remains usable across committed state-only changes.

    This verifies the supplied local Git history, not whether a remote branch has
    advanced. Callers must fetch/read shared main before acquiring a global lease.
    """
    for revision in (queue_revision, current_revision):
        if not isinstance(revision, str) or not re.fullmatch(r'[a-f0-9]{40}|[a-f0-9]{64}', revision):
            raise WorkError('Current-revision checks require full Git commit IDs')
    root = repository_root(repo)
    def git(*args):
        try:
            return subprocess.check_output(['git', *args], cwd=root, stderr=subprocess.PIPE).decode()
        except (OSError, subprocess.CalledProcessError) as exc:
            raise WorkError('Cannot prove queue ancestry and changed paths in the selected Git repository') from exc
    for revision in (queue_revision, current_revision):
        if git('rev-parse', '--verify', revision + '^{commit}').strip() != revision:
            raise WorkError('A current-revision input is not the expected complete commit ID')
    if git('rev-parse', 'HEAD').strip() != current_revision:
        raise Conflict('Current-revision checks require the selected checkout at the supplied current commit')
    git('merge-base', '--is-ancestor', queue_revision, current_revision)
    changed = set(filter(None, git('diff', '--name-only', '-z', queue_revision, current_revision, '--').split('\0')))
    staged = set(filter(None, git('diff', '--name-only', '-z', '--cached', 'HEAD', '--').split('\0')))
    unstaged = set(filter(None, git('diff', '--name-only', '-z', '--').split('\0')))
    local = staged | unstaged
    raw_untracked = git('ls-files', '--others', '--directory', '--no-empty-directory', '-z')
    if len(raw_untracked) > 1024 * 1024:
        raise Conflict('Untracked inventory exceeds the bounded review size; put generated artifacts outside the checkout')
    untracked = set(filter(None, raw_untracked.split('\0')))
    def artifact(path):
        return (path in STATE_ONLY_PATHS or path in ARTIFACT_FILES or
                path.startswith('scripts/__pycache__/') or path.split('/')[0] in ARTIFACT_DIRECTORIES)
    unknown = {path for path in untracked if not artifact(path)}
    prohibited = sorted(((changed | local) - STATE_ONLY_PATHS) | unknown)
    if prohibited:
        raise Conflict('Queue is stale: source or unrecognized paths changed: ' + ', '.join(prohibited[:12]))
    return dict(queue_revision=queue_revision, current_revision=current_revision,
                allowed_changes=sorted(changed), local_state_changes=sorted(local),
                untracked_artifacts=sorted(untracked),
                instructions_to_reread=sorted((changed | local) & {'AGENTS.md', '_maintainers/project-handbook.md'}))


def committed_state(current_revision, repo=None):
    root = repository_root(repo)
    path = 'scripts/research-work.json'
    try:
        present = subprocess.check_output(['git', 'ls-tree', '--name-only', current_revision, '--', path],
                                          cwd=root, stderr=subprocess.PIPE).decode().strip()
        if not present:
            return initial_state()
        raw = subprocess.check_output(['git', 'show', current_revision + ':' + path],
                                      cwd=root, stderr=subprocess.PIPE)
        if len(raw) > 32 * 1024 * 1024:
            raise WorkError('Committed work state exceeds the bounded file size')
        value = json.loads(raw, object_pairs_hook=no_duplicates)
        return validate_state(value)
    except (OSError, subprocess.CalledProcessError, UnicodeError, json.JSONDecodeError) as exc:
        raise WorkError('Cannot read the committed shared work state at the supplied current revision') from exc


def require_committed_prefix(state, committed):
    """Prevent a stale local copy from overwriting a newer shared checkpoint."""
    validate_state(state)
    validate_state(committed)
    if state['revision'] < committed['revision']:
        raise Conflict('Local state predates committed shared work; reload it before claiming')
    if state['revision'] == committed['revision']:
        if digest(state) != digest(committed):
            raise Conflict('Local state diverges from committed shared work at the same revision')
        return
    for key, earlier in committed['tasks'].items():
        local = state['tasks'].get(key)
        length = len(earlier['history'])
        if local is None or local['history'][:length] != earlier['history']:
            raise Conflict('Local state must preserve the committed history, owner and lease before appending work')
        if len(local['history']) == length and local != earlier:
            raise Conflict('Local state changed a committed checkpoint without an appended event')


def mutate_file(queue_path, state_path, *, expected_revision, expected_digest,
                current_revision=None, repo=None, **kwargs):
    if type(expected_revision) is not int or expected_revision < 0:
        raise WorkError('Expected state revision must be a nonnegative integer')
    hex_id(expected_digest, 'expected state digest')
    state_path, queue_path = file_path(state_path), file_path(queue_path)
    if state_path == queue_path:
        raise WorkError('Queue and state must be separate files')
    lock_path = state_path.with_name('.' + state_path.name + '.lock')
    file_path(lock_path)
    fd = os.open(lock_path, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as exc:
            raise Conflict('Another local update holds the work-state lock; reload and retry') from exc
        state = read_json(state_path, limit=32 * 1024 * 1024)
        validate_state(state)
        if (state['revision'], digest(state)) != (expected_revision, expected_digest):
            raise Conflict('State revision or digest changed; reload shared state before retrying')
        queue = read_json(queue_path)
        base_state = None
        if current_revision is not None:
            compatible_revision(queue.get('revision'), current_revision, repo)
            base_state = committed_state(current_revision, repo)
            require_committed_prefix(state, base_state)
        result = transition(state, queue, **kwargs)
        atomic_write(state_path, encoded(result))
        key = kwargs['task_key']
        return dict(state_revision=result['revision'], state_digest=digest(result), task_key=key,
                    status=result['tasks'][key]['status'], lease=result['tasks'][key]['lease'],
                    shared_parent=current_revision,
                    committed_state_revision=base_state['revision'] if base_state is not None else None,
                    requires_shared_commit=True,
                    policy=POLICY)
    finally:
        os.close(fd)


def matches(study, category, key, *, wanted_study=None, wanted_category=None, wanted_key=None):
    return ((wanted_study is None or study == wanted_study) and
            (wanted_category is None or category == wanted_category) and
            (wanted_key is None or key == wanted_key))


def describe(row, item, now, owner=None):
    key = row['task_key']
    out = {k: row[k] for k in ('task_key', 'study', 'category', 'priority', 'action', 'packet')}
    out.update(snapshot_id=row['id'], dependency_hash=row['dependency_hash'],
               dependency_scope=row['dependency_scope'], recorded_status=item['status'] if item else None,
               queue_match='current' if item and current(item, row) else 'changed' if item else 'new',
               lease=None, last_verified=None, last_verified_current=False, blockers=[], unreviewed_notes=[],
               next_step=item['next_step'] if item else row['action'])
    if item:
        out.update(last_verified=evidence_preview(item['last_verified']),
                   blockers=[short(value, 600) for value in item['blockers'][:6]],
                   unreviewed_notes=[short(value, 600) for value in item['unreviewed_notes'][:6]],
                   full_checkpoint_pointer='/tasks/' + key,
                   blocker_count=len(item['blockers']), unreviewed_note_count=len(item['unreviewed_notes']))
        if item['last_verified']:
            out['last_verified_current'] = (item['last_verified']['snapshot_id'], item['last_verified']['dependency_hash']) == (row['id'], row['dependency_hash'])
        if item['lease']:
            out['lease'] = {k: item['lease'][k] for k in ('owner', 'acquired_at', 'expires_at')}
            out['lease']['active'] = lease_active(item, now)
    if item and not current(item, row):
        out.update(effective_status='revalidation_required', operation='revalidate',
                   instruction='Read the changed dependencies. Record a revalidation reason and exact references before resuming.')
        if lease_active(item, now) and item['lease']['owner'] != owner:
            out.update(operation='wait', instruction='Changed dependencies require revalidation by the active owner; wait for release or lease expiry before taking over.')
    elif lease_active(item, now):
        if item['lease']['owner'] == owner:
            out.update(effective_status='in_progress', operation='checkpoint',
                       instruction='Resume from the saved next step using the active owner and lease token.')
        else:
            out.update(effective_status='owned_elsewhere', operation='wait',
                       instruction='Read shared main again after the owner releases the work or the lease expires.')
    elif item and item['status'] == 'completed':
        out.update(effective_status='completed_work_item_still_queued', operation='review-queue',
                   instruction='Review the queue disposition separately with evidence; work completion did not close this queue row.',
                   completion=evidence_preview(item['completion']))
    elif item and item['status'] == 'blocked':
        out.update(effective_status='blocked', operation='resolve-blocker',
                   instruction='Resolve the recorded blocker, then claim and checkpoint the task explicitly.')
    else:
        expired = bool(item and item['lease'])
        out.update(effective_status='interrupted' if expired else item['status'] if item else 'ready',
                   operation='claim', instruction='Claim a new lease, then continue from the preserved checkpoint.' if item else
                   'Read the task packet and existing published checkpoint, claim a lease and record the actual starting point.')
    return out


def report(queue, state, *, expected_queue_revision, study=None, category=None,
           task_key=None, owner=None, now=None):
    now = timestamp(stamp(now or utc_now()))
    if study is not None:
        study_id(study)
    if category is not None:
        category_id(category)
    if task_key is not None:
        hex_id(task_key, 'requested task key')
    if owner is not None:
        owner_id(owner)
    result = dict(schema_version=SCHEMA, as_of=stamp(now), policy=POLICY,
                  request=dict(study=study, category=category, task_key=task_key, owner=owner),
                  expected_queue_revision=expected_queue_revision, queue_revision=None,
                  state_revision=None, state_digest=None, outcome=None, diagnostics=[],
                  metrics={}, attention=[], next=None)
    for name, value, validator in [('queue', queue, validate_queue), ('state', state, validate_state)]:
        try:
            if value is None:
                raise FileNotFoundError('Input was not provided')
            validator(value)
        except (WorkError, FileNotFoundError, TypeError, KeyError) as exc:
            result['diagnostics'].append(dict(input=name, status='missing' if value is None else 'invalid', message=str(exc)))
    if result['diagnostics']:
        first = result['diagnostics'][0]
        result['outcome'] = first['status'] + '_' + first['input']
        return result
    result.update(queue_revision=queue['revision'], state_revision=state['revision'], state_digest=digest(state))
    if not expected_queue_revision:
        result['outcome'] = 'unconfirmed_queue'
        result['diagnostics'] = [dict(input='queue', status='unconfirmed', message='Supply or resolve the intended repository revision before interpreting the queue.')]
        return result
    if queue['revision'] != expected_queue_revision:
        result['outcome'] = 'stale_queue'
        result['diagnostics'] = [dict(input='queue', status='stale', message='The queue revision does not match the intended repository revision.')]
        return result
    if queue['comparison'] != 'compared':
        result['outcome'] = 'queue_comparison_required'
        result['diagnostics'] = [dict(input='queue', status=queue['comparison'], message='Restore the cumulative comparison baseline; this is not an empty queue.')]
        return result
    filters = dict(wanted_study=study, wanted_category=category, wanted_key=task_key)
    rows = [r for r in queue['queue'] if matches(r['study'], r['category'], r['task_key'], **filters)]
    stored = {k: v for k, v in state['tasks'].items() if matches(v['study'], v['category'], k, **filters)}
    descriptors = [describe(row, state['tasks'].get(row['task_key']), now, owner) for row in rows]
    by_key = {r['task_key']: r for r in queue['queue']}
    orphans = [dict(task_key=k, study=v['study'], category=v['category'], recorded_status=v['status'],
                    effective_status='missing_from_queue', operation='locate-task', next_step=v['next_step'],
                    last_verified=evidence_preview(v['last_verified']),
                    blockers=[short(value, 600) for value in v['blockers'][:6]],
                    unreviewed_notes=[short(value, 600) for value in v['unreviewed_notes'][:6]],
                    full_checkpoint_pointer='/tasks/' + k, blocker_count=len(v['blockers']),
                    unreviewed_note_count=len(v['unreviewed_notes']),
                    instruction='Find the correct current queue and inspect the saved work. A missing row does not complete this task.')
               for k, v in sorted(stored.items()) if k not in by_key]
    counts = Counter(d['effective_status'] for d in descriptors)
    result['metrics'] = dict(queue_rows=len(queue['queue']), matching_rows=len(rows),
                             state_items=len(state['tasks']), matching_state_items=len(stored),
                             missing_from_queue=len(orphans), statuses=dict(sorted(counts.items())),
                             completed_items_still_queued=counts['completed_work_item_still_queued'],
                             stale_items=counts['revalidation_required'],
                             active_leases=sum(lease_active(v, now) for v in stored.values()),
                             expired_leases=sum(bool(v['lease']) and not lease_active(v, now) for v in stored.values()))
    def selection_order(pair):
        index, item = pair
        unavailable = item['effective_status'] in ('owned_elsewhere', 'blocked', 'completed_work_item_still_queued')
        owned_stale = item['effective_status'] == 'revalidation_required' and item['lease'] and item['lease']['active'] and item['lease']['owner'] != owner
        resume = 0 if item['effective_status'] == 'in_progress' else 1 if item['recorded_status'] else 2
        return (bool(unavailable or owned_stale), item['priority'], resume, index)
    if descriptors:
        selected = min(enumerate(descriptors), key=selection_order)[1]
        result['next'] = dict(selected, queue_revision=queue['revision'],
                              state_revision=state['revision'], state_digest=digest(state), work_item_only=True)
        result['outcome'] = selected['effective_status']
    elif orphans:
        result['next'] = dict(orphans[0], queue_revision=queue['revision'],
                              state_revision=state['revision'], state_digest=digest(state), work_item_only=True)
        result['outcome'] = 'missing_from_queue'
    else:
        result['outcome'] = 'no_matching_queue_items' if any((study, category, task_key)) else 'no_queue_items'
    result['attention'] = [dict(task_key=d['task_key'], study=d['study'], category=d['category'],
                               status=d['effective_status'], next_step=short(d['next_step'], 240))
                           for d in descriptors + orphans
                           if d['effective_status'] in ('revalidation_required', 'owned_elsewhere', 'blocked',
                                                       'completed_work_item_still_queued', 'missing_from_queue')][:12]
    result['metrics']['next_packet_bytes'] = len(encoded(result['next']))
    return result


def markdown(data):
    lines = ['# Research work continuation', '', POLICY, '',
             f"Outcome: `{data['outcome']}`. Queue revision: `{data['queue_revision'] or 'unavailable'}`.",
             f"State revision: `{data['state_revision']}`. State digest: `{data['state_digest'] or 'unavailable'}`.", '']
    request = ', '.join(f'{key}={value}' for key, value in data['request'].items() if value is not None)
    lines += ['Requested scope: ' + (request or 'general queue') + '. No topic/category fallback.', '']
    compatibility = data.get('revision_compatibility')
    if compatibility and compatibility.get('local_state_events_ahead'):
        lines += [f"Local state has {compatibility['local_state_events_ahead']} events beyond the inspected commit. "
                  'Publish with its expected parent before treating a claim as shared.', '']
    for issue in data['diagnostics']:
        lines += [f"- {issue['input']}: {issue['message']}"]
    if data['metrics']:
        m = data['metrics']
        lines += [f"Observed: {m['queue_rows']} queue rows; {m['matching_rows']} matching rows; "
                  f"{m['matching_state_items']} matching saved work items; {m['next_packet_bytes']} bytes in next.json.", '']
        if m['stale_items'] or m['missing_from_queue'] or m['completed_items_still_queued']:
            lines += [f"Attention: {m['stale_items']} changed dependencies; {m['missing_from_queue']} saved items absent from this queue; "
                      f"{m['completed_items_still_queued']} completed work items still in the queue.", '']
    selected = data['next']
    if selected:
        lines += ['## Next work item', '', f"{selected['study']} · {selected['category']} · `{selected['task_key']}`", '',
                  f"Status: {selected['effective_status']}. Operation: `{selected['operation']}`.",
                  selected['instruction'], '', '**Next step:** ' + selected['next_step'], '']
        if selected.get('packet'):
            lines += ['Task packet in the matching task-packets artifact: `' + selected['packet'] + '`.', '']
        verified = selected.get('last_verified')
        if verified:
            lines += ['### Last recorded verified work', '', verified['summary'], '',
                      'Recorded references: ' + ', '.join(verified['references']) + '.',
                      'This is a contributor checkpoint, not a fresh verification by this report.', '']
            if not selected.get('last_verified_current'):
                lines += ['This verification belongs to an earlier snapshot; examine its provenance before reuse.', '']
        if selected.get('blockers'):
            lines += ['### Blockers', ''] + ['- ' + value for value in selected['blockers']] + ['']
        if selected.get('unreviewed_notes'):
            lines += ['### Unreviewed working observations', ''] + ['- ' + value for value in selected['unreviewed_notes']] + ['']
    else:
        lines += ['No task was selected. Missing, invalid, stale or unmatched inputs do not establish research completeness.', '']
    return '\n'.join(lines) + '\n'


def intended_revision(repo=None):
    if os.environ.get('GITHUB_SHA'):
        return os.environ['GITHUB_SHA']
    try:
        return subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=file_path(repo or Path.cwd()),
                                       stderr=subprocess.DEVNULL).decode().strip()
    except (OSError, subprocess.CalledProcessError):
        return None


def file_report(queue_path, state_path, *, current_revision=None, repo=None, **kwargs):
    values, failures = {}, []
    for name, path in [('queue', queue_path), ('state', state_path)]:
        try:
            values[name] = read_json(path, limit=(128 if name == 'queue' else 32) * 1024 * 1024)
        except (OSError, WorkError) as exc:
            values[name] = None
            failures.append(dict(input=name, status='missing' if isinstance(exc, FileNotFoundError) else 'invalid', message=str(exc)))
    compatibility = None
    if not failures and current_revision is not None:
        try:
            compatibility = compatible_revision(values['queue'].get('revision'), current_revision, repo)
            if not kwargs.get('expected_queue_revision'):
                kwargs['expected_queue_revision'] = values['queue']['revision']
        except (WorkError, AttributeError) as exc:
            failures.append(dict(input='queue', status='stale', message=str(exc)))
        if compatibility:
            try:
                base_state = committed_state(current_revision, repo)
                require_committed_prefix(values['state'], base_state)
                compatibility['committed_state_revision'] = base_state['revision']
                compatibility['local_state_events_ahead'] = values['state']['revision'] - base_state['revision']
            except WorkError as exc:
                failures.append(dict(input='state', status='stale' if isinstance(exc, Conflict) else 'invalid', message=str(exc)))
    data = report(values['queue'], values['state'], **kwargs)
    data['revision_compatibility'] = compatibility
    if failures:
        data['diagnostics'] = failures
        data['outcome'] = failures[0]['status'] + '_' + failures[0]['input']
        data['next'] = None
    return data


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    validator = commands.add_parser('validate-state', help='Offline schema and history validation; no queue or corpus needed')
    validator.add_argument('--state', default='scripts/research-work.json')
    for command in ('build', 'report', 'select', 'show', *sorted(OPERATIONS)):
        p = commands.add_parser(command)
        p.add_argument('--queue', default='research-queue/index.json')
        p.add_argument('--state', default='scripts/research-work.json')
        p.add_argument('--current-revision', help='Require this checked-out commit and prove any intervening changes are state/instruction files only')
        p.add_argument('--repo', help='Git checkout for the current-revision guard; defaults to the current directory')
        if command in OPERATIONS:
            p.add_argument('--task-key', required=True)
            p.add_argument('--owner', required=True, help='Public worker label, never a private chat identifier')
            p.add_argument('--snapshot', dest='snapshot_id', required=True)
            p.add_argument('--dependency-hash', required=True)
            p.add_argument('--queue-revision', required=True)
            p.add_argument('--expected-revision', type=int, required=True)
            p.add_argument('--expected-digest', required=True)
            p.add_argument('--token')
            p.add_argument('--lease-seconds', type=int, default=900)
            if command not in ('claim', 'renew'):
                p.add_argument('--next-step')
                p.add_argument('--blocker', action='append', dest='blockers')
                p.add_argument('--clear-blockers', action='store_true')
                p.add_argument('--unreviewed-note', action='append', dest='unreviewed_notes')
                p.add_argument('--clear-unreviewed', action='store_true')
                p.add_argument('--verified-summary')
                p.add_argument('--reference', action='append', dest='references_')
                p.add_argument('--reason')
                if command in ('checkpoint', 'release'):
                    p.add_argument('--status', choices=sorted(STATUSES - {'completed'}))
        else:
            p.add_argument('--expected-queue-revision')
            p.add_argument('--study')
            p.add_argument('--category')
            p.add_argument('--task-key', required=command == 'show')
            p.add_argument('--owner')
            p.add_argument('--as-of', help='Fixed UTC report time for deterministic reproduction')
            if command == 'build':
                p.add_argument('--out', default='research-work')
    args = vars(parser.parse_args(argv))
    command = args.pop('command')
    state_path = args.pop('state')
    try:
        if command == 'validate-state':
            state = read_json(state_path, limit=32 * 1024 * 1024)
            validate_state(state)
            sys.stdout.write(encoded(dict(schema_version=SCHEMA, state_revision=state['revision'],
                                         state_digest=digest(state), work_items=len(state['tasks']))).decode())
            return 0
        queue_path = args.pop('queue')
        if command in OPERATIONS:
            args['current_revision'] = args['current_revision'] or intended_revision(args['repo'])
            if args['current_revision'] is None:
                raise WorkError('Mutations require a verifiable current Git commit; no offline claim is permitted')
            for name in ('blockers', 'unreviewed'):
                flag = args.pop('clear_' + name, False)
                target = name if name == 'blockers' else 'unreviewed_notes'
                if flag:
                    if args.get(target):
                        raise WorkError('Cannot clear and replace ' + target + ' in the same command')
                    args[target] = []
            data = mutate_file(queue_path, state_path, operation=command, **args)
            sys.stdout.write(encoded(data).decode())
            return 0
        out = args.pop('out', None)
        when = args.pop('as_of')
        args['now'] = timestamp(when) if when else utc_now()
        if not args['expected_queue_revision'] and not args['current_revision']:
            args['current_revision'] = intended_revision(args['repo'])
        data = file_report(queue_path, state_path, **args)
        if command == 'build':
            directory = file_path(out)
            input_paths = {file_path(queue_path), file_path(state_path)}
            if any(directory / name in input_paths for name in ('status.json', 'next.json', 'start.md')):
                raise WorkError('Reports cannot overwrite their input files')
            atomic_write(directory / 'status.json', encoded(data))
            atomic_write(directory / 'next.json', encoded(data['next']))
            atomic_write(directory / 'start.md', markdown(data).encode())
        output = data['next'] if command == 'select' and data['next'] is not None else data
        sys.stdout.write(encoded(output).decode())
        return 2 if data['diagnostics'] else 0
    except (WorkError, OSError, TypeError, KeyError) as exc:
        sys.stderr.write(f'research-work: {exc}\n')
        return 3 if isinstance(exc, Conflict) else 2


if __name__ == '__main__':
    raise SystemExit(main())
