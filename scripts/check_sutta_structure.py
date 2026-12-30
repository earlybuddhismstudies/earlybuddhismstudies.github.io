"""Validate study pages and illustrations. Install Pillow with WebP support."""
from PIL import Image
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
TITLES = ["Context", "Core Teaching", "Textual Analysis", "Comparative Study",
          "Interpretations", "Practice Implications", "Connections"]

# Studies published before the reading order changed may retain their original
# last two sections. All new studies close with Connections.
LEGACY_IDS = frozenset("""
an10.2 an11.12 an3.65 an3.87 an5.57 an6.10 an6.63 an9.41 mn113 mn117 mn135 mn137
mn14 mn140 mn151 mn19 mn20 mn39 mn44 mn56 mn60 mn74 mn78 mn86 sn35.95 sn36.7
sn47.10 sn48.10 sn55.21
""".split())
LEGACY_TITLES = TITLES[:-2] + ["Connections", "Practice Implications"]


class Study(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.study_id = path.stem
        self.headings = []
        self.ids = []
        self.nav = []
        self.entries = []
        self.mode = self.heading = None
        self.hidden = 0
        self.in_part = False
        self.has_hero = False
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "ts-hero" in a.get("class", "").split():
            self.has_hero = True
        if tag == "section" and "study-part" in a.get("class", "").split():
            self.in_part = True
        if "id" in a:
            self.ids.append(a["id"])
        if "data-discourse" in a:
            self.entries.append(a["data-discourse"])
        if tag in ("script", "style", "template"):
            self.hidden += 1
        if tag == "nav" and "ts-reading-nav" in a.get("class", "").split():
            self.mode = "nav"
        if self.mode == "nav" and tag == "a":
            self.nav.append(a.get("href"))
        if re.fullmatch("h[1-6]", tag):
            self.heading = tag
            if tag in ("h1", "h2"):
                self.headings.append([tag, a.get("id"), "", ""])

    def handle_data(self, data):
        if self.hidden or not self.headings or self.mode == "nav":
            return
        if self.heading in ("h1", "h2"):
            self.headings[-1][2] += data
        elif not self.heading and self.in_part:
            self.headings[-1][3] += data

    def handle_endtag(self, tag):
        if tag in ("script", "style", "template"):
            self.hidden -= 1
        if tag == self.heading:
            self.heading = None
        if tag == "nav":
            self.mode = None
        if tag == "section":
            self.in_part = False

    def errors(self):
        if not self.has_hero:
            yield "Missing ts-hero for the study illustration"
        if [h[0] for h in self.headings] != ["h1"] + ["h2"] * 7:
            yield "Expected one h1 followed by seven h2 headings"
        if not self.headings or not self.headings[0][2].strip():
            yield "Missing discourse title"
        sections = [h for h in self.headings if h[0] == "h2"]
        names = [" ".join(h[2].split()) for h in sections]
        if names != TITLES and not (self.study_id in LEGACY_IDS and names == LEGACY_TITLES):
            yield f"Wrong names or order. Found {names}, expected {TITLES}"
        for _, anchor, title, body in sections:
            if not anchor or self.ids.count(anchor) != 1:
                yield f"Missing or duplicate heading id for {title}"
            if not any(c.isalpha() for c in body) or body.strip().lower() in {"todo", "tbd"}:
                yield f"Empty section {title}"
        if self.nav != ["#" + (h[1] or "") for h in sections]:
            yield "Study navigation must link to the seven headings in order"


def illustration_errors(path):
    try:
        with Image.open(path, formats=["WEBP"]) as img:
            if img.size != (540, 360):
                yield f"expected 540 × 360 WebP, got {img.width} × {img.height}"
            # White is neutral under multiply. Composite alpha before testing
            # so the hidden RGB values of transparent pixels do not matter.
            paper = Image.new("RGBA", img.size, "white")
            paper.alpha_composite(img.convert("RGBA"))
            w, h = img.size
            for edge, box in {
                "top": (0, 0, w, 4), "bottom": (0, h-4, w, h),
                "left": (0, 0, 4, h), "right": (w-4, 0, w, h)
            }.items():
                band = paper.crop(box).convert("RGB")
                # Allow a few compression artefacts or isolated pen strokes.
                if any(sum(channel.histogram()[:250]) > .02 * band.width * band.height
                       for channel in band.split()):
                    yield f"{edge} edge needs a transparent or neutral white margin"
    except (OSError, ValueError, Image.DecompressionBombError) as exc:
        yield f"cannot decode WebP: {exc}"


# Calibrated against the existing monochrome White Lotus sutta illustrations.
# This is a conservative rejection test, not proof of aesthetic quality.
TEXTUAL_ART_REFERENCE = "assets/lotus/lotus.webp"
TEXTUAL_ART_STANDARD = "white-lotus-linework-v1"
TEXTUAL_ART_CHECKS = {
    "reference-compared", "fine-sepia-linework", "open-white-space",
    "no-color-wash-or-heavy-scenery", "source-appropriate-no-buddha",
    "day-and-night-preview",
}


def textual_palette_errors(path):
    """Reject colored washes, dense imagery, and loss of open paper."""
    try:
        with Image.open(path, formats=["WEBP"]) as img:
            paper = Image.new("RGBA", img.size, "white")
            paper.alpha_composite(img.convert("RGBA"))
            pixels = list(paper.convert("RGB").getdata())
            n = len(pixels)
            if not n:
                return
            chromatic = sum(max(rgb) - min(rgb) > 45 for rgb in pixels) / n
            dense = sum(min(rgb) < 220 for rgb in pixels) / n
            light = sum(min(rgb) > 245 for rgb in pixels) / n
            for value, threshold, label in [
                (chromatic, .01, "strong colour (maximum 1%)"),
                (dense, .35, "dense ink/paint (maximum 35%)"),
                (1-light, .50, "non-white area (maximum 50%)"),
            ]:
                if value > threshold:
                    yield f"White Lotus illustration: {label}; measured {value:.1%}. Redraw from the approved lotus reference."
    except (OSError, ValueError, Image.DecompressionBombError) as exc:
        yield f"cannot inspect White Lotus palette: {exc}"


def textual_style_review_errors(path, review):
    """A signed-off exact asset is required; the script cannot judge imagery."""
    if not isinstance(review, dict):
        yield "Missing textual illustration visual review against assets/lotus/lotus.webp"
        return
    if review.get("standard") != TEXTUAL_ART_STANDARD or review.get("reference") != TEXTUAL_ART_REFERENCE:
        yield "Textual illustration must use the current White Lotus reference"
    if review.get("method") not in {"imagegen-reference", "original-hand-drawn"}:
        yield "Record reference-based image generation or original hand drawing"
    if review.get("sha256") != hashlib.sha256(path.read_bytes()).hexdigest():
        yield "Missing or stale textual illustration visual-review digest"
    checks = review.get("checks")
    if not isinstance(checks, list) or set(map(str, checks)) != TEXTUAL_ART_CHECKS:
        yield "Complete the explicit White Lotus visual-review checklist"

def main():
    directory = ROOT / "texts"
    entries = Study(directory / "sutta-studies.html").entries
    errors = []
    if not entries or len(entries) != len(set(entries)):
        errors.append("Missing or repeated directory entries")
    paths = set()
    for entry in entries:
        if not re.fullmatch(r"[a-z0-9._-]+", entry):
            errors.append(f"Invalid discourse id {entry}")
            continue
        paths.add(directory / (entry + ".html"))
    for path in directory.glob("*.html"):
        if re.fullmatch(r"(?:mn|sn|an|dn|kn|ud|iti|snp|dhp)[0-9]+(?:[.-][0-9]+)*", path.stem) and path not in paths:
            errors.append(f"{path.name} missing from directory")
            paths.add(path)
    shell = (ROOT / "assets/white-lotus.js").read_text(encoding="utf-8")
    block = re.search(r"const\s+suttaArt\s*=\s*new Map\(\[(.*?)\]\)", shell, re.S)
    if not block:
        errors.append("Missing suttaArt map in assets/white-lotus.js")
    descriptions = {}
    for entry, alt in re.findall(
        r"""\[\s*['"]([a-z0-9._-]+)['"]\s*,\s*['"](.*?)['"]\s*\]""",
        block[1] if block else "",
    ):
        if entry in descriptions:
            errors.append(f"{entry} — duplicate suttaArt entry")
        descriptions[entry] = alt.strip()
    seen_images = {}
    for path in sorted(paths):
        if not descriptions.get(path.stem):
            errors.append(f"{path.name} — add descriptive alt text to suttaArt in assets/white-lotus.js")
        image = ROOT / "assets/lotus/suttas" / (path.stem + ".webp")
        if not image.is_file():
            errors.append(f"{path.name} — missing {image.relative_to(ROOT)}")
        else:
            data = image.read_bytes()
            if (len(data) < 30 or data[:4] != b"RIFF" or data[8:12] != b"WEBP"
                    or int.from_bytes(data[4:8], "little") + 8 != len(data)):
                errors.append(f"{path.name} — invalid or truncated WebP illustration")
            else:
                errors.extend(f"{path.name} — {msg}" for msg in illustration_errors(image))
                errors.extend(f"{path.name} — {msg}" for msg in textual_palette_errors(image))
            digest = hashlib.sha256(data).digest()
            if digest in seen_images:
                errors.append(f"{path.name} — same illustration as {seen_images[digest]}")
            seen_images[digest] = path.name
        if not path.is_file():
            errors.append(f"{path.name} missing")
            continue
        errors.extend(f"{path.name} — {msg}" for msg in Study(path).errors())
    print(f"{len(paths)} studies checked, {len(errors)} errors")
    for error in errors:
        print(error)
    return int(bool(errors))


if __name__ == "__main__":
    sys.exit(main())
