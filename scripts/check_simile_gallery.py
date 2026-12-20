"""Check that every publicly included simile has a distinct gallery illustration."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
def check(root=ROOT):
    data = json.loads((root / "assets/similes/register.json").read_text(encoding="utf-8"))
    included = {m["id"] for m in data["motifs"] if m["selection"]["status"] == "included"}
    html = (root / "similes.html").read_text(encoding="utf-8")
    shown = re.findall(r'class="simile-title" href="/similes/([a-z0-9-]+)\.html"', html)
    js = (root / "assets/similes.js").read_text(encoding="utf-8")
    match = re.search(r'const illustrated=new Set\((\[[^\]]+\])\)', js)
    if not match:
        raise ValueError("Gallery illustration registry is missing.")
    registered = set(json.loads(match.group(1)))
    problems = []
    if len(shown) != len(set(shown)) or set(shown) != included:
        problems.append("Public gallery rows do not match selected register motifs.")
    hashes = {}
    for slug in sorted(included):
        if slug not in registered:
            problems.append(f"{slug}: missing from gallery illustration registry")
        path = root / "assets/lotus/similes" / (slug + ".webp")
        if not path.is_file():
            problems.append(f"{slug}: missing WebP file")
            continue
        content = path.read_bytes()
        if len(content) < 20 or content[:4] != b"RIFF" or content[8:12] != b"WEBP":
            problems.append(f"{slug}: invalid WebP file")
            continue
        digest = hashlib.sha256(content).hexdigest()
        if digest in hashes:
            problems.append(f"{slug}: illustration duplicates {hashes[digest]}")
        hashes[digest] = slug
    if problems:
        raise ValueError("\n".join(problems))
    return len(included)

if __name__ == "__main__":
    try:
        count = check()
        print(f"PASS: {count} published similes have distinct registered WebP illustrations.")
    except (ValueError, OSError, KeyError) as error:
        raise SystemExit(str(error))
