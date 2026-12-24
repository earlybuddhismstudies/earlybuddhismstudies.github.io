"""Small, deterministic handoff for targeted editorial review. No model calls."""
import json
import os
from pathlib import Path
import re
import subprocess

from hypothesis_evidence import cards, clean, digest, ROOT

PAGE = 'research.html'
LEDGER = 'scripts/hypothesis-evidence.json'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, stderr=subprocess.PIPE).decode()


def changes(base, head, current, ledger):
    if not re.fullmatch('[a-f0-9]{40}', base) or base == '0'*40:
        return dict(mode='baseline-required', reason='No usable starting commit')
    try:
        paths = sorted(filter(None, git('diff','--no-renames','--name-only','-z',base,head,'--').split('\0')))
        old = cards(git('show',base+':'+PAGE)) if PAGE in paths else current
        prior = json.loads(git('show',base+':'+LEDGER)) if LEDGER in paths else ledger
    except (subprocess.CalledProcessError, ValueError, UnicodeError, IndexError):
        return dict(mode='baseline-required',reason='Prior evidence unavailable or unreadable')
    return compare(paths, old, current, prior, ledger)


def compare(paths, old, current, prior, ledger):
    before, after = prior['profiles'], ledger['profiles']
    changed = {}
    for key in sorted(old.keys() | current.keys() | before.keys() | after.keys()):
        reasons = []
        if old.get(key) != current.get(key):
            reasons.append('added' if key not in old else 'removed' if key not in current else 'edited')
        if before.get(key) != after.get(key):
            reasons.append('profile')
        if prior['bilara'] != ledger['bilara']:
            reasons.append('edition')
        if reasons:
            changed[key] = reasons
    studies = set()
    other = []
    for path in paths:
        match = re.match(r'study/([^/]+)/|scripts/concept-definitions/([^/]+)\.json$',path)
        if match and path != 'scripts/concept-definitions/migration.json':
            studies.add(match[1] or match[2])
        elif path not in (PAGE,LEDGER):
            other.append(path)
    return dict(mode='diff', theses=changed, study_paths=sorted(studies), other_paths=other,
                paths=paths, page_changed=PAGE in paths, ledger_changed=LEDGER in paths)


def extract(pattern, card):
    found = re.search(pattern,card,re.S)
    return clean(re.sub('<[^>]*>', '', found[1])) if found else None


def packet(key, card, row):
    question = extract(r'class="faq-question">(.*?)</span>', card)
    assessment = extract(r'Assessment and (?:remaining questions|remaining work|further questions)</h3>\s*<p>(.*?)</p>',card)
    profile = row.get('argument', {})
    links = sorted(set(re.findall(r'href="(https://suttacentral\.net/[^"]+)"',card)))
    return dict(id=key, page=PAGE+'#'+key, card_sha256=digest(card),
                question=question, assessment_excerpt=assessment,
                inspect_full_entry=not (question and assessment), tracked=row['tracked'],
                open_question=profile.get('open_question'), evidence=profile.get('evidence',[]),
                labelled_quotes=row['quotations'], sc_links=links)


def save(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')


def main(base):
    out = Path('review-brief')
    out.mkdir(exist_ok=True)
    audit = json.loads(Path('hypothesis-evidence.json').read_text())
    page = cards((ROOT/PAGE).read_text())
    ledger = json.loads((ROOT/LEDGER).read_text())
    head = os.environ['GITHUB_SHA']
    if (audit['revision'] != head or audit['source']['commit'] != ledger['bilara']
            or page.keys() != audit['theses'].keys()):
        raise ValueError('Mismatched report, corpus or checkout')
    delta = changes(base,head,page,ledger)
    review, sizes = {}, {}
    for key, card in page.items():
        if not re.fullmatch('[A-Z]+-[0-9]+',key):
            raise ValueError('Unsafe thesis identifier')
        row = audit['theses'][key]
        item = packet(key,card,row)
        issues = sorted({q['status'] for q in row['quotations'] if q['status'] not in ('exact','excerpt')})
        if item['inspect_full_entry']:
            issues.append('inspect-full-entry')
        if issues:
            review[key] = issues
        dest = out/(key+'.json')
        save(dest,item)
        sizes[key] = dest.stat().st_size
    report = dict(revision=head,base=base,edition=ledger['bilara'],changes=delta,
                  errors=audit['errors'],review=review,pending=audit['coverage']['pending'],
                  bytes_by_entry=sizes,source_bytes=(ROOT/PAGE).stat().st_size,
                  scope='Direct file and thesis changes only. Check shared dependencies, full arguments and source context before substantive decisions.')
    save(out/'index.json',report)
    summary = dict(mode=delta['mode'], entries=len(page),errors=len(audit['errors']),
                   review=len(review),pending=len(report['pending']))
    if delta['mode']=='diff':
        for name in ('theses','study_paths','other_paths'):
            summary[name] = len(delta[name])
            summary[name+'_sample'] = list(delta[name])[:6]
    print('Review brief',json.dumps(summary,ensure_ascii=True))
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as f:
            print('## Targeted review',file=f)
            print('Start with review-brief/index.json and the relevant ID file. Check the baseline and run status.',file=f)
            print('Mode **'+delta['mode']+'**. '+str(len(review))+' entries flagged, '+
                  str(len(audit['errors']))+' evidence errors. Pending profiles are listed separately.',file=f)
            if delta['mode']=='diff':
                print('Changed entries ' + (', '.join(delta['theses']) or 'none') + '. '+
                      str(len(delta['study_paths']))+' study folders or profiles and '+
                      str(len(delta['other_paths']))+' other paths changed.',file=f)


if __name__ == '__main__':
    main(os.environ.get('REVIEW_BASE',''))
