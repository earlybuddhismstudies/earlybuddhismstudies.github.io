import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from check_concept_final_review import ROOT, check_register, check_review, records


class FinalReview(unittest.TestCase):
    def setUp(self):
        self.spec = json.loads((ROOT / "scripts/concept-final-reviews.json").read_text())["piti"]
        self.folder = ROOT / "study/piti"
        self.page = (self.folder / "index.html").read_text()
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript("create table metadata(key,value); create table segments(ref,original,normalized,scope);")
        self.db.execute("insert into metadata values('commit',?)", (self.spec["edition"],))
        for ref, row in records(self.folder / "screen.csv", "segment").items():
            text = row["original"]
            self.db.execute("insert into segments values(?,?,?,'core')", (ref,text,text.lower()))

    def test_published_register(self):
        check_review(self.page, self.spec, ROOT)
        check_register(self.folder, self.db, self.spec)

    def test_missing_evidence(self):
        with self.assertRaisesRegex(ValueError, "counterexample"):
            check_review(self.page.replace('id="necessity"', ''), self.spec, ROOT)

    def test_new_contracted_form(self):
        self.db.execute("insert into segments values('extra:1.1','pītūpanisā','pītūpanisā','core')")
        with self.assertRaisesRegex(ValueError, "extra:1.1"):
            check_register(self.folder, self.db, self.spec)

    def test_changed_source(self):
        self.db.execute("update segments set original='changed' where ref='sn12.23:6.15'")
        with self.assertRaisesRegex(ValueError, "Source changed"):
            check_register(self.folder, self.db, self.spec)

    def test_duplicate_decision(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "screen.csv"
            path.write_text("segment,decision\nx,include\nx,heading\n")
            with self.assertRaisesRegex(ValueError, "duplicate"):
                records(path, "segment")
