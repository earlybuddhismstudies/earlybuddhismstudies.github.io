import hashlib
import json
import re
import unittest
from check_research_status import ROOT, stage, audit, block


class Evidence(unittest.TestCase):
    def setUp(self):
        self.item = next(r for r in json.loads((ROOT/'scripts/concept-reviews.json').read_text())
                         if r['concept']=='anapanasati' and r['base']=='an9.1' and r['witness']=='ma57')
        self.page = (ROOT/'study/anapanasati/index.html').read_text()

    def test_grouped_segments(self):
        del self.item['comparison'], self.item['finding']
        self.item['originals']['pali'] = 'https://suttacentral.net/an9.1/pli/ms#22-26.2'
        self.assertEqual(stage(self.item, self.page), 'originals')
        self.item['originals']['pali'] = 'https://suttacentral.net/an9.1/pli/ms#22-.2'
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_levels(self):
        self.assertEqual(stage(None, self.page), 'identified')
        self.assertEqual(stage(self.item, self.page), 'finding')
        del self.item['finding']
        self.assertEqual(stage(self.item, self.page), 'comparison')
        del self.item['comparison']
        self.assertEqual(stage(self.item, self.page), 'originals')

    def illustration(self, anchor):
        rows = json.loads((ROOT/'scripts/concept-reviews.json').read_text())
        item = next(r for r in rows if r.get('comparison',{}).get('id')==anchor)
        match = re.search(r'(?P<heading><h3 id="'+re.escape(anchor)+r'">[^<]+</h3>)\s*'
                          r'(?P<figure><figure class="ebs-illustrated-passage(?: ebs-illustrated-passage--(?:stacked|compact))?">.*?</figure>)',
                          self.page, re.S)
        self.assertIsNotNone(match, 'Missing compact illustration fixture '+anchor)
        parts = dict(match.groupdict(), block=match[0])
        for key, pattern in (('paragraph', r'<p>.*?</p>'),
                             ('image', r'<img\b[^>]*>'),
                             ('caption', r'<figcaption>.*?</figcaption>')):
            found = re.findall(pattern, parts['figure'], re.S)
            self.assertEqual(len(found), 1, 'Expected one '+key+' in '+anchor)
            parts[key] = found[0]
        return item, parts

    def test_compact_illustrations_preserve_reviewed_bytes(self):
        for anchor in ('four-approaches','rain-on-dust'):
            with self.subTest(anchor=anchor):
                item, parts = self.illustration(anchor)
                captured = {}
                self.assertEqual(stage(item,self.page,captured),'finding')
                original = parts['heading'] + parts['paragraph']
                self.assertEqual(captured['comparison'], original)
                self.assertEqual(hashlib.sha256(original.encode()).hexdigest(),
                                 item['comparison']['sha256'])
                self.assertNotIn('<figure', captured['comparison'])
                self.assertNotIn(parts['caption'], captured['comparison'])
                for source in [item['originals']['pali'], *item['originals']['chinese']]:
                    self.assertIn('href="'+source+'"', captured['comparison'])

    def test_floating_illustrations(self):
        for anchor in ('four-approaches','rain-on-dust'):
            with self.subTest(anchor=anchor):
                item, parts = self.illustration(anchor)
                image = parts['image'].replace(' class="ebs-illustrated-passage__image"', '', 1)
                legacy = (parts['heading']+'\n'
                          '<figure class="ana-visual-figure ana-visual-illustration">\n'+
                          image+'\n'+parts['caption']+'\n</figure>\n'+parts['paragraph'])
                page = self.page.replace(parts['block'], legacy, 1)
                captured = {}
                self.assertEqual(stage(item,page,captured),'finding')
                self.assertEqual(captured['comparison'], parts['heading']+parts['paragraph'])
                changed = page.replace(parts['paragraph'], '<p>New wording</p>'+parts['paragraph'], 1)
                with self.assertRaisesRegex(ValueError, 'Recheck changed passage '+anchor):
                    stage(item,changed)

    def test_compact_stacked_variant(self):
        item, parts = self.illustration('rain-on-dust')
        stacked = re.sub(r'class="ebs-illustrated-passage(?: ebs-illustrated-passage--compact)?"',
                         'class="ebs-illustrated-passage ebs-illustrated-passage--stacked"', parts['block'], count=1)
        self.assertEqual(stage(item,self.page.replace(parts['block'], stacked, 1)), 'finding')

    def test_compact_changes_require_review(self):
        for anchor in ('four-approaches','rain-on-dust'):
            item, parts = self.illustration(anchor)
            changes = {
                'wording': parts['paragraph'].replace('<p>', '<p>New wording. ', 1),
                'paragraph_source': parts['paragraph'].replace(item['originals']['pali'],
                                                               'https://example.invalid/changed', 1),
            }
            for name, paragraph in changes.items():
                with self.subTest(anchor=anchor, change=name):
                    # The original source link still exists in the caption; it
                    # cannot substitute for the changed reviewed paragraph.
                    changed = parts['block'].replace(parts['paragraph'], paragraph, 1)
                    self.assertIn(parts['caption'], changed)
                    with self.assertRaisesRegex(ValueError, 'Recheck changed passage '+anchor):
                        stage(item,self.page.replace(parts['block'], changed, 1))

    def test_compact_malformed_structure_is_not_skipped(self):
        item, parts = self.illustration('rain-on-dust')
        cases = {
            'extra_paragraph': parts['block'].replace(parts['paragraph'],
                                                     parts['paragraph']+'<p>Unreviewed addition.</p>', 1),
            'extra_heading': parts['block'].replace(parts['paragraph'],
                                                   '<h3>Another topic</h3>'+parts['paragraph'], 1),
            'missing_image': parts['block'].replace(parts['image'], '', 1),
            'wrong_body': parts['block'].replace('ebs-illustrated-passage__body', 'unrelated-body', 1),
            'missing_body_close': parts['block'].replace('</div>', '', 1),
            'missing_caption_close': parts['block'].replace('</figcaption>', '', 1),
            'paragraph_only_in_caption': parts['block'].replace(parts['paragraph'], '', 1).replace(
                parts['caption'], '<figcaption>'+parts['paragraph']+'</figcaption>', 1),
        }
        for name, changed in cases.items():
            with self.subTest(structure=name):
                with self.assertRaisesRegex(ValueError, 'Recheck changed passage rain-on-dust'):
                    stage(item,self.page.replace(parts['block'], changed, 1))

    def test_compact_recognition_does_not_consume_next_topic(self):
        first, parts = self.illustration('rain-on-dust')
        following, following_parts = self.illustration('four-approaches')
        page = self.page.replace(parts['block'],
                                 parts['block']+'\n<h3 id="intervening-topic">Intervening topic</h3>'
                                 '<p>Independent prose must remain outside the reviewed passage.</p>', 1)
        for item, expected in ((first, parts), (following, following_parts)):
            with self.subTest(anchor=item['comparison']['id']):
                captured = {}
                self.assertEqual(stage(item,page,captured), 'finding')
                self.assertEqual(captured['comparison'], expected['heading']+expected['paragraph'])


    def test_nested_sections_keep_later_reviewed_passages(self):
        passage = '<p id="result">Reviewed <a href="#comparison">finding</a>.</p>'
        spec = dict(id='result', sha256=hashlib.sha256(passage.encode()).hexdigest())
        pattern = r'<p id="KEY">.*?</p>'
        page = ('<section id="research-findings"><section id="new-topic">'
                '<section id="nested">Other material</section></section>\n'
                + passage + '</section><section id="elsewhere">Unrelated material</section>')
        self.assertEqual(block(page, 'research-findings', spec, pattern), passage)
        # Exact byte and uniqueness verification is still mandatory.
        with self.assertRaisesRegex(ValueError, 'Recheck changed passage result'):
            block(page.replace('Reviewed ', 'Changed '), 'research-findings', spec, pattern)
        with self.assertRaisesRegex(ValueError, 'Missing or duplicate anchor result'):
            block(page + passage, 'research-findings', spec, pattern)

    def test_nested_section_match_cannot_escape_container(self):
        passage = '<p id="result">Reviewed finding.</p>'
        spec = dict(id='result', sha256=hashlib.sha256(passage.encode()).hexdigest())
        pattern = r'<p id="KEY">.*?</p>'
        invalid = (
            '<section id="research-findings"><section>Nested</section></section>'
            '<section id="elsewhere">' + passage + '</section>',
            '<section id="research-findings"><section>Unclosed' + passage + '</section>',
            '<section id="research-findings"></section>'
            '<section id="research-findings">' + passage + '</section>',
        )
        for page in invalid:
            with self.subTest(page=page):
                with self.assertRaisesRegex(ValueError, 'Recheck changed passage result'):
                    block(page, 'research-findings', spec, pattern)

    def test_section_markers_in_comments_and_scripts_are_not_boundaries(self):
        passage = '<p id="result">Reviewed finding.</p>'
        spec = dict(id='result', sha256=hashlib.sha256(passage.encode()).hexdigest())
        page = ('<section id="research-findings">\n<!-- </section> -->'
                '<script>const text = "</section>";</script>' + passage + '</section>')
        self.assertEqual(block(page, 'research-findings', spec, r'<p id="KEY">.*?</p>'), passage)

    def test_current_nivarana_finding_retains_exact_previously_reviewed_bytes(self):
        item = next(r for r in json.loads((ROOT/'scripts/concept-reviews.json').read_text())
                    if r['concept'] == 'nivarana' and r['base'] == 'an10.20'
                    and r['witness'] == 'ea46.2')
        page = (ROOT/'study/nivarana/index.html').read_text()
        captured = {}
        self.assertEqual(stage(item, page, captured), 'finding')
        self.assertEqual(hashlib.sha256(captured['finding'].encode()).hexdigest(),
                         item['finding']['sha256'])

    def test_stale(self):
        with self.assertRaises(ValueError):
            stage(self.item, self.page.replace(self.item['originals']['pali'], 'changed'))

    def test_no_shortcut(self):
        del self.item['comparison']
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_wrong_edition(self):
        self.item['originals']['chinese'] = ['https://suttacentral.net/ma57']
        with self.assertRaises(ValueError):
            stage(self.item, self.page)

    def test_duplicate_or_orphan(self):
        for items in ([self.item], [self.item, self.item]):
            with self.assertRaises(ValueError):
                audit({'concepts':{}}, items, lambda slug: '')

    def test_co_mention(self):
        data = {'concepts':{'pilot':{'pairs':[dict(base='mn78',witness='ma179',status='same-block')]}}}
        self.assertEqual(audit(data, [], lambda slug: '')['pilot'][0]['stage'], 'identified')
