"""Build a manifest from public repository metadata. Never download card artwork."""

import json
import re
import subprocess
import sys
from html import escape
from pathlib import Path

QUERY = """
query($endCursor: String) {
  user(login: "forbish") {
    pinnedItems(first: 6, types: [REPOSITORY]) {
      nodes { ... on Repository { nameWithOwner } }
    }
    repositories(first: 100, after: $endCursor, ownerAffiliations: [OWNER],
                 privacy: PUBLIC, isFork: false,
                 orderBy: {field: UPDATED_AT, direction: DESC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        name url description isArchived isPrivate isFork
        defaultBranchRef { target { oid } }
        assets: object(expression: "HEAD:assets") { ... on Tree { entries { name mode oid size } } }
        docs: object(expression: "HEAD:docs") { ... on Tree { entries { name mode oid size } } }
      }
    }
  }
}
"""

TITLES = {
    "contractor": "Contractor",
    "dynamic-backgrounds": "Dynamic Backgrounds",
    "neverknown": "NeverKnown",
    "mega-dl-webui": "MEGA DL Web UI",
    "win-volume-calc": "Windows Volume Calculator",
    "cmdpal-av-controls": "Audio and Video Controls",
    "ventoy-updater": "Ventoy Updater",
}
SOCIAL = ("jpg", "jpeg", "png", "webp", "avif")
MOTION = ("svg", "webp", "apng", "gif", "avif")
# Only these source blobs match the locally positioned effects.
OVERLAYS = {
    "dynamic-backgrounds": "9bb6d91be8e7a06cf3f67f7ab5031371884edcae",
    "sh-helpers": "02c4b0417b6037f57f94f29661933a8a16aca1ac",
    "win-volume-calc": "f8c4ff9045e0d5a245de2a3ca8f9e87cc057181e",
}


def preview(repo, stem, formats):
    for folder in ("assets", "docs"):
        entries = (repo.get(folder) or {}).get("entries", [])
        files = {e["name"].lower(): e for e in entries
                 if e["mode"] in (0o100644, 0o100755) and e["size"]}
        for ext in formats:
            item = files.get(f"{stem}.{ext}")
            if item and item["name"].isascii():
                return f'{folder}/{item["name"]}', item["oid"]
    return None, None


def projects(pages):
    pins = [p["nameWithOwner"] for p in pages[0]["pinnedItems"]["nodes"]]
    items = {}
    for page in pages:
        for repo in page["repositories"]["nodes"]:
            if repo["isPrivate"] or repo["isFork"] or repo["isArchived"]:
                continue
            name = repo.get("name") or ""
            desc = (repo.get("description") or "").strip()
            rev = (repo.get("defaultBranchRef") or {}).get("target", {}).get("oid")
            url = f"https://github.com/forbish/{name}"
            if not (re.fullmatch(r"[a-zA-Z0-9_.-]+", name) and name not in (".", "..")
                    and repo.get("url") == url and desc and re.fullmatch("[0-9a-f]{40}", rev or "")):
                print(f"Skipping {name}: incomplete repository metadata", file=sys.stderr)
                continue
            image, blob = preview(repo, "social-preview", SOCIAL)
            if not image:
                print(f"Skipping {name}: missing social preview", file=sys.stderr)
                continue
            motion, _ = preview(repo, "portfolio-preview", MOTION)
            root = f"https://raw.githubusercontent.com/forbish/{name}/{rev}/"
            item = {
                "name": TITLES.get(name, name),
                "description": desc,
                "url": url,
                "image": root + image,
            }
            if motion:
                item["motion"] = root + motion
            elif name in OVERLAYS and OVERLAYS[name] == blob:
                item["overlay"] = True
            items[name] = item
    rank = {name: i for i, name in enumerate(pins)}
    return [items[n] for n in sorted(items, key=lambda n: rank.get(f"forbish/{n}", len(pins)))]


def cards(items):
    for item in items:
        motion = item.get("motion")
        source = (f'<source media="(prefers-reduced-motion: no-preference)" srcset="{escape(motion)}">'
                  if motion else "")
        effect = " overlay" if item.get("overlay") else ""
        yield f'''      <div>
        <a class="glass-card glass-card--glow" href="{escape(item["url"])}">
          <picture class="art{effect}">{source}<img src="{escape(item["image"])}" width="1280" height="640" alt=""></picture>
          <strong>{escape(item["name"])}</strong>
          <span>{escape(item["description"])}</span>
        </a>
      </div>'''


def render(text, items):
    start = text.index("\n", text.index('<section aria-label="Projects">'))
    end = text.index("    </section>", start)
    return text[:start] + "\n" + "\n".join(cards(items)) + "\n" + text[end:]


def refresh(root):
    result = subprocess.check_output(
        ["gh", "api", "graphql", "--paginate", "--slurp", "-f", f"query={QUERY}"]
    )
    responses = json.loads(result)
    if not responses or any(p.get("errors") for p in responses):
        raise ValueError("Incomplete GitHub response")
    pages = [p["data"]["user"] for p in responses]
    if pages[-1]["repositories"]["pageInfo"]["hasNextPage"]:
        raise ValueError("Incomplete repository pagination")
    items = projects(pages)
    index = root / "index.html"
    text = render(index.read_text(encoding="utf-8"), items)
    (root / "projects.json").write_text(json.dumps(items, indent=2) + "\n", encoding="utf-8", newline="\n")
    index.write_text(text, encoding="utf-8", newline="\n")


if __name__ == "__main__":
    if len(sys.argv) != 2 or Path(sys.argv[1]).resolve() == Path("site").resolve():
        raise SystemExit("Pass a separate Pages output directory")
    refresh(Path(sys.argv[1]))
