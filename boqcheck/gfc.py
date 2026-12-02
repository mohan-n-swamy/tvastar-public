"""GFC drawing extractor. Reads only numbers that are written on the sheet; never measures or guesses."""
import collections
import re

import pdfplumber

NAMES = ("FLOORING", "SKIRTING", "LIGHTING", "CCTV", "HVAC", "SLP")
HEADER = re.compile(r"\b(" + "|".join(NAMES) + r")\s+LEGEND")
QTY = re.compile(r"(?:^|\s)(\d{1,4})\s*(SFT|SQ ?FT|RFT|NOS?)?$", re.I)
PAIR = re.compile(r"(\d+)\s*RFT\s*(\d+)\s*RFT", re.I)  # skirting: raw length, then +5% length
AREA = re.compile(r"\b(\d{2,4})\s*(SFT|SQ\.? ?FT)\b", re.I)
HDRWORD = re.compile(r"(?<!\w)(PATTERN|DESCRIPTION|SYMBOL|SYMB\.|CODE REF\.|REF\.|QTY|TOTAL|LENGTH|SL|NO)(?!\w)(?!\s*\d)|\(\+5%\)|\+5%")
ROOM = re.compile(r"^(\d{1,4})\s*(SFT|SQ ?FT)$", re.I)
CODE = re.compile(r"^([A-Z]{1,2}-?\d{1,2}|\d)\b")
# Title-block contact text (phone, fax, mail, web, address). Anything matching is dropped before storing.
CONTACT = re.compile(
    r"\b(tel|fax|e.?mail|web)\b|@|www\.|\+\d{2}|\d[\d ­-]{8,}\d|\bcomplex\b|\bcross\b|\bfloor,|\bindia\b", re.I)
# Legends that are specifications, not totals: the drawings state no total for these.
NOT_STATED = (("PARTITION", "Partition area total"), ("FALSE CEILING", "False ceiling area total"),
              ("DOORS", "Door and window schedule with counts"), ("FURNITURE", "Furniture and fixture counts"))


def _clean(s):
    return " ".join(s.split())


def _title_block(lines):
    """Return (sheet title, carpet area SFT) from the row under the CARPET AREA header, or (None, None)."""
    hdr = next((l for l in lines if "CARPET AREA" in l["text"]), None)
    for l in lines if hdr else ():
        if hdr["top"] < l["top"] <= hdr["top"] + 45 and (m := AREA.search(l["text"])):
            title = re.sub(r"Northstar Operations|^[\s-]+", "", l["text"][: m.start()])
            title = re.sub(r"(\s+[A-Z])+$", "", title.strip())  # stray one-letter title-block marks
            return _clean(title), int(m.group(1))
    return None, None


def _uom(unit, legend):
    u = (unit or "").upper().replace(" ", "")
    if u in ("SFT", "SQFT"):
        return "SFT"
    if u == "RFT":
        return "RFT"
    if u in ("NO", "NOS"):
        return "nos"
    return {"FLOORING": "SFT", "SKIRTING": "RFT"}.get(legend, "nos")


def _make(desc):
    for pat in (r"(?:brand/make|brand|make)\s*:\s*(\w+)", r"\b(\w+) make\b", r"\((\w+)\)"):
        if m := re.search(pat, desc, re.I):
            return m.group(1)
    return ""


def _legend_items(pg, lines, words, tb_top, page_no, sheet):
    heads = sorted((l for l in lines if "LEGEND" in l["text"]), key=lambda l: l["top"])
    for h in heads:
        m = HEADER.search(h["text"])
        if h["text"].count("LEGEND") != 1 or not m:  # side-by-side legends: the single-legend sheet is read instead
            continue
        name = m.group(1)
        hx = next(w["x0"] for w in words if w["text"] == name and abs(w["top"] - h["top"]) < 4)
        nxt = next((x["top"] for x in heads if x["top"] > h["top"] + 5), tb_top)
        reg = [l for l in lines if h["top"] < l["top"] < min(nxt, tb_top) and hx - 100 <= l["x0"] <= hx + 250
               and not CONTACT.search(l["text"])]
        cols = [w for w in words if w["text"].upper() in ("QTY", "TOTAL", "LENGTH")
                and h["top"] < w["top"] < h["top"] + 70 and hx - 100 <= w["x0"] <= hx + 250]
        qx = min((w["x0"] for w in cols), default=hx) - 40
        rows = []
        for l in reg:
            t = _clean(HDRWORD.sub(" ", l["text"]))
            l["clean"] = t
            # short lines only: notes on the sheet also end in numbers
            if l["x1"] >= qx and len(t) <= 60 and (PAIR.search(t) or (q := QTY.search(t)) and (q.group(2) or len(q.group(1)) <= 3)):
                rows.append(l)
        if not rows:
            continue
        first = min(r["top"] for r in rows)
        head_txt = "".join(l["text"] for l in reg if l["top"] < first).replace(" ", "")
        plus5 = "+5%" in head_txt
        group = collections.defaultdict(list)
        for l in reg:
            # nearest row; on a tie the line belongs to the row above it
            near = min(rows, key=lambda r: (round(abs(r["top"] - l["top"]) / 3), r["top"] > l["top"]))
            if abs(near["top"] - l["top"]) <= 25:
                group[id(near)].append(l)
        for r in rows:
            t = r["clean"]
            pair, q = PAIR.search(t), QTY.search(t)
            raw = None
            if pair:
                raw, qty, unit, stripped = int(pair.group(1)), int(pair.group(2)), "RFT", t[: pair.start()]
            else:
                qty, unit, stripped = int(q.group(1)), q.group(2), t[: q.start()]
            if qty == 0:
                continue
            code, parts = "", []
            for l in sorted(group[id(r)], key=lambda l: l["top"]):
                s = stripped if l is r else l["clean"]
                if not code and (c := CODE.match(s.strip())):
                    code, s = c.group(1), s.strip()[c.end():]
                elif l is r and (c := CODE.match(s.strip())):
                    s = s.strip()[c.end():]
                parts.append(s)
            desc = _clean(" ".join(parts))
            yield dict(sheet=sheet or f"page {page_no}", legend=name, code=code, description=desc, make=_make(desc),
                       qty=qty, uom=_uom(unit, name), qty_includes_contingency=plus5, raw_qty=raw,
                       source_text=_clean(t), label="stated"), r


def extract_gfc(path):
    """-> {"carpet_area": int|None, "items": [...]}. Items follow the brief's step 1 record, plus raw_qty."""
    items, seen, areas, rooms = [], set(), [], {}
    with pdfplumber.open(path) as pdf:
        for n, page in enumerate(pdf.pages, 1):
            pg = page.dedupe_chars(tolerance=1.5)  # some sheets print every glyph twice
            lines, words = pg.extract_text_lines(return_chars=False), pg.extract_words()
            sheet, area = _title_block(lines)
            if area:
                areas.append(area)
            tb = next((l["top"] for l in lines if "PROJECT CODE" in l["text"]), pg.height)
            used = set()
            for it, row in _legend_items(pg, lines, words, tb, n, sheet):
                used.add(id(row))
                if it["legend"] not in seen:  # the same legend is repeated on later sheets
                    items.append(it)
            seen |= {i["legend"] for i in items}
            for l in lines:
                if id(l) not in used and l["top"] < tb and (m := ROOM.match(l["text"].strip())):
                    # the room name is not tied to the number by anything but position, so it is not guessed
                    rooms.setdefault(int(m.group(1)),
                                     dict(sheet=sheet or f"page {n}", legend="ROOM AREA", code="", description="labelled room area",
                                          make="", qty=int(m.group(1)), uom="SFT", qty_includes_contingency=False,
                                          raw_qty=None, source_text=_clean(l["text"]), label="stated"))
    items += rooms.values()
    items += [dict(sheet="", legend=k, code="", description=d, make="", qty=None, uom="", qty_includes_contingency=False,
                   raw_qty=None, source_text="no total stated in the legends", label="not-found") for k, d in NOT_STATED]
    for i, it in enumerate(items, 1):
        it["item_id"] = f"G{i:02d}"
    carpet = collections.Counter(areas).most_common(1)[0][0] if areas else None
    return {"carpet_area": carpet, "items": items}
