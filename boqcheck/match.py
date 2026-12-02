"""Rules-only matcher: unit must agree and distinctive make/material words must overlap; a code alone never matches.
A gold match file (codes, generic words, quantities) can stand in for the rules."""
import functools
import re
import unicodedata

STOP = set("""providing providing fixing fix supply supplying installation instalation installing testing commissioning
comissioning and the for with of in to as per at on an all type code brand make size flooring approved quality existing
required nos no set sq ft sft rft mm inch""".split())
SYN = {"facade": "exterior"}  # the drawings call facade lights "Exterior"
GLUED = ("downlight", "linear")  # drawing text runs words together, e.g. "35MMLINEAR"
MIN_SCORE = 2.0
WEAK_SCORE = 1.0  # accepted only for a leftover pair that is each other's best


def unit(u):
    u = re.sub(r"[^a-z]", "", str(u).lower())
    return {"sft": "sqft", "no": "nos", "rmts": "rmt"}.get(u, u)


def tokens(text):
    s = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    s = re.sub(r"(\d+(?:\.\d+)?)\s*(w|tr|kg)\b", r" \1\2 ", s)  # 20W, 1TR, 5KG stay one word
    raw = re.findall(r"[a-z0-9]+", s)
    out = set()
    for t in raw + [a + b for a, b in zip(raw, raw[1:])]:  # joined pairs catch "sub way" = "subway"
        for suf in ("ing", "ed", "es", "s"):
            if t.endswith(suf) and len(t) - len(suf) >= 3:
                t = t[: -len(suf)]
                break
        if t in STOP or t.isdigit():
            continue
        out.add(t)
        out.add(SYN.get(t, t))
        out |= {g for g in GLUED if g in t}
    return out


def boq_text(b):
    return f'{b["title"]} {b["spec"]} {b["remarks"]}'


def gfc_text(g):
    return f'{g["description"]} {g["make"]} {g["code"]}'


def _best(bs, edges):
    """Best one-to-one assignment for one connected group. Ties keep the earlier BOQ line."""
    @functools.lru_cache(None)
    def go(k, used):
        if k == len(bs):
            return 0.0, ()
        best = go(k + 1, used)
        for j, s in edges[bs[k]]:
            if j not in used:
                v, pairs = go(k + 1, used | {j})
                if v + s > best[0]:
                    best = (v + s, ((bs[k], j),) + pairs)
        return best
    return go(0, frozenset())[1]


def rules_match(boq, gfc):
    """-> {boq index: gfc index}. Only BOQ lines with a quantity above zero and GFC items with a stated quantity."""
    gi = [j for j, g in enumerate(gfc) if g["label"] == "stated" and g["legend"] != "ROOM AREA"]
    gt = {j: tokens(gfc_text(gfc[j])) for j in gi}
    df = {}
    for j in gi:
        for t in gt[j]:
            df[t] = df.get(t, 0) + 1
    edges, weak = {}, {}
    for i, b in enumerate(boq):
        if not b["qty"]:
            continue
        bt = tokens(boq_text(b))
        for j in gi:
            if not b["uom"] or unit(b["uom"]) == unit(gfc[j]["uom"]):  # a blank unit is unknown, not a clash
                s = sum(1 / df[t] for t in bt & gt[j])
                if s >= MIN_SCORE:
                    edges.setdefault(i, []).append((j, s))
                elif s >= WEAK_SCORE:
                    weak[i, j] = s
    # connected groups of BOQ lines that compete for the same GFC items
    out, todo = {}, sorted(edges)
    while todo:
        grp = [todo.pop(0)]
        grp_js = {j for j, _ in edges[grp[0]]}
        grew = True
        while grew:
            grew = False
            for i in list(todo):
                if grp_js & {j for j, _ in edges[i]}:
                    grp.append(i)
                    todo.remove(i)
                    grp_js |= {j for j, _ in edges[i]}
                    grew = True
        out.update(_best(tuple(sorted(grp)), edges))
    left = {k: s for k, s in weak.items() if k[0] not in out and k[1] not in out.values()}
    for (i, j), s in sorted(left.items(), key=lambda kv: -kv[1]):
        if i not in out and j not in out.values() and all(s >= v for (a, c), v in left.items() if a == i or c == j):
            out[i] = j
    return out


def gold_match(boq, gfc, gold):
    """gold: [{tab, code, boq_words, legend, gfc_words, qty}]. -> {boq index: gfc index}."""
    out, used = {}, set()
    for e in gold:
        i = next((i for i, b in enumerate(boq) if i not in out and b["tab"] == e["tab"] and b["code"] == e["code"]
                  and all(w in boq_text(b).lower() for w in e["boq_words"])), None)
        j = next((j for j, g in enumerate(gfc) if j not in used and g["legend"] == e["legend"] and g["qty"] == e["qty"]
                  and all(w in gfc_text(g).lower() for w in e["gfc_words"])), None)
        if i is not None and j is not None:
            out[i] = j
            used.add(j)
    return out
