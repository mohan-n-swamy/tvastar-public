"""python -m boqcheck <gfc.pdf> <boq.xls> --out <path.xlsx>"""
import argparse
import os

from .boq import parse_boq
from .compare import compare
from .gfc import extract_gfc
from .match import rules_match
from .report import write_report


def run(gfc_path, boq_path):
    gfc, boq = extract_gfc(gfc_path), parse_boq(boq_path)
    return gfc, boq, compare(gfc, boq, rules_match(boq["items"], gfc["items"]))


def main():
    ap = argparse.ArgumentParser(prog="boqcheck")
    ap.add_argument("gfc")
    ap.add_argument("boq")
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    gfc, boq, res = run(a.gfc, a.boq)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    write_report(a.out, os.path.basename(a.gfc), os.path.basename(a.boq), gfc, boq, res)
    print(f"wrote {a.out}: carpet {gfc['carpet_area']} SFT, {len(res['lines'])} BOQ lines, "
          f"{len(res['not_on_gfc'])} not on GFC, {len(res['flags'])} flags (matcher: rules-only)")


if __name__ == "__main__":
    main()
