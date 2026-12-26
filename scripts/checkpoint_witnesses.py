"""Small, same-run witness map. No CBETA transcription or inferred agreement."""
import hashlib
import json
import os
from pathlib import Path
import re
import sys


def read(path):
    return json.loads(path.read_bytes())


def build(context, relations, pairs, sources, revision, line_numbers):
    result = dict(revision=revision, prepared=False, pairs=[], bases=[], missing_bases=[],
                  scope='Catalogue leads only. Anchors restrict the comparison. A catalogue relation '
                        'does not establish coverage of the selected segment, meaning or agreement. '
                        'Read each full witness and check variants. No editorial status change.')
    if context['current_revision'] != revision or pairs['revision'] != revision:
        raise ValueError('Mixed audit revisions')
    if not context['context_prepared'] or context['selection']['basis'] != 'checkpoint-bound-uids':
        return dict(result, reason='No checkpoint-bound sources prepared. This is not an empty queue.')
    task = context['selected']
    if (task['study'] != 'concept/sanna' or task['category'] != 'register'
            or pairs['concept'] != 'sanna' or context['queue_revision'] != revision
            or context['bilara'] != pairs['bilara'] or context['sc_data'] != relations['commit']
            or pairs['sc_data'] != relations['commit'] or pairs['cbeta'] != sources['commit']):
        raise ValueError('Mixed task, queue or editions')
    selection = context['selection']
    result.update(prepared=True, task=task, bilara=context['bilara'], sc_data=context['sc_data'],
                  cbeta=sources['commit'], bases=selection['selected_uids'],
                  missing_bases=selection['unavailable'], omitted=selection['omitted_uids'],
                  work_outcome=context['work_outcome'])
    known = {(p['base'],p['witness']) for p in pairs['pairs']}
    for base in result['bases']:
        grouped = {}
        for edge in relations['index'].get(base, []):
            left, kind, right = edge
            if kind != 'full':
                continue
            a, b = left.partition('#')[0], right.partition('#')[0]
            if base not in (a,b):
                raise ValueError('Wrong relation base')
            uid = b if a == base else a
            if uid != base:
                grouped.setdefault(uid, set()).add(tuple(edge))
        for uid, edges in sorted(grouped.items()):
            item = dict(base=base, witness=uid, relations=sorted(edges),
                        anchored=any('#' in x or '#' in y for x,_,y in edges),
                        in_shortlist=(base,uid) in known, location=None)
            sid = sources['lookup'].get(uid)
            if sid:
                row = sources['divisions'][sid]
                if row['source_id'] != sid or uid not in row['members']:
                    raise ValueError('Inconsistent division')
                code = sid.split(':')[0]
                file = sources['files'][code]
                blocks = row['paragraph_ids']
                numbers = [line_numbers(code,block) for block in blocks]
                if not numbers or numbers != sorted(numbers):
                    raise ValueError('Missing or unordered source blocks')
                item['location'] = dict(source=sid, scope=row['scope'], members=row['members'],
                    start=row['start'], end=row['end'], blocks=list(zip(blocks,numbers)),
                    file_sha256=file['sha256'], first_block='https://github.com/cbeta-org/xml-p5/blob/'
                    + sources['commit'] + '/' + file['path'] + '#L' + str(numbers[0]))
            result['pairs'].append(item)
    return result


def main(context, index, agama, xml, out):
    sources = read(agama/'sources.json')
    cache = {}

    def line(code, block):
        if code not in cache:
            meta = sources['files'][code]
            path = (xml/meta['path']).resolve()
            if not path.is_relative_to(xml.resolve()):
                raise ValueError('Invalid XML file')
            raw = path.read_bytes()
            if hashlib.sha256(raw).hexdigest() != meta['sha256']:
                raise ValueError('Changed XML file')
            cache[code] = {key:n for n,s in enumerate(raw.decode().split('\n'),1)
                           for key in re.findall(r'xml:id="([^"]+)"',s)}
        return cache[code][block]

    data = build(read(context/'manifest.json'),read(index),read(agama/'sanna/pairs.json'),
                 sources,os.environ['GITHUB_SHA'],line)
    publish(data,out)


def reading_plan(data):
    """One representative UID per shared division. Keep all pair records above."""
    groups = {}
    for pair in data['pairs']:
        loc = pair['location']
        if not loc:
            continue
        uid = pair['witness']
        if uid not in loc['members'] or not re.fullmatch(r'(?:[a-z]+|sa-[23]\.)[0-9]+(?:\.[0-9]+)*',uid):
            raise ValueError('Invalid reading identifier')
        sid = loc['source']
        previous = groups.setdefault(sid,(uid,loc))
        if previous[1] != loc:
            raise ValueError('Conflicting witness locators')
    ordered = sorted(groups, key=lambda sid:(sid.split(':')[0],sid))
    ids = [groups[sid][0] for sid in ordered]
    return dict(divisions=len(ids), files=len({sid.split(':')[0] for sid in ordered}),
                batches=[ids[i:i+16] for i in range(0,len(ids),16)])


def from_inventory(context,index,pairs,sources,lines,revision,out):
    """Use only the checked same-run inventory, without reopening CBETA XML."""
    data = build(read(context/'manifest.json'),read(index),pairs,sources,revision,
                 lambda code,block: lines[code][block])
    publish(data,out)


def publish(data,out):
    data['reading_plan'] = reading_plan(data)
    out.mkdir()
    (out/'witnesses.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    lines = ['# Saññā · checkpoint witnesses','',data['revision'],'',data['scope'],'',
             'The links open the first XML block. See witnesses.json for all block locators, '
             'directional relations, source pins and any unavailable bases. A shared division '
             'cannot be attributed to an individual member automatically.','']
    if not data['prepared']:
        lines.append(data['reason'])
    if data['reading_plan']['batches']:
        lines += ['## Reading batches', '',
                  'One ID per shared division. Confirm the scope of each member separately. '
                  'Use only relevant IDs from the same audit with the pinned Āgama reader.', '']
        for batch in data['reading_plan']['batches']:
            lines.append('- ' + ', '.join(batch))
        lines.append('')
    for base in data['bases']:
        lines += ['## '+base,'']
        matches = [p for p in data['pairs'] if p['base']==base]
        if not matches:
            lines.append('No full-type catalogue lead here. Check other evidence separately.')
        for p in matches:
            loc = p['location']
            label = p['witness']
            if loc:
                label = f"[{label}]({loc['first_block']}) · {loc['scope']} · {loc['start']}–{loc['end']}"
            else:
                label += ' · no CBETA mapping in this inventory'
            if p['anchored']:
                label += ' · section anchors: ' + ', '.join(sorted({v for a,_,b in p['relations'] for v in (a,b) if '#' in v}))
            if not p['in_shortlist']:
                label += ' · outside the short list'
            lines.append('- '+label)
        lines.append('')
    (out/'start.md').write_text('\n'.join(lines)+'\n')
    print('Checkpoint witnesses:',len(data['bases']),'bases,',len(data['pairs']),'leads')


if __name__ == '__main__':
    main(*map(Path,sys.argv[1:]))
