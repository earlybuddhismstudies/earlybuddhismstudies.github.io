"""Small dependency-free regression fixtures for the translation policy gate."""
import unittest
from check_translation_policy import Inventory, counts, excess

PI="https://suttacentral.net/mn19/pli/ms#6.1"
EN="https://suttacentral.net/mn19/en/sujato#6.1"
T="This is a full example sentence of a published English rendering."
def fig(credit,href=PI,attrs=''):
    return f'<figure {attrs}><blockquote lang="pi">Pāli original here.</blockquote><blockquote lang="en">{T}</blockquote><figcaption><a href="{href}">MN 19:6.1</a> · {credit}</figcaption></figure>'
def scan(s):
    i=Inventory();i.html("texts/test.html",s);return i
class Policy(unittest.TestCase):
    def test_external_default_detected(self):
        i=scan(fig("Bhikkhu Sujato",EN))
        self.assertEqual(len(i.findings),1)
        self.assertEqual(i.findings[0].kind,"legacy_or_unclassified_translation")
    def test_ebs_label_and_exact_source(self):
        i=scan(fig("EBS translation"))
        self.assertFalse(i.findings)
        self.assertEqual(i.totals["ebs_labelled"],1)
    def test_explicit_comparison_but_not_silent(self):
        i=scan(fig("Comparison translation · Bhikkhu Sujato",EN,'data-translation-role="comparison"'))
        self.assertFalse(i.findings)
        self.assertEqual(i.totals["explicit_comparison"],1)
        self.assertEqual(len(scan(fig("Bhikkhu Sujato",EN,'data-translation-role="comparison"')).findings),1)
    def test_reference_link_not_a_translation(self):
        self.assertFalse(scan(f'<p>Read the <a href="{EN}">English by Bhikkhu Sujato</a>.</p>').findings)
    def test_unmarked_english_quote(self):
        self.assertEqual(scan(fig("")).findings[0].kind,"unmarked_primary_quote")
    def test_no_exact_source(self):
        s='<figure><blockquote lang="en">A reading.</blockquote><figcaption><a href="https://suttacentral.net/mn19">MN 19</a> · EBS translation</figcaption></figure>'
        self.assertEqual(scan(s).findings[0].kind,"ebs_missing_exact_source")
    def test_label_register(self):
        s=f'<label>PĀLI · mn19:6.1</label><p class="pali">Pāli</p><label>ENGLISH · Bhikkhu Sujato</label><p>{T}</p>'
        self.assertEqual(len(scan(s).findings),1)
        self.assertFalse(scan(s.replace("Bhikkhu Sujato","EBS translation")).findings)
    def test_ratchet_and_formatting(self):
        old=counts(scan(fig("Bhikkhu Sujato",EN)))
        self.assertFalse(excess(counts(scan("\n"+fig("Bhikkhu Sujato",EN).replace("example sentence","example   sentence"))),old))
        self.assertTrue(excess(counts(scan(fig("Bhikkhu Sujato",EN)*2)),old))
        self.assertTrue(excess(counts(scan(fig("Bhikkhu Sujato",EN).replace("full example","new example"))),old))
        self.assertFalse(excess({},old))
    def test_relabel_fingerprint(self):
        old=scan(fig("Bhikkhu Sujato",EN));new=scan(fig("EBS translation",PI))
        self.assertTrue(old.legacy_body["texts/test.html"] & new.ebs_claims["texts/test.html"])
    def test_voices_marker(self):
        i=Inventory()
        i.script("assets/voices-of-awakening.js",'const anthology = {"entries":[{"id":"mn19-1","first":"1.1","last":"1.1","blocks":[{"pi":["a"],"en":["b"]}]}]};')
        self.assertEqual(i.findings[0].kind,"unmarked_primary_quote")
    def test_homepage_fallback(self):
        s='const fallback=[\n ["English","MN 19:6.1 · EBS translation","/texts/mn19.html#inclination"]\n]; // textContent.includes(\'EBS translation\')'
        i=Inventory();i.script("assets/white-lotus.js",s)
        self.assertFalse(i.findings)
        i=Inventory();i.script("assets/white-lotus.js",s.replace("EBS translation","Bhikkhu Sujato",1))
        self.assertEqual(len(i.findings),1)
    def test_dhammapada_default_preference(self):
        s = """select.value='ebs'; EBS translation pending; Compare · Bhikkhu Sujato; isEbs:d.querySelector; if(t==='ebs'){if(isEbs); data-dhp-translator="ebs"; JSON.stringify({p:p.checked,e:e.checked})"""
        i=Inventory();i.html("dhammapada-study.html",s)
        self.assertFalse(i.findings)
        i=Inventory();i.html("dhammapada-study.html",s+"select.value=saved.t")
        self.assertEqual(i.findings[0].kind,"invalid_translation_data")
    def test_pericope_default_preference(self):
        s='window.pericopeTranslationsData={"x":{"name":"Bhikkhu Sujato","source":"mn19","segments":["1.1"],"lines":["English"]}};select.value=\'ebs\';// Compare · '
        i=Inventory();i.script("pali/pericopes/translations.js",s)
        self.assertFalse(i.findings)
        i=Inventory();i.script("pali/pericopes/translations.js",s+"read('ebs-pericope-translation-v2')")
        self.assertEqual(len(i.findings),1)
# Bilingual inventory: explicit unchanged original-language nodes are not
# translation-dictionary entries, because the public reader skips them.
from check_bilingual_content import ScopeParser, coverage_keys

class PreservedOriginals(unittest.TestCase):
    def parser(self):
        scope = ScopeParser('main')
        scope.feed('<main><p>English</p><blockquote lang="pi">Pāli <i>original</i></blockquote><p lang="zh-Hant">原文</p></main>')
        return scope

    def test_explicit_originals_and_readable_nodes(self):
        scope = self.parser()
        locale = {'strings': {'English': 'Svenska'}, 'preservedOriginals': ['Pāli', 'original', '原文']}
        self.assertEqual(coverage_keys(locale, scope), scope.texts)
        self.assertEqual(scope.originals, {'Pāli', 'original', '原文'})
        self.assertEqual(scope.readable, {'English'})

    def test_legacy_pack_behavior_unchanged(self):
        scope = self.parser()
        self.assertEqual(coverage_keys({'strings': {'English': 'Svenska'}}, scope), {'English'})

    def test_no_missing_readable_duplicate_or_overlapping_retention(self):
        for preserved in (['absent'], ['English'], ['Pāli', 'Pāli'], ['Pāli']):
            scope = self.parser()
            strings = {'English': 'Svenska', 'Pāli': 'Pāli'} if preserved == ['Pāli'] else {'English': 'Svenska'}
            with self.assertRaises(ValueError):
                coverage_keys({'strings': strings, 'preservedOriginals': preserved}, scope)
        scope = ScopeParser('main')
        scope.feed('<main><p>same</p><i lang="pi">same</i></main>')
        with self.assertRaises(ValueError):
            coverage_keys({'strings': {}, 'preservedOriginals': ['same']}, scope)

if __name__=="__main__":unittest.main()
