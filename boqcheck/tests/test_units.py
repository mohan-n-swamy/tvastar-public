"""Arithmetic and matching rules; no files needed."""
from boqcheck.compare import clash, compare_line
from boqcheck.match import gold_match, rules_match, tokens, unit


def G(**kw):
    d = dict(item_id="G01", sheet="s", legend="FLOORING", code="", description="", make="", qty=100, uom="SFT",
             qty_includes_contingency=False, raw_qty=None, source_text="", label="stated")
    return d | kw


def B(**kw):
    d = dict(tab="t", row=1, code="X-1", title="", spec="", uom="Sq ft", qty=100.0, rate=10.0, amount=0, remarks="")
    return d | kw


def test_variance_and_limit_boundary():
    assert compare_line(B(qty=110.0), G())["over"] is False  # exactly +10% is not over
    r = compare_line(B(qty=111.0), G())
    assert r["over"] and round(r["variance"], 2) == 0.11 and r["impact"] == 110.0


def test_impact_negative_when_boq_is_lower():
    assert compare_line(B(qty=90.0), G())["impact"] == -100.0


def test_unit_change_is_flagged_not_compared():
    r = compare_line(B(uom="nos"), G())
    assert r["variance"] is None and "unit change" in r["warnings"][0]


def test_contingency_figure_is_not_grossed_up():
    r = compare_line(B(qty=48.0, uom="Rft"), G(qty=48, uom="RFT", qty_includes_contingency=True))
    assert r["variance"] == 0 and not r["over"]


def test_clash_watts():
    assert clash("20w downlight", "18W downlight") == ["BOQ states 20W, GFC states 18W"]
    assert clash("20w downlight", "20W downlight") == [] and clash("downlight", "18W") == []


def test_units_and_tokens():
    assert unit("Sq ft") == unit("SFT") == "sqft" and unit("Nos ") == unit("no") == "nos"
    assert {"20w", "downlight"} <= tokens("Panel 20W Down-lights") and "subway" in tokens("Sub Way Tile")


def test_code_alone_never_matches():
    gfc = [G(code="C-1", description="Granite slab")]
    assert rules_match([B(code="C-1", title="Frameless glass door")], gfc) == {}


def test_unit_must_agree():
    gfc = [G(description="vinyl planks welspun oak")]
    assert rules_match([B(title="vinyl planks oak", uom="nos")], gfc) == {}
    assert rules_match([B(title="vinyl planks oak")], gfc) == {0: 0}


def test_zero_quantity_lines_do_not_match():
    assert rules_match([B(title="vinyl planks oak", qty=0.0)], [G(description="vinyl planks oak")]) == {}


def test_gold_match_by_code_words_and_quantity():
    gold = [dict(tab="t", code="X-1", boq_words=["vinyl"], legend="FLOORING", gfc_words=["vinyl"], qty=100)]
    assert gold_match([B(title="vinyl")], [G(description="vinyl")], gold) == {0: 0}
