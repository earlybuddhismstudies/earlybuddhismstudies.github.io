import json
from pathlib import Path
import tempfile
import unittest
from parallel_corpus import html_identity, cbeta_da, cbeta_variants, variants, direct, retro

DA=b'''<TEI xmlns="http://www.tei-c.org/ns/1.0" xmlns:cb="http://www.cbeta.org/ns/1.0" xml:id="T01n0001"><text><body>
<lb ed="T" n="0001a01"/><cb:div><cb:mulu type="\xe7\xb6\x93">1 title</cb:mulu><p xml:id="p1">text <app><lem wit="#a">a</lem><rdg wit="#b">b</rdg></app></p><lb ed="T" n="0001a02"/></cb:div></body></text></TEI>'''

class ParallelTest(unittest.TestCase):
    def test_identity_conflict(self):
        self.assertEqual(html_identity("sf1","san",b'<article id="sf2" lang="san"><p>text</p></article>')[0],"identity-review")
        self.assertEqual(html_identity("sf1","san",b'<article id="sf1" lang="san"><p>text</p></article>')[0],"exact-document-candidate")
        self.assertEqual(html_identity("up","xct",b'<article id="up" lang="xct"><p>text</p></article>')[0],"collection-only")

    def test_da_source_boundaries(self):
        rows,skipped=cbeta_da(DA)
        self.assertEqual(skipped,0)
        self.assertEqual(rows[0]["members"],["da1"])
        self.assertEqual(rows[0]["paragraph_ids"],["p1"])

    def test_apparatus_not_text(self):
        rows=cbeta_variants(DA,"sample")
        self.assertEqual(rows[0]["paragraph"],"p1")
        self.assertEqual(rows[0]["readings"][1]["witnesses"],["#b"])
        self.assertNotIn("text",json.dumps(rows))

    def test_standoff_apparatus(self):
        data=DA.replace(b'text <app>',b'<anchor xml:id="beg"/>text <anchor xml:id="end"/><app>').replace(b'</body></text>',b'</body><back><p><app from="#beg" to="#end"><lem wit="#a">x</lem><rdg wit="#b">y</rdg></app><app from="#missing" to="#end"/></p></back></text>')
        rows=cbeta_variants(data,"sample")
        self.assertEqual(rows[1]["status"],"stand-off-located")
        self.assertEqual(rows[1]["paragraph"],"p1")
        self.assertEqual(rows[2]["status"],"anchor-review")

    def test_variant_exact_and_missing(self):
        with tempfile.TemporaryDirectory() as folder:
            root=Path(folder)
            p=root/"variant/pli/ms/sutta/example.json"
            p.parent.mkdir(parents=True)
            p.write_text(json.dumps({"mn1:1":"variant text","mn1:2":"", "mn2:1":"unresolved"}))
            report=variants(root,{"mn1:1"})
            self.assertEqual(report["entries"]["mn1:1"][0]["status"],"exact-root-ref")
            self.assertEqual(report["entries"]["mn2:1"][0]["status"],"root-ref-review")
            self.assertNotIn("variant text",json.dumps(report))
            self.assertNotIn("mn1:2",report["entries"])

    def test_no_transitive_inference_and_historical_roles(self):
        index={"mn1":[["mn1#x","partial","da1"]],"da1":[["mn1#x","partial","da1"],["da1","full","mn2"]]}
        self.assertEqual([x["other"] for x in direct(index,"mn1")],["da1"])
        findings={"id":{"retired":False,"refs":["mn1:1"],"type":"thesis","pages":["a.html"],"fingerprint":"f",
            "profile":{"evidence":[{"role":"counterevidence","segments":{"mn1:1":"hash"}}]}}}
        graph={"citations":{"mn1:1":["a.html"]},"pages":{"a.html":{"hub":False,"section":"thematic","blob":"x","citations":["mn1:1"]}}}
        cat={"sources":{"bilara":{"commit":"x"}},"documents":{},"unresolved":{"da1":"unresolved"}}
        out=retro(findings,graph,{"index":index},cat,{"entries":{"mn1:1":[{"status":"exact-root-ref"}]}},"rev")
        self.assertEqual(out["findings"]["id"]["references"][0]["roles"],["counterevidence"])
        self.assertEqual(out["findings"]["id"]["status"],"review-lead")
        self.assertEqual(out["stats"]["findings_with_exact_variant"],1)
        self.assertEqual(out["stats"]["pages"],1)

if __name__=="__main__":
    unittest.main()
