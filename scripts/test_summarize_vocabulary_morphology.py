import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).with_name("summarize-vocabulary-morphology.py")

class SummaryTests(unittest.TestCase):
    def test_frequency_queues_keep_uncertainty_and_provenance(self):
        fixture = {
            "source": {"corpus": "fixture"},
            "revision": "abc123",
            "status": "Unreviewed candidates",
            "scope": "core only",
            "attribution": "fixture attribution",
            "forms": {
                "dhamma": {"labels": ["splits"], "occurrences": [["sn1.1", 2]],
                           "candidates": [{"key": "dhammañca", "ids": [1],
                                          "grammar": [], "splits": ["dhamma + ca"]}]},
                "x": {"labels": ["no_analysis"], "occurrences": [["mn1.1", 0], ["mn1.2", 3]],
                      "candidates": []},
                "taṃ": {"labels": ["multiple_headwords", "grammar"],
                        "occurrences": [["an1.1", 4], ["an1.2", 1], ["an1.3", 9]],
                        "candidates": [{"key": "taṃ", "ids": [2, 3],
                                        "grammar": ["nom sg", "acc sg"], "splits": []}]},
            },
        }
        with tempfile.TemporaryDirectory() as directory:
            src = pathlib.Path(directory) / "in.json"
            dst = pathlib.Path(directory) / "out.json"
            src.write_text(json.dumps(fixture), encoding="utf-8")
            subprocess.run([sys.executable, str(SCRIPT), str(src), str(dst)], check=True)
            out = json.loads(dst.read_text(encoding="utf-8"))
        self.assertEqual(out["totals"]["forms"], 3)
        self.assertEqual(out["totals"]["occurrences"], 6)
        self.assertEqual(out["review_queues"]["no_analysis"][0]["surface_form"], "x")
        self.assertEqual(out["review_queues"]["multiple_headwords"][0]["candidates"][0]["ids"], [2, 3])
        self.assertEqual(out["review_queues"]["splits"][0]["candidates"][0]["splits"], ["dhamma + ca"])
        self.assertEqual(out["review_queues"]["grammar"][0]["occurrence_refs"], [["an1.1", 4], ["an1.2", 1], ["an1.3", 9]])

    def test_bad_rows_fail_closed(self):
        with tempfile.TemporaryDirectory() as directory:
            src = pathlib.Path(directory) / "in.json"
            dst = pathlib.Path(directory) / "out.json"
            src.write_text(json.dumps({"forms": {"bad": {"labels": [], "occurrences": "not-list"}}}), encoding="utf-8")
            result = subprocess.run([sys.executable, str(SCRIPT), str(src), str(dst)], capture_output=True)
            self.assertNotEqual(result.returncode, 0)
            self.assertFalse(dst.exists())

if __name__ == "__main__":
    unittest.main()
