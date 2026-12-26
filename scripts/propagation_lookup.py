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
    parser.add_argument('--priority', type=int, choices=[1,2,3])
    parser.add_argument('--limit', type=int, default=30)
    args = parser.parse_args()
    if args.limit < 1:
        parser.error('--limit must be positive')
    root = Path(__file__).resolve().parent
    def load(name):
        return json.loads((root/(name+'.json')).read_text())
    stats = load('stats')
    if args.stats:
        result = stats
    else:
        entries = [r for r in load('queue') if
                   (r['page']==args.page if args.page else r['finding']==args.finding)
                   and (args.all or r['status']=='pending') and
                   (args.priority is None or r['priority']==args.priority)]
        result = dict(revision=stats['revision'], count=len(entries),
                      priority_counts={str(p):sum(r['priority']==p for r in entries) for p in (1,2,3)},
                      queue=entries if args.all else entries[:args.limit],
                      truncated=not args.all and len(entries)>args.limit)
        if args.finding:
            result['record'] = load('findings').get(args.finding)
        if args.page:
            result['coverage'] = [r for r in load('coverage') if r['page']==args.page]
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__ == '__main__':
    main()
