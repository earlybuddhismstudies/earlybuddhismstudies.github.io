"""Rebuild the EBS memory from a Git checkout. Search without network access."""
from collections import Counter, defaultdict
from hashlib import sha256
from html import unescape
import json, os, re, shutil, subprocess, sys
from pathlib import Path
from urllib.parse import urlsplit, unquote

LEDGER = '_research-memory/events.jsonl'
OUT = Path('research-memory')
HEX = re.compile('[0-9a-f]{40}')
SC = re.compile(r"""https://suttacentral\.net/[^"'<>\s]+""")
KINDS = {'question','definition','parallel','conclusion','counterevidence','decision'}


def git(*args):
    return subprocess.check_output(['git',*args]).decode()


def load(path):
    return json.loads(Path(path).read_text())


def encode(x):
    return json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'))


def plain(html):
    return ' '.join(unescape(re.sub('<[^>]*>',' ',html)).split())


def keys(url):
    u = urlsplit(unescape(url))
    parts = u.path.strip('/').split('/')
    if u.hostname!='suttacentral.net' or not re.fullmatch(r'[a-z][a-z0-9.-]*\d[a-z0-9.-]*',parts[0]):
        return []
    out = [parts[0]]
    if u.fragment and parts[1:] in ([],['pli','ms']):
        out.append(parts[0]+':'+unquote(u.fragment))
    return out


def name(path):
    if re.fullmatch(r'study/[^/]+/index.html',path):
        return 'concept/'+path.split('/')[1]
    if path.startswith('texts/') and path not in ('texts/dhamma-path.html','texts/dhamma-path-guide.html'):
        return 'textual/'+path[6:-5]
    if path=='buddhas-world.html':
        return 'atlas/buddhas-world'
    if '/' not in path and path not in ('research.html','index.html'):
        return 'thematic/'+path[:-5]
    return path[:-5]


def legacy_partial_event(r):
    # These exact published partial records need source-schema compatibility.
    # Match their entire canonical JSON, including scholarly limits and labels.
    # The first commit matches every recorded revision_blobs value; the second
    # is only a publication snapshot because that record supplied no hashes.
    # The third retains its explicitly declared revision and all eight blobs.
    # The final two retain verified publication snapshots, without inferring review dates.
    pins = {'ethical-purification-indic-tibetan-witness-review-20261228': {'digest': '2e23441e3055bc25044d50738798ad54e73789d91f4f1a857dfb19ce40735505',
                                                                    'revision': 'c49904e477f6fed3c83e92c05085c52ea0112916',
                                                                    'basis': 'Recorded page blobs match the '
                                                                             'exact introducing commit; no '
                                                                             'separate review revision was '
                                                                             'recorded.',
                                                                    'blobs': {'ethical-purification-in-early-buddhism.html': '7ce5730461d8bbdba733a231d7fd545770807eb6',
                                                                              'texts/mn60.html': '2a8191ab6242fe70fd7d45d789500c165b5bcad8',
                                                                              'texts/mn140.html': '8ae111c4fc7b30494285c092679d0dd9eedfcb7b',
                                                                              'study/ethical-purification-witness-review.html': 'c0288feb845fbb838e721bf1a258a1491238461f'}},
     'ethical-purification-additional-tibetan-quotations-20261228': {'digest': '2d3389b381fe0a35a23edbdbf501789ef1a21dcd88163e336e281dede1648876',
                                                                     'revision': 'f2eb2e8875b5987fca2d4aae5828b98d96c98e19',
                                                                     'basis': 'Exact introducing-commit '
                                                                              'publication snapshot; no review '
                                                                              'revision or blobs were recorded.',
                                                                     'blobs': {'ethical-purification-in-early-buddhism.html': '65a4b1139982410bec3b89d3de85b0ef32ca2bed',
                                                                               'texts/mn117.html': '3faf400b4b0878c64b7423baf377f3ac897019ff',
                                                                               'study/ethical-purification-witness-review.html': '6c28f278256c9edca0f4662a4e214d1bba0f24e2'}},
     'collections-uddana-sanskrit-tibetan-20261228': {'digest': '897c8d682d853ab1c21ae4fa44eeac081262b1b8d57f6f02d7023a623a7bdb27',
                                                      'revision': '4f6f55a5a3e555c02038d77ff7ace2468b29c63e',
                                                      'basis': 'All eight recorded dependency blobs verified at '
                                                               'the explicit declared revision; no revision was '
                                                               'inferred.',
                                                      'blobs': {'_collections/manifest.json': '6c884b78f8c51f9cd523edf424fbc4321c19ca7e',
                                                                '_collections/README.md': '73b89ad3000c15946a51d1d9c89deb2b83556a45',
                                                                '_collections/uddana-sanskrit-tibetan-20261228.json': '9752c527143543d52493aab48aaa6e29645f4fc5',
                                                                'scripts/check-uddana-sanskrit-tibetan.py': '366c500aaa2c06133814a3e0bf8b90fb55debeb9',
                                                                'texts/collections/uddana.html': '77265ceeba8fc83a1956f2f2abff71b750869c44',
                                                                'texts/collections/digha.html': 'e13549e9d9a50649d756f7a2859eb4ef7bc156fc',
                                                                'texts/collections/majjhima.html': '4cc6f91f8ea40be11ba9ad76e5cc51407ea5fa34',
                                                                'texts/collections/comparative-collections.html': 'f4a35b987f7968d2b811d4464f78ad452e3d88ba'}},
     'ethical-purification-sht-20261228': {'digest': '3ce569f30ad1110fd146c5c4c4ffc66a003951015436f9bca13bbd796aac03ba',
                                           'revision': 'e3e2772c7ec8b746aae2e3c35229e7a591612a91',
                                           'basis': 'Exact verified publication snapshot; no review revision or '
                                                    'blobs were recorded, and no source-review timing is '
                                                    'inferred.',
                                           'blobs': {'ethical-purification-in-early-buddhism.html': '441728256fd904da2d6768fad46b62e19482d7d1',
                                                     'study/ethical-purification-witness-review.html': 'dc06508f247234618e05970b29a3940b770aab5d',
                                                     'texts/mn60.html': '59d8ef41fbc623f977a722dd7de45bc83aace382'}},
     'ethical-purification-mn117-print-scans-20261228': {'digest': '213f557e9bf3af1c1fc994e19bdc4bb147eab390d496e5a06578c56271fb887d',
                                                         'revision': '8b6471ab607c37a5a7b8924c14cdd9c3d83d795c',
                                                         'basis': 'Exact verified publication snapshot; no '
                                                                  'review revision or blobs were recorded, and '
                                                                  'no source-review timing is inferred.',
                                                         'blobs': {'ethical-purification-in-early-buddhism.html': 'ba1f7870c69c5e20b15feba4563a68a33ba92a3c',
                                                                   'study/dhammavicaya/index.html': '50640dda2144ef16e895c0601b0f5e1ab14ef722',
                                                                   'study/ethical-purification-witness-review.html': '9ff4749585c3ac91939fd21466ac2dfe99417a6c',
                                                                   'texts/mn117.html': '95febfcae49412b4ce15031e359248598858c9ef'}}}
    # MN 7: recover the verified first-publication snapshot from the exact immutable open record.
    pins['mn7-inner-bath-purification-20261230'] = {'digest': '5bdec4a0bcdaa7780f4c06c38f9aeebd66db303047de7267aae9a72c69cf85b7',
     'revision': 'f5f34e1c5b1a21e27993262655cbf7170c11ae20',
     'basis': 'Exact first MN 7 propagation publication snapshot. The append-only event omitted revision '
              'and fingerprints; verified all named local paths at this revision and retain open status and '
              'original scope.',
     'blobs': {'_maintainers/reviews/mn7-publication-20261230.md': 'f1b5686a12fee8cdc7e1c58a91d554c52b6f5933',
               '_page_requests/mn7/research-review.md': 'f79cad5e9b093a6035d725157222c89d5b241503',
               'dhamma-knowledge-map.html': '1b5c83d144c5448403dd55b9dc1ba03ba7508751',
               'ethical-purification-in-early-buddhism-research.html': '4716ea7e37d4f5e35d86aad4db224102a1834031',
               'ethical-purification-in-early-buddhism.html': 'f02febce11995e051e92e8633040efd8d60e8e3a',
               'ethical-purification-to-jhana-research.html': '5db82225c97bf96ec7aa021f90dfb724f19bf41c',
               'ethical-purification-to-jhana.html': '53002e3fbddf6658b823bb332dfe90af49087283',
               'going-forth/alone-in-the-forest.html': 'bc273c93ea40a63e73ea890db89b1d3d5735f2ab',
               'research.html': '862595e894ab102dc291d6cbc5f6a2c4051f4088',
               'rethinking-the-threefold-training.html': 'e1a411aa4d76e2be3586cfbb2608de4e3ea8f152',
               'similes.html': 'de241fee38f0ab142c682a50c166621974673459',
               'similes/cloth-washed-in-water.html': '04737f038eac1fef27d172b76dcc13ad9a871ba8',
               'similes/dyed-cloth.html': 'c7c3828e9919d5a2ca3d1149c47214334fd7c898',
               'similes/gold-in-furnace.html': '85081f67c6c5815fc5eb5e0be3bf3eef2aec0d04',
               'similes/inner-bathing.html': 'daf6d6188802fdc45f8067d40eb5215ec392e887',
               'study/akusala/index.html': '6fcd9d0c0e14f8a842a905400aae2dda1c8ab13a',
               'study/brahmavihara/index.html': 'ac7a2e9b4105f3b91fed959bbf14a30a0176c713',
               'study/jhana/index.html': 'c07d60f3e56d0f04a79ee6559fb2c1703b4aa748',
               'study/kusala/index.html': '86cd09c8990e90c28dcfb8949e5a89040a7e44cc',
               'study/pamojja/index.html': 'e96b0909396fa0fe89ed0f0cd3eea8d602b74baa',
               'study/passaddhi/index.html': '7d93f3dbdcf76ec50ef65c4846874e785a0bc04f',
               'study/piti/index.html': 'e55c752d935a40160562c7859ee63918c13ba68a',
               'study/samadhi/index.html': '5778bbaf8bc14bf14e111fba6250a0d260d510f7',
               'study/sanna/index.html': '0d8f26cbbadec31d128d29513e1b67a88c028719',
               'study/sila/index.html': 'e4ba0c9efab83dfcee47e232d373394b6dfaf7c6',
               'study/sotapatti/index.html': 'a938da4281fb28f5810a15bcb8ac37dfae6b96d2',
               'study/sukha/index.html': '33f84cb7b2aabe97a034eb0c35301db214633a84',
               'study/uposatha/index.html': 'aa7c6a1c99c8986dcc146849c3cc7719e92521d3',
               'texts/dhamma-path-guide.html': 'f45849e45d7633e9159f801400dcfb2f2bc7c11d',
               'texts/mn.html': '6d301710a86e8578c8923d450889858fb109e1cb',
               'texts/mn5.html': '0248bb0daa550a3fa9c5143ba448c0adc1f54a6a',
               'texts/mn6.html': '37b67f9456c184f20e100b60f8287cc2ebbf818f',
               'texts/mn7.html': 'c99d943ea89c8ceedfec178994d783c696d50279',
               'texts/sutta-studies.html': '88a9744421328dbb2428482284559a451652d4b7'}}
    pin = pins.get(r['id'])
    if not pin or sha256(encode(r).encode()).hexdigest() != pin['digest']:
        return r
    # Keep partial scholarship open, never reviewed. Bibliographic labels are
    # retained verbatim; derived sources use verified local dependencies and
    # existing HTTPS links. The ordinary recheck compares all blobs.
    return dict(r, status='open', original_status=r['status'],
                revision=pin['revision'], blobs=dict(pin['blobs']),
                legacy_revision_basis=pin['basis'],
                legacy_source_labels=list(r['sources']),
                legacy_source_basis='Fingerprinted local publication dependencies and original HTTPS links; original mixed source labels retained separately.',
                sources=sorted(pin['blobs'])+[s for s in r['sources'] if s.startswith('https://')])


def legacy_january2_checkpoint(r):
    # These exact published 2 January checkpoints used the old finding/next/
    # publication fields and sometimes an unsupported "verified" status or
    # non-HTML dossier entries in pages. All recorded blobs were compared
    # against their declared revision trees. This is technical provenance
    # repair only, not re-review of their scholarly claims. No ledger rewrite,
    # no general schema bypass and no promotion to reviewed.
    pins = {
        'mn140-adhitthana-reception-20270102': (
            'ef97077e50961b436a4750f55dcdf51d7037151a',
            'f8445915016edbefb9084cbac366f1cab657173a21969920bf4ffbf1a617dab2'),
        'mn140-title-formula-reception-20270102': (
            '3d16740f027f7df1c79d3ba178a20aabe12979ed',
            '1a55106c06e1d3a5a1dbfa623a83077b19d8885c0d38f73f75577df26de7ef54'),
        'an361-ma13-ethical-agency-20270102': (
            '6ff3802323620e5f9f09ab615e1de897868d5a46',
            '6e7d169ea699f15659dd9c7ac86f4bfc705e58a7b7f92e05eeccca030b368c86'),
        'mn140-bendall-original-20270102': (
            'ae5c17cfb10c072eda67cd67aeb25b33354c1cb7',
            '2d4511d619906ee5ae8be47a51e81cba179baf834a1a4bce76048039fc3f76d7'),
        'dn5-hoernle580-edition-20270102': (
            '05187fb4ff941b3a0db8c1e538abca88948dbedc',
            '780d5e392130fff98aca35089d52c5eb5ed27144b723fcef6414cca53d26e6f3'),
        'dn5-sht3789-toch784-20270102': (
            'ae79d3be1daa43d5f5995f9ab3ee95954f68f425',
            'f65a44f021985f199a97c31ff2784420cae01d962119fe6f4e49ff71eac68146'),
        'dn5-sht3789-uddana-propagation-20270102': (
            '456420a784f73998615fd747b376f488e5b1dd6d',
            '922a8a8d408e96dd35c096392e9c32746f03736cf24203c10c711c23d7d2548f'),
        'jh-dn27-mn99-witness-families-20270102': (
            '1c51ebe8f34994ba0c8de5bf531cdfe275a2645d',
            '8178a59ef9a97ee8fed75e8a8fca7a0b9327172f348aa3217eed87151ec606a9'),
        'sn321-light-dark-20270102': (
            '579ce6bd07ca068e6aad2913a0831cb65873570c',
            'ce04a230a77b9d6aa0496d7bba922cf185d28fcf68ffa98cb1e2fa5591ef250d'),
        'jh-dn22-mn56-derge-sf286-20270102': (
            '1cd23306480c58d2935e8807ffbd8f7e356fd78e',
            'fc78f53928bf7a613039ed3fc3036b094a412fcb59ce52eebdc8c75d1374f81b'),
        'sn321-sangiti-countercheck-20270102': (
            '7cfe88dc1f50ea1a6ceeffb8e38b2cdddebacb6c',
            'b3c7a354e33589831272b091fcd09c898897032ff302a2e0056b3d09b8b34a13'),
        'jh-dn21-mn100-auditory-emergence-20270102': (
            'b76697914fb6f495e214991102e505b8b03b09e6',
            'dcf3b05c085ecf403a0d8b29db923bf4e16ca8c78220d623232b2eacda67b8d2'),
        'mn135-suka-karmavibhanga-20270102': (
            '619b931b714e683ffc4fbf1601e97fa7f20d9302',
            '5cd6f73681efb8a7ac41e9888b3d57b2f8844e02f745f49140f2f926fc47005c'),
        'mn135-khotanese-kudo-20270102': (
            '49526619bea8af080b760d9d5a5e927089c26456',
            'f02e5d6ba7562f65788c47d8fe63c93246457d657246c647079c154b158ebe94'),
        'mn135-nepal-schoyen-20270102': (
            '2db734e6262763d4686b3b12c231a27ff91195f7',
            'afa2cedfa821a6c078d8ed0a000895f515b086131656e85218282f3753836ac4'),
        'jh-mn35-saccaka-stream-20270102': (
            '1f3c263dc3bfb4f63661024907c90cce59ba0600',
            '5912743cd3e04f7604ba892ee760e21331731d82166f93e960f11c6faff753da'),
        'mn135-nepal-t79-20270102': (
            'd283c610c3040a6ae4dd0279d9c8ffc3bc572f74',
            '84a72a76371fa6efbd0a136d39377717b69c921f9fff0d3e0acc099714de7c0d'),
        'mn135-kudo-abcd-cambridge-20270102': (
            'a7b83d2bd656fc02ef7138ffc96f26dd49a5bb8e',
            '1f8b61d0fbd079a8764c3b9b3155204e123bfec957efbeaf46e8990c6a35030b'),
        'jhana-dn28-mn38-mn50-mn95-20270102': (
            'f6b618301a300643989a6b41a391ef83389b9136',
            '0f27747e7d8b44e3b0d632a0214c1c20939aeb58cc7617f5799c424425746a56'),
        'mn135-tibetan-derge-peking-20270102': (
            '7cf03ac8c82883c5a91490d82b47b3d2dc358066',
            '9f963855bcc796c1c9639e825200bdf573a6bf286a2415f17964a81f3d5daa07'),
        'an5-141-150-discernment-perception-release-20270102': (
            '0f02b032f45c9f13a745b931b97a1ece2e2d10f1',
            '26090b9c9c750c358a6389071b1c8321ca433f0899e2a4b5a4e31da6838e76c1'),
        'mn135-tib3-four-manuscripts-20270102': (
            '342e766ff23e2cb5b17d1663224286c8b857f9ab',
            '92049fc3abfbc0b175a005c2ad04277fac25ea2cbc7b6c7bd14a70eb7ac2070a'),
    }
    pin = pins.get(r['id'])
    if (not pin or r.get('revision') != pin[0]
            or sha256(encode(r).encode()).hexdigest() != pin[1]):
        return r
    limits = (r.get('limits') or ('Original checkpoint did not supply a separate limits field. '
              'Retained as open; the recorded finding is not independently '
              're-reviewed by this technical compatibility repair.'))
    if r.get('next'):
        limits += ' Original next step: ' + r['next']
    if r.get('publication'):
        limits += ' Original publication note: ' + r['publication']
    # Preserve the original separate bibliographic labels and page labels.
    # All local dependencies are the exact historical fingerprinted paths,
    # not asserted to be original-text sources. Retain any supplied HTTPS.
    return dict(r, status='open', original_status=r['status'],
                note=r['finding'], limits=limits,
                legacy_scope_basis='Exact canonical checkpoint and declared revision; all named blob fingerprints verified.',
                legacy_source_labels=list(r['sources']),
                legacy_page_labels=list(r['pages']),
                legacy_source_basis='Original HTTPS source locators and exact fingerprinted local publication dependencies; bibliographic labels separately retained.',
                sources=sorted(r['blobs'])+[s for s in r['sources'] if s.startswith('https://')],
                pages=[p for p in r['pages'] if p.split('#')[0].endswith('.html')])


def events(raw,blobs):
    seen, retired = {}, set()
    for line in raw.splitlines():
        r = json.loads(line)
        key = r['id']
        if not re.fullmatch('[a-z0-9-]+',key) or key in seen or r['kind'] not in KINDS:
            raise ValueError('Invalid or duplicate event '+key)
        r = legacy_january2_checkpoint(legacy_partial_event(r))
        # Published collection checkpoint used partial and mixed bibliographic
        # labels. Preserve the ledger bytes and pin its exact canonical digest;
        # every fingerprint was checked against the declared revision.
        if (key == 'collections-uddana-vinaya-dirgha-20261229'
                and sha256(encode(r).encode()).hexdigest() == 'd76b088975bb9090d83f0d9c09d54da5c879dd8a4bb7f7114f1100ca6f85f086'):
            r = dict(r, status='open', original_status=r['status'],
                     legacy_source_labels=list(r['sources']),
                     sources=sorted(r['blobs'])+[x for x in r['sources'] if x.startswith('https://')])
        if r['status'] not in ('open','reviewed','withdrawn') or not HEX.fullmatch(r['revision']):
            raise ValueError(key)
        # Two exact published open MN 122 checkpoints omitted the scope
        # field. Their fingerprints were verified at the declared revisions.
        # Preserve the ledger bytes; conservatively supply scope only in the
        # derived view of these exact records (never mark them reviewed).
        mn122_limits = {
            'ethical-purification-mn122-related-propagation-20261229': (
                '57f80569254c49dacb3b521ac241af89dafcee6fc58a76003da7acf1d932db6a',
                'Related textual evidence only; not a direct concept definition or exhaustive collation.'),
            'ethical-purification-mn122-upayika-quotation-20261229': (
                'eaeaaaa9d869ce3fece59995ea55cf277b27d75307c68bd67447b8cc375a8f5d',
                'Targeted Tibetan quotation comparison only; whole diplomatic image collation not claimed.')
        }
        pin = mn122_limits.get(key)
        if pin and sha256(encode(r).encode()).hexdigest() == pin[0]:
            r = dict(r, limits=pin[1])
        if not all(isinstance(r.get(k),str) and r[k].strip() for k in ('note','limits')):
            raise ValueError('Missing scope '+key)
        if not all(isinstance(r[k],list) and r[k] and all(isinstance(s,str) and s.strip() for s in r[k])
                   for k in ('pages','sources')):
            raise ValueError('Missing evidence '+key)
        # The 28 Dec threefold-training comparison fingerprinted three real
        # supporting files without listing them as local sources. Repair only
        # the derived view of this exact published record; preserve the ledger
        # bytes, revision and ordinary rechecks, and reject any altered record.
        if (key == 'threefold-training-discernment-and-supports-20261228'
                and sha256(encode(r).encode()).hexdigest()
                    == '09a635a8ab0a60b9da23d8d8cc947d57138aee5e17585e71615258138f9cb6d3'):
            r = dict(r, sources=r['sources']+[
                'assets/dhamma-knowledge-map.json',
                'scripts/concept-definitions/panna.json',
                'scripts/concept-definitions/sammaditthi.json'])
        # The exact Satipaṭṭhāna event listed the checked definition profile
        # as a fingerprint but omitted it from the explicit dependency list.
        # Preserve its immutable record and allow only this exact digest.
        if (key == 'satipatthana-indic-tibetan-cultivation-20261228'
                and sha256(encode(r).encode()).hexdigest()
                    == 'e1f271701efee90dfff896fab9cfaad9a7e5615e2e360fb6822e8a002a493590'):
            r = dict(r, sources=r['sources']+[
                'scripts/concept-definitions/satipatthana.json'])
        # Exact DN 8 propagation checkpoint fingerprints its source dossier
        # without listing it as an explicit dependency. All nine blobs were
        # verified at the declared revision. Preserve append-only ledger bytes
        # and the open scholarly status; admit only the original full digest.
        if (key == 'dn8-comparative-propagation-20261230'
                and r['revision'] == '80adaa139d51c7a449455de8b9a1dd26c168be1f'
                and sha256(encode(r).encode()).hexdigest()
                    == 'f1c11d9d8d8036a22f4ad1ff2f106f8d11b71b705bc31c7c09fae44b50df20a3'):
            r = dict(r, sources=r['sources']+['_page_requests/dn8/research-review.md'])
        # The exact 31 Dec DN 8 catalogue checkpoint included a dossier
        # fingerprint but did not name the dossier as a source. All four
        # fingerprints were verified at its recorded revision. Normalize the
        # derived record only; retain every original ledger byte.
        if (key == 'dn8-pelliot-catalogue-20261231'
                and r['revision'] == 'd5784a50d5b9cb016cef7c703808aadfaaaf4e77'
                and sha256(encode(r).encode()).hexdigest()
                    == '3627059f756ee224b2d6f58f2442b7ac56aea10a7cdeb295d9964ba836df258e'):
            r = dict(r, sources=r['sources']+['_page_requests/dn8/research-review.md'])
        # Exact published MN61 catalogue correction fingerprints the two
        # speech editorial fragments affected by that correction. All six
        # blobs were verified at its declared revision; keep ledger bytes.
        if (key == 'ethical-purification-mn61-udana-catalogue-correction-20261229'
                and sha256(encode(r).encode()).hexdigest()
                    == 'baa703529c37c0d962a46f354793611f3ef2c3ca892aae63abe03dbc8215ad0f'):
            r = dict(r, sources=r['sources']+[
                '_page_requests/speech-in-early-buddhism/coverage.fragment',
                '_page_requests/speech-in-early-buddhism/ethical-conduct.fragment'])
        # Exact published blockprint comparison uses bibliographic labels in
        # sources. All seven recorded page blobs were rechecked at its explicit
        # revision. Preserve labels and immutable ledger; only normalize this
        # exact historical record in the derived view.
        if (key == 'ethical-purification-mn2-mn106-blockprints-20261229'
                and sha256(encode(r).encode()).hexdigest() == '22cf43d559715be1a609c3cb580cde4dc3ec5b976d0830a512a14f209485d4f2'):
            r = dict(r, legacy_source_labels=list(r['sources']),
                     sources=[x for x in r['sources'] if x.startswith('https://')])
        # This exact open accumulated-action checkpoint contains three
        # bibliographic labels, not local paths. All six page fingerprints
        # were verified at ef9358709374675e997f8d4bcf4e1f45c1f527a5.
        # Preserve its original labels and ledger; never upgrade its status.
        if (key == 'ethical-purification-accumulated-action-20261229'
                and sha256(encode(r).encode()).hexdigest()
                    == '4271d4fa4303463a73a1488c56a07c69d31fc2c4dd5d31749b288f55ea27823c'):
            r = dict(r, legacy_source_labels=list(r['sources']),
                     sources=[x for x in r['sources'] if x.startswith('https://')])
        paths = {s.split('#')[0] for s in r['pages']+r['sources'] if not s.startswith('https://')}
        if any(not p.split('#')[0].endswith('.html') for p in r['pages']) or not paths:
            raise ValueError(key)
        # Published in 0b0cad1: this exact checkpoint omitted two local-source
        # fingerprints and retained site-root source URLs. The digest covers
        # the complete canonical JSON record, not just its ID. Repair only the
        # derived view using blobs verified at its declared revision; preserve
        # the immutable ledger and original source strings. Normal rechecks
        # below still cover both recovered dependencies.
        if (key == 'ethical-purification-parallel-propagation-20261228'
                and r['revision'] == '23d85201e4e8983335022158e55b2606f207a224'
                and sha256(encode(r).encode()).hexdigest()
                    == '9d0f7e6847ba5b785b40ce7fd80a87a5bc52bff2bd62453242f6c8fd0497c1f0'):
            recovered = {
                'themes/vinaya/recognition-and-joy.html': '91aa2ce3f0484f32730c821b71b157635065ebad',
                'study/dhammavicaya/index.html': 'f9684209ef612ede35104d4dececfa6f23e37eab'
            }
            r = dict(r, blobs=dict(r['blobs'], **recovered))
            paths.difference_update('/'+path for path in recovered)
            paths.update(recovered)
        # The MN 2 edition-aware event named its dossier as a source but omitted
        # that exact blob from the append-only record. Recover only the verified
        # historical dossier fingerprint, preserving the original ledger bytes.
        if (key == 'mn2-edition-aware-final-20261230'
                and r['revision'] == '22560c186f15782c1d537573599e3d30f9a7a021'
                and r['blobs'].get('texts/mn2.html') == 'dc2d8a54c887d15c8451490d65555378a046d3df'
                and '_maintainers/reviews/mn2-source-review-20261230.md' in paths
                and '_maintainers/reviews/mn2-source-review-20261230.md' not in r['blobs']):
            r = dict(r, blobs=dict(r['blobs'], **{
                '_maintainers/reviews/mn2-source-review-20261230.md': 'e8b8d181d33a88313250f1bd22d830e69fa0ee34'
            }))
        # The DN 8 reconciliation event omitted three already-published local
        # research source fingerprints. Recover only the exact immutable event's
        # dependencies, verified at its declared revision; do not rewrite history.
        if (key == 'dn8-witness-reconciliation-20261231'
                and r['revision'] == 'fb8d184b283b2f025be87ff7534684a4060992f5'
                and sha256(encode(r).encode()).hexdigest()
                    == '97db32aeda3f58441bacf29e46144810778319cc1b983f59a68db1d54f684dad'):
            r = dict(r, blobs=dict(r['blobs'], **{
                'rethinking-the-threefold-training.html': '36e337fedbe173671748275335785c78d25a0089',
                'study/bojjhanga/index.html': '5515d3f2d5da328f29abaf1550e2356cc2f28ea8',
                'ethical-purification-to-jhana-research.html': '560e9a5b46fb915f57070b372df9b19581b8daa0'
            }))
        # Exact immutable MN 125 checkpoint omitted the Jhāna page fingerprint.
        # The page and event anchor were verified at the declared revision.
        # Restore only that historical blob in the derived view, retaining
        # all ledger bytes and the normal source recheck.
        if (key == 'mn125-derge-tether-20270101'
                and r['revision'] == 'b4e5edc5cc206b469d72b6f988a9ff60c95c367f'
                and sha256(encode(r).encode()).hexdigest()
                    == 'a5f09ca51ace00f679904b2dfd5632f34b921e9f5bd93f78d4e0afe5fd5fe753'):
            r = dict(r, blobs=dict(r['blobs'], **{
                'study/jhana/index.html': 'bed0d1d4b99fe81ef0fc878746a0e4e87ff66764'
            }))
        # Supplementary maintainer review records may be fingerprinted as
        # audit dependencies without treating them as original-text sources.
        fingerprints = set(r['blobs'])
        supplementary = fingerprints - paths
        # The 28 Dec 2026 legacy event accidentally included this exact
        # historical fragment as an extra fingerprint. Preserve the immutable
        # record, but permit only this pinned dependency on that event ID.
        legacy_path = '_page_requests/ethical-purification-in-early-buddhism/fruits.fragment'
        if (key == 'ethical-purification-joy-without-comparison-20261228'
                and r['blobs'].get(legacy_path) == '8768201b98cecd8b72e9b17db793d6c7708dfb0c'):
            supplementary.discard(legacy_path)
        # Preserve the already-published uddāna checkpoint; it fingerprinted
        # four exact supporting build/roadmap files in addition to its sources.
        # Do not admit other paths, fingerprints, or event IDs under this rule.
        if key == 'uddana-recitation-summary-structure-20261228':
            uddana_dependencies = {
                "_collections/manifest.json": "2f0ee1972b895f5402862003dfac1daa80fced0b",
                "_collections/README.md": "3cf09ef95da3479564905bd121c814e78ec166b9",
                "scripts/check-uddana.py": "3b84690e0bba2c4792e9819b13ae0a3eadecbcad",
                "texts/library.html": "0dd88ca05026d6e8b42babbfb048caae8275cf4f"
            }
            for path, digest in uddana_dependencies.items():
                if r['blobs'].get(path) == digest:
                    supplementary.discard(path)
        # The immutable multilingual Vinaya event fingerprints the exact
        # reviewed definition profile as a supplementary audit dependency.
        if (key == 'sat-mula-vinaya-20261228'
                and r['revision'] == '4248fe2bfa826e5b4ccd8f3075b911b1829d3a15'
                and r['blobs'].get('scripts/concept-definitions/satipatthana.json')
                    == '6a51ac9d10e3571e4610ccc778a88b3c0e12c1de'):
            supplementary.discard('scripts/concept-definitions/satipatthana.json')
        if (not paths <= fingerprints
            or any(not re.fullmatch(r'_maintainers/(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(?:md|json)', p) for p in supplementary)
            or not all(HEX.fullmatch(v) for v in r['blobs'].values())):
            raise ValueError('Missing or invalid source fingerprint '+key)
        paths = fingerprints
        if r['status']=='reviewed' and not any(s.startswith('https://') for s in r['sources']):
            raise ValueError('Reviewed records need original source links')
        parent = r.get('supersedes')
        if parent or r['status']=='withdrawn':
            if parent not in seen or parent in retired:
                raise ValueError('Unknown or retired event')
            retired.add(parent)
        seen[key] = dict(r,recheck=sorted(p for p in paths if blobs.get(p)!=r['blobs'][p]))
    return [dict(v,retired=k in retired) for k,v in seen.items()]


def check_append(before,after):
    if not after.startswith(before):
        raise ValueError('Preserve event history. Append a superseding record.')


def prepare(row,rev,blobs,raw):
    if any(k in row for k in ('revision','blobs')):
        raise ValueError('Submit a fresh event without revision or blobs')
    paths = {v.split('#')[0] for v in row['pages']+row['sources'] if not v.startswith('https://')}
    event = dict(row,revision=rev,blobs={p:blobs[p] for p in paths})
    result = raw+('' if not raw or raw.endswith('\n') else '\n')+encode(event)+'\n'
    events(result,blobs)
    return result


def append():
    if git('status','--porcelain','--untracked-files=no'):
        raise ValueError('Start from a clean checkout of the reviewed version')
    rev = git('rev-parse','HEAD').strip()
    blobs = {line.split('\t',1)[1]:line.split()[2] for line in git('ls-tree','-r','-z',rev).split('\0') if line.startswith('100')}
    row = json.load(sys.stdin)
    path = Path(LEDGER)
    raw = git('show',rev+':'+LEDGER)
    result = prepare(row,rev,blobs,raw)
    if git('rev-parse','HEAD').strip()!=rev or path.read_text()!=raw:
        raise ValueError('Refresh and retry')
    with path.open('a') as out:
        out.write(result[len(raw):])


def build():
    rev = git('rev-parse','HEAD').strip()
    if rev!=os.environ.get('GITHUB_SHA',rev):
        raise ValueError('Wrong checkout')
    blobs = {}
    for entry in git('ls-tree','-r','-z','HEAD').split('\0'):
        if entry:
            meta,p = entry.split('\t',1)
            if meta.startswith('100'):
                blobs[p] = meta.split()[-1]
    raw = Path(LEDGER).read_text()
    before = os.getenv('MEMORY_BEFORE','')
    if HEX.fullmatch(before) and before!='0'*40:
        if git('ls-tree',before,'--',LEDGER):
            check_append(git('show',before+':'+LEDGER),raw)
    pages, citations, ids = {},defaultdict(set),{}
    index,records = defaultdict(set),{}
    def add(key,kind,paths,refs,data):
        if key in records:
            raise ValueError('Duplicate '+key)
        records[key] = dict(type=kind,pages=paths,data=data)
        for tag in [key,*refs,*paths,*(p.split('#')[0] for p in paths)]:
            if tag:
                index[tag].add(key)

    for path in sorted(blobs):
        if not path.endswith('.html') or path.startswith(('_','.','scripts/','tests/','node_modules/')):
            continue
        html = Path(path).read_text(errors='replace')
        title = re.search(r'<title\b[^>]*>(.*?)</title>',html,re.I|re.S)
        pages[path] = dict(title=plain(title[1]) if title else path,blob=blobs[path])
        ids[path] = set(re.findall(r"""\bid=["']([^"']+)["']""",html))
        for url in set(SC.findall(html)):
            for ref in keys(url):
                citations[ref].add(path)
        if path=='research.html':
            for m in re.finditer(r'<details\b([^>]*)>(.*?)</details>',html,re.S):
                t = re.search(r'id="([^"]+)"',m[1])
                state = re.search(r'data-status="([^"]+)"',m[1])
                if t and state:
                    refs = {k for u in SC.findall(m[2]) for k in keys(u)}
                    add(t[1],'thesis',[path+'#'+t[1]],refs,dict(status=state[1],title=plain(m[2].split('</summary>')[0])))
    if not pages:
        raise ValueError('No pages')
    for r in events(raw,blobs):
        refs = {k for u in r['sources'] for k in keys(u)}
        add(r['id'],'event',r['pages'],refs,r)
    wf = Path('.github/workflows/concept-quality.yml').read_text()
    for r in load('scripts/concept-reviews.json'):
        path = 'study/'+r['concept']+'/index.html'
        origin = r.get('originals',{})
        refs = [r['base'],r['witness'],*keys(origin.get('pali',''))]
        anchors = [r[k]['id'] for k in ('finding','comparison') if k in r]
        flags = [x for x in anchors if x not in ids.get(path,set())]
        if origin.get('bilara') and origin['bilara'] not in wf:
            flags.append('bilara')
        for u in origin.get('chinese',[]):
            if '/blob/' in u and u.split('/blob/')[1].split('/')[0] not in wf:
                flags.append('cbeta')
        add('/'.join(('pair',r['concept'],r['base'],r['witness'])),'parallel',
            [path+'#'+a for a in anchors] or [path],refs,dict(record=r,recheck=flags))
    for f in sorted(Path('scripts/concept-definitions').glob('*.json')):
        spec = load(f)
        if not isinstance(spec,dict) or not spec.get('families'):
            continue
        path = 'study/'+f.stem+'/index.html'
        for family in spec['families']:
            add('definition/'+f.stem+'/'+family['id'],'definition',[path+'#'+family['id']],
                [k for u in family['sources'] for k in keys(u['url'])],
                dict(family=family,profile=spec['status'],source=str(f)))
        for i,row in enumerate(spec['coverage']):
            add('coverage/'+f.stem+'/'+str(i),'coverage',[path+row['evidence']],[],row)
    for k,r in load('scripts/queue-reviews.json')['reviewed'].items():
        paths = re.findall(r'[\w./-]+\.html(?:#[\w.-]+)?',r['source'])
        add('snapshot/'+k,'queue-decision',paths,[x for u in SC.findall(r['source']) for x in keys(u)],r)
    for k,r in load('scripts/research-work.json')['tasks'].items():
        add('work/'+k,'checkpoint',[],[r['study']],{a:b for a,b in r.items() if a!='history'})
    related = defaultdict(Counter)
    for ref,paths in citations.items():
        for key in index.get(ref,()):
            if records[key]['type'] not in ('event','definition','parallel','thesis'):
                continue
            own = {v.split('#')[0] for v in records[key]['pages']}
            for p in paths-own:
                related[p][key] += 5 if ':' in ref else 1
    for p in pages:
        index[name(p)].update(index[p])
    OUT.mkdir(exist_ok=True)
    stats = dict(revision=rev,pages=len(pages),types=Counter(v['type'] for v in records.values()),
                 citation_keys=len(citations),records=len(records))
    for n,obj in [('pages',pages),('records',records),('stats',stats),('index',index),('citations',citations)]:
        if n in ('index','citations'):
            obj = {k:sorted(v) for k,v in obj.items()}
        (OUT/(n+'.json')).write_text(encode(obj)+'\n')
    (OUT/'related.json').write_text(encode({p:sorted(d,key=lambda k:(-d[k],k)) for p,d in related.items()})+'\n')
    shutil.copyfile(__file__,OUT/'lookup.py')
    (OUT/'start.md').write_text('# EBS research memory\n\n'+rev+
        '\n\nRun python3 lookup.py concept/anapanasati or python3 lookup.py mn61:11.10. '
        'Append --all to expand the first ten rows of each list and show repeated queue reasons. Use a page path from pages.json or a record ID for detail. Citation lists are leads only. '
        'Inspect original pages at this revision and check source editions, scope and contrary evidence. '
        'Never treat a checkpoint or a matching fingerprint as scholarly approval.\n')
    print(encode(stats))


def lookup(k):
    root = Path(__file__).parent if Path(__file__).name=='lookup.py' else OUT
    stats = load(root/'stats.json')
    print(stats['revision'])
    data = load(root/'records.json')
    if k in data:
        print(json.dumps(data[k],indent=2,ensure_ascii=False))
        return
    ids = load(root/'index.json').get(k,[])
    pages = load(root/'citations.json').get(k,[])
    print(len(ids),'records and',len(pages),'pages citing this reference')
    files = load(root/'pages.json')
    paths = [p for p in files if p==k or name(p)==k]
    related = load(root/'related.json')
    print('Local record types',dict(Counter(data[x]['type'] for x in ids)))
    limit = None if '--all' in sys.argv else 10
    shown = 0
    reasons = set()
    for key in sorted(ids,key=lambda x:(data[x]['type'] not in ('event','checkpoint','coverage'),x)):
        r = data[key]['data']
        if r.get('retired') or r.get('status')=='withdrawn':
            continue
        reason = r.get('reason') if data[key]['type']=='queue-decision' else None
        if limit and reason and reason in reasons:
            continue
        if limit and shown>=limit:
            break
        reasons.add(reason)
        shown += 1
        print(key,'RECHECK' if r.get('recheck') else '',r.get('status',''),
              str(r.get('note') or r.get('title') or r.get('gaps') or r.get('reason') or r.get('family',{}).get('title',''))[:150])
    for path in paths:
        print(path,files[path]['title'])
        candidates = [i for i in related.get(path,[]) if not data[i]['data'].get('retired')
                      and data[i]['data'].get('status')!='withdrawn']
        print(len(candidates),'other records sharing citation keys. Check scope and versions.')
        for i in candidates[:limit]:
            print('related',i,'RECHECK' if data[i]['data'].get('recheck') else '')
    for page in pages[:limit]:
        print('citation',page)


if __name__=='__main__':
    if sys.argv[1:]==['--append'] and Path(__file__).name=='research_memory.py':
        append()
    elif len(sys.argv)>=2:
        lookup(sys.argv[1])
    else:
        build()

