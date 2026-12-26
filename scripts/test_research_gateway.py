import argparse
import hashlib
import io
import json
from pathlib import Path
import sqlite3
import tarfile
import tempfile
import unittest
from unittest.mock import patch

import research_gateway as g


def write(path, value):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(value),encoding="utf-8")


class GatewayTest(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.base=Path(self.temp.name)
        self.root=self.base/"repo"
        self.cache=self.base/"cache"
        self.root.mkdir()
        self.reg=g.registry(g.ROOT)
        for files,_,_ in g.SPECS.values():
            for f in files:
                p=self.root/f
                p.parent.mkdir(parents=True,exist_ok=True)
                p.write_bytes((g.ROOT/f).read_bytes())
        self.revision="a"*40
        self.primary=self.cache/g.tag("primary",self.root)
        self.primary.mkdir(parents=True)
        self.parallel=self.cache/g.tag("parallel",self.root)
        self.parallel.mkdir()
        self.memory=self.base/"memory"
        sources=self.reg["sources"]
        with sqlite3.connect(self.primary/"corpus.sqlite") as db:
            db.executescript("CREATE TABLE metadata(key,value); CREATE TABLE segments(id INTEGER PRIMARY KEY, ref,file,scope,original,normalized);")
            db.execute("INSERT INTO metadata VALUES('commit',?)",(sources["bilara"]["commit"],))
            db.execute("INSERT INTO segments(ref,file,scope,original,normalized) VALUES ('sn46.54:12.2','sn/sn46/sn46.54.json','core','mettā','mettā')")
        with sqlite3.connect(self.primary/"witnesses.sqlite") as db:
            db.executescript("CREATE TABLE witnesses(collection,source,revision,path,ref,language,kind,scope,translator,original,normalized);")
        write(self.primary/"manifest.json",{"mode":"release","sources":sources,
            "registry_sha256":g.sha(self.root/g.REGISTRY),
            "collections":[{"id":"pali-sutta","status":"indexed"},{"id":"sa","status":"local-source-not-indexed"}],
            "files":{n:g.sha(self.primary/n) for n in ("corpus.sqlite","witnesses.sqlite")}})
        self.raw=b"<article>fixture only</article>"
        self.row={"source":"sc-data","collection":"legacy-chinese","path":"html_text/lzh/sutta/sa/sa743.html",
                  "status":"exact-document-candidate","sha256":hashlib.sha256(self.raw).hexdigest()}
        write(self.parallel/"catalog.json",{"sources":sources,"relationship_commit":sources["sc-data"]["commit"],
              "relationship_edge_count":2,"documents":{"sa743":[self.row],"sn46.54":[{"source":"bilara","collection":"pali-sutta",
              "path":"root/pli/ms/sutta/sn/sn46/sn46.54.json","status":"exact-document-candidate","sha256":"a"*64}]},"unresolved":{}})
        write(self.parallel/"parallel-index.json",{"commit":sources["sc-data"]["commit"],"edge_count":2,
              "index":{"sn46.54":[["sn46.54","full","sa743"],["sa743","full","sn46.54"]]}})
        write(self.parallel/"variants.json",{"source_commit":sources["bilara"]["commit"],"cbeta_commit":sources["cbeta"]["commit"],"entries":{}})
        write(self.parallel/"stats.json",{"relationships":2})
        write(self.memory/"stats.json",{"revision":self.revision})
        write(self.memory/"records.json",{"test":{"type":"thesis","data":{"status":"qualified"},"pages":["research.html#test"]}})
        write(self.memory/"index.json",{"sn46.54:12.2":["test"]})
        write(self.memory/"citations.json",{"sn46.54":["research.html"]})
        write(self.memory/"propagation/stats.json",{"revision":self.revision})
        write(self.memory/"propagation/graph.json",{"citations":{"sn46.54:12.2":["research.html"]},"findings_by_ref":{"sn46.54:12.2":["test"]}})

    def args(self, **kw):
        base=dict(ref=["SN 46.54:12.2"],text=None,study=None,limit=4,cache=self.cache,
            memory=self.memory,primary=None,local_primary=None,parallel=None,core=None,lang=None,
            collection=None,no_gap_log=False,include_parallel_text=False)
        return argparse.Namespace(**(base|kw))

    def search(self, **kw):
        with patch.object(g,"revision",return_value=self.revision),patch.object(g.subprocess,"check_output",return_value=""),patch.object(g,"download",side_effect=AssertionError("query must remain offline")):
            return g.query(self.args(**kw),self.root)

    def test_gateway_regression(self):
        data=self.search()
        self.assertEqual(data["references"],["sn46.54:12.2"])
        self.assertEqual(data["layers"]["primary"]["queries"]["sn46.54:12.2"]["hits"][0]["original"],"mettā")
        self.assertEqual(data["layers"]["parallel"]["queries"]["sn46.54:12.2"]["relations"][0]["other"],"sa743")
        self.assertEqual(data["layers"]["research_memory"]["leads"]["sn46.54:12.2"]["records"]["items"][0]["id"],"test")
        self.assertEqual(data["layers"]["research_memory"]["propagation"]["links"]["sn46.54:12.2"]["exact_findings"],["test"])
        self.assertIn("sa743",[g["ref"] for g in data["gaps"] if "ref" in g])
        self.search()
        lines=(self.cache/"retrieval-gaps.jsonl").read_text().splitlines()
        self.assertEqual(len(lines),1)
        self.assertNotIn("mettā",lines[0])

    def test_stale_memory_and_no_hit_are_gaps(self):
        write(self.memory/"stats.json",{"revision":"b"*40})
        data=self.search(ref=["mn123:99.1"])
        self.assertNotIn("research_memory",data["layers"])
        self.assertIn("research-memory-unavailable",[x["reason"] for x in data["gaps"]])
        self.assertIn("no-candidate",[x["reason"] for x in data["gaps"]])

    def test_checksum_mismatch(self):
        with (self.primary/"witnesses.sqlite").open("ab") as f:
            f.write(b"changed")
        data=self.search()
        self.assertNotIn("primary",data["layers"])
        self.assertIn("archive-unavailable",[x["reason"] for x in data["gaps"]])

    def test_literal_search_is_not_logged(self):
        data=self.search(ref=[],text="not an existing fixture")
        self.assertEqual(data["references"],[])
        self.assertFalse((self.cache/"retrieval-gaps.jsonl").exists())
        self.assertTrue(any(x["reason"]=="no-candidate" for x in data["gaps"]))

    def test_prepare_cache_import_and_reuse(self):
        arc=self.base/"archive.tar.gz"
        with tarfile.open(arc,"w:gz") as t:
            for n in g.SPECS["primary"][2]:
                t.add(self.primary/n,arcname=n)
        cache=self.base/"other"
        self.assertEqual(g.prepare_one("primary",cache,arc,True,self.root)["status"],"prepared")
        self.assertEqual(g.prepare_one("primary",cache,None,True,self.root)["status"],"reused")

    def test_reject_tar_traversal(self):
        arc=self.base/"bad.tar.gz"
        with tarfile.open(arc,"w:gz") as t:
            item=tarfile.TarInfo("../bad");item.size=1;t.addfile(item,io.BytesIO(b"x"))
        with self.assertRaises(ValueError):
            g.prepare_one("primary",self.base/"other",arc,True,self.root)
        self.assertFalse((self.base/"bad").exists())

    def test_witness_materialization(self):
        src=self.base/"source-tree"/"sc-data"/self.row["path"]
        src.parent.mkdir(parents=True)
        src.write_bytes(self.raw)
        args=argparse.Namespace(cache=self.cache,parallel=None,ref="SĀ 743",source="sc-data",
                                collection=None,source_tree=self.base/"source-tree",fetch=False,limit=3)
        a=g.witness(args,self.root)
        self.assertEqual(a["witnesses"][0]["status"],"materialized")
        file=Path(a["witnesses"][0]["local_file"])
        self.assertTrue(file.is_relative_to(self.cache))
        self.assertEqual(file.read_bytes(),self.raw)
        self.assertEqual(g.witness(args,self.root)["witnesses"][0]["status"],"reused")
        result=self.search()
        self.assertFalse(any(x.get("ref")=="sa743" for x in result["gaps"]))
        self.assertEqual(result["layers"]["parallel"]["queries"]["sn46.54:12.2"]["witnesses"]["sa743"][0]["materialization"],"checksum-verified")
        file.write_bytes(b"bad")
        with self.assertRaises(ValueError):
            g.witness(args,self.root)

    def test_local_only_needs_explicit_mode(self):
        m=g.load(self.primary/"manifest.json")
        m["mode"]="local-only"
        write(self.primary/"manifest.json",m)
        with self.assertRaises(ValueError):
            g.validate("primary",self.primary,self.root)
        self.assertEqual(g.validate("primary",self.primary,self.root,True)["mode"],"local-only")

    def test_ref_and_private_cache_guard(self):
        self.assertEqual(g.normalize_ref("SĀ 743"),"sa743")
        with self.assertRaises(ValueError):
            g.normalize_ref("my private question")
        with self.assertRaises(ValueError):
            g.outside_repo(self.root/"private",self.root)

    def test_fallback_log_is_metadata_only(self):
        args=argparse.Namespace(cache=self.cache,ref="sa743",topic_key=None,source="cbeta",
                                reason="edition-check",ledger=None)
        with patch.object(g,"revision",return_value=self.revision):
            self.assertTrue(g.record_fallback(args,self.root)["recorded"])
            self.assertFalse(g.record_fallback(args,self.root)["recorded"])
        data=json.loads((self.cache/"retrieval-gaps.jsonl").read_text())
        self.assertEqual(data["kind"],"external-fallback")
        self.assertEqual(data["source"],"cbeta")
        self.assertNotIn("text",data)

    def test_bounded_parallel_candidate_search(self):
        data=self.search(include_parallel_text=True)
        self.assertEqual(data["layers"]["parallel_text"]["queries"]["sa743"]["hits"],[])
        self.assertIn("candidate",data["layers"]["parallel_text"]["warning"])

    def test_parallel_revision_mismatch(self):
        c=g.load(self.parallel/"parallel-index.json")
        c["commit"]="b"*40
        write(self.parallel/"parallel-index.json",c)
        self.assertNotIn("parallel",self.search()["layers"])


if __name__=="__main__":
    unittest.main()
