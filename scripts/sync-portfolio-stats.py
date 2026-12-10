"""Copy the committed portfolio stats into a clean Pages checkout."""
import json
import sys
from pathlib import Path

RELATIVE_PATH = Path("data/staticGithubData.json")


def payload(raw):
    data = json.loads(raw)
    if not isinstance(data, dict) or not isinstance(data.get("repositories"), list) or not isinstance(data.get("stats"), dict):
        raise ValueError("Invalid Portfolio GitHub stats")
    # Fetch timestamps alone do not justify another Pages build.
    return {key: value for key, value in data.items() if key != "lastFetched"}


def sync(source, hosting):
    raw = source.read_bytes()
    new = payload(raw)
    target = hosting / RELATIVE_PATH
    if target.parent.is_symlink() or target.is_symlink() or not target.parent.is_dir():
        raise ValueError("Expected a regular data directory and stats path in the Pages checkout")
    if target.exists():
        try:
            old = payload(target.read_bytes())
        except ValueError:
            old = None
        if new == old:
            return False
    target.write_bytes(raw)
    return True


if __name__ == "__main__":
    print("Stats refreshed." if sync(Path(sys.argv[1]), Path(sys.argv[2])) else "Stats unchanged.")
