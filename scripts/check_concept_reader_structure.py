"""Check actual reader chapter sequence independently of template/version markers.

The canonical archive remains covered by check_concept_quality and
check_concept_definitions. This gate selects the direct sections of the
reader's actual parent, not headings in the archive or hidden disclosures.
A passing result is structural, not a new philological or visual review.
"""
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
ROOT = Path(__file__).resolve().parents[1]
VOID = set('area base br col embed hr img input link meta param source track wbr'.split())
class Structure(HTMLParser):
    def __init__(self, content):
        super().__init__()
        self.root = {'tag':'root', 'id':'', 'children':[], 'heading':''}
        self.stack = [self.root]
        self.sections = []
        self.heading = None
        self.feed(content)
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        n = {'tag':tag,'id':a.get('id',''),'children':[],'heading':'',
             'parent':self.stack[-1]}
        self.stack[-1]['children'].append(n)
        if tag == 'section':
            self.sections.append(n)
        if tag == 'h2' and self.stack[-1]['tag']=='section':
            self.heading = self.stack[-1]
        if tag not in VOID:
            self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID: self.handle_endtag(tag)
    def handle_endtag(self,tag):
        if tag=='h2':
            self.heading=None
        for i in range(len(self.stack)-1,0,-1):
            if self.stack[i]['tag']==tag:
                self.stack=self.stack[:i]
                break
    def handle_data(self,data):
        if self.heading is not None:
            self.heading['heading']+=data
def inspect(content):
    p=Structure(content)
    overview=next((x for x in p.sections
                   if x['id'] in ('concept-overview','overview')
                   and x['heading'].strip().startswith('What is ')),None)
    if not overview:
        return ['missing actual reader opening']
    sections=[x for x in overview['parent']['children'] if x['tag']=='section']
    heads=[' '.join(x['heading'].split()) for x in sections]
    ids=[x['id'] for x in sections]
    errors=[]
    if not (len(heads)>=8 and heads[0].startswith('What is ') and
            heads[1] in ('Why is it cultivated?','Why does it matter?') and
            heads[2] in ('What does the practice involve?','What does understanding it involve?')):
        errors.append('first three reader questions not in order')
    markers=('Meaning and terminology','Definitions in the early Buddhist texts',
             'Differences between textual traditions','Questions of interpretation','Research documentation')
    try:
        indexes=[heads.index(h) for h in markers]
        if indexes!=sorted(indexes) or indexes[0]<4 or indexes[-1]!=len(heads)-1:
            errors.append('technical chapters or final research documentation out of order')
        if not any(x for x in heads[3:indexes[0]] if x and not x.startswith('Preparation and supporting conditions')):
            errors.append('missing subject-specific teaching chapters')
    except ValueError:
        errors.append('missing required later chapter')
    # Split reader routes must use the approved documentation rail, rather
    # than promoting a second, competing "detailed study" as the main article.
    if 'name="ebs-derived-concept-view" content="article"' in content:
        rail=re.search(r'<aside id="page-links"[^>]*>[\s\S]*?</aside>',content)
        docs=re.search(r'<section id="explore-research"[^>]*>[\s\S]*?</section>',content)
        expected=('definition-catalogue','unique-formulations','occurrence-register',
                  'lexical-analysis','comparative-studies','research-coverage')
        if not rail or not docs:
            errors.append('missing research documentation rail or chapter')
        else:
            rail=rail.group(0); docs=docs.group(0)
            if ('<h2 id="evidence-title">Research documentation</h2>' not in rail
                    or not re.search(r'<a\b[^>]*href="#explore-research"[^>]*>Explore the source data</a>',rail)
                    or re.search(r'href="research\.html(?:#|")',rail)
                    or 'Read the detailed study' in rail):
                errors.append('legacy competing study navigation in reader rail')
            if any('href="sources.html#'+anchor+'"' not in rail or
                   'href="sources.html#'+anchor+'"' not in docs for anchor in expected):
                errors.append('missing source-register documentation category')
            if len(re.findall(r'<details\b[^>]*>',docs))<6 or re.search(r'<details\b[^>]*\bopen(?:\s|=|>)',docs):
                errors.append('source documentation is not grouped into closed disclosures')
    return errors
def main():
    directory=(ROOT/'concepts.html').read_text(encoding='utf-8')
    slugs=sorted(set(re.findall(r'href="/study/([a-z0-9-]+)/(?:index\.html|article\.html)"',directory)))
    problems=[]
    for slug in slugs:
        name='article.html' if slug in ('anapanasati','uposatha') else 'index.html'
        path=ROOT/'study'/slug/name
        errors=inspect(path.read_text(encoding='utf-8'))
        if errors: problems.append((slug,errors))
    print(f'{len(slugs)} concept reader articles checked; {len(problems)} structural failures')
    for slug,errors in problems: print(slug,errors)
    return 1 if problems else 0
if __name__=='__main__': sys.exit(main())
