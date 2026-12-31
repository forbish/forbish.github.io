import unittest

from gallery import OVERLAYS, cards, projects, render


def image(name="social-preview.jpg", oid="b" * 40):
    return {"name": name, "oid": oid, "mode": 0o100644, "size": 100}


def repo(name, **changes):
    result = {
        "name": name,
        "url": f"https://github.com/forbish/{name}",
        "description": " A < B & C ",
        "isArchived": False,
        "isFork": False,
        "isPrivate": False,
        "defaultBranchRef": {"target": {"oid": "a" * 40}},
        "assets": {"entries": [image()]},
    }
    return result | changes


def page(*repos, pins=()):
    return {"pinnedItems": {"nodes": [{"nameWithOwner": p} for p in pins]},
            "repositories": {"nodes": repos}}


class GalleryTest(unittest.TestCase):
    def test_order_and_escaping(self):
        items = projects([page(repo("new"), repo("a"), repo("last"),
                               pins=("other/new", "forbish/b", "forbish/a")), page(repo("b"))])
        self.assertEqual([item["name"] for item in items], ["b", "a", "new", "last"])
        card = next(cards(items))
        self.assertIn('class="glass-card glass-card--glow"', card)
        self.assertIn("<span>A &lt; B &amp; C</span>", card)

    def test_missing_contract_drops_even_the_last_pin(self):
        for changes in ({"description": None}, {"description": " "}, {"url": None},
                        {"url": "https://github.com/other/a"}, {"defaultBranchRef": None},
                        {"assets": None}, {"isArchived": True}, {"isFork": True},
                        {"isPrivate": True}, {"assets": {"entries": [image("portfolio-preview.svg")]}},
                        {"assets": {"entries": [image() | {"mode": 0o120000}]}}):
            self.assertFalse(projects([page(repo("a", **changes), pins=["forbish/a"])]))
        self.assertFalse(projects([page(repo(""))]))
        self.assertEqual(render('<section aria-label="Projects">\nold\n    </section>', []),
                         '<section aria-label="Projects">\n\n    </section>')

    def test_precedence_and_revision(self):
        for ext in ("JPEG", "jpg", "png", "webp", "avif"):
            filename = f"social-preview.{ext}"
            item = projects([page(repo("a", assets={"entries": [image(filename)]},
                                       docs={"entries": [image()]}))])[0]
            self.assertTrue(item["image"].endswith("/" + "a" * 40 + "/assets/" + filename))
        item = projects([page(repo("a", assets=None, docs={"entries": [image()]}))])[0]
        self.assertTrue(item["image"].endswith("/docs/social-preview.jpg"))

    def test_dynamic_overlay_matches_only_the_approved_jpeg(self):
        name = "dynamic-backgrounds"
        for filename, oid, expected in [
            ("social-preview.png", "67173b68730ffc36b02d16b1358d80e62adb0dfe", False),
            ("social-preview.jpg", "9bb6d91be8e7a06cf3f67f7ab5031371884edcae", True),
        ]:
            item = projects([page(repo(name, assets={"entries": [image(filename, oid)]}))])[0]
            self.assertEqual(bool(item.get("overlay")), expected)
            self.assertTrue(item["image"].endswith("/" + filename))

    def test_motion_and_overlay_invalidation(self):
        name = "sh-helpers"
        entries = [image(oid=OVERLAYS[name])]

        def markup():
            return next(cards(projects([page(repo(name, assets={"entries": entries}))])))

        self.assertIn("art overlay", markup())
        entries[0] = image()
        self.assertNotIn("art overlay", markup())
        entries.extend([image(oid=OVERLAYS[name]), image("portfolio-preview.svg")])
        self.assertIn("prefers-reduced-motion: no-preference", markup())
        self.assertIn("portfolio-preview.svg", markup())
        self.assertNotIn("art overlay", markup())
