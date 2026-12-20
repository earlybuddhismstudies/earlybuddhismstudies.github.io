import copy, importlib.util, json, pathlib, sqlite3, tempfile, unittest
P=pathlib.Path(__file__).with_name("textual-criticism-engine.py")
spec=importlib.util.spec_from_file_location("tc",P)
tc=importlib.util.module_from_spec(spec); spec.loader.exec_module(tc)
class Tests(unittest.TestCase):
    def setUp(self):
        self.d=json.loads(tc.REGISTER.read_text(encoding="utf-8"))
    def test_valid(self):
        self.assertEqual(tc.validate(self.d)["entries"],len(self.d["entries"]))
    def test_duplicate(self):
        self.d["entries"].append(copy.deepcopy(self.d["entries"][0]))
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_counterevidence(self):
        self.d["entries"][0]["counterevidence"]=[]
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_unchecked_probable(self):
        for w in self.d["entries"][0]["witnesses"]: w["review"]="scholar-reported"
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_no_false_collated(self):
        self.d["entries"][0]["stage"]="collated"
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_page(self):
        self.assertEqual(tc.PAGE.read_text(encoding="utf-8"),tc.render(self.d))
    def test_phenomenon_and_direction(self):
        for field in ("phenomenon", "direction", "independence"):
            d=copy.deepcopy(self.d)
            d["entries"][-1][field]=""
            with self.assertRaises(ValueError): tc.validate(d)
    def test_distinct_transmissions(self):
        e=next(e for e in self.d["entries"] if e["id"]=="TC-011")
        for w in e["witnesses"]:
            if w["relation"]!="related-comparator": w["tradition"]="same tradition"
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_related_comparator_cannot_promote(self):
        e=next(e for e in self.d["entries"] if e["id"]=="TC-011")
        for w in e["witnesses"]:
            if w["relation"]=="direct-parallel": w["review"]="identified"
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_tc011_witness_review(self):
        e=next(e for e in self.d["entries"] if e["id"]=="TC-011")
        self.assertEqual({w["uid"] for w in e["witnesses"] if w["relation"]!="related-comparator" and w["review"]=="original-excerpt-checked"},
                         {"ma98","mn10","dn22","ea12.1"})
        self.assertEqual(e["category"],"probable-elaboration")
        self.assertEqual(e["stage"],"comparison")
    def test_new_comparisons_and_limits(self):
        cases={e["id"]:e for e in self.d["entries"]}
        for uid in ("TC-014","TC-015","TC-016"):
            self.assertEqual(cases[uid]["stage"],"comparison")
            self.assertFalse(cases[uid]["category"].startswith("probable"))
        self.assertEqual(cases["TC-016"]["category"],"undetermined")
        ma168=next(w for w in cases["TC-016"]["witnesses"] if w["uid"]=="ma168")
        self.assertEqual(ma168["relation"],"related-comparator")
        skt=next(w for w in cases["TC-015"]["witnesses"] if w["uid"]=="skt-mps")
        self.assertEqual(skt["review"],"scholar-reported")
    def test_two_targets_do_not_substitute_for_parallel(self):
        e=next(e for e in self.d["entries"] if e["id"]=="TC-001")
        for w in e["witnesses"]:
            if w["relation"]=="direct-parallel": w["relation"]="target"
        with self.assertRaises(ValueError): tc.validate(self.d)
    def test_path_and_jhana_coverage(self):
        cases={e["id"]:e for e in self.d["entries"]}
        witnesses={w["uid"]:w for w in cases["TC-001"]["witnesses"]}
        self.assertEqual(witnesses["sa785"]["relation"],"related-comparator")
        self.assertEqual(witnesses["sa785"]["review"],"original-excerpt-checked")
        self.assertEqual(witnesses["up6.080"]["review"],"scholar-reported")
        self.assertEqual(cases["TC-017"]["category"],"possible-elaboration")
        self.assertEqual(cases["TC-017"]["stage"],"comparison")
        self.assertEqual({w["uid"] for w in cases["TC-017"]["witnesses"] if w["relation"]=="direct-parallel"},{"ma205"})
    def test_related_case_links(self):
        for invalid in (["TC-999"], ["TC-001"], ["TC-018", "TC-018"]):
            d=copy.deepcopy(self.d)
            next(e for e in d["entries"] if e["id"]=="TC-001")["linked_cases"]=invalid
            with self.assertRaises(ValueError): tc.validate(d)
    def test_da12_comparison(self):
        cases={e["id"]:e for e in self.d["entries"]}
        e=cases["TC-018"]
        self.assertEqual(e["category"],"possible-scholastic-influence")
        self.assertFalse(any(w["relation"]=="direct-parallel" for w in e["witnesses"]))
        self.assertEqual({w["uid"] for w in e["witnesses"] if w["review"]=="original-excerpt-checked"},{"sa789","da12","da10","dn34"})
        self.assertIn("TC-018",cases["TC-001"]["linked_cases"])
    def test_jhana_formula_relationships(self):
        cases={e["id"]:e for e in self.d["entries"]}
        self.assertEqual(cases["TC-004"]["category"],"counterevidence")
        self.assertEqual({w["uid"] for w in cases["TC-004"]["witnesses"] if w["relation"]=="direct-parallel"},{"ma72"})
        self.assertTrue(all(w["review"]=="scholar-reported" for w in cases["TC-004"]["witnesses"] if w["uid"].startswith("skt-")))
        self.assertFalse(any(w["relation"]=="direct-parallel" for w in cases["TC-002"]["witnesses"]))
        self.assertEqual(cases["TC-019"]["category"],"possible-elaboration")
        self.assertEqual(cases["TC-020"]["category"],"control")
    def test_scan(self):
        with tempfile.TemporaryDirectory() as t:
            p=pathlib.Path(t)/"test.sqlite"
            with sqlite3.connect(p) as db:
                db.executescript("CREATE TABLE metadata(key,value); CREATE TABLE segments(id,ref,file,heading,original,scope);")
                db.execute("INSERT INTO metadata VALUES('commit',?)",("a"*40,))
                db.executemany("INSERT INTO segments VALUES(?,?,?,?,?,?)",[(1,"mn128:1.1","mn/x",0,"avitakkampi vicāramattaṃ","core"),(2,"mn128:0.1","mn/x",1,"lokuttara","core"),(3,"mn1:1.1","mn/y",0,"dhamma","core")])
            result=tc.scan(p,"mn")
            self.assertEqual(result["segments_scanned"],3)
            self.assertEqual([x["segment"] for x in result["candidates"]],["mn128:1.1"])
            self.assertEqual(result["candidates"][0]["status"],"candidate")
if __name__=="__main__": unittest.main()
