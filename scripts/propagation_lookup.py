"""Read only scoped propagation results from the extracted artifact."""
import argparse
import json
from pathlib import Path

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--page')
    group.add_argument('--finding')
    group.add_argument('--stats', action='store_true')
    parser.add_argument('--all', action='store_true', help='include reviewed pairs')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent
    def load(name):
        return json.loads((root/(name+'.json')).read_text())
    stats = load('stats')
    if args.stats:
        result = stats
    else:
        entries = [r for r in load('queue') if
                   (r['page']==args.page if args.page else r['finding']==args.finding)
                   and (args.all or r['status']=='pending')]
        result = dict(revision=stats['revision'], count=len(entries), queue=entries)
        if args.finding:
            result['record'] = load('findings').get(args.finding)
        if args.page:
            result['coverage'] = [r for r in load('coverage') if r['page']==args.page]
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__ == '__main__':
    main()
