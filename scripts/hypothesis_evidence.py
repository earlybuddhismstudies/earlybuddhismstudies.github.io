"""Trace selected editorial arguments and screen labelled Pāli quotations."""
from collections import Counter
import hashlib
from html import unescape
import json
import os
from pathlib import Path
import re
import sqlite3
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[1]


def clean(text):
    return ' '.join(unicodedata.normalize('NFC', unescape(text)).split())


def digest(text):
    return hashlib.sha256(clean(text).encode()).hexdigest()


def cards(page):
    found = {}
    for card in re.findall(r'<details class="faq-item thesis"[^>]*>.*?</details>', page, re.S):
        key = re.search(r'\bid="([^"]+)"', card)[1]
        if key in found:
            raise ValueError('Duplicate thesis '+key)
        found[key] = card
    if not found or len(found) != page.count('<details class="faq-item thesis"'):
        raise ValueError('Check thesis markup')
    return found


def quotations(card, get):
    rows = []
    for f in re.findall(r'<figure class="research-quotation">(.*?)</figure>', card, re.S):
        if 'Pāli · Bilara segment' not in f:
            continue
        label = re.search(r'<a href="https://suttacentral.net/([a-z0-9.-]+)(?:/pli/ms)?">([A-Za-z]+) ([0-9.-]+):([0-9a-z.-]+)</a>', f)
        block = re.search(r'<blockquote[^>]*lang="pi"[^>]*>(.*?)</blockquote>', f, re.S)
        if not label or not block or label[1] != label[2].lower()+label[3]:
            rows.append(dict(status='check-label'))
            continue
        ref = label[1]+':'+label[4]
        original = get(ref)
        shown = clean(re.sub('<[^>]*>', '', block[1]))
        source = clean(original or '')
        row = dict(ref=ref, status='check-text')
        if shown and shown in source:
            start = source.index(shown)
            if source.find(shown, start+1) >= 0:
                row['status'] = 'ambiguous-excerpt'
            else:
                row.update(status='exact' if shown == source else 'excerpt',
                           start=start, end=start+len(shown))
        rows.append(row)
    return rows


def trace(card, record, get):
    if digest(card) != record['card_sha256']:
        raise ValueError('Published argument changed')
    if f'data-status="{record["status"]}"' not in card or record['assessment'] not in card:
        raise ValueError('Recheck assessment')
    roles = set()
    seen = set()
    for item in record['evidence']:
        role = item['role']
        if role not in ('support','counterevidence','limit','context') or not item['reason'].strip():
            raise ValueError('Invalid evidence role')
        roles.add(role)
        if not item['segments']:
            raise ValueError('Missing source')
        for ref, checksum in item['segments'].items():
            uid = ref.split(':')[0]
            if not re.search(r'href="https://suttacentral.net/'+re.escape(uid)+r'(?=["/#])', card):
                raise ValueError('Missing published source '+uid)
            original = get(ref)
            if ref in seen or not original or digest(original) != checksum:
                raise ValueError('Repeated, missing or changed evidence '+ref)
            seen.add(ref)
    required = {'counterevidence','context'} if record['status']=='revised' else {'support','limit'}
    if not required <= roles or not record['open_question'].strip():
        raise ValueError('Incomplete argument')
    return len(seen)


def coverage(page, profiles):
    missing = sorted(page.keys() - profiles.keys())
    if not profiles or profiles.keys() - page.keys():
        raise ValueError('Missing thesis')
    if any(key.startswith(('JH-', 'RV-')) for key in missing):
        raise ValueError('Missing jhāna or right-view profile')
    refs = [ref for p in profiles.values() for e in p['evidence'] for ref in e['segments']]
    return dict(pending=missing, checks=len(refs), distinct_segments=len(set(refs)),
                statuses=Counter(p['status'] for p in profiles.values()))


def main(database):
    data = json.loads((ROOT/'scripts/hypothesis-evidence.json').read_text())
    page = cards((ROOT/'research.html').read_text())
    profiles = data['profiles']
    inventory = coverage(page, profiles)
    summary = Counter()
    results = {}
    errors = []
    with sqlite3.connect(database.resolve().as_uri()+'?mode=ro', uri=True) as db:
        source = dict(db.execute('SELECT key,value FROM metadata'))
        if source['commit'] != data['bilara']:
            raise ValueError('Recheck edition')

        def get(ref):
            row = db.execute("SELECT original FROM segments WHERE ref=? AND scope='core' AND heading=0",(ref,)).fetchone()
            return row[0] if row else None

        for key, card in page.items():
            quotes = quotations(card, get)
            summary.update(r['status'] for r in quotes)
            result = results[key] = dict(quotations=quotes, tracked=key in profiles)
            if key in profiles:
                result['argument'] = profiles[key]
                try:
                    summary['segment_checks'] += trace(card, profiles[key], get)
                except ValueError as exc:
                    errors.append(key+' '+str(exc))
    report = dict(revision=os.getenv('GITHUB_SHA'),source=source,coverage=inventory,theses=results,errors=errors,
                  scope='Labelled Bilara figures only. Zero-based character offsets, exclusive end, NFC and whitespace normalized. Argument records require editorial review. No automatic judgment of meaning.')
    Path('hypothesis-evidence.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    if os.getenv('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as out:
            print('## Hypothesis evidence', file=out)
            print(f"{len(profiles)} tracked entries · {len(inventory['pending'])} pending · "
                  f"{inventory['checks']} segment checks · {inventory['distinct_segments']} distinct segments", file=out)
            print('\n| Entry | Published assessment | Segments | Open question |\n|---|---|---:|---|', file=out)
            for key, profile in sorted(profiles.items()):
                n = sum(len(e['segments']) for e in profile['evidence'])
                print(f"| [{key}](https://earlybuddhismstudies.github.io/research.html#{key}) | "
                      f"{profile['status']} | {n} | {profile['open_question']} |", file=out)
    print('Hypothesis audit',len(page),len(profiles),dict(summary),errors)
    if errors or not summary['exact']:
        raise ValueError('Check hypothesis evidence')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
