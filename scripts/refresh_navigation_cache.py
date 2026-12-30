"""Refresh the shared navigation entry points, not article content.

Run after the common navigation design version changes. Concept hash versions
are owned by template_sync; generator templates and their outputs stay in sync.
"""
from pathlib import Path
import argparse
import re
import subprocess

VERSION = 'workspace-shortcut-29'
PATTERN = re.compile(r'((?:/|(?:\.\./)*)assets/(?:site-navigation|study-account|site-breadcrumb|pali-shell|pali-shell-layout)\.js|/assets/research-feedback\.mjs)(?:\?v=[A-Za-z0-9._-]+)?(?=["\x27])')
HASH = re.compile(r'\?v=\d+\.\d+\.\d+-[a-f0-9]{16}$')
GENERATORS = {
    'scripts/page_factory.py', 'scripts/build-going-forth.mjs',
    'scripts/build-history.py', 'scripts/build-vinaya-study.py',
    'scripts/build-collection-guides.py', 'scripts/textual-criticism-engine.py',
    'scripts/render_uposatha.py', 'scripts/split_uposatha_research.py',
    'scripts/split-anapanasati-research.mjs',
}
def main(pali_only=False):
    tracked = subprocess.check_output(['git', 'ls-files', '-z']).decode().split('\0')
    changed = []
    for name in tracked:
        p = Path(name)
        if pali_only and (not name.startswith('pali/') or p.suffix != '.html'):
            continue
        if name not in GENERATORS and (p.suffix != '.html' or p.parts[0] == 'scripts' or any(x.startswith(('_','.')) for x in p.parts)):
            continue
        source=p.read_text()
        updated=PATTERN.sub(lambda m: m[0] if HASH.search(m[0]) else m[1]+'?v='+VERSION, source)
        # Generated pericopes formerly relied on the account module to load
        # navigation. Reading must work even when authentication is unavailable.
        if name.startswith('pali/pericopes/') and p.suffix == '.html' and '/assets/site-navigation.js' not in updated:
            updated = updated.replace('</body>', f'<script defer src="/assets/site-navigation.js?v={VERSION}"></script></body>', 1)
        if name in GENERATORS:
            updated=updated.replace('nav-chevron-3',VERSION).replace('nav-chevron-4',VERSION).replace('nav-menu-5',VERSION).replace('thematic-template-6',VERSION).replace('thematic-template-7',VERSION).replace('open-reading-8',VERSION).replace('masthead-alphabet-9',VERSION).replace('path-menu-10',VERSION).replace('dhp-reading-11',VERSION).replace('participate-12',VERSION).replace('participate-13',VERSION).replace('link-ink-14',VERSION).replace('pali-context-15',VERSION).replace('reading-ink-16',VERSION).replace('style-audit-17',VERSION).replace('participate-dismiss-18',VERSION).replace('reading-size-19',VERSION).replace('section-rhythm-20',VERSION).replace('single-rule-21',VERSION).replace('single-rule-22',VERSION).replace('single-rule-23',VERSION)
        if updated != source:
            p.write_text(updated)
            changed.append(name)
    print(f'Refreshed navigation entry points in {len(changed)} files.')
if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pali-only', action='store_true', help='Refresh only public Pāli language HTML entry points.')
    main(parser.parse_args().pali_only)
