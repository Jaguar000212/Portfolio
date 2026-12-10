import json
import runpy
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "sync-portfolio-stats.py"
SYNC = runpy.run_path(str(SCRIPT))["sync"]


class StatsSyncTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.source = self.root / "source.json"
        self.host = self.root / "hosting"
        (self.host / "data").mkdir(parents=True)
        self.target = self.host / "data" / "staticGithubData.json"

    def stats(self, stars, fetched):
        return json.dumps({"repositories": [], "stats": {"totalStars": stars}, "lastFetched": fetched})

    def test_repairs_stale_host_and_leaves_every_other_file_unchanged(self):
        controls = {self.host / "index.html": b"old build", self.host / ".portfolio-deployment.json": b"manifest"}
        for path, raw in controls.items():
            path.write_bytes(raw)
        self.target.write_text(self.stats(1, "before"))
        self.source.write_text(self.stats(2, "after"))
        self.assertTrue(SYNC(self.source, self.host))
        self.assertEqual(self.target.read_bytes(), self.source.read_bytes())
        for path, raw in controls.items():
            self.assertEqual(path.read_bytes(), raw)
        self.assertFalse(SYNC(self.source, self.host))

    def test_ignores_only_fetch_timestamp(self):
        old = self.stats(1, "before")
        self.target.write_text(old)
        self.source.write_text(self.stats(1, "after"))
        self.assertFalse(SYNC(self.source, self.host))
        self.assertEqual(self.target.read_text(), old)

    def test_invalid_source_does_not_touch_host(self):
        self.source.write_text('{"stats": null}')
        self.target.write_text(self.stats(1, "before"))
        with self.assertRaises(ValueError):
            SYNC(self.source, self.host)
        self.assertEqual(self.target.read_text(), self.stats(1, "before"))

    def test_symlink_is_not_followed(self):
        outside = self.root / "outside"
        outside.write_text("leave alone")
        self.target.symlink_to(outside)
        self.source.write_text(self.stats(2, "after"))
        with self.assertRaises(ValueError):
            SYNC(self.source, self.host)
        self.assertEqual(outside.read_text(), "leave alone")
