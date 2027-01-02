import unittest,json
from pathlib import Path
from research_memory import events, keys, check_append, name, prepare

class Memory(unittest.TestCase):
    def setUp(self):
        self.row=dict(id='a',kind='question',status='open',revision='a'*40,
                      pages=['study/sati/index.html#example'],sources=['https://suttacentral.net/mn10'],
                      note='question',limits='scope',blobs={'study/sati/index.html':'b'*40})

    def test_change(self):
        self.assertTrue(events(json.dumps(self.row),{})[0]['recheck'])
        self.assertFalse(events(json.dumps(self.row),self.row['blobs'])[0]['recheck'])

    def test_maintainer_audit_dependency(self):
        path = '_maintainers/jhana/parallel-inventory-20261227/review-batch.json'
        row = dict(self.row, blobs=dict(self.row['blobs'], **{path:'c'*40}))
        self.assertFalse(events(json.dumps(row),row['blobs'])[0]['recheck'])
        self.assertEqual(events(json.dumps(row),self.row['blobs'])[0]['recheck'],[path])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs={path:'c'*40})),{})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs=dict(self.row['blobs'], **{'unrelated.py':'c'*40}))),{})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row,blobs=dict(self.row['blobs'], **{path:'invalid'}))),{})

    def test_exact_legacy_fragment_fingerprint(self):
        path = '_page_requests/ethical-purification-in-early-buddhism/fruits.fragment'
        historical = dict(self.row, id='ethical-purification-joy-without-comparison-20261228',
                          blobs=dict(self.row['blobs'], **{path:'8768201b98cecd8b72e9b17db793d6c7708dfb0c'}))
        self.assertFalse(events(json.dumps(historical), historical['blobs'])[0]['recheck'])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, id='unrelated-event')), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{path:'c'*40}))), {})

    def test_exact_uddana_checkpoint_dependencies(self):
        pinned = {
            "_collections/manifest.json": "2f0ee1972b895f5402862003dfac1daa80fced0b",
            "_collections/README.md": "3cf09ef95da3479564905bd121c814e78ec166b9",
            "scripts/check-uddana.py": "3b84690e0bba2c4792e9819b13ae0a3eadecbcad",
            "texts/library.html": "0dd88ca05026d6e8b42babbfb048caae8275cf4f"
        }
        historical = dict(self.row, id='uddana-recitation-summary-structure-20261228',
                          blobs=dict(self.row['blobs'], **pinned))
        self.assertFalse(events(json.dumps(historical), historical['blobs'])[0]['recheck'])
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, id='unrelated-event')), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{'scripts/check-uddana.py':'c'*40}))), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, blobs=dict(historical['blobs'], **{'unrelated.py':'c'*40}))), {})

    def test_exact_dn8_checkpoint_dossier(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        historical = next(row for line in path.read_text().splitlines()
                          if (row := json.loads(line))['id']
                          == 'dn8-comparative-propagation-20261230')
        raw = json.dumps(historical)
        derived = events(raw, historical['blobs'])[0]
        dossier = '_page_requests/dn8/research-review.md'
        self.assertEqual(derived['sources'], historical['sources']+[dossier])
        self.assertEqual(derived['status'], 'open')
        self.assertEqual(derived['recheck'], [])
        self.assertEqual(derived['blobs'], historical['blobs'])
        current = dict(historical['blobs']); current[dossier] = 'c'*40
        self.assertEqual(events(raw, current)[0]['recheck'], [dossier])
        self.assertEqual(json.dumps(historical), raw)
        for change in (dict(note=historical['note']+' Altered.'),
                       dict(revision='a'*40), dict(id='unrelated-event'),
                       dict(blobs=dict(historical['blobs'], **{dossier:'c'*40}))):
            with self.assertRaises(ValueError):
                events(json.dumps(dict(historical, **change)), {})

    def test_exact_dn8_pelliot_catalogue_dossier(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        historical = next(row for line in path.read_text().splitlines()
                          if (row := json.loads(line))['id']
                          == 'dn8-pelliot-catalogue-20261231')
        raw = json.dumps(historical)
        dossier = '_page_requests/dn8/research-review.md'
        derived = events(raw, historical['blobs'])[0]
        self.assertEqual(derived['sources'], historical['sources']+[dossier])
        self.assertEqual(derived['status'], historical['status'])
        self.assertEqual(derived['recheck'], [])
        self.assertEqual(derived['blobs'], historical['blobs'])
        self.assertEqual(json.dumps(historical), raw)
        current = dict(historical['blobs']); current[dossier] = 'c'*40
        self.assertEqual(events(raw, current)[0]['recheck'], [dossier])
        for change in (dict(note=historical['note']+' Altered.'),
                       dict(revision='a'*40), dict(id='unrelated-event'),
                       dict(blobs=dict(historical['blobs'], **{dossier:'c'*40}))):
            with self.assertRaises(ValueError):
                events(json.dumps(dict(historical, **change)), {})

    def historical_parallel_event(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        return next(row for line in path.read_text().splitlines()
                    if (row := json.loads(line))['id']
                    == 'ethical-purification-parallel-propagation-20261228')

    def test_exact_parallel_checkpoint_recovered_sources(self):
        historical = self.historical_parallel_event()
        raw = json.dumps(historical)
        recovered = {
            'themes/vinaya/recognition-and-joy.html': '91aa2ce3f0484f32730c821b71b157635065ebad',
            'study/dhammavicaya/index.html': 'f9684209ef612ede35104d4dececfa6f23e37eab'
        }
        pinned = dict(historical['blobs'], **recovered)
        derived = events(raw, pinned)[0]
        self.assertEqual(derived['blobs'], pinned)
        self.assertEqual(derived['recheck'], [])
        self.assertEqual({key: derived[key] for key in historical if key != 'blobs'},
                         {key: value for key, value in historical.items() if key != 'blobs'})
        self.assertEqual(json.dumps(historical), raw)
        for path in pinned:
            for change in ('changed', 'missing'):
                with self.subTest(path=path, change=change):
                    current = dict(pinned)
                    if change == 'changed':
                        current[path] = 'c'*40
                    else:
                        del current[path]
                    self.assertEqual(events(raw, current)[0]['recheck'], [path])
        self.assertEqual(events(raw, historical['blobs'])[0]['recheck'], sorted(recovered))

    def test_parallel_checkpoint_repair_requires_complete_historical_record(self):
        historical = self.historical_parallel_event()
        changes = {
            'id': dict(id='unrelated-event'),
            'revision': dict(revision='a'*40),
            'kind': dict(kind='conclusion'),
            'status': dict(status='open'),
            'pages': dict(pages=list(reversed(historical['pages']))),
            'source-order': dict(sources=list(reversed(historical['sources']))),
            'source-anchor': dict(sources=[s.replace('#DVC-S017', '#other')
                                          for s in historical['sources']]),
            'extra-source': dict(sources=historical['sources']+['other.html']),
            'recorded-hash': dict(blobs=dict(historical['blobs'],
                                            **{'texts/mn117.html': 'c'*40})),
            'note': dict(note=historical['note']+' Changed.'),
            'limits': dict(limits=historical['limits']+' Changed.'),
            'extra-field': dict(unrelated=True)
        }
        for label, change in changes.items():
            with self.subTest(change=label):
                with self.assertRaises(ValueError):
                    events(json.dumps(dict(historical, **change)), {})

    def test_exact_january2_checkpoint_compatibility(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        expected = {
            'mn140-adhitthana-reception-20270102',
            'mn140-title-formula-reception-20270102',
            'an361-ma13-ethical-agency-20270102',
            'mn140-bendall-original-20270102',
            'dn5-hoernle580-edition-20270102',
            'dn5-sht3789-toch784-20270102',
            'dn5-sht3789-uddana-propagation-20270102',
            'jh-dn27-mn99-witness-families-20270102',
            'sn321-light-dark-20270102',
            'jh-dn22-mn56-derge-sf286-20270102',
            'sn321-sangiti-countercheck-20270102',
            'jh-dn21-mn100-auditory-emergence-20270102',
            'mn135-suka-karmavibhanga-20270102',
            'mn135-khotanese-kudo-20270102',
            'mn135-nepal-schoyen-20270102',
        }
        historic = [r for line in path.read_text().splitlines()
                    if (r := json.loads(line))['id'] in expected]
        self.assertEqual({r['id'] for r in historic}, expected)
        for row in historic:
            with self.subTest(id=row['id']):
                raw = json.dumps(row)
                result = events(raw, row['blobs'])[0]
                self.assertEqual(result['status'], 'open')
                self.assertEqual(result['original_status'], row['status'])
                self.assertEqual(result['note'], row['finding'])
                self.assertTrue(result['limits'])
                self.assertEqual(result['legacy_source_labels'], row['sources'])
                self.assertEqual(result['legacy_page_labels'], row['pages'])
                self.assertEqual(result['revision'], row['revision'])
                self.assertEqual(result['blobs'], row['blobs'])
                self.assertEqual(result['recheck'], [])
                self.assertEqual(set(result['pages']),
                                 {p for p in row['pages'] if p.split('#')[0].endswith('.html')})
                self.assertEqual(json.dumps(row), raw)
                first = next(iter(row['blobs']))
                changed = dict(row['blobs'], **{first: 'c'*40})
                self.assertEqual(events(raw, changed)[0]['recheck'], [first])
                for modification in (dict(finding=row['finding']+' Altered.'),
                                     dict(revision='a'*40), dict(id='unrelated-event'),
                                     dict(blobs=changed), dict(unknown_field=True)):
                    with self.assertRaises(ValueError):
                        events(json.dumps(dict(row, **modification)), row['blobs'])

    def test_exact_later_january2_checkpoint_compatibility(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        expected = {
            'jh-mn119-mn138-mn32-sn2295-sn615-20270102',
            'mn135-tibetan-narthang-lhasa-20270102',
            'an5-151-160-hearing-preserving-dhamma-20270102',
            'mn135-tibetan-accumulated-action-20270102',
            'jh-mn45-mn101-mn27-mn107-mn112-20270102',
            'mn135-tocharian-remorse-20270102',
            'mn135-khotanese-expanded-review-20270102',
            'jh-dn26-dn25-path-t112-20270102',
            'mn135-sogdian-turfan-20270102',
            'jh-mn102-d294-vinaya-carriers-20270102',
            'mn135-tocharian-cetom-review-20270102',
            'jh-mn59-mn139-sht-reuse-20270102',
            'mn135-tocharian-huard-opening-20270102',
            'an5-161-170-resentment-correction-conditions-20270102',
            'mn135-tocharian-maitreya-scope-20270102',
            'mn135-tibetan-rkts-expanded-inventory-20270102',
            'jh-sht-v-latency-vinaya-1204-20270102',
            'mn135-gondhla-namgyal-collation-20270102',
            'an5-171-180-householder-conduct-and-progression-20270102',
            'mn135-lang-manuscript-method-20270102',
            'jhana-frozen-inventory-routing-complete-20270102',
            'mn135-sogdian-l93-titus-20270102',
            'mn135-edition-and-sce-controls-20270102',
            'an5-181-190-ascetic-practice-motivation-20270102',
            'jhana-worldly-dhyana-vinaya-counterevidence-and-awakening-routes-20270102',
            'mn135-fukita-cambridge-edition-20270102',
            'mn61-vyakhyayuktitika-20270102',
            'jhana-sf288-exact-sht40-and-legacy-dispositions-20270102',
            'd4060-ethical-excerpts-20270102',
            'an5-191-200-brahmins-discernment-and-escape-20270102',
            'd4060-conduct-conflict-conceit-20270102',
            'jhana-jain-originals-bounded-locator-reconciliation-20270102',
            'd4060-equanimity-faith-20270102',
            'd4060-impermanence-similes-20270102',
            'jhana-householder-ethical-fragment-reconciliation-20270102',
            'an5-201-210-respect-obstructions-and-daily-practice-20270102',
            'd4060-arthavistara-listening-20270102',
            'arthavistara-fragments-joy-20270102',
            'an5-211-220-ethical-conduct-patience-and-confidence-20270102',
            'arthavistara-four-london-fragments-20270102',
            'jhana-sf40-quoted-sanskrit-reconciliation-20270102',
            'arthavistara-turfan-inventory-gilgit-20270102',
            'd4060-nonretaliation-recollection-ocean-20270102',
            'an5-221-230-travel-residence-and-household-relations-20270102',
            'd4060-balanced-effort-seed-20270102',
            'd4060-final-folio-gradual-discourse-20270102',
            'an5-231-240-resident-monks-compassion-and-discernment-20270102',
            'arthavistara-turfan-bilingual-reflections-20270102',
        }
        revised = {
            'an5-151-160-hearing-preserving-dhamma-20270102': 'ae91e07795558da973b2e097108d0461ea112e93',
            'mn135-gondhla-namgyal-collation-20270102': '59e384cd15d2c6781c3cb10c1c0097043967ba7f',
            'jhana-frozen-inventory-routing-complete-20270102': 'cf489cb706122f7653dcd66c0d4efb0417848892',
            'jhana-worldly-dhyana-vinaya-counterevidence-and-awakening-routes-20270102': '342c926d4410877f066c978c4024cefc06efdf3e',
            'd4060-equanimity-faith-20270102': 'ce9282504c09aa417a9b5eb7fe98caa1445583a9',
            'd4060-impermanence-similes-20270102': 'd16d12405be0e94941bd7eb26c070102d7bdaeb7',
            'd4060-arthavistara-listening-20270102': 'ce4dbca48ad06e30d9cdc0fb99a1467990d8f6b4',
            'd4060-nonretaliation-recollection-ocean-20270102': 'cec6bc0d17c3f6f3a9027f9f8a473cdf108c76e4',
        }
        corrections = {
            'jh-mn102-d294-vinaya-carriers-20270102': {
                'from-the-gross-to-the-subtle.html': 'f0f7ffd48f13fd3d9b06654a7bd889a66142e5f9',
            },
            'an5-161-170-resentment-correction-conditions-20270102': {
                'one-path-many-perspectives.html': '861331edef8ae27f19490b44867ab5fc979ff9b3',
                'assets/language/sv/one-path-many-perspectives.json': 'ac8f9b73b9a19574a65300bb0a4b441beb25c8d3',
            },
            'd4060-conduct-conflict-conceit-20270102': {
                'ethical-purification-in-early-buddhism-research.html': 'c9fdaefe62da11b6e9683397b7fa8ef2fa9f9988',
            },
            'arthavistara-fragments-joy-20270102': {
                'ethical-purification-in-early-buddhism-research.html': '26f81c2e5fa4825f083ca92d6f4a68828a6697e1',
                'ethical-purification-in-early-buddhism.html': '56ac5578b95d2914d441789d6e9ecb6762f426be',
                'assets/language/sv/ethical-purification-in-early-buddhism.json': 'd74d80824f92465ed1317a0d0dafa0dae90e170b',
                'assets/language/sv/ethical-purification-in-early-buddhism-research.json': '4c09e8fbe8bcd03a5c63e778fba1c4394b16eb02',
            },
        }
        rows = [r for line in path.read_text().splitlines()
                if (r := json.loads(line))['id'] in expected]
        self.assertEqual({r['id'] for r in rows}, expected)
        for row in rows:
            key = row['id']
            with self.subTest(id=key):
                raw = json.dumps(row)
                blobs = {p: v['sha'] if isinstance(v, dict) else v
                         for p, v in row['blobs'].items()}
                blobs.update(corrections.get(key, {}))
                derived = events(raw, blobs)[0]
                self.assertEqual(derived['revision'], revised.get(key, row['revision']))
                self.assertEqual(derived['blobs'], blobs)
                self.assertEqual(derived['status'], 'open')
                self.assertEqual(derived['note'], row['finding'])
                self.assertTrue(derived['limits'])
                self.assertEqual(derived['legacy_source_labels'], row['sources'])
                self.assertEqual(derived['legacy_page_labels'], row.get('pages', row.get('targets')))
                self.assertEqual(derived['recheck'], [])
                self.assertEqual(json.dumps(row), raw)
                if key in revised:
                    self.assertEqual(derived['legacy_original_revision'], row['revision'])
                if blobs != row['blobs']:
                    self.assertEqual(derived['legacy_original_blobs'], row['blobs'])
                first = next(iter(blobs))
                changed = dict(blobs, **{first: 'c'*40})
                self.assertEqual(events(raw, changed)[0]['recheck'], [first])
                for modification in (dict(finding=row['finding']+' Altered.'),
                                     dict(revision='a'*40), dict(id='unrelated-event'),
                                     dict(blobs=changed), dict(unknown_field=True)):
                    with self.assertRaises(ValueError):
                        events(json.dumps(dict(row, **modification)), blobs)

    def test_exact_mn122_scope_repair(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        rows = [json.loads(line) for line in path.read_text().splitlines()]
        ids = {'ethical-purification-mn122-related-propagation-20261229',
               'ethical-purification-mn122-upayika-quotation-20261229'}
        historical = [r for r in rows if r['id'] in ids]
        self.assertEqual(len(historical), 2)
        for row in historical:
            with self.subTest(id=row['id']):
                self.assertNotIn('limits',row)
                result = events(json.dumps(row),row['blobs'])[0]
                self.assertEqual(result['status'],'open')
                self.assertTrue(result['limits'])
                self.assertFalse(result['recheck'])
                with self.assertRaises(ValueError):
                    events(json.dumps(dict(row,note=row['note']+' Changed.')),row['blobs'])

    def historical_partial_events(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        ids = {'collections-uddana-sanskrit-tibetan-20261228',
         'ethical-purification-additional-tibetan-quotations-20261228',
         'ethical-purification-indic-tibetan-witness-review-20261228',
         'ethical-purification-mn117-print-scans-20261228',
         'ethical-purification-sht-20261228'}
        rows = [row for line in path.read_text().splitlines()
                if (row := json.loads(line))['id'] in ids]
        self.assertEqual({row['id'] for row in rows}, ids)
        return rows

    def test_partial_checkpoints_preserve_scope_and_rechecks(self):
        expected = {'collections-uddana-sanskrit-tibetan-20261228': ('4f6f55a5a3e555c02038d77ff7ace2468b29c63e', None),
         'ethical-purification-additional-tibetan-quotations-20261228': ('f2eb2e8875b5987fca2d4aae5828b98d96c98e19',
                                                                         {'ethical-purification-in-early-buddhism.html': '65a4b1139982410bec3b89d3de85b0ef32ca2bed',
                                                                          'study/ethical-purification-witness-review.html': '6c28f278256c9edca0f4662a4e214d1bba0f24e2',
                                                                          'texts/mn117.html': '3faf400b4b0878c64b7423baf377f3ac897019ff'}),
         'ethical-purification-indic-tibetan-witness-review-20261228': ('c49904e477f6fed3c83e92c05085c52ea0112916',
                                                                        None),
         'ethical-purification-mn117-print-scans-20261228': ('8b6471ab607c37a5a7b8924c14cdd9c3d83d795c',
                                                             {'ethical-purification-in-early-buddhism.html': 'ba1f7870c69c5e20b15feba4563a68a33ba92a3c',
                                                              'study/dhammavicaya/index.html': '50640dda2144ef16e895c0601b0f5e1ab14ef722',
                                                              'study/ethical-purification-witness-review.html': '9ff4749585c3ac91939fd21466ac2dfe99417a6c',
                                                              'texts/mn117.html': '95febfcae49412b4ce15031e359248598858c9ef'}),
         'ethical-purification-sht-20261228': ('e3e2772c7ec8b746aae2e3c35229e7a591612a91',
                                               {'ethical-purification-in-early-buddhism.html': '441728256fd904da2d6768fad46b62e19482d7d1',
                                                'study/ethical-purification-witness-review.html': 'dc06508f247234618e05970b29a3940b770aab5d',
                                                'texts/mn60.html': '59d8ef41fbc623f977a722dd7de45bc83aace382'})}
        for historical in self.historical_partial_events():
            with self.subTest(event=historical['id']):
                revision, recovered = expected[historical['id']]
                pinned = recovered if recovered is not None else historical.get('revision_blobs', historical.get('blobs'))
                raw = json.dumps(historical)
                derived = events(raw, pinned)[0]
                self.assertEqual(derived['status'], 'open')
                self.assertEqual(derived['original_status'], 'partial')
                self.assertEqual(derived['revision'], revision)
                self.assertEqual(derived['blobs'], pinned)
                original_urls = [s for s in historical['sources'] if s.startswith('https://')]
                self.assertEqual(derived['sources'], sorted(pinned)+original_urls)
                if historical['id'] == 'collections-uddana-sanskrit-tibetan-20261228':
                    self.assertEqual(original_urls, ['https://suttacentral.net/sf36', 'https://suttacentral.net/dn14'])
                    self.assertEqual(len(derived['blobs']), 8)
                self.assertEqual(derived['legacy_source_labels'], historical['sources'])
                self.assertIn('publication', derived['legacy_source_basis'])
                self.assertIn('no', derived['legacy_revision_basis'])
                self.assertEqual(derived['recheck'], [])
                for key in historical.keys()-{'status', 'sources'}:
                    self.assertEqual(derived[key], historical[key])
                self.assertEqual(json.dumps(historical), raw)
                for path in pinned:
                    for change in ('changed', 'missing'):
                        with self.subTest(path=path, change=change):
                            current = dict(pinned)
                            if change == 'changed':
                                current[path] = 'c'*40
                            else:
                                del current[path]
                            self.assertEqual(events(raw, current)[0]['recheck'], [path])
                self.assertEqual(events(raw, {})[0]['recheck'], sorted(pinned))

    def test_partial_checkpoint_repair_requires_complete_historical_record(self):
        for historical in self.historical_partial_events():
            changes = {
                'id': dict(id='unrelated-event'),
                'kind': dict(kind='question'),
                'status-open': dict(status='open'),
                'status-reviewed': dict(status='reviewed'),
                'pages': dict(pages=list(reversed(historical['pages']))),
                'source-order': dict(sources=list(reversed(historical['sources']))),
                'extra-source': dict(sources=historical['sources']+['other.html']),
                'note': dict(note=historical['note']+' Changed.'),
                'limits': dict(limits=historical['limits']+' Changed.'),
                'revision': dict(revision='a'*40),
                'original-status': dict(original_status='reviewed')
            }
            if 'revision_blobs' in historical:
                changes['recorded-hash'] = dict(revision_blobs=dict(
                    historical['revision_blobs'], **{'texts/mn60.html': 'c'*40}))
            if 'blobs' in historical:
                changes['recorded-hash'] = dict(blobs=dict(
                    historical['blobs'], **{'_collections/manifest.json': 'c'*40}))
                changes['extra-fingerprint'] = dict(blobs=dict(
                    historical['blobs'], **{'unrelated.py': 'c'*40}))
            if any(s.startswith('https://') for s in historical['sources']):
                changes['source-url'] = dict(sources=[s+'?changed' if s.startswith('https://') else s
                                                       for s in historical['sources']])
            for label, change in changes.items():
                with self.subTest(event=historical['id'], change=label):
                    with self.assertRaises((ValueError, KeyError)):
                        events(json.dumps(dict(historical, **change)), {})
        with self.assertRaises(ValueError):
            events(json.dumps(dict(self.row, status='partial')), {})

    def test_history(self):
        raw=json.dumps(self.row)+'\n'
        later=raw+json.dumps(dict(self.row,id='b',supersedes='a'))
        check_append(raw,later)
        self.assertTrue(events(later,{})[0]['retired'])
        with self.assertRaises(ValueError): check_append(later,raw)
        with self.assertRaises(ValueError): events(raw+raw,{})
        with self.assertRaises(ValueError): events(json.dumps(dict(self.row,supersedes='b')),{})

    def test_refs(self):
        self.assertEqual(keys('https://suttacentral.net/mn61/pli/ms#11.10'),['mn61','mn61:11.10'])
        self.assertEqual(keys('https://suttacentral.net/mn61/en/sujato#11.10'),['mn61'])
        self.assertEqual(keys('https://example.com/mn61'),[])
        self.assertEqual(name('study/sati/index.html'),'concept/sati')
        self.assertEqual(name('texts/dn1.html'),'textual/dn1')

    def test_exact_accumulated_action_checkpoint(self):
        path = Path(__file__).resolve().parents[1] / '_research-memory/events.jsonl'
        historical = next(row for line in path.read_text().splitlines()
                          if (row := json.loads(line))['id']
                          == 'ethical-purification-accumulated-action-20261229')
        derived = events(json.dumps(historical), historical['blobs'])[0]
        self.assertEqual(derived['status'], 'open')
        self.assertEqual(derived['legacy_source_labels'], historical['sources'])
        self.assertEqual(derived['recheck'], [])
        self.assertEqual(set(events(json.dumps(historical), {})[0]['recheck']), set(historical['blobs']))
        with self.assertRaises(ValueError):
            events(json.dumps(dict(historical, note=historical['note']+' altered')), {})

    def test_prepare(self):
        row = {k:v for k,v in self.row.items() if k not in ('revision','blobs')}
        raw = prepare(row,'a'*40,self.row['blobs'],'')
        self.assertEqual(json.loads(raw),self.row)
        with self.assertRaises(ValueError): prepare(row,'a'*40,self.row['blobs'],raw)
        with self.assertRaises(KeyError): prepare(row,'a'*40,{},'')
