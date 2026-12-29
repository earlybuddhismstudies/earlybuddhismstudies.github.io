#!/usr/bin/env python3
"""Read-only Swedish migration inventory; no external APIs or model calls."""
import argparse
import json
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def normalize(text):
    return ' '.join(text.split())

class ScopeParser(HTMLParser):
    def __init__(self, scope):
        super().__init__(convert_charrefs=True)
        self.scope = scope
        self.stack = []
        self.texts = set()
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        matched = tag == self.scope or (self.scope.startswith('.') and self.scope[1:] in attrs.get('class','').split()) or (self.scope.startswith('#') and attrs.get('id') == self.scope[1:])
        if tag not in {'meta','link','img','br','hr','input','source','area','base','col','embed','param','track','wbr'}:
            self.stack.append((tag, matched, tag in {'script','style','svg'}))
    def handle_endtag(self, tag):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                return
    def handle_data(self, data):
        if any(s[1] for s in self.stack) and not any(s[2] for s in self.stack):
            val = normalize(data)
            if val:
                self.texts.add(val)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--json', action='store_true', help='Emit full machine-readable inventory')
    parser.add_argument('--report-only', action='store_true', help='Report the migration backlog without treating partial pages as errors')
    args = parser.parse_args()
    manifest = json.loads((ROOT/'assets/language/manifest.json').read_text())
    registered = set()
    complete, partial, errors = [], [], []
    for route, entry in manifest['pages'].items():
        source = entry['source']
        registered.add(source)
        try:
            content = (ROOT/source).read_text()
            local = json.loads((ROOT/entry['sv'].lstrip('/')).read_text())
            scope = ScopeParser(local['scope'])
            scope.feed(content)
            keys = set(local['strings'])
            missing = sorted(scope.texts-keys)
            retired = sorted(keys-scope.texts)
            row = {'route':route,'source':source,'missing_strings':missing,'retired_strings':retired}
            if local['status']=='complete' and scope.texts and not missing and not retired:
                complete.append(row)
            else:
                partial.append(row)
        except (OSError,ValueError,KeyError,TypeError) as exc:
            errors.append({'route':route,'error':str(exc)})
    backlog = []
    for path in ROOT.rglob('*.html'):
        rel = path.relative_to(ROOT)
        if any(part.startswith(('_','.')) or part in {'assets','scripts','firebase','node_modules'} for part in rel.parts):
            continue
        if str(rel) not in registered and rel.name != 'owner-workspace.html':
            backlog.append(str(rel))
    report = {'complete':complete,'partial_or_stale':partial,'unregistered_english_pages':sorted(backlog),'errors':errors}
    if args.json:
        print(json.dumps(report,ensure_ascii=False,indent=2))
    else:
        print(f"Complete: {len(complete)}; partial or stale: {len(partial)}; unregistered English pages: {len(backlog)}; invalid entries: {len(errors)}")
        for item in partial + errors:
            print(json.dumps(item,ensure_ascii=False))
    return 1 if errors or (partial and not args.report_only) else 0
if __name__ == '__main__':
    raise SystemExit(main())
