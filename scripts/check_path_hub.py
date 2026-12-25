#!/usr/bin/env python3
"""Read-only regression check for the Path overview and original guide links."""
from pathlib import Path
from html.parser import HTMLParser
import json

ROOT = Path(__file__).resolve().parents[1]
HUB = "texts/dhamma-path.html"
GUIDE = "texts/dhamma-path-guide.html"
LEGACY_IDS = ["guide","worlds","adinava","purpose","orientation","eightfold","conduct","dn4-mutual-purification","cultivate","peace","dn3-conduct","dn4-classification","recognizing-release","recognizing-relief","breathing-aims","when-reflection-settles","insight-and-wellbeing","release","gross-to-subtle-release","dn1-refined-views","daily","uposatha-connection","relief-and-goodwill","breakthrough","dn3-listening","dn4-refuge","further","research-background","integrated-dhamma-model","arbel-path-integration","map","evidence","relationships","cultivation","mindfulness-functions","directed-undirected","gelanna-piece","mn140-piece","stream","published-findings","conditions-and-effort","questions","progressive-relinquishment","mn78-disposition","aspiration-and-embodiment","relinquishment-and-joy","refinement-and-independence","evaluative-reorientation","perception-and-absence","sensory-perception-and-equanimity","attention-nourishment","four-contemplations-functions","conditional-experience-satipatthana","hindrances-awakening-core","adaptive-awakening-factors","calm-insight-sensory-process","reflective-cultivation-mn151","effort-mindfulness-view","conditioned-motivation","perception-development-escape","absence-and-eradication","arbel-absence-and-eradication","connections","nourishment-satipatthana"]

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.hrefs, self.images = set(), set(), set()
        self.source = (ROOT / path).read_text(encoding="utf-8")
        self.feed(self.source)
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.add(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.hrefs.add(attrs["href"])
        if tag == "img" and "src" in attrs:
            self.images.add(attrs["src"].split("?")[0])

hub, guide, home = Page(HUB), Page(GUIDE), Page("index.html")
assert "/"+HUB in home.hrefs
assert {"/"+GUIDE, "/going-forth/"} <= hub.hrefs
assert "/"+HUB in guide.hrefs
assert set(LEGACY_IDS) <= guide.ids, "Original guide anchor lost"
assert all(x.startswith("path-hub-") or x in LEGACY_IDS for x in hub.ids)
assert set(LEGACY_IDS) <= hub.ids, "Missing no-script legacy destination"
assert all("/"+GUIDE+"#"+x in hub.hrefs for x in LEGACY_IDS), "Missing no-script guide link"
assert "location.replace('/"+GUIDE+"'+location.search+location.hash)" in hub.source
assert "<h1>The Path to Liberation</h1>" in guide.source
assert "<h1>The Early Buddhist Path</h1>" in hub.source
assert (ROOT / "going-forth/index.html").is_file()
assert all((ROOT / x.lstrip("/")).is_file() for x in hub.images), "Missing hub illustration"
assert all("/"+HUB not in [p[0] for p in row["pages"]]
           for row in json.loads((ROOT / "assets/search-references.json").read_text())), "Old source destination in search index"
print(f"Path overview verified; {len(LEGACY_IDS)} legacy guide anchors retained.")
