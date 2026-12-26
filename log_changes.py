"""Writes the change log on the home page from the commit messages.

Run it just before a commit, with the message that commit will have:

    python log_changes.py "Add bots"
"""

import json
import subprocess
import sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).parent


def commits():
    """[date, first line of the message] for every commit, newest first."""
    log = subprocess.run(
        ["git", "log", "--format=%as%x09%s"], cwd=HERE, capture_output=True, text=True, encoding="utf-8", check=True
    )
    return [line.split("\t", 1) for line in log.stdout.splitlines()]


if __name__ == "__main__":
    changes = [[date.today().isoformat(), message] for message in sys.argv[1:]] + commits()
    rows = ",\n".join(json.dumps(change, ensure_ascii=False) for change in changes)
    (HERE / "static" / "changes.json").write_text(f"[\n{rows}\n]\n", encoding="utf-8", newline="\n")
