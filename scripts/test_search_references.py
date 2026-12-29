"""Publication-index checks: planned pages, source isolation and existing routing."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest


MODULE = Path(__file__).with_name('build-search-references.py')


def load_module(path=MODULE):
    spec = importlib.util.spec_from_file_location('search_reference_builder', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def page(title, *urls):
    return '<title>' + title + '</title><header>Study</header>' + ''.join(
        '<p><a href="' + url + '">Source</a></p>' for url in urls)


class SearchReferencesTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.write('assets/similes/register.json', '{"motifs":[]}')
        self.builder = load_module()

    def write(self, name, content):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding='utf-8')

    def test_planned_page_is_indexed_without_publishing_any_file(self):
        self.write('a.html', page('Existing', 'https://suttacentral.net/mn5/en/sujato#1.1'))
        old = (self.root / 'a.html').read_text()
        planned = {'texts/mn5.html': page('New dedicated study — EBS',
                                         'https://suttacentral.net/mn5/pli/ms#2.1')}
        result = self.builder.build_index(self.root, planned)
        self.assertEqual(result[0]['pages'], [['/texts/mn5.html', 'New dedicated study'],
                                               ['/a.html', 'Existing']])
        self.assertEqual((self.root / 'a.html').read_text(), old)
        self.assertFalse((self.root / 'texts/mn5.html').exists())
        self.assertFalse((self.root / 'assets/search-references.json').exists())

    def test_unpublished_requests_never_enter_search(self):
        self.write('_page_requests/draft.html', page('Draft', 'https://suttacentral.net/mn5'))
        self.write('_other_source/draft.html', page('Draft', 'https://suttacentral.net/mn6'))
        result = self.builder.build_index(self.root, {
            '_page_requests/planned.html': page('Draft', 'https://suttacentral.net/mn7')})
        self.assertEqual(result, [])

    def test_archive_fragment_and_existing_companion_policy_remains(self):
        self.write('assets/similes/register.json', json.dumps({'motifs': [
            {'id': 'archived', 'selection': {'status': 'archive'}}]}))
        self.write('similes/archived.html', page('Archived', 'https://suttacentral.net/mn5'))
        self.write('fragment.html', '<p><a href="https://suttacentral.net/mn6">Source</a></p>')
        self.write('a.html', page('Earlier discussion', 'https://canon.pragmaticdharma.org/t/da21'))
        self.write('texts/dn1.html', page('Reviewed companion', 'https://suttacentral.net/da21#1'))
        result = self.builder.build_index(self.root)
        self.assertEqual([row['id'] for row in result], ['da21'])
        self.assertEqual(result[0]['pages'][0], ['/texts/dn1.html', 'Reviewed companion'])
        self.assertEqual(result[0]['url'], 'https://suttacentral.net/da21')

    def test_an662_reviewed_legacy_chinese_companions(self):
        self.write('a.html', page('Other', 'https://suttacentral.net/ma112'))
        self.write('texts/an6.62.html', page('Fire comparison',
            'https://dhammatalks.net/suttacentral/sc2016/sc/lzh/ma112.html#t0602b02',
            'https://dhammatalks.net/suttacentral/sc2016/sc/lzh/t58.html#t0855a14'))
        rows = {r['id']: r for r in self.builder.build_index(self.root)}
        for uid in ('ma112', 't58'):
            self.assertEqual(rows[uid]['pages'][0], ['/texts/an6.62.html', 'Fire comparison'])
        self.assertEqual(rows['ma112']['url'], 'https://suttacentral.net/ma112')

    def test_unsafe_planned_paths_are_rejected(self):
        for path in ('../outside.html', '/absolute.html', 'texts/../a.html',
                     'texts//a.html', 'texts\\a.html', 'a.json'):
            with self.subTest(path=path), self.assertRaises(ValueError):
                self.builder.render_index(self.root, {path: page('Example')})

    def test_existing_directory_order_is_preserved(self):
        self.write('study/term/index.html', page('Term', 'https://suttacentral.net/mn5'))
        self.write('study/term-other/index.html', page('Shared study', 'https://suttacentral.net/mn5'))
        result = self.builder.build_index(self.root)
        self.assertEqual(result[0]['pages'], [['/study/term/index.html', 'Term'],
                                               ['/study/term-other/index.html', 'Shared study']])

    def test_import_has_no_index_write(self):
        self.write('scripts/build-search-references.py', MODULE.read_text())
        self.write('assets/search-references.json', 'unchanged marker\n')
        self.write('texts/mn5.html', page('Example', 'https://suttacentral.net/mn5'))
        module = load_module(self.root / 'scripts/build-search-references.py')
        self.assertEqual((self.root / 'assets/search-references.json').read_text(),
                         'unchanged marker\n')
        self.assertEqual(len(json.loads(module.render_index(self.root))), 1)


if __name__ == '__main__':
    unittest.main()
