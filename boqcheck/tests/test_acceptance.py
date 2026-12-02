"""Brief section 7, quantity half, on the private test inputs."""
import json
import pathlib
import re

import openpyxl
import pytest

from boqcheck.__main__ import main
from boqcheck.gfc import extract_gfc
from boqcheck.match import gold_match, rules_match

CIVIL, SERV = "Civil & Interiors", "Services"
# (id, tab, code, words in the BOQ title, expected quantity on both sides)
MUST = [
    ("C-1_vinyl", CIVIL, "C-1", "vinyl", 204),
    ("C-6_toilet_tile", CIVIL, "C-6", "floor tile", 200),
    ("C-6_subway_tile", CIVIL, "C-6", "sub way", 14),
    ("C-7_granite", CIVIL, "C-7", "granite", 17),
    ("C-8_skirting", CIVIL, "C-8", "skirting", 48),
    ("3.1_downlights", SERV, "3.1", "recess", 21),
    ("3.2_facade_downlights", SERV, "3.2", "facade", 19),
    ("3.5_linear", SERV, "3.5", "35mm linear", 43),
    ("hvac_1tr", SERV, "1.0", "hi wall", 1),
    ("cctv_nvr", SERV, "5.1", "nvr", 1),
    ("cctv_bullet", SERV, "5.2", "bullet", 2),
    ("cctv_dome", SERV, "5.3", "dome", 2),
    ("fire_extinguishers", SERV, "6.1", "extinguisher", 2),
]


def line(res, tab, code, word, qty):
    hit = [l for l in res["lines"] if l["tab"] == tab and l["code"] == code and word in l["title"].lower() and l["qty"] == qty]
    assert len(hit) == 1, f"{tab} {code} {word}: {len(hit)} lines"
    return hit[0]


@pytest.mark.parametrize("tab,code,word,qty", [m[1:] for m in MUST], ids=[m[0] for m in MUST])
def test_must_match_row(gh, tab, code, word, qty):
    l = line(gh[2], tab, code, word, qty)
    assert l["status"] == "matched" and l["gfc_label"] == "stated"
    assert l["gfc_qty"] == qty and l["qty"] == qty and l["variance"] == 0 and not l["over"]


def test_gfc_known_truth_harborview(gh):
    got = {(i["legend"], i["qty"], i["uom"]) for i in gh[0]["items"] if i["label"] == "stated"}
    for want in [("FLOORING", 204, "SFT"), ("FLOORING", 200, "SFT"), ("FLOORING", 14, "SFT"), ("FLOORING", 17, "SFT"),
                 ("SKIRTING", 48, "RFT"), ("LIGHTING", 21, "nos"), ("LIGHTING", 19, "nos"), ("LIGHTING", 43, "RFT"),
                 ("HVAC", 1, "nos"), ("CCTV", 2, "nos"), ("CCTV", 1, "nos"), ("SLP", 2, "nos")]:
        assert want in got
    assert not [i for i in gh[0]["items"] if i["qty"] == 0]  # qty 00 legend rows are ignored


def test_area_is_244_not_231(gh):
    gfc, boq, res = gh
    assert gfc["carpet_area"] == 244 and boq["carpet_area"] == 244 and res["area"]["ok"]
    assert all(i["qty"] != 231 for i in gfc["items"])
    assert [f for f in res["flags"] if f["rule"].startswith("Rate/Sft divisor") and "231" in f["detail"]]


def test_skirting_48_compared_as_is_no_second_5pct(gh):
    g = next(i for i in gh[0]["items"] if i["legend"] == "SKIRTING")
    assert (g["qty"], g["raw_qty"], g["qty_includes_contingency"]) == (48, 46, True)
    l = line(gh[2], CIVIL, "C-8", "skirting", 48)
    assert l["gfc_qty"] == 48 and l["variance"] == 0 and not l["over"] and l["impact"] == 0


def test_not_found_partitions_false_ceiling_doors(gh):
    res = gh[2]
    listed = {(l["code"], l["qty"]) for l in res["not_on_gfc"] if l["tab"] == CIVIL}
    for want in [("D-1", 90), ("D-6", 110), ("D-7", 110), ("D-9", 35), ("D-11", 156), ("G-1", 215), ("G-1", 32),
                 ("E-2", 44), ("E-3", 1)]:
        assert want in listed
    assert all(l["gfc_qty"] is None and l["gfc_label"] == "not-found" for l in res["not_on_gfc"])
    nf = {i["legend"] for i in gh[0]["items"] if i["label"] == "not-found"}
    assert {"PARTITION", "FALSE CEILING", "DOORS"} <= nf and all(i["qty"] is None for i in gh[0]["items"] if i["label"] == "not-found")


def test_3_2_wattage_flag_keeps_the_match(gh):
    f = [f for f in gh[2]["flags"] if f["rule"] == "description clash" and f["code"] == "3.2"]
    assert len(f) == 1 and "20W" in f[0]["detail"] and "18W" in f[0]["detail"]
    assert line(gh[2], SERV, "3.2", "facade", 19)["status"] == "matched"


@pytest.mark.parametrize("site,area", [("Oakridge", 144), ("supermart", 131)])
def test_other_sites_have_area_and_a_stated_quantity(other_gfc, site, area):
    g = other_gfc[site]
    assert g["carpet_area"] == area
    assert any(i["label"] == "stated" and i["legend"] in ("FLOORING", "SKIRTING", "LIGHTING", "CCTV", "HVAC", "SLP")
               and i["qty"] > 0 for i in g["items"])


def test_gold_file_agrees_with_rules(gh):
    gold = json.loads((pathlib.Path(__file__).parent / "gold_harborview.json").read_text())
    items, g = gh[1]["items"], gh[0]["items"]
    by_gold, by_rules = gold_match(items, g, gold), rules_match(items, g)
    assert len(by_gold) == len(gold)
    assert by_gold == {i: j for i, j in by_rules.items() if i in by_gold}


CONTACT = re.compile(r"@|www\.|\btel\b|\bfax\b|e-?mail|\+\d{2}[ \u00ad-]?\d{2}|\d{3,5}[ -]\d{3,5}[ -]\d{3,5}|\b\d{3} ?\d{3}\b", re.I)


def test_contact_text_absent_from_extractor_and_workbook(gh, other_gfc, tmp_path, monkeypatch):
    from conftest import need
    blobs = [json.dumps(g) for g in (gh[0], *other_gfc.values())]
    assert not [b for b in blobs if CONTACT.search(b)]
    out = tmp_path / "c.xlsx"
    monkeypatch.setattr("sys.argv", ["boqcheck", need("harborview-gfc.pdf"), need("harborview-boq.xls"), "--out", str(out)])
    main()
    wb = openpyxl.load_workbook(out)
    assert wb.sheetnames == ["Summary", "Line comparison", "Flags", "Not on GFC", "GFC not in BOQ"]
    cells = [str(c) for ws in wb for row in ws.iter_rows(values_only=True) for c in row if c is not None]
    assert not [c for c in cells if CONTACT.search(c)]
    assert ["Matcher", "rules-only"] in [list(r) for r in wb["Summary"].iter_rows(values_only=True)]
