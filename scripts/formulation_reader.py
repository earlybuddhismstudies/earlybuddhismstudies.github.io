"""Filter the downloaded artifact without network access."""
import json,sys
from pathlib import Path

root = Path(__file__).parent.resolve()
def read(p):
    return json.loads((root/p).read_text())


def main(args):
    if len(args) not in (1,2,3):
        raise SystemExit('Pass PAGE [GROUP [RECORD]]')
    path = (root/'pages'/(args[0]+'.md')).resolve()
    if not path.is_relative_to(root/'pages') or not path.is_file():
        raise SystemExit('Unknown page')
    if len(args)==1:
        print(path.read_text())
        return
    scope = read(path.with_suffix('.json'))
    if args[1] not in scope:
        raise SystemExit('No matching group for this page')
    g = read('groups.json')[args[1]]
    print(read('stats.json')['revision'],scope[args[1]],g['words'])
    if len(args)==3:
        if not any(args[2] in ids for ids in g['earlier'].values()):
            raise SystemExit('No matching record')
        print(json.dumps(read('cards.json')[args[2]],ensure_ascii=False,indent=2))
        return
    cites = read('citations.json')
    broad = read('broad.json')
    for ref,part,offset,whole in g['locations']:
        uid,seg = ref.split(':',1)
        print(ref,'complete' if whole else 'partial',part,offset,
              'https://suttacentral.net/'+uid+'/pli/ms#'+seg)
        print('  Exact citation pages',*cites.get(ref,[]))
        if broad.get(uid):
            print('  Discourse only',*broad[uid])
        if ref in g['earlier']:
            print('  Prior record IDs',*g['earlier'][ref])


if __name__=='__main__':
    main(sys.argv[1:])
