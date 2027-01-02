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
    # against their declared or explicitly documented integration revision trees.
    # Three exact concurrent-addition cases retain distinct original fingerprints.
    # This is technical provenance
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
        'jh-mn119-mn138-mn32-sn2295-sn615-20270102': (
            'ec6b4a93c1e5588e8c81d5c5724a30edc67e8891',
            'af6946e1f8a2a980b8f232f019903029f9c297cc4a6874bad21c3302c00b8e26'),
        'mn135-tibetan-narthang-lhasa-20270102': (
            'f6a26f5707b707fb7c92037fbb09c31bb49aa74b',
            '75adfac75b564c9ee6aabbea1954a66952fdb3aa4d55d30d54b8ab5089e6ca7e'),
        'an5-151-160-hearing-preserving-dhamma-20270102': (
            'c87cc62a4f91e856b8c9d0a4fc95866dc9063d66',
            'a3d9e957ef9cbf9412c4a853fd25d3559efe01731bd9f1dda8163c3ae493bfd4'),
        'mn135-tibetan-accumulated-action-20270102': (
            '5c771c8dc6d448aca870514d744ddbee95a172bd',
            '3f906493098387140c7f3774607f2c4fae49c735611b18e44ba96f44b9f05e6b'),
        'jh-mn45-mn101-mn27-mn107-mn112-20270102': (
            'dbadd279aec72e919bcb58350a29a5cec3b006d7',
            '378b5b459d818cc7a8b58e1a22275574b5304ffc3c98f6b37ddfd14797283270'),
        'mn135-tocharian-remorse-20270102': (
            '3672f733dd113576c2fbba7fb48d08125314af2c',
            'aabb105c92e132485482137b9fed1be92679e485b271dbf4cdbe05b3a89b0a71'),
        'mn135-khotanese-expanded-review-20270102': (
            '1b04e075389453ca98f3c37f9bacc87a8d38df2b',
            '4b7e845c33858fe03e6e3059588759a03e2c8146106fa0459aa53ea4ab2e518c'),
        'jh-dn26-dn25-path-t112-20270102': (
            '82af6c78b7b40683dea30b853c2ad407e2983be5',
            '52bc73e381ddb98d742e62205871c2f393814ae967fe60b2b3f2474a9f2cbf3a'),
        'mn135-sogdian-turfan-20270102': (
            'c4c879a471688db1b0440fb23a2f5f63450cf5af',
            '80617134f5a0b0953a3be0545ef8fa1848534f3ddd04229b6f2b57cf799a239a'),
        'jh-mn102-d294-vinaya-carriers-20270102': (
            '2e2415cbb25ca38ebd177a4b851fe390e6888666',
            'd85b8b40b393ddcf91cac5ffa643141ca54ef7cb0ef7681588213932514beaa5'),
        'mn135-tocharian-cetom-review-20270102': (
            'bfd235577f13910f2906eee427f550ffd994c251',
            '672b28591eb93fd05bd4cae90db82157284c9d2382259d2bf11fc1376b1534b7'),
        'jh-mn59-mn139-sht-reuse-20270102': (
            'e416f2d6553b49c4e31014d21468bc6977304639',
            '1c1223ce053a4956691098fb1bdfb6f391ad3a197114f8ae239cb4d834de6960'),
        'mn135-tocharian-huard-opening-20270102': (
            'bf70aade06754c624979fbf99c54fd4baf98bb24',
            'bf674d6b0edb68400d4e126df58c026fb22c4562b19759131ba2b0482cf3b3fd'),
        'an5-161-170-resentment-correction-conditions-20270102': (
            '5c801bbb906bc0f4aafa21642d645aea7f4050c7',
            'a4281bbc19de158acb0ecd281f1d644ac17872e8ec8a2b4e78493a04d09c69f8'),
        'mn135-tocharian-maitreya-scope-20270102': (
            'e66a1d2773d17798cdaa3d110bd46a839eed1b70',
            '70bc3e650b4d6b9341ee2e8a68200befaa579aec0421f045153b070a567ef4d2'),
        'mn135-tibetan-rkts-expanded-inventory-20270102': (
            '65431989d7dc7e33bdd44e4ad497c8499a5a32e4',
            'ece745d6a748fe98f50d0f96172954fbc6e4e12cfbea4769ca37fcde021820ed'),
        'jh-sht-v-latency-vinaya-1204-20270102': (
            '30526a65b32fe3f009b1e8094c71d69cd94a6d3d',
            'a48fe06bf9ccaea7742f1c6e50ea9b3f924aa2df896ddfb3b446c502bcecdc4a'),
        'mn135-gondhla-namgyal-collation-20270102': (
            '82026b05e41f4349864239da0cb89d98d43b80d4',
            'a4abd64f5ddddb6c2e2ef93791bb9d09fc66455f10de3d6f763bc09ab62ed9e7'),
        'an5-171-180-householder-conduct-and-progression-20270102': (
            'f03d5f06d5deb4a082d14855c155b8f6f4733cc9',
            '1d91accda5be1a904f05d7fdecd37631a82ddddb5263631e552bcdd85a379d3a'),
        'mn135-lang-manuscript-method-20270102': (
            'c25626b191528c4397af7144f555fcb69a56a4ad',
            'abc166adb42c5b032f8591fcdbb0def164bb6e194934f67f931e868ad2d8396d'),
        'jhana-frozen-inventory-routing-complete-20270102': (
            'd2a4f0f2b839a15482a0bcb3e957036648eabd21',
            '0de4782961419b8334859e91df2a35a6dc7546756c9f5e450459780b1da89dc6'),
        'mn135-sogdian-l93-titus-20270102': (
            '1c9dbe6fafdfd247ffcadf40fe2271aa8c13502a',
            'f5833d89f08153a35312da838671c13ee401fd7d9aeb0c476b257694c01dc7d6'),
        'mn135-edition-and-sce-controls-20270102': (
            '27182ae836d09818c42ad66ee3f16c4ad23d8c74',
            '6b940c33618720a013c918092bf2857d9ca25e7fb7613bdfe641f2bcaf113d76'),
        'an5-181-190-ascetic-practice-motivation-20270102': (
            '4ec86fd62c4138c0c1afd095d02ec634fbc535c1',
            'b0dffaf62bb1adb62559ae026a82128d1264f81d1b5694ba8b82ce13e545ba1e'),
        'jhana-worldly-dhyana-vinaya-counterevidence-and-awakening-routes-20270102': (
            '1582d5f7d1a84266f3b901c9588d36ae10a806af',
            'f1dec39445adf15709d42262360b17baab148611e4fd678c87b94d5b801b5cbf'),
        'mn135-fukita-cambridge-edition-20270102': (
            '4de4027dc00d2ec25a9970e60f6cc824b85dcd67',
            '6628f55c635c22ef475fd50ea2948f7ba3e1a22160a994bb78c915d3a385e743'),
        'mn61-vyakhyayuktitika-20270102': (
            '6a626fa5ad1ee36670fb950f21708341aa838ac7',
            'acbf98452fd69eb5f40e50e536f0407f7d73a739b526ce86bcb5b3d848fc7829'),
        'jhana-sf288-exact-sht40-and-legacy-dispositions-20270102': (
            'f0a9de182e82bc1169d1914c4b7eabd40a08ae51',
            '989b5b255fd963cb1e40794e593e0e73b10594bb09e736a84525aabefa74b883'),
        'd4060-ethical-excerpts-20270102': (
            'cbdb021595b01b63aaa7f62ea60744a2a4d9a0a4',
            '779251091b6a54b01eb803f70ee5e4d6c76e5a9259df34f967665024ebdd3329'),
        'an5-191-200-brahmins-discernment-and-escape-20270102': (
            '1b960cf343f5e973348246e68369c58a2ac102d7',
            'b7be4fd26782d65a1e975d2d308197fcf3b235141c70ef2ad212f5cc70fd3aca'),
        'd4060-conduct-conflict-conceit-20270102': (
            '2b70972ef7c9536495609e80af57fae26c071782',
            '7962e83042f502eb5c9a4b577f6014f1e232294628587752fb999bec94bbf864'),
        'jhana-jain-originals-bounded-locator-reconciliation-20270102': (
            '5b02a967a3f44dd030b8d93b21eeb80e73ffa1f7',
            '257a06995a64fb966ec0678241cbfd2ae7b881984c0d0000f571f3490f5d5f0f'),
        'd4060-equanimity-faith-20270102': (
            '801577e178b26c7fb1b622646addb4cc063b75ec',
            '3bc93634984a935e43186498279d98493d056b9c041970fa04ac3386192ef72c'),
        'd4060-impermanence-similes-20270102': (
            '3228c384df71932bed61cbd6c8e1aba9c35fcf3e',
            '5c7cdd8105aa214c3109e640880e982d1ecf5f51e059eefc5eaa4b076c431b59'),
        'jhana-householder-ethical-fragment-reconciliation-20270102': (
            'c117059ce98c6d80e7ad081092760b656cd11564',
            '3ac5d3ba1e299e5afd733d1a4f27566cc63ac7c789ea8d6c328c97c5e0aab00e'),
        'an5-201-210-respect-obstructions-and-daily-practice-20270102': (
            '95f4a9a0877f62621f6e8009c8d1df8df963b279',
            'da4444e226ec721bb35ff57bf9ccc94103e15615d64f6f3ec728d6ffc46040f2'),
        'd4060-arthavistara-listening-20270102': (
            '159347678c06e84a57e882e722ea736808639a8e',
            'b5749b6ccb7b2b5f7f798c0f46b09468c6f3292655626a5fbeeddba38602db9b'),
        'arthavistara-fragments-joy-20270102': (
            '723535c1c55258014c9905643495bf6f241b9213',
            '8add253ef1ad87c8969723911b5f740cade534d8ab8c0a3210e519f65b096c17'),
        'an5-211-220-ethical-conduct-patience-and-confidence-20270102': (
            '50ee491e36dd2957cc50fcc7babf8cb0c503bc9f',
            '6ac9c4ce1a523c16eb047cb497125283e485c15bc6655b1233e4040bda255603'),
        'arthavistara-four-london-fragments-20270102': (
            'df5b7288a83e35e73dba264035d60a97633f0bf3',
            '6baf791009f8336d2599fcd9bcb1e1c767bdde2dc6bb88e7ccbd10bce0ded251'),
        'jhana-sf40-quoted-sanskrit-reconciliation-20270102': (
            'd221fe152e2147e29f780310670a5e07dabbbe56',
            '444d0de3e1076471df97443b15db8f5f96d8244f96d4a87574b261f8311aceae'),
        'arthavistara-turfan-inventory-gilgit-20270102': (
            'd6c6c09e3ed3e8047e6f1ee1b01f68934e199e0f',
            'cbfc1418cb534f1dd05f75ffab12be974f166aa9e3a99336912edb7ef310e28b'),
        'd4060-nonretaliation-recollection-ocean-20270102': (
            '2017a1db2f0275e69df3cf4d21d746a6f9d81be2',
            'f70ec15ad6238cf0cebe3afef926db4c3888785941839fc0c5426e5e438d35c7'),
        'an5-221-230-travel-residence-and-household-relations-20270102': (
            'ab4f329018269fe2e4466ee3b08b18bf21c9562a',
            '5a954ccd47cd2f16415b7028341c4b631ca22cce931a1a28324665b9286c7fe2'),
        'd4060-balanced-effort-seed-20270102': (
            '39083c6e8d860e93a4cb303496dde00a27c94af6',
            'b1a379469512ac7b3d492779ca446500666aefdd4fda255663013e63293dde1c'),
        'd4060-final-folio-gradual-discourse-20270102': (
            '67f9052435d93b4b692fa6897011667bad3568f2',
            '544d6162b3a5bf9e056c637f3fc99d1c9f8baf3c2afbe38bd12190dfd0c97e19'),
        'an5-231-240-resident-monks-compassion-and-discernment-20270102': (
            '071b019e3abefe3dc93b45e06eff59be48173612',
            '4073f745c3f0b0b5ad8f3368e754c0024f974cd6d994255b1ea45ce374e00667'),
        'arthavistara-hoernle-pelliot-catalogues-20270102': (
            '4e2448bfe580804d18bdcc1b39cc8cae7e671a62',
            '9e26c3b31f7f98e4071e9d269d5099c7a6b5d69603b7ae7f6c6804190cb8ad31'),
        'arthavistara-phugbrag-mongolian-excerpts-20270102': (
            'a035f4f0072e550524eafcd6d00bbd74b458e615',
            'e9f2d2b9593cf3b0ee5f5ab5c9030b43a8e2ba54011bab1970791133ba6fd909'),
        'gilgit-anathapindada-sons-20270102': (
            '1ea77c8cd155066fb5b0b5f54b426bea85d9ff01',
            '930df87147046ea6c88e83015cdff92f3e682811a4b3e478e5f9954a922287fd'),
        'mn57-gandhari-four-actions-20270102': (
            '94f8d440faaeddd2f40a9a1b0dec02d74cd1d23c',
            'a4c13f0fad81143bbff7dae94431248bc29d95899689b46ff5311b1c9b7f254a'),
        'an5-241-250-ethical-conduct-and-personal-confidence-20270102': (
            '2dbbe0048801a0e9416fcc350dcc05112c88c961',
            '87da102bc02a54a7e50338887c7b62d2b8d162f22b9a8501d4047438adc57e78'),
        'arthavistara-turfan-bilingual-reflections-20270102': (
            '116027573b17710d5c720e38e791927685170e80',
            '23b3bbdf6b9eb8a1b9a3fa99e60b605e39fd01e6c0f79e9ac53eea4c1293078d'),
    }
    pin = pins.get(r['id'])
    if (not pin or r.get('revision') != pin[0]
            or sha256(encode(r).encode()).hexdigest() != pin[1]):
        return r
    # Only the exact canonical rows pinned above reach this compatibility
    # path. Later legacy writers stored verified SHA objects and on some
    # AN records, target labels instead of pages. Never accept those formats
    # for newly prepared events. Retain the immutable historical inputs.
    revision_corrections = {
        # The complete recorded fingerprints match these explicit subsequent
        # integration commits, rather than the earlier declared revision.
        'an5-151-160-hearing-preserving-dhamma-20270102': 'ae91e07795558da973b2e097108d0461ea112e93',
        'mn135-gondhla-namgyal-collation-20270102': '59e384cd15d2c6781c3cb10c1c0097043967ba7f',
        'jhana-frozen-inventory-routing-complete-20270102': 'cf489cb706122f7653dcd66c0d4efb0417848892',
        'jhana-worldly-dhyana-vinaya-counterevidence-and-awakening-routes-20270102': '342c926d4410877f066c978c4024cefc06efdf3e',
        'd4060-equanimity-faith-20270102': 'ce9282504c09aa417a9b5eb7fe98caa1445583a9',
        'd4060-impermanence-similes-20270102': 'd16d12405be0e94941bd7eb26c070102d7bdaeb7',
        'd4060-arthavistara-listening-20270102': 'ce4dbca48ad06e30d9cdc0fb99a1467990d8f6b4',
        'd4060-nonretaliation-recollection-ocean-20270102': 'cec6bc0d17c3f6f3a9027f9f8a473cdf108c76e4',
    }
    # Four distinct concurrent-edit cases retain mixed snapshots. The original
    # fingerprints exist at 70aa558f / 0d995a9e / fca77b33 respectively;
    # the declared trees preserve their research text with only unrelated
    # AN10.29 / DN16 / Jain comparison additions. See #129 issue comments
    # for exact comparisons. The Arthavistara joy record includes four
    # concurrent AN 5.211–220 additions at ab3ad0eb; prior hashes verified
    # at 7139fe63, 8ff7dfd8, 9518d386 and 64ada45a. Keep all original hashes.
    blob_corrections = {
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
    original_blobs = r['blobs']
    normalized_blobs = {p: v['sha'] if isinstance(v, dict) else v
                        for p, v in original_blobs.items()}
    normalized_blobs.update(blob_corrections.get(r['id'], {}))
    revision = revision_corrections.get(r['id'], r['revision'])
    # Four exact pinned catalogue/excerpt checkpoints supplied neither pages
    # nor targets, but all 3/15/7/11 historical fingerprints match their declared
    # trees. Use the actual fingerprinted reader HTML paths as derived scope;
    # the original immutable record and remaining access limits are retained.
    page_labels = r.get('pages', r.get('targets'))
    if page_labels is None and r['id'] in (
            'arthavistara-hoernle-pelliot-catalogues-20270102',
            'arthavistara-phugbrag-mongolian-excerpts-20270102',
            'mn57-gandhari-four-actions-20270102',
            'gilgit-anathapindada-sons-20270102'):
        page_labels = sorted(p for p in normalized_blobs if p.endswith('.html'))
    provenance = {}
    if normalized_blobs != original_blobs:
        provenance['legacy_original_blobs'] = original_blobs
    if revision != r['revision']:
        provenance['legacy_original_revision'] = r['revision']
    if r['id'] in revision_corrections:
        scope_basis = ('Exact canonical checkpoint; all original blob hashes verified '
                       'at the explicitly documented integration revision. Original '
                       'declared revision retained separately.')
    elif r['id'] in blob_corrections:
        scope_basis = ('Exact canonical checkpoint; declared revision fingerprints '
                       'verified after individually documented concurrent additions. '
                       'Original historical fingerprints retained separately.')
    else:
        scope_basis = 'Exact canonical checkpoint and declared revision; all named blob fingerprints verified.'
    limits = (r.get('limits') or ('Original checkpoint did not supply a separate limits field. '
              'Retained as open; the recorded finding is not independently '
              're-reviewed by this technical compatibility repair.'))
    if r.get('next'):
        limits += ' Original next step: ' + r['next']
    if r.get('remaining'):
        limits += ' Original remaining scope: ' + r['remaining']
    if r.get('publication'):
        limits += ' Original publication note: ' + r['publication']
    # Preserve the original separate bibliographic labels and page labels.
    # All local dependencies are the exact historical fingerprinted paths,
    # not asserted to be original-text sources. Retain any supplied HTTPS.
    return dict(r, status='open', original_status=r['status'],
                revision=revision, blobs=normalized_blobs,
                note=r['finding'], limits=limits,
                legacy_scope_basis=scope_basis,
                legacy_source_labels=list(r['sources']),
                legacy_page_labels=list(page_labels),
                legacy_source_basis='Original HTTPS source locators and exact fingerprinted local publication dependencies; bibliographic labels separately retained.',
                sources=sorted(normalized_blobs)+[s for s in r['sources'] if s.startswith('https://')],
                pages=[p for p in page_labels if p.split('#')[0].endswith('.html')],
                **provenance)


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

