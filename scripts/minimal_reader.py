"""Filter the offline report by study, page, or exact task key."""
from pathlib import Path
import json,sys,re,sqlite3

root = Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())


def source_batch(core, revision, keys, stats, tasks, units):
    """Return all indexed rows per exact selected base. Never infer completeness."""
    pin = stats['bilara']
    if not keys or revision!=stats['revision'] or not all(
            re.fullmatch('[a-f0-9]{40}',v) for v in (revision,pin,stats['sc_data'])):
        raise ValueError('Check audit, editions and selection')
    bases, witnesses, selected = {}, {}, {}
    for key in dict.fromkeys(keys):
        task = tasks[key]
        if task['category']!='parallel' or task['task_key']!=key:
            raise ValueError('Expected an exact parallel task key')
        unit = units[task['unit']]
        if key not in unit['tasks'] or unit['library']!=task['unit']:
            raise ValueError('Pair membership mismatch')
        base,witness = unit['base'],unit['witness']
        bases.setdefault(base,[])
        witnesses[witness] = unit['catalogue'][1]
        selected[key] = dict(base=base,witness=witness,packet=task['packet'],study=task['study'])
    db = sqlite3.connect(Path(core).resolve().as_uri()+'?mode=ro',uri=True)
    try:
        db.execute('PRAGMA trusted_schema=OFF')
        if db.execute("SELECT value FROM metadata WHERE key='commit'").fetchall()!=[(pin,)]:
            raise ValueError('Wrong Bilara edition')
        seen, files = set(), {}
        for ref,original,heading,file in db.execute(
                "SELECT ref,original,heading,file FROM segments WHERE scope='core' ORDER BY id"):
            uid = ref.partition(':')[0]
            if uid in bases:
                if ref in seen or ':' not in ref or not isinstance(original,str):
                    raise ValueError('Ambiguous or invalid source row')
                seen.add(ref)
                files.setdefault(file,len(files))
                bases[uid].append([ref,original,heading,files[file]])
    finally:
        db.close()
    return dict(revision=revision,bilara=pin,relation_index=stats['sc_data'],
                tasks=selected,witness_catalogue=witnesses,
                columns=['ref','original','heading','file_index'],files=list(files),bases=bases,
                missing=[uid for uid,rows in bases.items() if not rows],
                scope='Indexed rows only. Check omissions, grouped files and full contexts. Read each witness independently.')


def main(args):
    if args[:1]==['--sources']:
        if len(args)<4:
            raise SystemExit('Pass --sources CORE.sqlite AUDIT_SHA PARALLEL_KEY [PARALLEL_KEY ...]')
        try:
            batch=source_batch(args[1],args[2],args[3:],read('stats'),read('tasks'),read('source-units'))
        except (KeyError,ValueError,OSError,sqlite3.Error) as exc:
            raise SystemExit('Cannot extract sources: '+str(exc)) from exc
        print(json.dumps(batch,ensure_ascii=False,separators=(',',':')))
        if batch['missing']:
            raise SystemExit(1)
        return
    full = '--all' in args
    changes = '--changes' in args
    args = [a for a in args if a not in ('--all','--changes')]
    if not 1<=len(args)<=2:
        raise SystemExit('Pass STUDY [CATEGORY], PAGE or TASK_KEY and optionally --all')
    query = args[0]
    idx,stats,tasks = read('index'),read('stats'),read('tasks')
    print(stats['revision'],stats['as_of'],'Check current main state and lease before acting.')
    keys = [query] if query in tasks else idx['studies'].get(query,idx['pages'].get(query))
    if keys is None:
        raise SystemExit('Unknown study or page. Check index.json.')
    if len(args)==2:
        keys = [k for k in keys if tasks[k]['category']==args[1]]
    if changes:
        keys = [k for k in keys if tasks[k]['change']!='unchanged']
        if not keys:
            print('No changed queue entry in this selection. Check gates.json and outstanding work separately.')
            return
    if full:
        for k in keys:
            t=tasks[k]
            print(k,t['route'],t['change'],t['action'])
        return
    if not keys:
        if query in idx['pages'] and len(args)==1:
            print((root/'pages'/(query+'.md')).read_text())
        else:
            print('No matching queue entry. Check coverage and current work state.')
        return
    t=tasks[keys[0]]
    print(len(keys),'matching queue entries. First by priority. Use --all for other IDs.')
    compact = {k:v for k,v in t.items() if k not in ('checkpoint','id','dependency_hash','study','page','task_key','prior')}
    lookup = t.get('lookup')
    if 'unverified_base_leads' in t:
        compact.pop('sources',None)
        if lookup == dict(indexed=[],unindexed=[],additional_addresses=0):
            compact.pop('lookup',None)
    if lookup and (lookup['indexed'] or lookup['unindexed']):
        compact.pop('sources',None)  # Original URLs remain in the required packet.
    if t.get('checkpoint',{}).get('instruction') == t.get('question'):
        compact.pop('question',None)
    print(t['study'],t['page'],t['task_key'])
    print(json.dumps(compact,ensure_ascii=False,separators=(',',':')))
    if lookup and lookup['indexed']:
        print('After reservation use read_segments.py --compact for indexed refs. Check gaps and full texts.')
    elif lookup and lookup['unindexed']:
        print('No segment cards for this sample. Check sources directly.')
    if 'checkpoint' in t:
        c=t['checkpoint']
        print(c['effective_status'],c['instruction'],c.get('blockers',[]))
        print('Check scripts/research-work.json at',c.get('full_checkpoint_pointer'))
    if t['unit']:
        unit = read('source-units')[t['unit']]
        unit['task_count']=len(unit.pop('tasks'))
        print('Shared retrieval only. Check both full witnesses independently. Leads do not establish correspondence.')
        print(json.dumps(unit,ensure_ascii=False))
        if t['prior']:
            card=read('prior')[t['prior'][0]]
            print('Earlier assessment for its original study only',json.dumps(card,ensure_ascii=False))
    page=read('pages')[t['page']]
    print('Research memory IDs',page['memory'])
    print('Recurring formulation IDs',page['formulations'])
    print('Open the cited task-packets file for full context, uncertainty and omitted addresses.')


if __name__=='__main__':
    main(sys.argv[1:])
