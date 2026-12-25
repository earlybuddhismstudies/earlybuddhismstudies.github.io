"""Read the brief or one qualified record from the extracted research-memory folder."""
import json,sys
from pathlib import Path


def main(args):
    root = Path(__file__).parent/'reuse'
    idx = json.loads((root/'index.json').read_text())
    if not args or args[0] not in idx['targets'] or len(args)>2:
        raise SystemExit('Provide a page key from reuse/index.json and optionally a record ID or --all')
    page = args[0]
    if len(args)==1:
        print((root/(page+'.md')).read_text())
        return
    groups = json.loads((root/(page+'.json')).read_text())
    print(idx['stats']['revision'])
    if args[1]=='--all':
        for name,items in groups.items():
            for item in items:
                print(name,item['id'],', '.join(item['shared'][:3]))
        return
    for name,items in groups.items():
        for item in items:
            if item['id']==args[1]:
                card = json.loads((root/'cards.json').read_text())[item['id']]
                print(json.dumps(dict(section=name,match=item,card=card),ensure_ascii=False,indent=2))
                return
    raise SystemExit('No such record for this page')


if __name__=='__main__':
    main(sys.argv[1:])
