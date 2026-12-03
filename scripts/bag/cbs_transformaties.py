#!/usr/bin/env python3
"""Leest tabel 1a uit de CBS-tabellenset 'Transformaties in de woningvoorraad' (woningtransformaties per regio)
en schrijft het aantal per gemeente (GM-code) naar JSON. Gebruik: cbs_transformaties.py <xlsx> <jaar> <bron-url> <uitvoer.json>"""
import sys, json, openpyxl
xlsx, jaar, url, out = sys.argv[1:5]
wb = openpyxl.load_workbook(xlsx, read_only=True, data_only=True)
ws = next(w for w in wb.worksheets if w.title.strip().lower() == 'tabel 1a')
rows = list(ws.iter_rows(values_only=True))
hi = next(i for i, r in enumerate(rows) if any(isinstance(c, str) and c.strip().lower() == 'regiocode' for c in r))
hdr = [str(c).strip().lower() if c else '' for c in rows[hi]]
ci, ni, ti, vi = hdr.index('regiocode'), next(k for k, h in enumerate(hdr) if h.startswith('regionaam')), hdr.index('soort regio'), hdr.index('woningtransformaties')
res = {}
for r in rows[hi + 1:]:
    if len(r) > vi and isinstance(r[ci], str) and r[ci].startswith('GM') and isinstance(r[vi], (int, float)):
        res[r[ci].strip()] = {'naam': r[ni], 'woningtransformaties': int(r[vi])}
json.dump({'jaar': int(jaar), 'bron': url, 'tabel': 'Tabel 1a Woningtransformaties naar regio', 'gemeenten': res}, open(out, 'w'), ensure_ascii=False, indent=0)
print('gemeenten', len(res), 'voorbeeld', list(res.items())[:3])
