"""Offline selection from a verified segment-memory artifact. No network or writes."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
import sys
from zipfile import ZipFile, BadZipFile

ADDRESS = re.compile(r'[a-z]+[0-9]+(?:[.-][0-9]+)*:[0-9]+(?:[.-][0-9]+)*')
SHA = re.compile('[0-9a-f]{40}')


def select(load, revision, pin, refs, links=False):
    summary = load('summary.json')
    if not SHA.fullmatch(revision) or revision != summary['revision']:
        raise ValueError('Check the audit revision')
    if not SHA.fullmatch(pin) or pin != summary['bilara']:
        raise ValueError('Check the Bilara edition')
    if not refs or not all(ADDRESS.fullmatch(r) for r in refs):
        raise ValueError('Supply exact segment references')
    library = load('segments.json')
    if len(library) != summary['addresses']:
        raise ValueError('Incomplete index')
    result = dict(revision=revision, bilara=pin, segments={}, missing=[], unresolved=[],
                  scope='Lookup only. Check full texts, contrary evidence and current work state.')
    keys = set()
    for ref in dict.fromkeys(refs):
        if ref not in library:
            result['missing'].append(ref)
            continue
        card = library[ref].copy()
        if card.pop('ref') != ref or card.pop('bilara') != pin:
            raise ValueError('Mismatched card for '+ref)
        text = card['original']
        if not text:
            result['unresolved'].append(ref)
        if (sha256(text.encode()).hexdigest() if text else None) != card['sha256']:
            raise ValueError('Mismatched text for '+ref)
        for note in card['notes']:
            if note['ref'] != ref:
                raise ValueError('Mismatched editorial reference')
            if not text or note['bilara'] != pin or note['sha256'] != card['sha256']:
                note['recheck'] = True
        keys.update(card['memory'])
        result['segments'][ref] = card
    if links:
        memory = load('memory-links.json')
        result['memory'] = {k: memory[k] for k in sorted(keys) if k in memory}
        result['missing_memory'] = sorted(keys - memory.keys())
    return result


def compact(result):
    """Share only exact source text. Never inherit another witness's assessment."""
    first, rows = {}, {}
    for ref, card in result['segments'].items():
        row = {k:v for k,v in card.items()
               if k not in ('studies','memory','notes','evidence') or v != []}
        if card['original'] and card['sha256']:
            source = first.setdefault((card['sha256'],card['original']),ref)
            if source != ref:
                del row['original'],row['sha256']
                row['same_text_as'] = source
        rows[ref] = row
    return dict(result, segments=rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('artifact', type=Path, help='ZIP or extracted artifact directory')
    parser.add_argument('revision', help='Verified audit commit')
    parser.add_argument('pin', help='Verified Bilara commit')
    parser.add_argument('refs', nargs='+')
    parser.add_argument('--links', action='store_true', help='Include each linked record once')
    parser.add_argument('--compact', action='store_true',
                        help='Omit empty lists on cards and share only identical originals and hashes')
    args = parser.parse_args()
    def read(get):
        return select(lambda name: json.loads(get(name)), args.revision, args.pin, args.refs, args.links)
    try:
        if args.artifact.is_dir():
            result = read(lambda name: (args.artifact/name).read_bytes())
        else:
            with ZipFile(args.artifact) as archive:
                result = read(archive.read)
    except (ValueError, KeyError, TypeError, AttributeError, OSError, BadZipFile) as exc:
        parser.error(str(exc))
    output = compact(result) if args.compact else result
    sys.stdout.buffer.write(json.dumps(output,ensure_ascii=False,separators=(',',':')).encode()+b'\n')
    return int(bool(result['missing'] or result['unresolved'] or result.get('missing_memory')))


if __name__ == '__main__':
    sys.exit(main())
