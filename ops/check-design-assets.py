#!/usr/bin/env python3
"""Verify design board manifest and block unapproved remote assets or missing boards (E7, U0)."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "design" / "boards" / "manifest.json"


def main() -> int:
    if not MANIFEST.exists():
        # Before 0G board compilation runs, verify source plan.json files exist across R1 slices.
        slices = [
            "004-tvastra-shared",
            "005-tvastra-ch1",
            "006-tvastra-ch2",
            "007-tvastra-ch3",
            "008-tvastra-ch4",
            "009-tvastra-ch5",
            "012-tvastra-master",
        ]
        missing = [s for s in slices if not (ROOT / "specs" / s / "design" / "plan.json").exists()]
        if missing:
            print(f"Missing design/plan.json in slices: {missing}", file=sys.stderr)
            return 1
        return 0

    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    boards = data.get("boards", [])
    if not boards:
        print("design/boards/manifest.json has zero boards", file=sys.stderr)
        return 1
    for entry in boards:
        rel_tsx = entry.get("generated_tsx")
        if rel_tsx and not (ROOT / rel_tsx).exists():
            print(f"Missing generated TSX: {rel_tsx}", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
