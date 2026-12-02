"""BOQ parser for the .xls tab layout. Keeps every item row, including repeated codes."""
import re

import xlrd

UNITS = {"sqft", "sft", "rft", "rmt", "rmts", "nos", "no", "set", "ls", "sqm", "mtr", "kg"}


def _u(s):
    return re.sub(r"[^a-z]", "", str(s).lower())


def _flt(v):
    return v if isinstance(v, float) else None


def _header(rows):
    loc = area = None
    for row in rows[:8]:
        for c in row:
            if isinstance(c, str) and c.upper().startswith("LOCATION"):
                loc = c.split("-", 1)[-1].strip()
            if isinstance(c, str) and c.upper().startswith("CARPET AREA") and (m := re.search(r"(\d+(?:\.\d+)?)", c)):
                area = float(m.group(1))
    return loc, area


def _summary(rows):
    """Summary tab lines: label, amount, rate per sft, and the divisor those two imply."""
    h = next((i for i, r in enumerate(rows) if any(_u(c) == "ratesft" for c in r)), None)
    out = []
    for r in rows[h + 1:] if h is not None else ():
        label = str(r[1]).strip() or str(r[0]).strip()
        amt, rate = _flt(r[2]), _flt(r[3])
        if amt is not None and rate:
            out.append(dict(label=label, amount=amt, rate_sft=rate, divisor=round(amt / rate, 1)))
    return out


def _item(tab, n, row, qcol):
    u = next((i for i in range(2, len(row)) if isinstance(row[i], str) and _u(row[i]) in UNITS), None)
    if u is not None:
        # qty sits next to the unit, on either side; tabs differ and some rows are shifted
        q = u - 1 if _flt(row[u - 1]) is not None else u + 1 if u + 1 < len(row) and _flt(row[u + 1]) is not None else None
    else:
        q = qcol if qcol < len(row) and _flt(row[qcol]) is not None else None
        if q is None:
            return None  # section or total row
    last = max(x for x in (u, q) if x is not None)
    cut = min(x for x in (u, q) if x is not None)
    texts = [" ".join(c.split()) for c in row[1:cut] if isinstance(c, str) and c.strip()]
    at = lambda k: _flt(row[k]) if k < len(row) else None
    code = str(row[0]).strip()
    if not (code or texts):
        return None
    return dict(tab=tab, row=n + 1, code=code, title=texts[0] if texts else "", spec=" ".join(texts[1:]),
                uom=" ".join(str(row[u]).split()) if u is not None else "", qty=at(q) if q is not None else None,
                rate=at(last + 1), amount=at(last + 2),
                remarks=" | ".join(" ".join(c.split()) for c in row[last + 3:] if isinstance(c, str) and c.strip()))


def parse_boq(path):
    """-> {"location", "carpet_area", "summary": [...], "items": [...]}"""
    out = {"location": None, "carpet_area": None, "summary": [], "items": []}
    for sh in xlrd.open_workbook(path).sheets():
        rows = [[sh.cell_value(r, c) for c in range(sh.ncols)] for r in range(sh.nrows)]
        if sh.name.strip().lower() == "summary":
            out["location"], out["carpet_area"] = _header(rows)
            out["summary"] = _summary(rows)
            continue
        h = next((i for i, r in enumerate(rows) if any(_u(c) in ("quantity", "qty", "totalqty") for c in r)), None)
        if h is None:
            continue
        qcol = next(i for i, c in enumerate(rows[h]) if _u(c) in ("quantity", "qty", "totalqty"))
        for n in range(h + 1, len(rows)):
            if it := _item(sh.name.strip(), n, rows[n], qcol):
                out["items"].append(it)
    return out
