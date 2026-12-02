"""Quantity compare (brief step 4, first half). The area comes only from the GFC title block."""
import re

from .match import boq_text, gfc_text, unit

LIMIT = 1.10  # flag a BOQ quantity above the GFC quantity by more than 10%
ATTR = re.compile(r"(\d+(?:\.\d+)?)\s*(w|tr|kg)\b", re.I)


def clash(boq_desc, gfc_desc):
    """Descriptive attributes (watts, tonnes, kg) that both sides state but disagree on."""
    out = []
    for u in ("w", "tr", "kg"):
        b = {float(n) for n, x in ATTR.findall(boq_desc) if x.lower() == u}
        g = {float(n) for n, x in ATTR.findall(gfc_desc) if x.lower() == u}
        if b and g and b != g:
            f = lambda s: "/".join(f"{n:g}{u.upper()}" for n in sorted(s))
            out.append(f"BOQ states {f(b)}, GFC states {f(g)}")
    return out


def compare_line(b, g):
    """One matched pair -> comparison fields. Rupee impact uses the BOQ rate."""
    r = dict(gfc_item_id=g["item_id"], gfc_desc=g["description"], gfc_qty=g["qty"], gfc_uom=g["uom"],
             gfc_source=f'{g["sheet"]} / {g["legend"]}', gfc_label=g["label"], variance=None, over=False, impact=None,
             warnings=clash(boq_text(b), gfc_text(g)), notes=[])
    if g["qty_includes_contingency"]:
        r["notes"].append("GFC figure already includes 5%; compared as is")
    if b["uom"] and unit(b["uom"]) != unit(g["uom"]):
        r["warnings"].append(f'unit change: BOQ {b["uom"]}, GFC {g["uom"]}')  # quantities are not comparable
        return r
    r["variance"] = (b["qty"] - g["qty"]) / g["qty"]
    r["over"] = b["qty"] > g["qty"] * LIMIT
    if b["rate"] is not None:
        r["impact"] = round((b["qty"] - g["qty"]) * b["rate"], 2)
    return r


def compare(gfc, boq, matches):
    """-> dict(lines, flags, not_on_gfc, gfc_not_in_boq, area). matches: {boq index: gfc index}."""
    lines = []
    for i, b in enumerate(boq["items"]):
        row = dict(tab=b["tab"], row=b["row"], code=b["code"], title=b["title"], uom=b["uom"], qty=b["qty"],
                   rate=b["rate"], amount=b["amount"])
        if i in matches:
            row.update(status="matched", **compare_line(b, gfc["items"][matches[i]]))
        else:
            # no stated total on the drawings: nothing is measured or invented
            row.update(status="not-found" if b["qty"] else "zero quantity", gfc_qty=None, gfc_label="not-found",
                       warnings=[], notes=[], variance=None, over=False, impact=None)
        lines.append(row)
    flags = []
    for l in sorted((l for l in lines if l["over"]), key=lambda l: -(l["impact"] or 0)):
        flags.append(dict(rule="quantity over GFC +10%", tab=l["tab"], code=l["code"], impact=l["impact"],
                          detail=f'BOQ {l["qty"]:g} vs GFC {l["gfc_qty"]:g} {l["gfc_uom"]} ({l["variance"]:+.0%})'))
    for l in lines:
        for w in l["warnings"]:
            flags.append(dict(rule="description clash" if "unit change" not in w else "unit change", tab=l["tab"],
                              code=l["code"], impact=None, detail=w + "; the line still matches on the count"))
    area = dict(gfc=gfc["carpet_area"], boq=boq["carpet_area"])
    area["ok"] = area["gfc"] is not None and area["boq"] == area["gfc"]
    if not area["ok"]:
        flags.append(dict(rule="area mismatch", tab="Summary", code="", impact=None,
                          detail=f'GFC title block {area["gfc"]}, BOQ header {area["boq"]}'))
    bad = {}
    for s in boq["summary"]:
        if area["gfc"] and abs(s["divisor"] - area["gfc"]) > 0.5:
            bad.setdefault(s["divisor"], []).append(s["label"])
    for d, labels in bad.items():
        flags.append(dict(rule="Rate/Sft divisor is not the carpet area", tab="Summary", code="", impact=None,
                          detail=f'{len(labels)} summary rows divide by {d:g}; the stated carpet area is {area["gfc"]}'))
    used = set(matches.values())
    return dict(lines=lines, flags=flags, area=area,
                not_on_gfc=[l for l in lines if l["status"] == "not-found"],
                gfc_not_in_boq=[g for j, g in enumerate(gfc["items"])
                                if g["label"] == "stated" and g["legend"] != "ROOM AREA" and j not in used])
