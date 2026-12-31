"""Verify the URL-only manifest, rendered gallery and exact Pages payload."""

import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

from gallery import MOTION, SOCIAL, render


class Links(HTMLParser):
    def handle_starttag(self, tag, attrs):
        if tag == "a" and not dict(attrs).get("href", "").startswith("https://"):
            raise ValueError("Expected HTTPS link")


root = Path(sys.argv[1] if len(sys.argv) > 1 else "site")
text = (root / "index.html").read_text(encoding="utf-8")
Links().feed(text)
preset = "glasskit-preset.css"
lock = Path(__file__).resolve().parents[1] / "glasskit-preset.lock.json"
digest = json.loads(lock.read_text(encoding="utf-8"))["cssSha256"]
if hashlib.sha256((root / preset).read_bytes()).hexdigest() != digest:
    raise SystemExit("GlassKitPreset differs from the pinned build.")
if re.findall(r'<link rel="stylesheet" href="([^"]+)"', text) != [preset, "gallery.css"]:
    raise SystemExit("Load GlassKitPreset once before gallery.css.")
if "<body data-glasskit-preset>" not in text:
    raise SystemExit("Missing gallery preset scope.")
items = json.loads((root / "projects.json").read_text(encoding="utf-8"))
seen = set()
for item in items:
    url = item["url"]
    name = url.split("/")[-1]
    if (not re.fullmatch(r"https://github\.com/forbish/[a-zA-Z0-9_.-]+", url)
            or name in (".", "..") or url in seen or not item["name"].strip()
            or not item["description"].strip()):
        raise SystemExit("Invalid or duplicate project.")
    seen.add(url)
    prefix = rf"https://raw\.githubusercontent\.com/forbish/{re.escape(name)}/[0-9a-f]{{40}}/(assets|docs)/"
    for field, stem, formats in (("image", "social", SOCIAL), ("motion", "portfolio", MOTION)):
        if field == "motion" and field not in item:
            continue
        if not re.fullmatch(prefix + rf"(?i:{stem}-preview\.({'|'.join(formats)}))", item[field]):
            raise SystemExit(f"Invalid {field} for {name}")
if text != render(text, items):
    raise SystemExit("Gallery and manifest differ.")
if 'href="https://hire.forb.sh/"' not in text or 'href="https://github.com/forbish"' not in text:
    raise SystemExit("Missing profile link.")
expected = {
    "index.html",
    "gallery.css",
    "glasskit-preset.css",
    "icons/dynamic-backgrounds.svg",
    "icons/github.svg",
    "canyon-flow/index.html",
    "canyon-flow/canyon-flow.css",
    "canyon-flow/canyon-flow.js",
    "projects.json",
}
files = set()
for path in root.rglob("*"):
    if path.is_symlink():
        raise SystemExit("Pages must not include symlinks.")
    if path.is_file():
        files.add(path.relative_to(root).as_posix())
if files != expected:
    raise SystemExit(f"Unexpected or missing Pages files: {files ^ expected}")
