import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "scripts/deploy-pages.py"
SOURCE = "a" * 40


def git(path, *args):
    return subprocess.check_output(
        ["git", "-C", str(path), *args], stderr=subprocess.PIPE, text=True
    ).strip()


def write(root, rel, content):
    path = root / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")


class DeploymentTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.remote = self.root / "remote.git"
        git(self.root, "init", "--bare", "--initial-branch=main", str(self.remote))
        seed = self.checkout("seed")
        write(seed, "index.html", "old homepage")
        write(seed, "images/others/legacy.gif", "hosting-only")
        write(seed, ".github/workflows/untouched.yml", "hosting-only")
        self.commit(seed, "Initial hosting state")
        self.initial = git(self.remote, "rev-parse", "refs/heads/main")
        self.export = self.root / "out"
        self.plan = self.root / "metadata" / "plan.json"
        for path in ("index.html", "projects.html"):
            write(self.export, path, '<script src="/_next/static/chunks/app.js"></script>')
        write(self.export, ".nojekyll", "")
        write(self.export, "_next/static/chunks/app.js", "console.log('export');")
        write(self.export, "data/staticGithubData.json", json.dumps({"stats": {}}))

    def checkout(self, folder):
        target = self.root / folder
        git(self.root, "clone", str(self.remote), str(target))
        return target

    def commit(self, target, message):
        git(target, "add", ".")
        git(target, "-c", "user.name=Local Test", "-c", "user.email=test@example.com",
            "commit", "-m", message)
        git(target, "push", "origin", "HEAD:refs/heads/main")

    def run_script(self, mode, host=None, source=SOURCE):
        args = [sys.executable, str(SCRIPT), mode, str(self.export)]
        if host:
            args += [str(host), source, str(self.plan)]
        return subprocess.run(args, text=True, capture_output=True)

    def make_plan(self):
        result = self.run_script("plan", self.checkout("plan"))
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "refs/heads/main"), self.initial)
        return result

    def test_publishes_exact_export_and_keeps_host_only_files(self):
        result = self.make_plan()
        self.assertIn("M\tindex.html", result.stdout)
        self.assertNotIn("legacy.gif", result.stdout)
        publish = self.run_script("publish", self.checkout("publish"))
        self.assertEqual(publish.returncode, 0, publish.stderr)
        exported = self.checkout("verify-live")
        self.assertEqual((exported / "projects.html").read_bytes(),
                         (self.export / "projects.html").read_bytes())
        self.assertEqual((exported / "images/others/legacy.gif").read_text(), "hosting-only")
        self.assertEqual((exported / ".github/workflows/untouched.yml").read_text(), "hosting-only")
        self.assertEqual(git(exported, "rev-list", "--count", "HEAD"), "2")
        replay_plan = self.run_script("plan", self.checkout("replay-plan"))
        self.assertEqual(replay_plan.returncode, 0, replay_plan.stderr)
        self.assertIn("already deployed", replay_plan.stdout)
        replay = self.run_script("publish", self.checkout("replay-publish"))
        self.assertEqual(replay.returncode, 0, replay.stderr)
        self.assertEqual(git(self.remote, "rev-list", "--count", "HEAD"), "2")

    def test_rejects_tampered_export_and_different_source(self):
        self.make_plan()
        different = self.run_script("publish", self.checkout("other-source"), "b" * 40)
        self.assertNotEqual(different.returncode, 0)
        self.assertIn("changed since review", different.stderr)
        write(self.export, "_next/static/chunks/app.js", "tampered")
        tampered = self.run_script("publish", self.checkout("tampered"))
        self.assertNotEqual(tampered.returncode, 0)
        self.assertIn("changed since review", tampered.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "refs/heads/main"), self.initial)

    def test_detects_host_drift_and_rejects_concurrent_non_fast_forward_push(self):
        self.make_plan()
        stale_checkout = self.checkout("stale")
        writer = self.checkout("writer")
        write(writer, "README.md", "writer update")
        self.commit(writer, "Concurrent hosting change")
        current = git(self.remote, "rev-parse", "refs/heads/main")
        fresh = self.run_script("publish", self.checkout("fresh"))
        self.assertNotEqual(fresh.returncode, 0)
        self.assertIn("changed since review", fresh.stderr)
        stale = self.run_script("publish", stale_checkout)
        self.assertNotEqual(stale.returncode, 0)
        self.assertIn("rejected", stale.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "refs/heads/main"), current)

    def test_rejects_missing_asset_and_unexpected_hidden_file(self):
        (self.export / "_next/static/chunks/app.js").unlink()
        missing = self.run_script("verify")
        self.assertNotEqual(missing.returncode, 0)
        self.assertIn("references missing", missing.stderr)
        write(self.export, "_next/static/chunks/app.js", "restored")
        write(self.export, "data/.env", "must never ship")
        unexpected = self.run_script("verify")
        self.assertNotEqual(unexpected.returncode, 0)
        self.assertIn("Unexpected export path", unexpected.stderr)

    def test_rejects_symlinks_on_either_side(self):
        (self.export / "images").mkdir()
        (self.export / "images/link.png").symlink_to(self.export / "index.html")
        self.assertNotEqual(self.run_script("verify").returncode, 0)
        (self.export / "images/link.png").unlink()
        write(self.export, "images/others/new.png", "safe")
        writer = self.checkout("symlink-writer")
        (writer / "index.html").unlink()
        (writer / "index.html").symlink_to(self.root / "not-touched")
        self.commit(writer, "Host symlink")
        unsafe = self.run_script("plan", self.checkout("unsafe"))
        self.assertNotEqual(unsafe.returncode, 0)
        self.assertIn("Hosting path is a symlink", unsafe.stderr)
        self.assertFalse((self.root / "not-touched").exists())


if __name__ == "__main__":
    unittest.main()
