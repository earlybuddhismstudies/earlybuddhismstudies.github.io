import argparse
import contextlib
import io
import json
from pathlib import Path
import sqlite3
import tempfile
import unittest
from unittest.mock import patch
import primary_text_corpus as corpus


class CorpusTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.bilara = self.root/"bilara"
        self.out = self.root/"out"
        self.out.mkdir()
        self.registry = json.loads(corpus.REGISTRY.read_text())
        self.commit = self.registry["sources"]["bilara"]["commit"]
        with sqlite3.connect(self.out/"corpus.sqlite") as db:
            db.executescript("CREATE TABLE metadata(key,value); CREATE TABLE segments(ref,file,scope,original,normalized);")
            db.execute("INSERT INTO metadata VALUES('commit',?)",(self.commit,))
            db.execute("INSERT INTO segments VALUES('mn118:17.2','mn/mn118.json','core','Dhammaṃ','dhammaṁ')")
        for c in self.registry["sources"]["bilara"]["collections"]:
            if c["id"]=="pali-sutta" or c["access"]!="release":
                continue
            p = self.bilara/c["path"]/"fixture.json"
            p.parent.mkdir(parents=True,exist_ok=True)
            p.write_text(json.dumps({"mn118:17.2":"Witness "+c["id"]}))

    def build(self, **kw):
        args = dict(output=self.out,bilara=self.bilara,sc_data=None,cbeta=None,local=False)
        args.update(kw)
        with patch.object(corpus,"revision",return_value=self.commit), contextlib.redirect_stdout(io.StringIO()):
            corpus.build(argparse.Namespace(**args))

    def query(self, **kw):
        args = dict(folder=self.out,ref=None,text=None,lang=None,collection=None,limit=20)
        args.update(kw)
        output=io.StringIO()
        with contextlib.redirect_stdout(output):
            corpus.search(argparse.Namespace(**args))
        return json.loads(output.getvalue())

    def test_release_and_exact_witnesses(self):
        self.build()
        data = self.query(ref="mn118:17.2")
        self.assertEqual(len(data["hits"]),6)
        self.assertEqual(len(self.query(text="DHAMMAṂ",lang="pli")["hits"]),1)
        self.assertEqual(len(self.query(ref="mn118",lang="en",collection="sujato-sutta")["hits"]),1)
        self.assertTrue(self.query(ref="mn118",limit=1)["truncated"])
        self.assertTrue(all(h["revision"]==self.commit for h in data["hits"]))
        self.assertEqual({c["status"] for c in data["coverage"] if c["id"]=="da"},{"local-source-not-indexed"})
        self.assertFalse(any(h["source"]!="bilara" for h in data["hits"]))

    def test_graph_links(self):
        graph = self.root/"propagation"
        graph.mkdir()
        (graph/"stats.json").write_text(json.dumps({"revision":"expected"}))
        (graph/"graph.json").write_text(json.dumps({
            "citations":{"mn118:17.2":["a.html"],"mn118":["a.html","b.html"]},
            "findings_by_ref":{"mn118:17.2":["f1"],"mn118":["f2"]}}))
        result = corpus.graph_links(graph,["mn118:17.2"],"expected")["links"]["mn118:17.2"]
        self.assertEqual(result["exact_pages"],["a.html"])
        self.assertEqual(result["discourse_page_leads"],["b.html"])
        self.assertEqual(result["exact_findings"],["f1"])
        with self.assertRaises(ValueError):
            corpus.graph_links(graph,["mn118"],"stale")

    def test_source_revision_mismatch(self):
        with patch.object(corpus,"revision",return_value="wrong"), self.assertRaises(ValueError):
            corpus.build(argparse.Namespace(output=self.out,bilara=self.bilara,sc_data=None,cbeta=None,local=False))

    def test_no_local_publish(self):
        with self.assertRaises(ValueError):
            self.build(sc_data=self.bilara)

    def test_missing_release_source(self):
        (self.bilara/"root/san/sutta/fixture.json").unlink()
        with self.assertRaises(ValueError):
            self.build()

    def test_local_chinese_not_release(self):
        p=self.bilara/"root/lzh/sct/sutta/example.json"
        p.parent.mkdir(parents=True)
        p.write_text(json.dumps({"ma1:1":"法"}))
        self.build(local=True)
        data=self.query(text="法",lang="lzh")
        self.assertEqual(data["mode"],"local-only")
        self.assertEqual(data["hits"][0]["ref"],"ma1:1")


if __name__=="__main__":
    unittest.main()
