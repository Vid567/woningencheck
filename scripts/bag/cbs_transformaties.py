#!/usr/bin/env python3
"""Leest de CBS-tabellenset 'Transformaties in de woningvoorraad' en schrijft de cijfers per gemeente naar JSON.
Gebruik: cbs_transformaties.py <xlsx> <jaar> <bron-url> <uitvoer.json>"""
import sys, json, re, openpyxl
xlsx, jaar, url, out = sys.argv[1:5]
wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
res = {}
for ws in wb.worksheets:
    rows = [[c for c in r] for r in ws.iter_rows(values_only=True)]
    print('blad', ws.title, len(rows), 'rijen; eerste rijen:', [r[:8] for r in rows[:6]], flush=True)
    hdr_i = next((i for i, r in enumerate(rows[:40]) if any(isinstance(c, str) and re.search(r'gemeente', c, re.I) for c in r)), None)
    if hdr_i is None: continue
    hdr = [str(c).strip() if c is not None else '' for c in rows[hdr_i]]
    # kopregels kunnen over meerdere regels lopen: plak de regel erboven/eronder aan elkaar als die tekst bevat
    for j in (hdr_i - 1, hdr_i + 1):
        if 0 <= j < len(rows) and all(not isinstance(c, (int, float)) for c in rows[j] if c is not None):
            hdr = [f"{h} {str(rows[j][k]).strip()}".strip() if k < len(rows[j]) and rows[j][k] is not None else h for k, h in enumerate(hdr)]
    gcol = next(k for k, h in enumerate(hdr) if re.search(r'gemeente', h, re.I))
    n = 0
    for r in rows[hdr_i + 1:]:
        if gcol >= len(r) or not isinstance(r[gcol], str): continue
        name = r[gcol].strip()
        vals = {hdr[k] or f'kolom{k}': r[k] for k in range(len(r)) if k != gcol and isinstance(r[k], (int, float))}
        if not vals: continue
        res.setdefault(name, {})[ws.title] = vals; n += 1
    print('  gemeenterijen', n, 'kop', hdr, flush=True)
json.dump({'jaar': int(jaar), 'bron': url, 'gemeenten': res}, open(out, 'w'), ensure_ascii=False, indent=0)
print('gemeenten', len(res))
