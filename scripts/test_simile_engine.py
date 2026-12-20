import importlib.util, json, pathlib, unittest, sqlite3, tempfile, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("simile",ROOT/"scripts/simile-research-engine.py")
engine=importlib.util.module_from_spec(spec); spec.loader.exec_module(engine)
class TestSimile(unittest.TestCase):
    def test_register(self):
        data=json.loads((ROOT/"assets/similes/register.json").read_text())
        stats=engine.validate(data)
        self.assertGreater(stats["motifs"],0)
        self.assertGreaterEqual(stats["occurrences"],stats["motifs"])
    def test_public_selection(self):
        data=json.loads((ROOT/"assets/similes/register.json").read_text())
        expected={m["id"] for m in data["motifs"] if m["selection"]["status"]=="included"}
        html=(ROOT/"similes.html").read_text()
        shown=set(re.findall(r'class="simile-title" href="/similes/([a-z0-9-]+)\.html"',html))
        self.assertEqual(expected,shown)
        self.assertEqual(engine.validate(data)["included_motifs"],len(shown))
        self.assertNotIn("tathagata-as-bull",shown)
        data["motifs"][0].pop("retelling")
        with self.assertRaises(ValueError): engine.validate(data)
    def test_duplicate(self):
        data=json.loads((ROOT/"assets/similes/register.json").read_text())
        data["motifs"][0]["occurrences"].append(data["motifs"][0]["occurrences"][0])
        with self.assertRaises(ValueError): engine.validate(data)
    def test_markers(self):
        self.assertIn("explicit",engine.matches("Seyyathāpi, bhikkhave", "pi"))
        self.assertIn("upama",engine.matches("kullūpama", "pi"))
        self.assertFalse(engine.matches("bhikkhave", "pi"))
        self.assertTrue(engine.matches("譬如有人", "lzh"))
        self.assertTrue(engine.matches("tadyathāpi", "san"))
        self.assertTrue(engine.matches("དཔེ་", "bo"))
    def test_witness_provenance(self):
        with self.assertRaises(ValueError): engine.witnesses({"segments":[]})
        result=engine.witnesses({"source":"test","revision":"fixture","segments":[
            {"uid":"ma1","segment":"ma1:1","language":"lzh","text":"譬如有人"}]})
        self.assertEqual(result["candidates"][0]["status"],"candidate")
    def test_scan(self):
        with tempfile.TemporaryDirectory() as temp:
            path=pathlib.Path(temp)/"index.sqlite"
            db=sqlite3.connect(path)
            db.executescript("CREATE TABLE metadata(key,value); CREATE TABLE segments(id,ref,file,scope,heading,original);")
            db.execute("INSERT INTO metadata VALUES('commit','fixture')")
            db.executemany("INSERT INTO segments VALUES(?,?,?,?,?,?)",[(1,"mn1:1","mn/mn1.json","core",0,"seyyathāpi"),(2,"mn1:2","mn/mn1.json","core",0,"bhikkhave"),(3,"dn1:1","dn/dn1.json","core",0,"seyyathāpi")])
            db.commit();db.close()
            result=engine.scan(path,"mn")
            self.assertEqual(result["segments_scanned"],2)
            self.assertEqual(len(result["candidates"]),1)
            self.assertEqual(result["revision"],"fixture")
if __name__=="__main__": unittest.main()
