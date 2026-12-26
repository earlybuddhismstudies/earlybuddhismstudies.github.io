"""Filter the offline report by study, page, or exact task key."""
from pathlib import Path
import json,sys

root = Path(__file__).parent
def read(n):
    return json.loads((root/(n+'.json')).read_text())


def main(args):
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
