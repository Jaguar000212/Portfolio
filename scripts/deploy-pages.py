#!/usr/bin/env python3
"""Validate, plan, and publish immutable Portfolio exports to the Pages checkout."""

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

REQUIRED = {".nojekyll", "index.html", "projects.html", "data/staticGithubData.json"}
TOP_FILES = {".nojekyll", "favicon.ico", "robots.txt", "sitemap.xml"}
ASSET_DIRS = {"_next", "animations", "data", "fonts", "images"}
MARKER = Path(".portfolio-deployment.json")
PATH_PART = re.compile(r"[A-Za-z0-9_][A-Za-z0-9_.~+-]*")
SHA = re.compile(r"[a-f0-9]{40}")


class NextAssets(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        if tag not in {"script", "link"}:
            return
        for key, value in attrs:
            if key in {"src", "href"} and value and value.startswith("/_next/"):
                self.paths.add(unquote(urlsplit(value).path).lstrip("/"))


def allowed(path, is_dir):
    if path == Path(".nojekyll"):
        return not is_dir
    if any(not PATH_PART.fullmatch(part) for part in path.parts):
        return False
    if path.parts[0] in ASSET_DIRS:
        return is_dir or len(path.parts) > 1
    return not is_dir and len(path.parts) == 1 and (
        path.name in TOP_FILES or re.fullmatch(r"[A-Za-z0-9_-]+\.html", path.name)
    )


def validate_export(root):
    if not root.is_dir() or root.is_symlink():
        raise ValueError("Export must be a real directory")
    files = {}
    digest = hashlib.sha256()
    for item in sorted(root.rglob("*")):
        rel = item.relative_to(root)
        if item.is_symlink() or not (item.is_file() or item.is_dir()) or not allowed(rel, item.is_dir()):
            raise ValueError(f"Unexpected export path: {rel}")
        if item.is_file():
            files[rel.as_posix()] = rel
            digest.update(rel.as_posix().encode() + b"\0")
            with item.open("rb") as handle:
                digest.update(hashlib.file_digest(handle, "sha256").digest())
    missing = REQUIRED - files.keys()
    if missing:
        raise ValueError(f"Missing required export files: {', '.join(sorted(missing))}")

    for page in ("index.html", "projects.html"):
        parser = NextAssets()
        parser.feed((root / page).read_text(encoding="utf-8"))
        if not any(p.endswith(".js") for p in parser.paths):
            raise ValueError(f"{page} does not reference its Next.js bundles")
        if not parser.paths <= files.keys():
            raise ValueError(f"{page} references missing Next.js assets")

    stats = json.loads((root / "data/staticGithubData.json").read_text(encoding="utf-8"))
    if not isinstance(stats, dict) or not isinstance(stats.get("stats"), dict):
        raise ValueError("Exported GitHub stats are missing or invalid")
    print(f"Validated {len(files)} exported files (SHA-256 {digest.hexdigest()}).")
    return list(files.values()), digest.hexdigest()


def git(host, *args, capture=True):
    result = subprocess.run(
        ["git", "-C", str(host), *args],
        check=True,
        text=True,
        stdout=subprocess.PIPE if capture else None,
    )
    return result.stdout.strip() if capture else None


def checked_path(root, rel):
    current = root
    for index, part in enumerate(rel.parts):
        current = current / part
        if current.is_symlink():
            raise ValueError(f"Hosting path is a symlink: {rel}")
        if current.exists() and index < len(rel.parts) - 1 and not current.is_dir():
            raise ValueError(f"Hosting path parent is not a directory: {rel}")
    if current.exists() and not current.is_file():
        raise ValueError(f"Hosting path is not a regular file: {rel}")
    return current


def stage_export(export, host, files, source_sha, digest, marker):
    paths = [*files, MARKER]
    checked = {rel: checked_path(host, rel) for rel in paths}
    for rel in files:
        destination = checked[rel]
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(export / rel, destination)
    marker.write_text(json.dumps({
        "source_sha": source_sha, "export_sha256": digest,
    }, indent=2) + "\n", encoding="utf-8")
    git(host, "add", "--", *(rel.as_posix() for rel in paths))
    if git(host, "diff", "--cached", "--diff-filter=D", "--name-only"):
        raise ValueError("Deployment must not stage deletions")
    return git(host, "diff", "--cached", "--no-renames", "--name-status")


def run_deploy(mode, export, host, source_sha, plan_file):
    if not SHA.fullmatch(source_sha):
        raise ValueError("Invalid source commit SHA")
    files, digest = validate_export(export)
    if host.is_symlink() or not (host / ".git").is_dir() or (host / ".git").is_symlink():
        raise ValueError("Expected a dedicated Pages checkout")
    if git(host, "status", "--porcelain", "--untracked-files=all"):
        raise ValueError("Hosting checkout is not clean")
    hosting_sha = git(host, "rev-parse", "HEAD")
    expected = {"source_sha": source_sha, "hosting_sha": hosting_sha, "export_sha256": digest}
    if mode == "publish" and json.loads(plan_file.read_text(encoding="utf-8")) != expected:
        raise ValueError("Source, hosting branch, or export changed since review. Create a new plan.")

    marker = checked_path(host, MARKER)
    if marker.exists() and json.loads(marker.read_text(encoding="utf-8")).get("source_sha") == source_sha:
        changes = ""
        print("This source revision is already deployed.")
    else:
        changes = stage_export(export, host, files, source_sha, digest, marker)
    summary = [
        f"Portfolio source: {source_sha}",
        f"Pages baseline: {hosting_sha}",
        f"Export SHA-256: {digest}",
        "",
        changes or "No deployment needed.",
    ]
    print("\n".join(summary))
    if mode == "plan":
        plan_file.parent.mkdir(parents=True, exist_ok=True)
        plan_file.write_text(json.dumps(expected, indent=2) + "\n", encoding="utf-8")
        if summary_file := os.environ.get("GITHUB_STEP_SUMMARY"):
            with open(summary_file, "a", encoding="utf-8") as output:
                output.write("## Proposed portfolio deployment\n\n" + "\n".join(
                    f"    {line}" for line in summary
                ) + "\n")
        return
    if not changes:
        return

    git(host, "-c", "user.name=github-actions[bot]",
        "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com",
        "commit", "-m", f"Deploy Portfolio {source_sha}", capture=False)
    published_sha = git(host, "rev-parse", "HEAD")
    # Normal fast-forward push: Git rejects it if another writer updated main.
    git(host, "push", "origin", "HEAD:refs/heads/main", capture=False)
    print(f"Pushed hosting commit {published_sha}. Check the Pages deployment before treating it as live.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_subparsers(dest="mode", required=True)
    modes.add_parser("verify").add_argument("export", type=Path)
    for mode in ("plan", "publish"):
        command = modes.add_parser(mode)
        command.add_argument("export", type=Path)
        command.add_argument("host", type=Path)
        command.add_argument("source_sha")
        command.add_argument("plan_file", type=Path)
    options = parser.parse_args()
    if options.mode == "verify":
        validate_export(options.export)
    else:
        run_deploy(options.mode, options.export, options.host, options.source_sha, options.plan_file)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"Deployment stopped: {error}", file=sys.stderr)
        sys.exit(1)
