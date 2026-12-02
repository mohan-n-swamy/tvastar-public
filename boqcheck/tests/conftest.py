import os
import pathlib

import pytest

from boqcheck.__main__ import run

RAW = pathlib.Path(__file__).resolve().parents[2] / "raw" / "boqcheck-inputs"


def need(name):
    """Path of a private input. Missing is a failure under BOQCHECK_REQUIRE_RAW=1, otherwise a loud skip."""
    p = RAW / name
    if p.exists():
        return str(p)
    msg = f"raw input missing: {name}"
    if os.environ.get("BOQCHECK_REQUIRE_RAW") == "1":
        pytest.fail(msg + " (BOQCHECK_REQUIRE_RAW=1)", pytrace=False)
    pytest.skip(f"NOT TESTED, {msg}; set BOQCHECK_REQUIRE_RAW=1 to make this a failure")


@pytest.fixture(scope="session")
def gh():
    """Harborview run: (gfc, boq, compare result), rules-only."""
    return run(need("harborview-gfc.pdf"), need("harborview-boq.xls"))


@pytest.fixture(scope="session")
def other_gfc():
    from boqcheck.gfc import extract_gfc
    return {n: extract_gfc(need(f"{n}-gfc.pdf")) for n in ("Oakridge", "supermart")}
