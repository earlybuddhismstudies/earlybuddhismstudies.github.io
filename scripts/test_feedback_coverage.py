from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from check_feedback_coverage import audit

class FeedbackCoverageTests(unittest.TestCase):
    def test_graph_cycle_relative_paths_and_exclusions(self):
        with TemporaryDirectory() as td:
            root = Path(td)
            def write(path, content):
                target = root / path
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_text(content, encoding="utf-8")
            write("assets/research-feedback.mjs", "// widget")
            write("assets/nav.js", "import('./loop.js'); import('./research-feedback.mjs?v=1')")
            write("assets/loop.js", "import('./nav.js')")
            write("index.html", '<!doctype html><script defer src="/assets/nav.js?v=3"></script>')
            write("study/index.html", '<html><script type="module">import("../assets/nav.js")</script></html>')
            write("missing.html", '<html><script src="https://elsewhere.test/assets/nav.js"></script></html>')
            write("fragment.html", "<section>Content fragment</section>")
            write("redirect.html", '<html><meta http-equiv="refresh" content="0;url=/"></html>')
            write("scripts/report.html", '<html>Generated test report</html>')
            report = audit(root)
            self.assertEqual(report["covered"], ["index.html", "study/index.html"])
            self.assertEqual(report["missing"], ["missing.html"])
            self.assertEqual(report["fragments"], ["fragment.html"])
            self.assertEqual(report["redirects"], ["redirect.html"])
            self.assertEqual(report["non_site"], ["scripts/report.html"])

    def test_private_shell_excludes_public_reporting_but_not_other_pages(self):
        with TemporaryDirectory() as td:
            root = Path(td)
            (root/"assets").mkdir()
            (root/"assets/research-feedback.mjs").write_text("// widget")
            shell = root/"owner-workspace.html"
            shell.write_text('<html><meta name="robots" content="noindex"></html>')
            (root/"other.html").write_text('<html><meta name="robots" content="noindex"></html>')
            report = audit(root)
            self.assertEqual(report["private_shells"], ["owner-workspace.html"])
            self.assertEqual(report["missing"], ["other.html"])
            shell.write_text('<html><script src="/assets/research-feedback.mjs"></script></html>')
            self.assertIn("owner-workspace.html", audit(root)["missing"])

    def test_missing_target_and_untrusted_path(self):
        with TemporaryDirectory() as td:
            root = Path(td)
            (root/"index.html").write_text('<html><script src="/assets/research-feedback.mjs"></script></html>')
            (root/"second.html").write_text('<html><script src="//elsewhere.test/assets/research-feedback.mjs"></script></html>')
            self.assertEqual(audit(root)["missing"], ["index.html","second.html"])

if __name__ == "__main__":
    unittest.main()

