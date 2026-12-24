import unittest
from hypothesis_evidence import coverage, cards, digest, quotations, trace


class Tests(unittest.TestCase):
    def setUp(self):
        self.card = '<details class="faq-item thesis" id="A" data-status="revised"><a href="https://suttacentral.net/mn1">Review</a></details>'
        self.record = dict(card_sha256=digest(self.card),status='revised',assessment='Review',open_question='Scope?',
                           evidence=[dict(role=role, reason='test',segments={f'mn1:1.{i}':digest('text')})
                                     for i,role in enumerate(['context','counterevidence'],1)])

    def test_revised(self):
        self.assertEqual(trace(self.card,self.record,lambda ref:'text'),2)

    def test_missing_counterexample(self):
        self.record['evidence'].pop()
        with self.assertRaises(ValueError):
            trace(self.card,self.record,lambda ref:'text')

    def test_changed_text(self):
        with self.assertRaises(ValueError):
            trace(self.card,self.record,lambda ref:'changed')

    def test_changed_argument(self):
        with self.assertRaises(ValueError):
            trace(self.card.replace('Review','Other'),self.record,lambda ref:'text')

    def test_duplicate(self):
        with self.assertRaises(ValueError):
            cards(self.card*2)

    def test_label_mismatch(self):
        f = '<figure class="research-quotation"><a href="https://suttacentral.net/mn1">MN 2:1.1</a>Pāli · Bilara segment<blockquote lang="pi">a</blockquote></figure>'
        self.assertEqual(quotations(f,lambda ref:'a')[0]['status'],'check-label')

    def test_excerpt_offsets(self):
        f = '<figure class="research-quotation"><a href="https://suttacentral.net/mn1">MN 1:1.1</a>Pāli · Bilara segment<blockquote lang="pi">a b</blockquote></figure>'
        show = lambda text: quotations(f,lambda ref:text)[0]
        self.assertEqual(show('x a   b c'),dict(ref='mn1:1.1',status='excerpt',start=2,end=5))
        self.assertEqual(show('a b a b')['status'],'ambiguous-excerpt')
        self.assertEqual(show('a x b')['status'],'check-text')
        self.assertEqual(show('a b')['status'],'exact')

    def test_missing_jhana(self):
        with self.assertRaises(ValueError):
            coverage({'JH-01':1,'A':1},{'A':self.record})

    def test_shared_refs_count_once(self):
        report = coverage({'A':1,'B':1,'C':1},{'A':self.record,'B':self.record})
        self.assertEqual(report['pending'], ['C'])
        self.assertEqual((report['checks'],report['distinct_segments']), (4,2))

    def test_missing_right_view(self):
        with self.assertRaises(ValueError):
            coverage({'RV-06':1,'A':1},{'A':self.record})
