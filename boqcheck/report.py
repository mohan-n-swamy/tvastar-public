"""Output workbook. Tvastar owns it; nothing is written back to any business sheet."""
import openpyxl
from openpyxl.styles import Font

LINE = ["Tab", "Row", "Code", "Title", "UOM", "BOQ qty", "BOQ rate", "GFC item", "GFC description", "GFC qty", "GFC UOM",
        "GFC source", "GFC label", "Qty variance %", "Over GFC +10%", "Rupee impact", "Warnings", "Notes", "Status",
        "Baseline rate", "Rate variance %", "Rate impact"]  # the last three stay empty in this slice


def _sheet(wb, name, head, rows):
    ws = wb.create_sheet(name)
    ws.append(head)
    for c in ws[1]:
        c.font = Font(bold=True)
    for r in rows:
        ws.append(r)
    ws.freeze_panes = "A2"
    return ws


def write_report(path, gfc_name, boq_name, gfc, boq, res):
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    a, ln = res["area"], res["lines"]
    rooms = [f'{g["qty"]} {g["uom"]} ({g["sheet"]})' for g in gfc["items"] if g["legend"] == "ROOM AREA"]
    _sheet(wb, "Summary", ["Item", "Value"], [
        ["Matcher", "rules-only"], ["GFC file", gfc_name], ["BOQ file", boq_name], ["Site (BOQ header)", boq["location"]],
        ["GFC carpet area, title block (SFT)", a["gfc"]], ["BOQ stated carpet area", a["boq"]],
        ["Areas agree", "yes" if a["ok"] else "NO"],
        ["Summary Rate/Sft divisors", ", ".join(sorted({f'{s["divisor"]:g}' for s in boq["summary"]})) or "none"],
        ["Labelled room areas on the GFC", "; ".join(rooms) or "none"],
        ["BOQ lines read", len(ln)], ["Matched to a GFC quantity", sum(l["status"] == "matched" for l in ln)],
        ["Not on the GFC (quantity above zero)", len(res["not_on_gfc"])],
        ["Zero or blank quantity (skipped)", sum(l["status"] == "zero quantity" for l in ln)],
        ["GFC items not in the BOQ", len(res["gfc_not_in_boq"])], ["Flags", len(res["flags"])],
        ["Rate checks", "not built in this slice"]])
    _sheet(wb, "Line comparison", LINE, [
        [l["tab"], l["row"], l["code"], l["title"], l["uom"], l["qty"], l["rate"], l.get("gfc_item_id"), l.get("gfc_desc"),
         l["gfc_qty"], l.get("gfc_uom"), l.get("gfc_source"), l["gfc_label"], l["variance"], l["over"] or None,
         l["impact"], "; ".join(l["warnings"]), "; ".join(l["notes"]), l["status"]] for l in ln])
    _sheet(wb, "Flags", ["Rule", "Tab", "Code", "Rupee impact", "Detail"],
           [[f["rule"], f["tab"], f["code"], f["impact"], f["detail"]] for f in res["flags"]])
    _sheet(wb, "Not on GFC", ["Tab", "Row", "Code", "Title", "UOM", "BOQ qty", "GFC label", "Note"],
           [[l["tab"], l["row"], l["code"], l["title"], l["uom"], l["qty"], "not-found",
             "no stated total on the drawings; no quantity invented"] for l in res["not_on_gfc"]])
    _sheet(wb, "GFC not in BOQ", ["Sheet", "Legend", "Code", "Description", "Qty", "UOM", "Source"],
           [[g["sheet"], g["legend"], g["code"], g["description"], g["qty"], g["uom"], g["source_text"]]
            for g in res["gfc_not_in_boq"]])
    wb.save(path)
